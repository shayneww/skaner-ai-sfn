# SPDX-License-Identifier: AGPL-3.0-only
# Additional author-attribution terms: see NOTICE in the repository root.
import io
import os
from functools import lru_cache
from threading import Lock

import soundfile as sf
from supertonic import TTS


_synthesis_lock = Lock()


@lru_cache(maxsize=1)
def _get_engine() -> TTS:
    return TTS(
        model="supertonic-3",
        model_dir=os.getenv("SUPERTONIC_MODEL_DIR"),
        auto_download=True,
        intra_op_num_threads=2,
        inter_op_num_threads=1,
    )


def synthesize_speech(text: str, lang: str = "pl") -> bytes:
    """Generate Polish or English speech as PCM WAV using a shared Supertonic 3 engine."""
    effective_lang = "en" if str(lang or "pl").strip().lower().startswith("en") else "pl"
    with _synthesis_lock:
        engine = _get_engine()
        voice_style = engine.get_voice_style(os.getenv("SUPERTONIC_VOICE", "F1"))
        waveform, _ = engine.synthesize(
            text=text,
            voice_style=voice_style,
            lang=effective_lang,
            total_steps=8,
            speed=1.05,
        )
        audio = io.BytesIO()
        sf.write(audio, waveform.reshape(-1), engine.sample_rate, format="WAV", subtype="PCM_16")
        return audio.getvalue()
