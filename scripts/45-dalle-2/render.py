"""Run with Python, Piper, Manim CE and FFmpeg on PATH, passing a Piper ONNX voice."""
import json
import math
import os
from pathlib import Path
import subprocess
import sys
import tempfile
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
        "DALL-E two": "DALL·E 2", "unclip": "unCLIP", "Unclip": "unCLIP",
        "Clip": "CLIP", "Glide": "GLIDE", "T five": "T5",
        "D D I M": "DDIM", "F I D": "FID",
        "sixty-four": "64", "two hundred fifty-six": "256", "one thousand twenty-four": "1024",
        "seventy point five": "70.5", "forty-eight point nine": "48.9",
        "ten point three nine": "10.39", "ten point six three": "10.63", "twelve point two four": "12.24",
    }
    for spoken, written in replacements.items():
        line = line.replace(spoken, written)
    return line


def main():
    voice = Path(sys.argv[1]).resolve()
    output = HERE.parents[1] / "public/videos/45-dalle-2"
    output.mkdir(parents=True, exist_ok=True)
    lines = (HERE / "narration.txt").read_text().splitlines()
    with tempfile.TemporaryDirectory(prefix="unclip-") as work:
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
                "--length-scale", "0.98", "--sentence-silence", "0.12")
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
            "--output_file", "silent.mp4", HERE / "explainer.py", "Unclip",
            env={**os.environ, "UNCLIP_DURATIONS": json.dumps(durations), "PYTHONDONTWRITEBYTECODE": "1"})
        silent = next(path for path in scratch.rglob("silent.mp4") if path.is_file())
        run("ffmpeg", "-y", "-i", silent, "-i", scratch / "narration.wav", "-map", "0:v",
            "-map", "1:a", "-vf",
            f"subtitles=filename={output / 'captions.vtt'}:force_style='FontName=DejaVu Sans,FontSize=13,MarginV=8,MarginL=34,MarginR=34,Outline=1,Shadow=0'",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-threads", "4", "-pix_fmt", "yuv420p",
            "-af", "volume=-2dB", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", output / "explainer.mp4")
        run("ffmpeg", "-y", "-ss", str(sum(durations[:6]) + 2), "-i", silent, "-frames:v", "1", "-update", "1", "-q:v", "3",
            output / "poster.jpg")


if __name__ == "__main__":
    main()
