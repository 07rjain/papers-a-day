"""Create a Piper voice-over, sentence-level timing and WebVTT caption cues."""
import argparse
import json
from pathlib import Path
import textwrap
import wave

from piper import PiperVoice, SynthesisConfig


def timestamp(seconds):
    milliseconds = round(seconds * 1000)
    minutes, remainder = divmod(milliseconds, 60_000)
    seconds, milliseconds = divmod(remainder, 1000)
    hours, minutes = divmod(minutes, 60)
    return f"{hours:02}:{minutes:02}:{seconds:02}.{milliseconds:03}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("voice", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    voice = PiperVoice.load(args.voice)
    rate = voice.config.sample_rate
    pause = round(rate * 0.40)
    settings = SynthesisConfig(length_scale=1.13)
    sections, cues = [], []
    samples = 0
    with wave.open(str(args.output / "narration.wav"), "wb") as output:
        output.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        for line in Path(__file__).with_name("narration.txt").read_text().splitlines():
            if line.startswith("# "):
                sections.append({"title": line[2:], "lines": []})
            elif line:
                audio = b"".join(chunk.audio_int16_bytes for chunk in voice.synthesize(line, settings))
                length = len(audio) // 2
                output.writeframes(audio + b"\0\0" * pause)
                sections[-1]["lines"].append((length + pause) / rate)
                caption = line
                for spoken, written in {
                    "Q LoRA": "QLoRA", "B Float sixteen": "BF16", "Normal Float": "NormalFloat",
                    "M M L U": "MMLU", "Chat G P T": "ChatGPT", "G P T four": "GPT-4",
                    "ninety-nine point three percent": "99.3%",
                    "fifty-three point one percent": "53.1%",
                    "fifty-three point zero": "53.0%", "point one two seven": "0.127",
                }.items():
                    caption = caption.replace(spoken, written)
                lines = textwrap.wrap(caption, width=53, break_long_words=False, break_on_hyphens=False)
                groups = [lines[index:index + 2] for index in range(0, len(lines), 2)]
                start = samples
                total_words = len(caption.split())
                for group in groups:
                    end = start + length * sum(len(row.split()) for row in group) / total_words
                    cues.append(f"{timestamp(start/rate)} --> {timestamp(end/rate)}\n" + "\n".join(group))
                    start = end
                samples += length + pause
    (args.output / "timing.json").write_text(json.dumps(sections))
    (args.output / "captions.vtt").write_text("WEBVTT\n\n" + "\n\n".join(cues) + "\n")
    print(f"Generated {samples/rate:.2f} seconds of audio")


if __name__ == "__main__":
    main()
