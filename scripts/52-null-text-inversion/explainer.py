"""A continuous schematic of the inversion, reconstruction and editing passes."""
import json
import os

from manim import (
    BLACK, DOWN, LEFT, RIGHT, UP, Arrow, Create, Dot, FadeIn, FadeOut,
    Line, Scene, Text, VGroup, Write,
)
import numpy as np


PIVOT = "#61e8cd"
DRIFT = "#ffb779"
TUNED = "#bdabff"
MUTED = "#b0b8c5"


def label(value, size, color="#ffffff"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def route(points, color):
    return VGroup(
        *(Line(a, b, color=color, stroke_width=5) for a, b in zip(points, points[1:])),
        *(Dot(point, radius=0.075, color=color) for point in points),
    )


class NullTextInversion(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        durations = json.loads(os.environ["EDIT_DURATIONS"])
        pivots = [np.array([x, y + 0.4, 0]) for x, y in
                  [(-4.9, -0.5), (-3, -0.08), (-1, 0.06), (1, 0.25), (3, 0.14), (4.9, 0.65)]]
        drift = [p + UP * delta for p, delta in zip(pivots, [1.32, 1.26, 0.86, 0.63, 0.28, 0])]
        fitted = [p + DOWN * delta for p, delta in zip(pivots, [0.19, 0.17, 0.22, 0.16, 0.18, 0])]
        pivot_path = route(pivots, PIVOT)
        drift_path = route(drift, DRIFT)
        fitted_path = route(fitted, TUNED)
        axes = VGroup(
            label("Encoded photo", 27).move_to([-4.9, -1.1, 0]),
            label("Starting noise", 27).move_to([4.9, -1.1, 0]),
            label("Schematic latent trajectory", 20, MUTED).move_to([0, -1.1, 0]),
            Line([-5.8, -0.72, 0], [5.8, -0.72, 0], color="#343942"),
        )
        legend = VGroup(label("●  DDIM pivots", 23, PIVOT), label("●  Guided drift", 23, DRIFT),
                        label("●  Tuned reconstruction", 23, TUNED)).arrange(RIGHT, buff=0.55)
        legend.move_to([0, 2.45, 0])
        titles = [
            "How do you edit a real photo with diffusion?", "Setup · Run generation backward",
            "1 · Save the pivots", "1 · Strong guidance drifts",
            "2 · Fit the empty prompt", "2 · Carry the fitted state forward",
            "2 · Reconstruction in the paper", "3 · Reuse the inversion to edit",
            "3 · Choose a caption that names the edit", "Lesson · Recover first, then edit",
        ]
        notes = [
            "Null-text inversion  /  Mokady et al.  /  CVPR 2023",
            "Photo → encoded latent → estimated noise",
            "Inversion  ·  guidance w = 1",
            "Guided prediction (Eq. 1)  ·  ε(uncond) + w[ε(cond) − ε(uncond)]   with   w = 7.5",
            "Step loss (Eq. 3)  ·  squared distance to the next pivot",
            "Save one unconditional embedding per denoising step",
            "100 COCO pairs  ·  250 updates ≈ 1 minute on an A100",
            "Same starting noise  ·  fitted embeddings  ·  edited caption",
            "Table 1  ·  65.1% preference among four methods",
            "Fit the empty prompt to recover the photo. Change the caption to edit it.",
        ]
        extra = {
            0: FadeIn(axes, Dot(pivots[0], radius=0.075, color=PIVOT),
                      Dot(pivots[-1], radius=0.075, color=PIVOT)),
            1: Create(Arrow(pivots[0], pivots[1], color=PIVOT, buff=0.13)),
            2: Create(pivot_path),
            3: Create(drift_path),
            4: Create(Arrow(drift[4], fitted[4], color=TUNED, buff=0.08)),
            5: Create(fitted_path),
            7: Write(label("↶  Reuse starting noise", 24, TUNED).move_to([4.5, 1.92, 0])),
            8: Write(label("“shirt with a drawing” → “shirt with a flower”", 25, TUNED).move_to([0, -1.60, 0])),
        }
        header = note = None
        self.add(legend)
        for index, (duration, title, caption) in enumerate(zip(durations, titles, notes, strict=True)):
            next_header = label(title, 35).to_corner(UP + LEFT, buff=0.47)
            next_note = label(caption, 24, MUTED).move_to([0, -2.14, 0])
            animations = [FadeIn(next_header), FadeIn(next_note)]
            if header is not None:
                animations.extend([FadeOut(header), FadeOut(note)])
            if index in extra:
                animations.append(extra[index])
            self.play(*animations, run_time=1)
            self.wait(duration - 1)
            header, note = next_header, next_note
