"""Synthesize timed narration with Piper and write matching WebVTT cues.

Usage: python synthesize.py /path/to/voice.onnx /path/to/output
Piper must be on PATH and its voice configuration must accompany the model.
"""
import json
import subprocess
import sys
import textwrap
import wave
from pathlib import Path


def timestamp(seconds):
    milliseconds = round(seconds * 1000)
    minutes, remainder = divmod(milliseconds, 60_000)
    seconds, milliseconds = divmod(remainder, 1000)
    return f"{minutes // 60:02}:{minutes % 60:02}:{seconds:02}.{milliseconds:03}"


def synthesize(model, output):
    output.mkdir(parents=True, exist_ok=True)
    sections = Path(__file__).with_name("narration.txt").read_text().strip().split("\n\n")
    cues = ["WEBVTT\n"]
    timing = []
    position = 0
    clip = output / "line.wav"
    with wave.open(str(output / "narration.wav"), "wb") as audio:
        for section in sections:
            start = position
            for line in section.splitlines():
                subprocess.run(
                    ["piper", "-m", model, "--length-scale", "1.18", "-f", str(clip)],
                    input=line + "\n", text=True, check=True,
                )
                with wave.open(str(clip), "rb") as voice:
                    if not position:
                        audio.setparams(voice.getparams())
                    rate = voice.getframerate()
                    count = voice.getnframes()
                    audio.writeframesraw(voice.readframes(count))
                    pause = round(rate * 0.21)
                    audio.writeframesraw(bytes(pause * voice.getsampwidth() * voice.getnchannels()))
                captions = (line.replace("F I D", "FID")
                            .replace("two hundred fifty six", "256")
                            .replace("twenty three point three one", "23.31")
                            .replace("twelve point six three", "12.63")
                            .replace("two hundred fifty DDIM", "250 DDIM")
                            .replace("called F", "called f"))
                cues.append(f"{timestamp(position / rate)} --> {timestamp((position + count) / rate)}\n"
                            + textwrap.fill(captions, width=66) + "\n")
                position += count + pause
            timing.append((position - start) / rate)
    clip.unlink()
    (output / "captions.vtt").write_text("\n".join(cues))
    (output / "timing.json").write_text(json.dumps(timing))


if __name__ == "__main__":
    synthesize(sys.argv[1], Path(sys.argv[2]))
