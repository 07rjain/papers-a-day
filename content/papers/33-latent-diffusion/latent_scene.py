"""Render with Manim CE at 1080p. Set LDM_TIMING to synthesize.py's timing.json."""
import json
import os
from pathlib import Path

import numpy as np
from manim import (
    BLACK, DOWN, LEFT, RIGHT, UP, Arrow, FadeIn, FadeOut, RoundedRectangle,
    Scene, Square, Text, Transform, VGroup, config,
)

CYAN = "#75dcff"
GOLD = "#ffca72"
GREEN = "#9ce88e"
WHITE = "#f3f5fa"
MUTED = "#aab7ca"


def label(value, size=32, color=WHITE):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def card(title, color, x, width=1.96):
    frame = RoundedRectangle(width=width, height=2.1, corner_radius=0.16, color=color)
    frame.set_fill("#11151d", opacity=1).move_to([x, 0.6, 0])
    name = label(title, 20, color).next_to(frame.get_bottom(), UP, buff=0.16)
    return VGroup(frame, name)


def tiles(n, position, noise=0):
    rng = np.random.default_rng(33)
    cells = []
    step = 1.18 / n
    for row in range(n):
        for col in range(n):
            x, y = (col + 0.5) / n, (row + 0.5) / n
            mountain = y > 0.45 + 1.25 * abs(x - 0.48)
            sun = (x - 0.76) ** 2 + (y - 0.24) ** 2 < 0.024
            color = "#f5c46e" if sun else "#4aa196" if mountain else "#518bbf"
            if rng.random() < noise:
                color = ["#4c465e", "#8b83a6", "#e7d8f6", "#303048"][rng.integers(4)]
            cell = Square(side_length=step * 0.94, stroke_width=0, fill_opacity=1, fill_color=color)
            cell.move_to(position + np.array([(x - 0.5) * 1.18, (0.5 - y) * 1.18, 0]))
            cells.append(cell)
    return VGroup(*cells)


class LatentDiffusion(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        timing = json.loads(Path(os.environ["LDM_TIMING"]).read_text())
        sections = [
            ("Can diffusion skip the pixel grid?", "Move the repeated work to a smaller grid.",
             "Rombach et al. · CVPR 2022"),
            ("1 · Compress with an autoencoder", "256 × 256 pixels  →  32 × 32 latent sites at f = 8",
             "64× fewer spatial positions · channels can change"),
            ("2 · Denoise in latent space", "Conditional loss (Eq. 3)   𝔼 ‖ ε − εθ(zₜ, t, τθ(y)) ‖²",
             "Training target: sampled ε  ·  Generation begins from fresh noise"),
            ("3 · Let image features query text", "U-Net features query encoded text",
             "Each query receives a weighted mix of text values."),
            ("4 · Measure speed and quality", "Moderate compression balanced speed and quality.",
             "Figure 7 · f = 4 and f = 8 on CelebA-HQ and ImageNet"),
            ("Lesson", "Preserve the detail the decoder needs.",
             "Do the repeated work on the latent grid."),
        ]

        cards = VGroup(*(card(title, color, x, width) for title, color, x, width in [
            ("Training pixels", CYAN, -5.7, 2.15), ("Encoder", CYAN, -3.58, 1.58),
            ("Latent grid", CYAN, -1.53, 1.9), ("Denoising U-Net", GOLD, 0.95, 2.48),
            ("Decoder", CYAN, 3.38, 1.56), ("Output pixels", CYAN, 5.57, 2.18),
        ]))
        arrows = VGroup(*(Arrow(a[0].get_right(), b[0].get_left(), buff=0.035,
                                stroke_width=2.5, max_tip_length_to_length_ratio=0.34)
                          for a, b in zip(cards[:-1], cards[1:])))
        prompt = label("Text tokens → text encoder", 24, GREEN).move_to([0.95, 2.25, 0])
        feed = Arrow(prompt.get_bottom(), cards[3][0].get_top(),
                     buff=0.07, color=GREEN, stroke_width=3)
        diagram = VGroup(cards, arrows, prompt, feed)
        def position(i):
            return cards[i][0].get_center() + 0.18 * UP

        latent = tiles(7, position(2))
        output = tiles(9, position(5))
        diagram.add(tiles(9, position(0)), latent, output)
        for i, symbol in [(1, "E"), (4, "D")]:
            diagram.add(label(symbol, 45, CYAN).move_to(position(i)))
        loop = label("Input zₜ\nPredict ε\nUpdate zₜ₋₁", 24, GOLD).move_to(position(3))
        diagram.add(loop)
        legend = VGroup(label("■  Autoencoder", 23, CYAN), label("■  Diffusion", 23, GOLD),
                        label("■  Conditioning", 23, GREEN)).arrange(RIGHT, buff=0.48)
        legend.to_corner(UP + RIGHT, buff=0.48).shift(0.57 * DOWN)
        heading, details = None, None
        elapsed = 0

        for index, ((title, primary, secondary), duration) in enumerate(zip(sections, timing)):
            new_heading = label(title, 40).to_corner(UP + LEFT, buff=0.48)
            new_details = VGroup(label(primary, 35), label(secondary, 26, MUTED))
            new_details.arrange(DOWN, buff=0.17).move_to([0, -1.55, 0])
            focus = [range(6), [0, 1, 2, 4], [2, 3, 5], [3], [2, 3], range(6)][index]
            if heading is None:
                self.play(FadeIn(diagram), FadeIn(legend), FadeIn(new_heading),
                          FadeIn(new_details), run_time=0.8)
            else:
                changes = [FadeOut(heading), FadeIn(new_heading),
                           FadeOut(details), FadeIn(new_details)]
                changes += [item[0].animate.set_stroke(opacity=1 if i in focus else 0.29)
                            for i, item in enumerate(cards)]
                if index == 1:
                    changes.append(Transform(latent, tiles(4, position(2))))
                if index == 2:
                    changes.extend([Transform(latent, tiles(4, position(2), noise=1)),
                                    output.animate.set_opacity(0)])
                if index == 3:
                    changes.append(Transform(prompt, label("“blue sky” → text encoder", 24, GREEN)
                                             .move_to(prompt)))
                    changes.append(Transform(loop, label("Cross-attention\nQ from image\nK, V from text", 23, GREEN)
                                             .move_to(loop)))
                self.play(*changes, run_time=0.8)
            heading, details = new_heading, new_details
            elapsed += duration
            end = round(elapsed * config.frame_rate) / config.frame_rate
            if index == 2:
                self.wait(0.49 * duration)
                self.play(Transform(latent, tiles(4, position(2), noise=0.40)),
                          run_time=0.9)
                self.wait(0.26 * duration)
                self.play(Transform(latent, tiles(4, position(2))), run_time=0.9)
                self.play(output.animate.set_opacity(1), run_time=0.45)
            if index == 4:
                self.wait(0.39 * duration)
                self.play(Transform(new_details, VGroup(
                    label("MS-COCO FID   23.31 unguided  →  12.63 guided", 35),
                    label("Table 2 · 256 × 256 · 250 DDIM steps · lower FID is better", 26, MUTED),
                ).arrange(DOWN, buff=0.17).move_to(new_details)), run_time=0.7)
            self.wait(end - self.renderer.time)
