"""Render with BAH_TIMING=/path/to/timing.json manim -qh --fps 30 bahdanau_scene.py Bahdanau."""
import json
import os
from pathlib import Path

from manim import BLACK, WHITE, Arrow, Line, RoundedRectangle, Scene, Text, Transform, UL, VGroup

SOURCE = "#76DBFA"
CONTEXT = "#D6AEFF"
TARGET = "#FFC787"
MUTED = "#A9B5C6"


def label(value, x=0, y=0, size=28, color=WHITE, bold=False):
    return Text(value, font="DejaVu Sans", font_size=size, color=color,
                weight="BOLD" if bold else "NORMAL").move_to((x, y, 0))


def node(value, x, y, width, color):
    box = RoundedRectangle(width=width, height=.61, corner_radius=.12,
                           color=color, stroke_width=2, fill_color=color, fill_opacity=.12)
    caption = label(value, x, y, 23, color, True)
    if caption.width > width - .28:
        caption.scale_to_fit_width(width - .28)
    return VGroup(box.move_to((x, y, 0)), caption)


def diagram(mode, target, weights):
    positions = [-4.5, -1.5, 1.5, 4.5]
    words = ["the", "European", "Economic", "Area"]
    connected = mode == "attention"
    edges = VGroup()
    if connected:
        for x, value in zip(positions, weights, strict=True):
            edges.add(Line((x, .92, 0), (x * .19, .03, 0), color=CONTEXT,
                           stroke_width=1.5 + value * 10, stroke_opacity=.3 + value * .7))
    states = VGroup(*(node(f"{word}  ·  h{index}", x, 1.24, 2.45, SOURCE)
                      for index, (x, word) in enumerate(zip(positions, words, strict=True), 1)))
    if mode == "fixed":
        states = VGroup(node("the European Economic Area", 0, 1.24, 5.1, SOURCE))
        edges.add(Arrow((0, .92, 0), (0, .02, 0), buff=.06, color=SOURCE))
    return VGroup(
        states, edges,
        node("Context cᵢ" if connected else "One fixed vector", 0, -.29, 2.7, CONTEXT),
        Arrow((1.35, -.29, 0), (2.65, -.29, 0), buff=.09, color=TARGET),
        node(target, 4.45, -.29, 3.6, TARGET),
        label("Toy translation · source phrase from Figure 3(a)", 0, 1.87, 20, MUTED),
    )


def note(title, detail, color):
    return VGroup(label(title, 0, -1.21, 32, color, True), label(detail, 0, -1.87, 22, MUTED))


class Bahdanau(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        sections = json.loads(Path(os.environ["BAH_TIMING"]).read_text())

        def heading(title):
            return label(title, size=37, bold=True).to_corner(UL, buff=.49)

        neutral = (.25, .25, .25, .25)
        area = (.05, .05, .10, .80)
        economic = (.05, .10, .80, .05)
        events = (
            (
                ("fixed", "Decoder  ·  ?", neutral, "Where is the source detail?",
                 "Bahdanau, Cho & Bengio · arXiv 2014 / ICLR 2015", WHITE),
                ("fixed", "Decoder  ·  ?", neutral, "One source summary for every step",
                 "The fixed-vector baseline must compress the whole sentence.", CONTEXT),
            ),
            (
                ("attention", "Decoder  ·  ?", neutral, "Keep one annotation per source position",
                 "h₁, h₂, …, hₜ are available throughout decoding.", SOURCE),
                ("attention", "Decoder  ·  ?", neutral, "Forward state + backward state",
                 "Concatenate the two recurrent states at each position.", SOURCE),
            ),
            (
                ("attention", "Decoder  ·  ?", neutral, "eᵢⱼ = a(sᵢ₋₁, hⱼ)",
                 "Score each source annotation against the previous decoder state.", CONTEXT),
                ("attention", "Decoder  ·  zone", area, "αᵢ = softmax(eᵢ)     cᵢ = Σⱼ αᵢⱼ hⱼ",
                 "Positive weights sum to 1. Thicker lines carry more weight.", CONTEXT),
                ("attention", "Decoder  ·  zone", area, "zone draws most on Area",
                 "Illustrative weights, with the word order drawn from Figure 3(a).", TARGET),
            ),
            (
                ("attention", "Decoder  ·  économique", economic, "17.82 → 26.75 BLEU",
                 "Table 1 · RNNencdec-50 vs. RNNsearch-50 · full WMT’14 English → French", TARGET),
                ("attention", "Decoder  ·  économique", economic, "RNNsearch-50 holds up at 50+ words",
                 "Figure 2 · the fixed-vector baseline drops sharply with length.", TARGET),
                ("attention", "Decoder  ·  économique", economic, "28.45 vs. 33.30 BLEU",
                 "Longer-trained RNNsearch-50 vs. Moses · 36.15 vs. 35.63 on the filtered subset", TARGET),
            ),
            (
                ("attention", "Decoder  ·  économique", economic, "Build a fresh context for each target step",
                 "The source annotations stay available while the alignment changes.", CONTEXT),
            ),
        )

        header = heading(sections[0]["title"])
        legend = VGroup(label("● Source annotations", -4, 2.63, 22, SOURCE),
                        label("● Alignment / context", 0, 2.63, 22, CONTEXT),
                        label("● Target decoder", 4, 2.63, 22, TARGET))
        flow = diagram(*events[0][0][:3])
        detail = note(*events[0][0][3:])
        self.add(header, legend, Line((-6.55, 2.25, 0), (6.55, 2.25, 0), color="#394759"), flow, detail)
        frame_total = 0
        elapsed = 0
        for index, (section, steps) in enumerate(zip(sections, events, strict=True)):
            for step, (duration, event) in enumerate(zip(section["lines"], steps, strict=True)):
                elapsed += duration
                next_frame = round(elapsed * 30)
                frames = next_frame - frame_total
                frame_total = next_frame
                if index or step:
                    animations = [Transform(flow, diagram(*event[:3])), Transform(detail, note(*event[3:]))]
                    if index and step == 0:
                        animations.append(Transform(header, heading(section["title"])))
                    self.play(*animations, run_time=18 / 30)
                    frames -= 18
                if (index, step) == (2, 2):
                    first = round(frames * .44)
                    self.wait(first / 30)
                    self.play(
                        Transform(flow, diagram("attention", "Decoder  ·  économique", economic)),
                        Transform(detail, note("économique draws most on Economic",
                                               "The translation loss trains the alignment network jointly.", TARGET)),
                        run_time=18 / 30,
                    )
                    frames -= first + 18
                self.wait(frames / 30)
