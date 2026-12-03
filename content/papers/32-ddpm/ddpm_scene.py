"""Render with Manim CE. Set DDPM_TIMING to synthesize.py's timing.json."""
import json
import os
from pathlib import Path

import numpy as np
from manim import (
    BLACK, DOWN, LEFT, RIGHT, UP, Arrow, Dot, FadeIn, FadeOut, Rectangle,
    ReplacementTransform, Scene, Text, VGroup, config,
)

CYAN = "#75dcff"
GOLD = "#ffca72"
GREEN = "#9ce88e"
MUTED = "#b9c5d5"


def label(value, size=32, color="#ffffff"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def cloud(position, amount, color):
    rng = np.random.default_rng(32)
    angles = np.linspace(0, 2 * np.pi, 54, endpoint=False)
    clean = np.column_stack((0.71 * np.cos(angles), 0.53 * np.sin(angles)))
    noise = np.clip(rng.normal(0, 0.42, clean.shape), -0.83, 0.83)
    points = np.sqrt(1 - amount) * clean + np.sqrt(amount) * noise
    return VGroup(*(Dot(position + x * RIGHT + y * UP, radius=0.032, color=color)
                    for x, y in points))


class DDPM(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        sections = json.loads(Path(os.environ["DDPM_TIMING"]).read_text())
        centers = [x * RIGHT + 0.17 * UP for x in (-5.25, -1.75, 1.75, 5.25)]
        cards = VGroup()
        for center, title, name, amount, color in zip(
            centers, ("x₀", "x₁₀₀", "xₜ", "xₜ₌₁₀₀₀"),
            ("Clean data", "Slight noise", "Intermediate", "Near Gaussian"),
            (0., 0.103, 0.55, 1.), (CYAN, CYAN, GOLD, GOLD),
        ):
            frame = Rectangle(width=2.28, height=2.02, color="#303946").move_to(center)
            cards.add(VGroup(frame, cloud(center, amount, color),
                             label(title, 28).next_to(frame, UP, buff=0.13),
                             label(name, 19, MUTED).next_to(frame, DOWN, buff=0.14)))

        def arrows(reverse=False):
            direction = -1 if reverse else 1
            color = GREEN if reverse else GOLD
            group = VGroup()
            for left, right in zip(centers, centers[1:]):
                start, end = (right, left) if reverse else (left, right)
                group.add(Arrow(start + direction * 1.16 * RIGHT, end - direction * 1.16 * RIGHT,
                                buff=0, color=color, stroke_width=4))
            return group.shift((DOWN if reverse else UP) * 0.21)

        forward, reverse = arrows(), arrows(True)
        legend = VGroup(label("●  Data signal", 22, CYAN), label("→  Fixed forward noise", 22, GOLD),
                        label("←  Learned reverse", 22, GREEN)).arrange(RIGHT, buff=0.48)
        legend.to_corner(UP + LEFT, buff=0.55).shift(DOWN * 0.77)
        demo = label("Toy point cloud", 18, MUTED).to_corner(UP + RIGHT, buff=0.55).shift(DOWN * 0.77)
        self.add(cards, legend, demo)
        notes = [
            ["Start at xₜ₌₁₀₀₀ with fresh noise", "Learn from noisy versions of real data"],
            ["Forward step · shrink signal, add Gaussian noise",
             "T = 1000     β₁ = 0.0001     βₜ₌₁₀₀₀ = 0.02", "Final state ≈ standard Gaussian"],
            ["ᾱₜ = α₁ × … × αₜ     αₜ = 1 − βₜ",
             "Forward shortcut · xₜ = √(ᾱₜ) x₀ + √(1 − ᾱₜ) ε",
             "Choose t and draw ε directly"],
            ["U-Net input · noisy image xₜ and step t",
             "Training loss · squared error between ε and εθ(xₜ, t)",
             "Sampling · repeat a learned reverse step from right to left"],
            ["CIFAR-10 · FID 3.17     Inception Score 9.46",
             "Progressive coding · early bits bring the largest visible gains"],
            ["Learn small corrections. Compose them to generate."],
        ]
        fps = config.frame_rate
        elapsed = 0
        frame = 0
        previous = None
        heading = None
        for index, (section, messages) in enumerate(zip(sections, notes, strict=True)):
            title = label(section["title"], 38).to_corner(UP + LEFT, buff=0.55)
            for line, (duration, message) in enumerate(zip(section["lines"], messages, strict=True)):
                note = label(message, 31, GREEN if index >= 3 else CYAN).move_to(DOWN * 1.94)
                animations = [FadeIn(note)] if previous is None else [ReplacementTransform(previous, note)]
                if line == 0:
                    animations.append(FadeIn(title) if heading is None else ReplacementTransform(heading, title))
                    heading = title
                if (index, line) == (0, 1):
                    animations.append(FadeIn(forward))
                if (index, line) == (3, 0):
                    animations.append(FadeIn(reverse))
                if (index, line) == (4, 1):
                    animations.append(FadeOut(forward))
                self.play(*animations, run_time=12 / fps)
                elapsed += duration
                next_frame = round(elapsed * fps)
                self.wait((next_frame - frame - 12) / fps)
                previous = note
                frame = next_frame
