"""Animate a fixed next-token model as the prefix and evaluation change."""
import json
import os
from pathlib import Path

from manim import LEFT, Arrow, Line, RoundedRectangle, Scene, Text, Transform, VGroup

PREFIX = "#89CBFF"
MODEL = "#FFCF80"
OUTPUT = "#A6EFBD"
MUTED = "#B7C4D5"


def label(text, x, y, size=32, color="#FFFFFF", max_width=12.4):
    item = Text(text, font="DejaVu Sans", font_size=size, color=color)
    if item.width > max_width:
        item.scale_to_fit_width(max_width)
    return item.move_to((x, y, 0))


def card(title, copy, x, width, color):
    border = RoundedRectangle(width=width, height=2.1, corner_radius=.18,
                              stroke_width=2, color=color, fill_opacity=.12)
    border.move_to((x, .20, 0))
    return VGroup(border, label(title, x, .85, 24, color, width - .34),
                  label(copy, x, .04, 29, "#FFFFFF", width - .34))


EVENTS = [
    [("The library opens at nine.\nQ: When does it open?\nA:", "At nine.", "Toy passage and answer"),
     ("Passage + question + A:", "Answer", "The answer is a continuation of the prefix.")],
    [("The library opens at", "nine", "Next-token probability = P(next token | prefix)"),
     ("A line from WebText", "The next token", "Slightly over 8 million documents  ·  §2.1")],
    [("Document + conversation\n+ A:", "Short answer", "The same model now completes a question-and-answer format."),
     ("CoQA development prompt", "Generated answer", "55 F1 on CoQA development  ·  §3.5")],
    [("The keys were left on the desk.\nLater, I found them on the", "desk", "LAMBADA  ·  Toy illustration of a clue earlier in the text"),
     ("LAMBADA passage", "Final word", "45.99% → 63.24% accuracy across model sizes  ·  Table 3 / §3.3")],
    [("Article + TL;DR:", "Summary", "21.40 with cue  ·  15.03 without cue  ·  Average ROUGE F1, Table 4"),
     ("Article + TL;DR:", "Summary", "Random sentences scored 20.98 average ROUGE F1  ·  Table 4")],
    [("Task cue + input", "Task-shaped text", "Change the prefix. Keep the next-token model fixed."),
     ("Same passage, different cue", "Detail or main idea", "The prompt steers what comes next.")],
]


class GPT2Explainer(Scene):
    def construct(self):
        self.camera.background_color = "#000000"
        sections = json.loads(Path(os.environ["GPT2_TIMING"]).read_text())
        source = label("GPT-2  /  OPENAI  /  2019", 0, 3.65, 20, MUTED).to_edge(LEFT, buff=.69)
        header = label(sections[0]["title"], 0, 3.03, 43).to_edge(LEFT, buff=.69)
        legend = VGroup(label("Prompt / prefix", -4.55, 2.26, 24, PREFIX),
                        label("Shared model", 0, 2.26, 24, MODEL),
                        label("Continuation", 4.55, 2.26, 24, OUTPUT))
        prompt, answer, claim = EVENTS[0][0]
        prefix = card("TEXT IN", prompt, -4.46, 4.0, PREFIX)
        model = card("NEXT-TOKEN MODEL", "GPT-2", 0, 3.0, MODEL)
        output = card("TEXT OUT", answer, 4.46, 4.0, OUTPUT)
        detail = label(claim, 0, -1.60, 33)
        self.add(source, header, legend, Line((-6.4, 1.87, 0), (6.4, 1.87, 0),
                 stroke_width=1, color=MUTED), prefix, model, output, detail,
                 Arrow((-2.40, .20, 0), (-1.57, .20, 0), buff=0, color=PREFIX),
                 Arrow((1.57, .20, 0), (2.40, .20, 0), buff=0, color=OUTPUT))

        elapsed = 0
        frame = 0
        for section_index, (section, events) in enumerate(zip(sections, EVENTS, strict=True)):
            for step, (duration, (prompt, answer, claim)) in enumerate(zip(section["lines"], events, strict=True)):
                elapsed += duration
                end_frame = round(elapsed * 30)
                frames = end_frame - frame
                frame = end_frame
                if section_index or step:
                    updates = [Transform(prefix, card("TEXT IN", prompt, -4.46, 4.0, PREFIX)),
                               Transform(output, card("TEXT OUT", answer, 4.46, 4.0, OUTPUT)),
                               Transform(detail, label(claim, 0, -1.60, 33))]
                    if step == 0:
                        updates.append(Transform(header, label(section["title"], 0, 3.03, 43)
                                                 .to_edge(LEFT, buff=.69)))
                    self.play(*updates, run_time=.5)
                    frames -= 15
                self.wait(frames / 30)
