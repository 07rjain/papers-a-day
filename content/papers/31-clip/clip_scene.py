"""Render with Manim CE using CLIP_TIMING from synthesize.py."""
import json
import os
from pathlib import Path

from manim import (
    Arrow, BLACK, DOWN, FadeIn, FadeOut, LEFT, RIGHT, RoundedRectangle,
    Scene, Square, SurroundingRectangle, Text, UL, UP, VGroup,
)

IMAGE = "#6edcff"
TEXT = "#c5a5ff"
MATCH = "#a9e77a"
GRAY = "#aebacb"


def label(value, size=28, color="#ffffff"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def panel(value, color, width=2.8):
    frame = RoundedRectangle(width=width, height=0.85, corner_radius=0.13,
                             color=color, fill_color=color, fill_opacity=0.12)
    return VGroup(frame, label(value, 24, color).move_to(frame))


def arrow(source, target):
    return Arrow(source.get_right(), target.get_left(), buff=0.10, color=GRAY, stroke_width=2)


class CLIP(Scene):
    def construct(self):
        sections = json.loads(Path(os.environ["CLIP_TIMING"]).read_text())
        self.camera.background_color = BLACK
        image = panel("Image encoder", IMAGE).move_to(LEFT * 4.9 + UP * 0.9)
        text = panel("Text encoder", TEXT).move_to(LEFT * 4.9 + DOWN * 0.4)
        shared = panel("Shared space", MATCH).move_to(LEFT * 0.9 + UP * 0.25)
        grid = VGroup(*(Square(0.55, color=GRAY, stroke_width=1.5) for _ in range(9)))
        grid.arrange_in_grid(rows=3, cols=3, buff=0.07).move_to(RIGHT * 3.6 + UP * 0.25)
        matrix_label = label("Toy similarity matrix", 23).next_to(grid, UP, buff=0.32)
        legend = VGroup(label("■  Images", 21, IMAGE), label("■  Text", 21, TEXT),
                        label("■  Matching", 21, MATCH)).arrange(RIGHT, buff=0.7).to_edge(UP, buff=1.28)
        self.add(image, text, shared, grid, matrix_label, legend,
                 arrow(image, shared), arrow(text, shared), arrow(shared, grid))
        notes = [
            ["A dog photo  ↔  a caption about a walk", "Two encoders, one space for comparison"],
            ["400 million image–text pairs  ·  §2.2", "Toy batch: rows are images, columns are captions"],
            ["Rows: image → text    ·    Columns: text → image",
             "Sᵢⱼ = cosine(imageᵢ, textⱼ) / τ    ·    τ is learned\nLoss = (row cross-entropy + column cross-entropy) / 2",
             "4× learning efficiency vs. predicting a bag of words  ·  Figure 2"],
            ["Example prompt: a photo of a boxer, a type of pet",
             "Pick the class with the highest cosine similarity",
             "ImageNet: +1.3 points with a template, +3.5 more with 80 prompts  ·  §3.1.4"],
            ["ImageNet: 76.2% top-1  ·  matches the original ResNet-50  ·  §3.1.3",
             "ImageNet Sketch: 60.2% CLIP vs. 25.2% ResNet-101  ·  Figure 13"],
            ["A written description can become a class."],
        ]
        focus = [[image, shared], [VGroup(image, text), grid], [grid, grid, shared],
                 [text, grid, text], [grid, grid], [shared]]

        heading = detail = highlight = None
        elapsed = 0
        for group, section in enumerate(sections):
            for index, duration in enumerate(section["lines"]):
                animations = []
                if index == 0:
                    if heading is not None:
                        animations.append(FadeOut(heading))
                    heading = label(section["title"], 39).to_corner(UL, buff=0.52)
                    animations.append(FadeIn(heading))
                if detail is not None:
                    animations.extend([FadeOut(detail), FadeOut(highlight)])
                detail = label(notes[group][index], 25).move_to(DOWN * 1.65)
                highlight = SurroundingRectangle(focus[group][index], color=MATCH,
                                                 buff=0.13, stroke_width=2, corner_radius=0.13)
                animations.extend([FadeIn(detail), FadeIn(highlight)])
                if group == 2 and index == 0:
                    animations.extend(grid[i].animate.set_fill(MATCH, opacity=0.68) for i in (0, 4, 8))
                if group == 3 and index == 1:
                    animations.extend(cell.animate.set_fill(MATCH, opacity=opacity)
                                      for cell, opacity in zip(grid, (0.25, 0.86, 0.38, 0, 0, 0, 0, 0, 0)))
                    animations.append(FadeIn(label("Class prompts", 20, TEXT).next_to(grid, DOWN, buff=0.24)))
                self.play(*animations, run_time=0.5)
                elapsed += duration
                self.wait(elapsed - self.time, frozen_frame=True)
