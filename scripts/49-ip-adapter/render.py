"""Run with Python, Piper, Manim CE and FFmpeg on PATH, passing a Piper ONNX voice."""
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from textwrap import fill
import wave

HERE = Path(__file__).resolve().parent
FPS = 24


def run(*args, **kwargs):
    subprocess.run(args, check=True, **kwargs)


def timestamp(seconds):
    millis = round(seconds * 1000)
    minutes, millis = divmod(millis, 60_000)
    seconds, millis = divmod(millis, 1000)
    return f"00:{minutes:02}:{seconds:02}.{millis:03}"


def caption(line):
    replacements = {
        "Dream Booth": "DreamBooth", "I P Adapter": "IP-Adapter",
        "cross attention": "cross-attention", "Open CLIP": "OpenCLIP",
        "point eight two eight": "0.828", "point seven six zero": "0.760",
        "point eight three zero": "0.830", "fine grained": "fine-grained",
    }
    for spoken, written in replacements.items():
        line = line.replace(spoken, written)
    return fill(line, width=72, break_on_hyphens=False)


def main():
    voice = Path(sys.argv[1]).resolve()
    output = HERE.parents[1] / "public/videos/49-ip-adapter"
    output.mkdir(parents=True, exist_ok=True)
    lines = (HERE / "narration.txt").read_text().splitlines()
    with tempfile.TemporaryDirectory(prefix="ip-adapter-") as work:
        scratch = Path(work)
        clips = []
        durations = []
        cues = ["WEBVTT", ""]
        elapsed = 0
        for index, line in enumerate(lines):
            script = scratch / "cue.txt"
            script.write_text(line)
            clip = scratch / f"{index}.wav"
            run(sys.executable, "-m", "piper", "-m", voice, "-i", script, "-f", clip,
                "--length-scale", "1.13", "--sentence-silence", "0.12")
            with wave.open(str(clip)) as sound:
                rate = sound.getframerate()
                frames = sound.readframes(sound.getnframes())
                assert sound.getsampwidth() == 2 and sound.getnchannels() == 1 and any(frames)
                # Round each cue to a video frame, and pad audio to the same boundary.
                duration = math.ceil((sound.getnframes() / rate + 0.24) * FPS) / FPS
            wanted = round((elapsed + duration) * rate) - round(elapsed * rate)
            clips.append(frames.ljust(wanted * 2, b"\0"))
            cues.extend([f"{timestamp(elapsed)} --> {timestamp(elapsed + duration)}", caption(line), ""])
            durations.append(duration)
            elapsed += duration
        assert 120 <= elapsed <= 180, elapsed
        print(f"Narration verified: {elapsed:.2f} seconds of PCM", flush=True)
        with wave.open(str(scratch / "narration.wav"), "wb") as track:
            track.setparams((1, 2, rate, 0, "NONE", "not compressed"))
            track.writeframes(b"".join(clips))
        (output / "captions.vtt").write_text("\n".join(cues))
        run(sys.executable, "-m", "manim", "-r", "1920,1080", "--fps", str(FPS), "--media_dir", work,
            "--output_file", "silent.mp4", HERE / "explainer.py", "IPAdapter",
            env={**os.environ, "IP_ADAPTER_DURATIONS": json.dumps(durations), "PYTHONDONTWRITEBYTECODE": "1"})
        silent = next(path for path in scratch.rglob("silent.mp4") if path.is_file())
        run("ffmpeg", "-y", "-i", silent, "-i", scratch / "narration.wav", "-map", "0:v",
            "-map", "1:a", "-vf",
            f"subtitles=filename={output / 'captions.vtt'}:force_style='FontName=DejaVu Sans,FontSize=13,MarginV=8,MarginL=34,MarginR=34,Outline=1,Shadow=0'",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-threads", "4", "-pix_fmt", "yuv420p",
            "-t", str(elapsed), "-af", "volume=-2dB,apad", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", output / "explainer.mp4")
        run("ffmpeg", "-y", "-ss", str(sum(durations[:13]) + 2), "-i", silent, "-frames:v", "1", "-update", "1", "-q:v", "3",
            output / "poster.jpg")


if __name__ == "__main__":
    main()
