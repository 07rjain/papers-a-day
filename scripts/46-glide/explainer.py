"""GLIDE lecture scene. Cue lengths come from the synthesized narration."""
import json
import os
import random

from manim import (
    Arrow, Create, FadeIn, FadeOut, LEFT, Rectangle, RoundedRectangle,
    Scene, Square, Text, Transform, UP, VGroup, Write, config,
)

TEAL = "#65E5D4"
VIOLET = "#BCABFF"
AMBER = "#FFD17B"
MUTED = "#ACB7CB"

CUES = [
    ("Can noise become a picture you can edit?", "A caption steers the same denoiser during generation and editing.", 0),
    ("Setup · From caption to pixels", "Caption  /  a red sailboat on a lake", 0.18),
    ("Setup · From caption to pixels", "Reverse step   p(xₜ₋₁ | xₜ, caption)", 0.58),
    ("Setup · From caption to pixels", "3.5B base · 64 × 64             1.5B upsampler · 256 × 256", 1),
    ("1 · Two ways to steer denoising", "CLIP guidance   /   follow the gradient of image–caption similarity", 0.62),
    ("1 · Two ways to steer denoising", "Same denoiser   →   εcaption and εempty", 0.76),
    ("1 · Two ways to steer denoising", "Guided noise estimate   ε̂ = εempty + s × (εcaption − εempty)", 0.92),
    ("1 · Two ways to steer denoising", "Human Elo (realism / match)   CFG 82.7 / 110.9   ·   CLIP −73.2 / 29.3", 1),
    ("2 · A mask turns generation into editing", "Fine-tune with the visible pixels and a mask as extra inputs.", 1),
    ("2 · A mask turns generation into editing", "Edit prompt   /   a yellow sail", 1),
    ("3 · How GLIDE compared with DALL·E", "Human wins   87% realism   ·   69% caption match", 1),
    ("3 · How GLIDE compared with DALL·E", "Zero-shot COCO FID   GLIDE 12.24   ·   DALL·E ≈28 ↓", 1),
    ("4 · The public model used filtered data", "300M base model   ·   Bias and editing risks remain", 1),
    ("Lesson · Denoising can draw or edit", "The caption and visible pixels tell the model what belongs there.", 1),
]


def tile(x, clarity, sail=TEAL, masked=False):
    rng = random.Random(46)
    cells = VGroup()
    for row in range(10):
        for col in range(10):
            color = "#21385B" if row < 6 else "#1F6D7B"
            if 2 <= row <= 5 and 4 <= col <= 4 + (row - 2) // 2:
                color = sail
            if row == 6 and 2 <= col <= 7:
                color = "#A44839"
            if masked and 2 <= row <= 5 and 3 <= col <= 5:
                color = "#211C13"
            if rng.random() > clarity:
                color = rng.choice(["#717D9D", "#394153", "#303A65", "#A9AAC3", "#151F38"])
            cells.add(Square(side_length=0.246, stroke_width=0, fill_color=color, fill_opacity=1)
                      .move_to([x + (col - 4.5) * 0.245, 0.40 + (4.5 - row) * 0.245, 0]))
    return cells


def header(value):
    return Text(value, font_size=41).to_edge(UP, buff=0.42).to_edge(LEFT, buff=0.62)


def mask(x):
    return Rectangle(width=0.72, height=1.04, stroke_color=AMBER, stroke_width=3,
                     fill_color=AMBER, fill_opacity=0.14).move_to([x, 0.645, 0])


class Glide(Scene):
    def construct(self):
        config.background_color = "#000000"
        durations = json.loads(os.environ["GLIDE_DURATIONS"])
        title = header(CUES[0][0])
        legend = VGroup(*(Text(label, color=color, font_size=22) for label, color in [
            ("●  Noisy pixels", VIOLET), ("●  Caption / denoiser", TEAL), ("●  Edit region", AMBER),
        ])).arrange(buff=0.55).to_edge(LEFT, buff=0.64).shift(UP * 2.45)
        source = tile(-4.4, 0)
        output = tile(4.2, 0)
        panel = RoundedRectangle(width=2.65, height=1.65, corner_radius=0.22, color=TEAL,
                                 fill_color="#0F2529", fill_opacity=1).move_to([0, 0.4, 0])
        denoiser = Text("DENOISER", font_size=25, color=TEAL).move_to(panel)
        arrows = VGroup(Arrow([-3.05, 0.4, 0], [-1.4, 0.4, 0], buff=0, color=VIOLET),
                        Arrow([1.4, 0.4, 0], [2.85, 0.4, 0], buff=0, color=TEAL))
        labels = VGroup(Text("Noise", font_size=23, color=MUTED).move_to([-4.4, -1.14, 0]),
                        Text("Image estimate", font_size=23, color=MUTED).move_to([4.2, -1.14, 0]),
                        Text("Illustrative pixels", font_size=18, color=MUTED).move_to([0, -0.78, 0]))
        detail = Text(CUES[0][1], font_size=27).move_to([0, -1.98, 0])
        self.play(Write(title), FadeIn(legend), FadeIn(source), FadeIn(output), FadeIn(panel),
                  FadeIn(denoiser), FadeIn(labels), Create(arrows), FadeIn(detail), run_time=1)
        self.wait(durations[0] - 1)
        region = mask(-4.275)
        for index, (heading, line, clarity) in enumerate(CUES[1:], 1):
            animations = [
                Transform(title, header(heading)),
                Transform(detail, Text(line, font_size=29).move_to([0, -1.98, 0])),
                Transform(output, tile(4.2, clarity, AMBER if index >= 9 else "#EE736C")),
            ]
            if index == 8:
                animations.extend([
                    Transform(source, tile(-4.4, 1, masked=True)),
                    Transform(labels[0], Text("Visible pixels + mask", font_size=23, color=MUTED).move_to(labels[0])),
                    FadeIn(region),
                ])
            self.play(*animations, run_time=0.75)
            self.wait(durations[index] - 0.75)
