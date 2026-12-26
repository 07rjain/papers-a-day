"""Generate narration and timed cues from story.txt using a Piper model."""
import json
import sys
import textwrap
import wave
from pathlib import Path

import re

from piper_tts import PiperVoice, SynthesisConfig

model, destination = sys.argv[1:]
work = Path(destination)
work.mkdir(parents=True, exist_ok=True)
voice = PiperVoice.load(model)
rate = voice.config.sample_rate
sections = Path(__file__).with_name("story.txt").read_text().strip().split("\n\n")
cues = []

def timestamp(seconds):
    minutes, millis = divmod(round(seconds * 1000), 60000)
    hours, minutes = divmod(minutes, 60)
    return f"{hours:02}:{minutes:02}:{millis // 1000:02}.{millis % 1000:03}"

with wave.open(str(work / "voice.wav"), "wb") as track:
    track.setparams((1, 2, rate, 0, "NONE", "not compressed"))
    for section, block in enumerate(sections):
        _, *paragraphs = block.splitlines()
        for paragraph in paragraphs:
            for sentence in re.split(r"(?<=[.!?]) ", paragraph):
                words = sentence.split()
                count = (len(words) + 17) // 18
                for index in range(count):
                    phrase = " ".join(words[index * len(words) // count:(index + 1) * len(words) // count])
                    start = track.tell() / rate
                    for chunk in voice.synthesize(phrase, syn_config=SynthesisConfig(length_scale=1.29)):
                        track.writeframesraw(chunk.audio_int16_bytes)
                    track.writeframesraw(b"\0\0" * round(rate * 0.18))
                    caption = phrase.replace("S D three", "SD3").replace("M M Dit", "MM-DiT").replace("Gen Eval", "GenEval").replace("T five", "T5")
                    cues.append([section, start, track.tell() / rate, caption])

(work / "cues.json").write_text(json.dumps(cues))
(work / "captions.vtt").write_text("WEBVTT\n\n" + "\n\n".join(
    f"{timestamp(start)} --> {timestamp(end)}\n" + "\n".join(textwrap.wrap(caption, 48))
    for _, start, end, caption in cues
) + "\n")
