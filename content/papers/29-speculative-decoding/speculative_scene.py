"""Render with Manim CE. Point SPECULATIVE_TIMING at synthesize.py's timing.json."""

import json
import os
from pathlib import Path

from manim import (
    DOWN, LEFT, RIGHT, UP, UL, UR, Arrow, FadeIn, FadeOut, Line, RoundedRectangle,
    Scene, Text as ManimText, VGroup, BLACK, WHITE,
)


DRAFT = "#62D7F3"
TARGET = "#BCA4FF"
OUTPUT = "#A9E77A"
MUTED = "#A6B3C6"
GRID = "#263449"
REJECTED = "#FF9696"


def Text(value, **kwargs):
    return ManimText(value, font="DejaVu Sans", **kwargs)


def sidebar(mobject, y):
    if mobject.width > 3.0:
        mobject.scale_to_fit_width(3.0)
    return mobject.move_to([5.31, y, 0])


def label(value, x, y, size=28, color=WHITE):
    return Text(value, font_size=size, color=color).move_to([x, y, 0])


def tile(value, x, y, color, width=1.32):
    outline = RoundedRectangle(
        width=width, height=.56, corner_radius=.09, color=color,
        stroke_width=2, fill_color=color, fill_opacity=.12,
    )
    return VGroup(outline, Text(value, font_size=26, color=color)).move_to([x, y, 0])


class SpeculativeDecoding(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        sections = json.loads(Path(os.environ["SPECULATIVE_TIMING"]).read_text())
        title = Text(sections[0]["title"], font_size=39, weight="BOLD").to_corner(UL, buff=.55)
        legend = VGroup(*[
            Text(value, color=color, font_size=24)
            for value, color in [("■ Draft", DRAFT), ("■ Target", TARGET), ("■ Emitted", OUTPUT)]
        ]).arrange(RIGHT, buff=.32).to_corner(UR, buff=.55).shift(DOWN * .72)
        rows = VGroup(
            label("PROPOSALS", -5.5, .9, 20, MUTED),
            label("TARGET SCORES", -5.5, -.05, 20, MUTED),
            label("EMITTED", -5.5, -1, 20, MUTED),
            *[Line([-4.55, y, 0], [3.2, y, 0], color=GRID) for y in [.45, -.52, -1.46]],
        )
        prefix = tile("The sky", -3.65, .9, MUTED, 1.48)
        xs = [-1.9, -.3, 1.3, 2.9]
        draft = [tile(word, x, .9, DRAFT) for x, word in zip(xs, ["is", "very", "blue"])]
        target = [tile(f"P{i + 1}", x, -.05, TARGET) for i, x in enumerate(xs)]
        lines = [Arrow([x, .60, 0], [x, .29, 0], buff=0, color=TARGET, stroke_width=2) for x in xs[:3]]
        sequential = [tile(word, x, -.05, TARGET) for x, word in zip(xs, ["next", "next", "next"])]
        output = [tile("is", xs[0], -1, OUTPUT), tile("blue", xs[1], -1, OUTPUT)]
        all_pass = [tile(word, x, -1, OUTPUT) for x, word in zip(xs[1:], ["very", "blue", "."])]
        rejected = tile("very ×", xs[1], .9, REJECTED)
        discarded = tile("blue ×", xs[2], .9, REJECTED)
        toy = label("Toy continuation", -3.69, 1.55, 21, MUTED)
        data = VGroup(*[
            Text(value, font_size=size, color=color)
            for value, size, color in [
                ("T5-XXL 11B · T5-small 77M", 24, WHITE),
                ("Single TPU v4 · Batch size 1", 20, MUTED),
                ("Speedup vs. standard T5X", 20, MUTED),
                ("Translation      2.6×  /  3.4×", 23, OUTPUT),
                ("Summarization  2.3×  /  3.1×", 23, OUTPUT),
                ("Temperature 1  /  greedy", 20, MUTED),
            ]
        ]).arrange(DOWN, aligned_edge=LEFT, buff=.19)
        sidebar(data, -.32)
        annotation = sidebar(Text("One target call per token", font_size=22, color=TARGET), .26)
        notes = {
            (0, 2): ("Same output probabilities?", 22, WHITE),
            (1, 1): ("γ = 3 guesses", 25, DRAFT),
            (1, 2): ("Q = draft\nP = target", 24, WHITE),
            (2, 1): ("γ + 1 distributions", 23, TARGET),
            (2, 2): ("Score together\nDecide left to right", 22, WHITE),
            (3, 0): ("Accept with probability\nmin(1, P/Q)", 22, WHITE),
            (3, 2): ("Suffix loses its prefix", 21, REJECTED),
            (3, 3): ("Correction distribution\nnorm(max(0, P − Q))", 22, OUTPUT),
            (3, 4): ("Overlap + missing mass\n= target distribution", 21, OUTPUT),
            (3, 5): ("If all pass\nBonus from P₄", 23, OUTPUT),
            (4, 0): ("One to γ + 1 tokens\nper verification round", 21, OUTPUT),
            (5, 0): ("Fewer serial target calls\nSame output distribution", 21, OUTPUT),
        }
        events = {
            (0, 0): [FadeIn(rows), FadeIn(legend), FadeIn(sequential[0]), FadeIn(annotation)],
            (0, 1): [FadeIn(sequential[1], shift=RIGHT * .12), FadeIn(sequential[2], shift=RIGHT * .12)],
            (1, 0): [FadeOut(VGroup(*sequential)), FadeIn(prefix), FadeIn(toy)],
            (2, 0): [FadeIn(VGroup(*target, *lines))],
            (3, 1): [FadeIn(output[0]), FadeOut(draft[1]), FadeIn(rejected)],
            (3, 2): [FadeOut(draft[2]), FadeIn(discarded)],
            (3, 3): [FadeIn(output[1], shift=DOWN * .18)],
            (3, 5): [
                FadeOut(rejected), FadeOut(discarded), FadeOut(output[1]),
                FadeIn(draft[1]), FadeIn(draft[2]), FadeIn(VGroup(*all_pass)),
                target[-1].animate.scale(1.12),
            ],
            (4, 1): [FadeIn(data)],
            (5, 0): [FadeOut(data)],
        }
        self.add(title)
        elapsed = 0
        previous_frame = 0
        for section_index, section in enumerate(sections):
            for line_index, duration in enumerate(section["lines"]):
                key = section_index, line_index
                elapsed += duration
                next_frame = round(elapsed * self.camera.frame_rate)
                span = (next_frame - previous_frame) / self.camera.frame_rate
                previous_frame = next_frame
                animations = list(events.get(key, ()))
                if section_index and line_index == 0:
                    heading = Text(section["title"], font_size=39, weight="BOLD").to_corner(UL, buff=.55)
                    animations += [FadeOut(title), FadeIn(heading)]
                    title = heading
                if key == (1, 1):
                    self.play(*[FadeIn(guess) for guess in draft[:1]], run_time=.5)
                    self.wait(span * .25 - .5)
                    self.play(FadeIn(draft[1]), run_time=.5)
                    self.wait(span * .25 - .5)
                    animations.append(FadeIn(draft[2]))
                    span *= .5
                if key in notes or key == (4, 1):
                    animations.append(FadeOut(annotation))
                    if key in notes:
                        value, size, color = notes[key]
                        annotation = Text(value, font_size=size, color=color, line_spacing=1.15)
                        sidebar(annotation, -.09)
                        animations.append(FadeIn(annotation))
                    else:
                        annotation = VGroup()
                if animations:
                    self.play(*animations, run_time=.5)
                    span -= .5
                self.wait(span, frozen_frame=True)
