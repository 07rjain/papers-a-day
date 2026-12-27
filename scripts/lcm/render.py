"""Render the narration-timed latent trajectory in Manim Community."""
import json
import math
import os
import textwrap
from pathlib import Path

import numpy as np
from manim import (
    Arrow, Create, Dot, DOWN, FadeIn, FadeOut, LEFT, MoveAlongPath, Rectangle,
    RIGHT, Scene, Text, UP, VGroup, VMobject, config,
)

config.background_color = "#000000"
TEAL, AMBER, LILAC, GRAY = "#69e7c8", "#ffc381", "#c5afff", "#b8c5d5"


def label(value, size, color="#ffffff"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def point(s, bend=1.5, shift=0):
    return np.array([-5.25 + 9.4 * s, -0.3 + bend * math.sin(math.pi * s) + shift * s, 0])


def route(start=0, end=1, bend=1.5, color=TEAL, shift=0):
    return VMobject(color=color, stroke_width=3).set_points_smoothly([
        point(start + (end - start) * i / 48, bend, shift) for i in range(49)
    ])


def arrow(start, end, color):
    return Arrow(start, end, color=color, buff=0.1, stroke_width=3,
                 max_tip_length_to_length_ratio=0.22)


class LCM(Scene):
    def construct(self):
        story = Path(__file__).with_name("story.txt").read_text().strip().split("\n\n")
        work = Path(os.environ["LCM_WORK"])
        cues = json.loads((work / "cues.json").read_text())

        legend = VGroup(label("● Latent route", 19, TEAL), label("● Training pair", 19, AMBER),
                        label("● Guidance", 19, LILAC)).arrange(RIGHT, buff=0.48)
        legend.to_corner(UP + RIGHT, buff=0.45)
        curve = route()
        origin = Dot(point(1), radius=0.10, color=TEAL)
        noisy = Dot(point(0), radius=0.10, color=TEAL)
        ticks = VGroup(*(Dot(point(i / 12), radius=0.033, color=GRAY) for i in range(1, 12)))
        axis_labels = VGroup(
            label("Noise · t = T", 22, TEAL).next_to(noisy, DOWN, buff=0.32),
            label("Clean latent · t = 0", 22, TEAL).next_to(origin, DOWN, buff=0.32),
            label("Toy latent trajectory", 19, GRAY).move_to([0, 1.65, 0]),
        )
        caption_box = Rectangle(width=13, height=0.96, stroke_width=0, fill_color="#131a25",
                                fill_opacity=1).move_to(DOWN * 3.42)
        self.add(curve, ticks, origin, noisy, axis_labels, legend, caption_box)

        decoder = label("↓  Decode to pixels", 20, GRAY).move_to([4.15, -1.32, 0])
        jumps = VGroup(*(arrow(point(s), point(1), TEAL) for s in (0.25, 0.60)))
        guided = VGroup(route(bend=0.64, color=LILAC, shift=0.65),
                        Dot(point(1, shift=0.65), radius=0.09, color=LILAC))
        pair = VGroup(Dot(point(0.23), color=AMBER), Dot(point(0.60), color=AMBER),
                      route(0.23, 0.60, color=AMBER),
                      label("tₙ₊ₖ", 23, AMBER).next_to(point(0.23), UP, buff=0.15),
                      label("tₙ", 23, AMBER).next_to(point(0.60), UP, buff=0.08))
        refine = Dot(point(1), radius=0.11, color=LILAC)

        details = [
            [("Many small moves follow the curve. Can one prediction reach the end?", GRAY)],
            [("Latent = a compressed representation of an image", TEAL)],
            [("Endpoint agreement   f(z at t, w, prompt) ≈ f(z at s, w, prompt)", TEAL)],
            [("Guided noise   =   (1 + w) × prompted noise − w × unprompted noise", LILAC),
             ("The guided prediction changes the probability-flow ODE.", GRAY)],
            [("Training interval   tₙ₊ₖ → tₙ    •    k = 20 in the main experiments", AMBER)],
            [("Table 2 · 2 steps · 768 × 768 · LAION-Aesthetics-6.5+", GRAY),
             ("FID ↓    16.32 LCM    /    30.70 Guided-Distill", TEAL)],
            [("Learn the clean endpoint of a guided latent route.", TEAL)],
        ]
        animations = [
            lambda: [MoveAlongPath(Dot(point(0), color=TEAL), route(0, 0.82), remover=True)],
            lambda: [FadeIn(decoder)],
            lambda: [Create(jumps)],
            lambda: [FadeOut(jumps), Create(guided)],
            lambda: [FadeOut(guided), FadeIn(pair)],
            lambda: [FadeOut(pair), MoveAlongPath(refine, route(1, 0.58), remover=True),
                     Create(arrow(point(0.58), point(1), TEAL))],
            lambda: [FadeIn(jumps)],
        ]

        current = -1
        elapsed = 0
        heading = detail = caption = None
        fps = config.frame_rate
        for section, _, end, words in cues:
            if caption is not None:
                self.remove(caption)
            caption = label("\n".join(textwrap.wrap(words, 62)), 25).move_to(caption_box)
            self.add(caption)
            target = round(end * fps)
            frames = target - elapsed
            elapsed = target
            if section != current:
                if heading is not None:
                    self.remove(heading, detail)
                current = section
                heading = label(story[section].splitlines()[0], 38).to_corner(UP + LEFT, buff=0.45)
                heading.shift(DOWN * 0.52)
                detail = VGroup(*(label(line, 23, tint) for line, tint in details[section]))
                detail.arrange(DOWN, buff=0.19).move_to([0, -2.05, 0])
                self.add(heading)
                transition = min(frames, round(fps * 0.75))
                self.play(FadeIn(detail), *animations[section](), run_time=transition / fps)
                frames -= transition
            if frames:
                self.wait(frames / fps)
