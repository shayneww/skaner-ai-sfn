"""Run in the built backend image: python -m unittest discover -s /tests -v."""
import base64
import os
import tempfile
import unittest
import database
from unittest.mock import patch

import cv2
import numpy as np
import torch
from fastapi.testclient import TestClient
from ultralytics.utils import ASSETS

import main
import yolox_ai
from gradcam_ai import generate_explanation_image
from yolo_ai import detect_objects_from_bytes


class DetectionTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        torch.set_num_threads(2)
        cls.image = cv2.resize(cv2.imread(str(ASSETS / "bus.jpg")), (320, 320))
        cls.image_bytes = cv2.imencode(".jpg", cls.image)[1].tobytes()
        cls.card = {"name": "Test", "rarity": "Zwykły", "power": "Test", "xp": 120}

    def test_all_models_detect_coco_boxes_and_generate_real_eigencam(self):
        for identifier in ("yolov8", "yolo11", "yolox_tiny"):
            with self.subTest(model=identifier):
                detections = detect_objects_from_bytes(self.image_bytes, identifier)
                self.assertTrue(detections)
                self.assertTrue(any(det["label"] == "bus" for det in detections), detections)
                for detection in detections:
                    self.assertEqual(detection["model"], identifier)
                    self.assertGreaterEqual(detection["confidence"], 0.45)
                    self.assertLess(detection["x1"], detection["x2"])
                    self.assertLess(detection["y1"], detection["y2"])
                explanation = generate_explanation_image(self.image_bytes, detections, identifier)
                self.assertIsNotNone(explanation)
                image = cv2.imdecode(np.frombuffer(base64.b64decode(explanation.split(",")[1]), np.uint8), 1)
                self.assertEqual(image.shape, self.image.shape)
                self.assertGreater(float(image.std()), 10)

    def test_yolox_map_rectangular_image_is_finite_and_nonconstant(self):
        rectangular = cv2.resize(self.image, (640, 480))
        grayscale = yolox_ai.activation_map(rectangular)
        self.assertEqual(grayscale.shape, (480, 640))
        self.assertTrue(np.isfinite(grayscale).all())
        self.assertGreater(float(grayscale.std()), 0.001)

    def test_unknown_artifact_contract_is_preserved(self):
        blank = cv2.imencode(".jpg", np.zeros((320, 320, 3), np.uint8))[1].tobytes()
        for identifier in ("yolov8", "yolo11", "yolox_tiny"):
            with self.subTest(model=identifier):
                detections = detect_objects_from_bytes(blank, identifier)
                self.assertEqual(detections, [{"model": identifier, "label": "Nieznany artefakt",
                    "confidence": 0, "x1": 0, "y1": 0, "x2": 0, "y2": 0}])

    def test_detect_api_preserves_contract_for_all_models(self):
        client = TestClient(main.app)
        for identifier in ("yolov8", "yolo11", "yolox_tiny"):
            with self.subTest(model=identifier), patch.object(main, "generate_artifact_card", return_value=self.card):
                response = client.post(f"/api/detect?model_name={identifier}",
                    files={"file": ("capture.jpg", self.image_bytes, "image/jpeg")}, data={"user_guess": "autobus"})
                self.assertEqual(response.status_code, 200)
                body = response.json()
                self.assertEqual(set(body), {"model", "detections", "artifact", "explanation_image"})
                self.assertEqual(body["model"], identifier)
                self.assertEqual(body["artifact"], self.card)
                self.assertTrue(body["explanation_image"].startswith("data:image/jpeg;base64,"))

    def test_gemini_failure_keeps_ollama_fallback_and_image_guess_forwarding(self):
        with patch.object(main, "generate_artifact_card", side_effect=RuntimeError("Gemini offline")), \
             patch.object(main, "generate_artifact_card_ollama", return_value=self.card) as ollama:
            response = TestClient(main.app).post("/api/detect?model_name=yolox_tiny",
                files={"file": ("capture.jpg", self.image_bytes)}, data={"user_guess": "autobus"})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["artifact"], self.card)
            self.assertEqual(ollama.call_args.args[1:], (self.image_bytes, "autobus"))

    def test_both_llms_offline_keeps_local_card_fallback(self):
        with patch.object(main, "generate_artifact_card", side_effect=RuntimeError("offline")), \
             patch.object(main, "generate_artifact_card_ollama", side_effect=RuntimeError("offline")):
            response = TestClient(main.app).post("/api/detect?model_name=yolox_tiny",
                files={"file": ("capture.jpg", self.image_bytes)})
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["artifact"]["xp"], 10)

    def test_yolox_weights_are_local_cached_and_do_not_download(self):
        self.assertTrue(yolox_ai.WEIGHTS.is_file())
        self.assertIs(yolox_ai.get_model(), yolox_ai.get_model())
        self.assertEqual(yolox_ai.get_model().nb_classes, 80)


    def test_unknown_yolo_detection_queries_ollama_vision_and_returns_one_sentence(self):
        blank = cv2.imencode(".jpg", np.zeros((320, 320, 3), np.uint8))[1].tobytes()
        ollama_reply = {
            "item": "Klucz",
            "sentence": "Na zdjęciu znajduje się metalowy klucz do drzwi.",
            "bonus_xp": 50
        }
        with patch.object(main, "identify_unknown_object_ollama", return_value=ollama_reply) as mock_ollama:
            response = TestClient(main.app).post("/api/detect?model_name=yolov8",
                files={"file": ("capture.jpg", blank, "image/jpeg")}, data={"user_guess": "klucz"})
            self.assertEqual(response.status_code, 200)
            mock_ollama.assert_called_once_with(blank, "klucz")
            body = response.json()
            self.assertEqual(body["detections"][0]["label"], "Klucz")
            self.assertEqual(body["detections"][0]["confidence"], 0.75)
            self.assertEqual(body["artifact"]["name"], "Klucz")
            self.assertEqual(body["artifact"]["description"], "Na zdjęciu znajduje się metalowy klucz do drzwi.")
            self.assertEqual(body["artifact"]["bonus_xp"], 50)

    def test_unknown_yolo_detection_falls_back_to_gemini_vision_if_ollama_fails(self):
        blank = cv2.imencode(".jpg", np.zeros((320, 320, 3), np.uint8))[1].tobytes()
        gemini_reply = {
            "item": "Portfel",
            "sentence": "Zeskanowany obiekt to skórzany portfel.",
            "bonus_xp": 0
        }
        with patch.object(main, "identify_unknown_object_ollama", side_effect=RuntimeError("Ollama offline")), \
             patch.object(main, "identify_unknown_object_gemini", return_value=gemini_reply) as mock_gemini:
            response = TestClient(main.app).post("/api/detect?model_name=yolov8",
                files={"file": ("capture.jpg", blank, "image/jpeg")})
            self.assertEqual(response.status_code, 200)
            mock_gemini.assert_called_once_with(blank, None)
            body = response.json()
            self.assertEqual(body["detections"][0]["label"], "Portfel")
            self.assertEqual(body["artifact"]["description"], "Zeskanowany obiekt to skórzany portfel.")

    def test_leaderboard_keeps_more_than_50_entries_without_limit(self):
        raw_b64 = "data:image/jpeg;base64," + base64.b64encode(self.image_bytes).decode("ascii")
        with tempfile.TemporaryDirectory() as tmpdir:
            db_file = os.path.join(tmpdir, "leaderboard.json")
            img_dir = os.path.join(tmpdir, "images")
            with patch.object(database, "DB_FILE", db_file), patch.object(database, "IMG_DIR", img_dir):
                database.init_db()
                for i in range(55):
                    database.add_entry(database.LeaderboardEntry(
                        artifact_name=f"Skarb {i + 1}",
                        rarity="Pospolity",
                        power="10",
                        xp=100 + i,
                        description="Opis testowy",
                        author=f"Odkrywca {i + 1}",
                        raw_image_base64=raw_b64,
                    ))
                loaded = database.load_db()
                self.assertEqual(len(loaded["entries"]), 55)

    def test_english_localization_detect_status_and_tts(self):
        client = TestClient(main.app)
        self.assertEqual(client.get("/api/status?lang=en").json(), {"status": "Server connected"})
        self.assertEqual(client.get("/api/status").json(), {"status": "Połączono z serwerem"})

        en_card = {
            "name": "Solar Transit Bus",
            "rarity": "Rare",
            "power": "Carries explorers across sectors.",
            "xp": 210,
            "description": "A sturdy passenger bus built for daily journeys.",
        }
        with patch.object(main, "generate_artifact_card", return_value=en_card) as mock_gen:
            res = client.post(
                "/api/detect?model_name=yolov8",
                files={"file": ("capture.jpg", self.image_bytes, "image/jpeg")},
                data={"user_guess": "bus", "lang": "en"},
            )
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.json()["artifact"], en_card)
            self.assertEqual(mock_gen.call_args.kwargs.get("lang"), "en")

        with patch.object(main, "generate_artifact_card", side_effect=RuntimeError("offline")), \
             patch.object(main, "generate_artifact_card_ollama", side_effect=RuntimeError("offline")):
            res_offline = client.post(
                "/api/detect?model_name=yolox_tiny",
                files={"file": ("capture.jpg", self.image_bytes, "image/jpeg")},
                data={"lang": "en"},
            )
            self.assertEqual(res_offline.status_code, 200)
            self.assertEqual(res_offline.json()["artifact"]["rarity"], "Unknown")
            self.assertEqual(res_offline.json()["artifact"]["xp"], 10)

        with patch.object(main, "synthesize_speech", return_value=b"RIFF....WAVE") as mock_tts:
            tts_res = client.get("/api/tts?text=Hello%20explorer&lang=en")
            self.assertEqual(tts_res.status_code, 200)
            mock_tts.assert_called_once_with("Hello explorer", lang="en")

    def test_vision_fallback_uses_full_cosmic_card_and_downscales_images(self):
        import ollama_ai
        big = cv2.imencode(".jpg", np.zeros((1080, 1920, 3), np.uint8))[1].tobytes()
        resized_b64 = ollama_ai._prepare_ollama_image_b64(big, max_side=512)
        resized_img = cv2.imdecode(np.frombuffer(base64.b64decode(resized_b64), np.uint8), cv2.IMREAD_COLOR)
        self.assertLessEqual(max(resized_img.shape[:2]), 512)

        blank = cv2.imencode(".jpg", np.zeros((320, 320, 3), np.uint8))[1].tobytes()
        cosmic_reply = {
            "item": "Key",
            "name": "Starlight Portal Key",
            "rarity": "Rare",
            "power": "Unlocks hidden starship doors across the galaxy.",
            "xp": 215,
            "bonus_xp": 100,
            "description": "This metallic key hums with cosmic resonance. Explorers use it to open secret chambers.",
            "sentence": "This metallic key hums with cosmic resonance. Explorers use it to open secret chambers.",
        }
        with patch.object(main, "identify_unknown_object_ollama", return_value=cosmic_reply) as mock_vision:
            res = TestClient(main.app).post(
                "/api/detect?model_name=yolov8",
                files={"file": ("capture.jpg", blank, "image/jpeg")},
                data={"user_guess": "key", "lang": "en"},
            )
            self.assertEqual(res.status_code, 200)
            mock_vision.assert_called_once_with(blank, "key", lang="en")
            body = res.json()
            self.assertEqual(body["detections"][0]["label"], "Key")
            self.assertEqual(body["artifact"]["name"], "Starlight Portal Key")
            self.assertEqual(body["artifact"]["rarity"], "Rare")
            self.assertEqual(body["artifact"]["power"], cosmic_reply["power"])
            self.assertEqual(body["artifact"]["xp"], 215)
            self.assertEqual(body["artifact"]["description"], cosmic_reply["description"])

if __name__ == "__main__":
    unittest.main()
