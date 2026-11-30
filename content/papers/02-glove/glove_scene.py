"""Render with GLOVE_TIMING=/path/to/timing.json manim -qh --fps 30 glove_scene.py GloVe."""
import json
import math
import os
from pathlib import Path

from manim import BLACK, WHITE, RIGHT, UL, Dot, Line, Scene, Text, Transform, VGroup

ICE = "#62D7F3"
STEAM = "#FFBE8C"
RATIO = "#BDE992"
MUTED = "#A6B3C6"
GRID = "#344155"
WORDS = ("solid", "gas", "water", "fashion")
COLUMNS = (-3.35, -.7, 1.95, 4.6)
RATIOS = (8.9, .085, 1.36, .96)


def label(value, x=0, y=0, size=27, color=WHITE):
    return Text(value, font="DejaVu Sans", font_size=size, color=color).move_to((x, y, 0))


def heading(value):
    return Text(value, font="DejaVu Sans", font_size=39, weight="BOLD").to_corner(UL, buff=.55)


def row(name, values, y, color):
    return VGroup(
        label(name, -5.68, y, 25, color),
        *(label(value, x, y, 29, color) for value, x in zip(values, COLUMNS)),
    )


def matrix(ice, steam, comparison=()):
    return VGroup(
        row("Context", WORDS, 1.45, WHITE),
        Line((-6.45, 1.08, 0), (6.45, 1.08, 0), color=GRID),
        row("ice", ice, .63, ICE),
        row("steam", steam, -.08, STEAM),
        row("Ratio", comparison, -.91, RATIO) if comparison else VGroup(),
    )


def log_axis():
    def x(value):
        return 4.9 * math.log(value) / math.log(20)

    return VGroup(
        label("Natural log of the ice / steam ratio", 0, 1.43, 30),
        Line((-5.1, 0, 0), (5.1, 0, 0), color=GRID),
        Line((0, -.19, 0), (0, .19, 0), color=MUTED),
        label("0", 0, -.85, 22, MUTED),
        *(VGroup(
            Dot((x(value), 0, 0), color=color),
            label(word, x(value), y, 26, color),
        ) for word, value, y, color in zip(
            WORDS, RATIOS, (.49, .49, .49, -.45), (ICE, STEAM, RATIO, RATIO),
        )),
    )


class GloVe(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        sections = json.loads(Path(os.environ["GLOVE_TIMING"]).read_text())
        title = heading(sections[0]["title"])
        legend = VGroup(
            label("■ Ice context", size=21, color=ICE),
            label("■ Steam context", size=21, color=STEAM),
            label("■ Comparison", size=21, color=RATIO),
        ).arrange(RIGHT, buff=.55).move_to((0, 2.43, 0))
        rail = Line((-6.45, 2.07, 0), (6.45, 2.07, 0), color=GRID)
        diagram = matrix(("?", "?", "✓", "?"), ("?", "?", "✓", "?"))
        annotation = label("Which context words distinguish the two?", 0, -1.91, color=RATIO)
        self.add(title, legend, rail, diagram, annotation)

        counts = matrix(("9", "1", "30", "1"), ("1", "8", "24", "1"))
        ice = ("1.9 × 10⁻⁴", "6.6 × 10⁻⁵", "3.0 × 10⁻³", "1.7 × 10⁻⁵")
        steam = ("2.2 × 10⁻⁵", "7.8 × 10⁻⁴", "2.2 × 10⁻³", "1.8 × 10⁻⁵")
        equation = VGroup(
            label("Observed pair score", 0, 1.38, 27, MUTED),
            label("word · context + word bias + context bias", 0, .66, 35, RATIO),
            label("≈", 0, .02, 34),
            label("ln(co-occurrence count)", 0, -.62, 35),
        )
        metrics = VGroup(
            label("75.0% analogy accuracy", 0, 1.12, 54, RATIO),
            label("300 dimensions  /  42 billion tokens", 0, .17, 32),
            label("81.9% semantic  /  69.3% syntactic", 0, -.62, 27, MUTED),
        )
        events = {
            (0, 1): (matrix(("✓", "·", "✓", "?"), ("·", "✓", "✓", "?")), "Solid and gas distinguish the targets"),
            (1, 0): (counts, "Example counts · four context columns shown"),
            (1, 1): (None, "Real counts weight a neighbor by inverse distance"),
            (1, 2): (None, "Context probability = pair count ÷ target row total"),
            (2, 0): (matrix(ice, steam), "Table 1 · 6 billion tokens"),
            (2, 1): (matrix(ice, steam, ("8.9", "0.085", "1.36", "0.96")), "Ratio = P(context | ice) ÷ P(context | steam)"),
            (2, 2): (None, "Water and fashion both have ratios near 1"),
            (3, 0): (log_axis(), "ln(a ÷ b) = ln(a) − ln(b)"),
            (3, 1): (None, "Compare the target-vector offset with the context vector"),
            (3, 2): (equation, "Equation 8 · weighted squared error"),
            (3, 3): (None, "Weight caps at 1 · train on observed pairs"),
            (4, 0): (VGroup(label("b − a + c", 0, .85, 60, RATIO),
                            label("Apply the offset, then rank by cosine similarity", 0, -.15, 29)),
                      "Analogy task · a is to b as c is to ?"),
            (4, 1): (metrics, "Table 2 · reported test accuracy"),
            (5, 0): (log_axis(), "Local windows → global counts → vector differences"),
        }

        fps = self.camera.frame_rate
        transition = round(.55 * fps)
        elapsed = frames = 0
        for section_index, section in enumerate(sections):
            for line_index, seconds in enumerate(section["lines"]):
                elapsed += seconds
                end_frame = round(elapsed * fps)
                animations = []
                event = events.get((section_index, line_index))
                if event:
                    next_diagram, note = event
                    if next_diagram is not None:
                        animations.append(Transform(diagram, next_diagram))
                    animations.append(Transform(annotation, label(note, 0, -1.91, color=RATIO)))
                if section_index and line_index == 0:
                    animations.append(Transform(title, heading(section["title"])))
                if animations:
                    self.play(*animations, run_time=transition / fps)
                    frames += transition
                self.wait((end_frame - frames) / fps, frozen_frame=True)
                frames = end_frame
