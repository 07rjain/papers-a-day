"""Run from the repository root with Piper TTS and the en_US lessac medium ONNX voice."""
from pathlib import Path
import json, sys, wave, textwrap
from piper import PiperVoice, SynthesisConfig

voice = PiperVoice.load(sys.argv[1])
rate = voice.config.sample_rate
out = Path("public/videos/foundations")
out.mkdir(parents=True, exist_ok=True)
work = Path(sys.argv[2])
work.mkdir(parents=True, exist_ok=True)

def stamp(t):
    m, ms = divmod(round(t * 1000), 60000)
    return f"00:{m:02}:{ms // 1000:02}.{ms % 1000:03}"

for i, script in enumerate(Path(__file__).with_name("story.txt").read_text().strip().split("\n\n---\n\n"), 1):
    cues = ["WEBVTT\n"]
    scenes = []
    with wave.open(str(work / f"{i}.wav"), "wb") as audio:
        audio.setparams((1, 2, rate, 0, "NONE", "NONE"))
        for scene in script.split("\n\n"):
            title, *lines = scene.splitlines()
            times = []
            for line in lines:
                start = audio.tell() / rate
                times.append(start)
                for chunk in voice.synthesize(line, SynthesisConfig(length_scale=1.1)):
                    audio.writeframes(chunk.audio_int16_bytes)
                audio.writeframes(bytes(2 * int(rate * 0.42)))
                end = audio.tell() / rate
                parts = textwrap.wrap(line, width=40)
                for j in range(0, len(parts), 2):
                    a = start + (end-start)*j/len(parts)
                    b = start + (end-start)*min(j+2,len(parts))/len(parts)
                    cues.append(f"{stamp(a)} --> {stamp(b)}\n" + "\n".join(parts[j:j+2]) + "\n")
            scenes.append([title, times + [end]])
    (work / f"{i}.json").write_text(json.dumps(scenes))
    (out / f"{i}.vtt").write_text("\n".join(cues))
    print(i, end, flush=True)
