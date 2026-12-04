"""Hold each Manim section through its narration, burn captions and mux audio."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory


def ffmpeg(*args, cwd=None):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                    "-filter_threads", "1", *map(str, args)], cwd=cwd, check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sections", type=Path, help="Manim sections/InstructGPT.json")
    parser.add_argument("voice", type=Path, help="Output directory from synthesize.py")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    clips = json.loads(args.sections.read_text())
    timing = json.loads((args.voice / "timing.json").read_text())
    durations = [duration for section in timing for duration in section["lines"]]
    clips = [clip for clip in clips if clip["video"]]
    if len(clips) != len(durations):
        raise ValueError(f"Expected {len(durations)} sections, got {len(clips)}")

    args.output.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as temporary:
        work = Path(temporary)
        files = []
        elapsed = 0
        fps = 24
        durations[-1] += 3
        for index, (clip, duration) in enumerate(zip(clips, durations)):
            frames = round((elapsed + duration) * fps) - round(elapsed * fps)
            elapsed += duration
            filename = f"section-{index:02}.mp4"
            ffmpeg("-i", args.sections.parent / clip["video"], "-vf",
                   f"fps={fps},tpad=stop_mode=clone:stop={frames}", "-frames:v", frames,
                   "-an", "-c:v", "libx264", "-threads", "1", "-preset", "veryfast",
                   "-crf", "19", "-pix_fmt", "yuv420p", work / filename)
            files.append(f"file '{filename}'")
        (work / "sections.txt").write_text("\n".join(files) + "\n")
        shutil.copyfile(args.voice / "captions.vtt", work / "captions.vtt")
        ffmpeg("-f", "concat", "-safe", "1", "-i", "sections.txt", "-i",
               (args.voice / "narration.wav").resolve(), "-vf",
               "subtitles=captions.vtt:force_style='FontName=DejaVu Sans,FontSize=16,Outline=1,Shadow=0,MarginV=15'",
               "-c:v", "libx264", "-threads", "1", "-preset", "veryfast", "-crf", "20",
               "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-af", "apad",
               "-shortest", "-movflags", "+faststart", (args.output / "explainer.mp4").resolve(), cwd=work)
        ffmpeg("-ss", "2", "-i", work / "section-00.mp4", "-frames:v", "1",
               "-q:v", "3", args.output / "poster.jpg")
    shutil.copyfile(args.voice / "captions.vtt", args.output / "captions.vtt")


if __name__ == "__main__":
    main()
