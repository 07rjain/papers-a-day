"""Render with Manim CE, using CFG_TIMING for Piper's section durations."""
import json
import os
from pathlib import Path

from manim import (
    Arrow, BLACK, Dot, DOWN, FadeIn, FadeOut, LEFT, Line, ORIGIN,
    RIGHT, RoundedRectangle, Scene, Text, Transform, UP, VGroup, WHITE,
)

BLUE = "#73D8FF"
PURPLE = "#C4A0FF"
GOLD = "#FFD178"
MUTED = "#A6B2C7"


def label(value, size=27, color=WHITE):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def at(value, x, y, size=27, color=WHITE):
    return label(value, size, color).move_to([x, y, 0], aligned_edge=LEFT)


class GuidanceExplainer(Scene):
    def construct(self):
        timing = json.loads(Path(os.environ["CFG_TIMING"]).read_text())
        self.camera.background_color = BLACK
        origin = LEFT * 4.65 + DOWN * 0.65
        unconditional = RIGHT * 1.65 + UP * 0.17
        conditional = RIGHT * 2.0 + UP * 0.65
        delta = conditional - unconditional

        def arrow(vector, color):
            return Arrow(origin, origin + vector, buff=0, color=color, stroke_width=5)

        def header(value):
            return at(value, -6.5, 3.25, 40)

        def panel(*lines):
            return VGroup(*(label(line, size, color) for line, size, color in lines)).arrange(
                DOWN, aligned_edge=LEFT, buff=0.25
            ).move_to([0.3, 0.37, 0], aligned_edge=LEFT)

        frame = RoundedRectangle(width=5.8, height=3.65, corner_radius=0.2,
                                 stroke_width=1.5, color="#414956").move_to([-3.6, 0.05, 0])
        axes = VGroup(Line(origin - RIGHT * 0.6, origin + RIGHT * 3.75, color="#414956"),
                      Line(origin - UP * 0.65, origin + UP * 1.9, color="#414956"))
        title = header("How can diffusion follow a label more strongly?")
        legend = VGroup(label("■  Unconditional", 21, BLUE), label("■  Conditional", 21, PURPLE),
                        label("■  Guided", 21, GOLD)).arrange(RIGHT, buff=0.65).move_to(ORIGIN + DOWN * 2.27)
        self.add(title, frame, axes, Dot(origin, radius=0.055), legend,
                 at("One noisy image · toy vectors", -6.15, 1.49, 22, MUTED),
                 at("Ho & Salimans · 2022", -6.5, 2.55, 22, MUTED))
        cond_arrow = arrow(conditional, PURPLE)
        info = panel(("Requested class", 23, MUTED), ("Malamute", 34, PURPLE),
                     ("Can the denoiser supply an extra push?", 21, WHITE))
        self.add(cond_arrow, info)
        self.wait(timing[0])

        def switch(heading, new_info, *animations):
            self.play(Transform(title, header(heading)), FadeOut(info), FadeIn(new_info),
                      *animations, run_time=0.75)
            self.remove(info)
            return new_info

        uncond_arrow = arrow(unconditional, BLUE)
        info = switch("Setup · Predict noise at one step", panel(
            ("Same noisy input and noise level", 27, WHITE),
            ("ε(z, c)   with class label", 25, PURPLE),
            ("ε(z, ∅)   with null token", 25, BLUE),
        ), FadeIn(uncond_arrow))
        self.wait(timing[1] - 0.75)

        info = switch("1 · Train both branches in one network", panel(
            ("Randomly replace the label with ∅", 26, WHITE),
            ("Keep the image and the noise target", 22, MUTED),
            ("64 × 64 ImageNet · Table 1", 22, WHITE),
            ("p(uncond) = 10%, 20%, or 50%", 26, BLUE),
            ("10% and 20% gave similar trade-offs", 22, WHITE),
        ))
        self.wait(timing[2] - 0.75)

        guided_arrow = arrow(conditional, GOLD)
        extension = Arrow(origin + unconditional, origin + conditional, buff=0,
                          color=GOLD, stroke_width=3)
        info = switch("2 · Amplify the difference at sampling time", panel(
            ("ε̃ = (1 + w) ε(z, c) − w ε(z, ∅)", 29, GOLD),
            ("= ε(z, c) + w [ε(z, c) − ε(z, ∅)]", 24, GOLD),
            ("w = 0 gives the conditional prediction", 21, WHITE),
            ("Two predictions per guided step", 22, MUTED),
        ), FadeIn(extension))
        self.wait(timing[3] * 0.47 - 0.75)
        self.add(guided_arrow)
        self.play(Transform(guided_arrow, arrow(conditional + 1.5 * delta, GOLD)), run_time=2)
        self.wait(timing[3] * 0.53 - 2)

        info = switch("3 · Strong guidance trades variety for fidelity", panel(
            ("64 × 64 · 10% label dropout · Table 1", 22, WHITE),
            ("w = 0.1 → 4      FID  1.55 → 26.22", 24, GOLD),
            ("IS  66.11 → 260.20", 24, GOLD),
        ))
        self.wait(timing[4] * 0.5 - 0.75)
        updated = panel(("128 × 128 · 256 sampling steps · Table 2", 22, WHITE),
                        ("w = 0.3 → 4      FID  2.43 → 21.53", 24, GOLD),
                        ("IS  158.47 → 421.03", 24, GOLD))
        self.play(FadeOut(info), FadeIn(updated),
                  Transform(guided_arrow, arrow(conditional + 2.45 * delta, GOLD)), run_time=0.8)
        info = updated
        self.wait(timing[4] * 0.5 - 0.8)

        switch("Lesson", panel(("Amplify what the condition changes.", 25, GOLD),
                               ("Tune the weight for fidelity and variety.", 22, WHITE)))
        self.wait(timing[5] - 0.75)
