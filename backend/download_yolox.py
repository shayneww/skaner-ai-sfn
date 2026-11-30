# SPDX-License-Identifier: AGPL-3.0-only
# Additional author-attribution terms: see NOTICE in the repository root.
"""Fetch pinned YOLOX-Tiny weights and redistribution notices at image build time."""
import hashlib
from pathlib import Path
from urllib.request import urlopen

REVISION = "b997410664bf765b74c3209b2d4be8e9d27a5cf6"
BASE_URL = f"https://huggingface.co/LibreYOLO/LibreYOLOXt/resolve/{REVISION}"
SHA256 = "c8ec4707f96b6ec999db7ae799d520989045bf67eee86aafcccd33be58f7f28a"


def download(destination: Path):
    """Fail the build on checkpoint mismatch, retaining the publisher's license/notice."""
    weights = destination / "LibreYOLOXt.pt"
    if not weights.exists() or hashlib.sha256(weights.read_bytes()).hexdigest() != SHA256:
        with urlopen(f"{BASE_URL}/LibreYOLOXt.pt", timeout=120) as response:
            content = response.read()
        if hashlib.sha256(content).hexdigest() != SHA256:
            raise ValueError("YOLOX-Tiny checksum mismatch")
        weights.write_bytes(content)
    notices = destination / "licenses" / "yolox_tiny"
    notices.mkdir(parents=True, exist_ok=True)
    for name in ("LICENSE", "NOTICE", "README.md"):
        with urlopen(f"{BASE_URL}/{name}", timeout=60) as response:
            (notices / name).write_bytes(response.read())


if __name__ == "__main__":
    download(Path(__file__).resolve().parent)
