"""Voice in and out, free and open source by default.

Speech to text: faster-whisper running locally (or Mistral Voxtral if STT_PROVIDER=voxtral).
Text to speech: Piper voices running locally. Both are optional installs: text chat works without them.
"""
from __future__ import annotations

import shutil
import subprocess
import tempfile
from pathlib import Path

import httpx

from .config import settings

_whisper = None


def transcribe(audio: bytes, filename: str = "speech.webm") -> str:
    if settings.stt_provider == "voxtral":
        if not settings.mistral_api_key:
            raise RuntimeError("STT_PROVIDER=voxtral needs MISTRAL_API_KEY")
        r = httpx.post("https://api.mistral.ai/v1/audio/transcriptions", timeout=120,
                       headers={"Authorization": f"Bearer {settings.mistral_api_key}"},
                       data={"model": "voxtral-mini-latest"}, files={"file": (filename, audio)})
        r.raise_for_status()
        return r.json().get("text", "").strip()

    global _whisper
    try:
        from faster_whisper import WhisperModel
    except ImportError as e:
        raise RuntimeError("Install voice extras: pip install -r requirements-voice.txt") from e
    if _whisper is None:
        _whisper = WhisperModel(settings.whisper_model, device="auto", compute_type="int8")
    with tempfile.NamedTemporaryFile(suffix=Path(filename).suffix or ".webm") as f:
        f.write(audio)
        f.flush()
        segments, _ = _whisper.transcribe(f.name, vad_filter=True)
        return " ".join(s.text.strip() for s in segments).strip()


def speak(text: str, voice: str) -> bytes | None:
    """Returns WAV bytes, or None if Piper isn't installed (the browser then falls back to its own voice)."""
    if not shutil.which(settings.piper_bin):
        return None
    model = settings.piper_voices_dir / f"{voice}.onnx"
    if not model.exists():
        return None
    with tempfile.NamedTemporaryFile(suffix=".wav") as out:
        subprocess.run([settings.piper_bin, "--model", str(model), "--output_file", out.name],
                       input=text, text=True, check=True, capture_output=True, timeout=120)
        return Path(out.name).read_bytes()
