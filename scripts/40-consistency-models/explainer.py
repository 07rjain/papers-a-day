"""A single evolving trajectory diagram, cued to the Piper narration."""
import json
import os

import numpy as np
from manim import (
    Arrow, Create, Dot, FadeIn, FadeOut, Indicate, Line, ParametricFunction,
    Scene, Text, UP, VGroup,
)

BLUE = "#5CA8FF"
GOLD = "#FFD275"
PINK = "#F78EB8"
GRAY = "#B5BDC9"


def label(value, x, y, size=27, color="#FFFFFF"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color).move_to(
        [x, y, 0], aligned_edge=np.array([-1, 0, 0])
    )


def point(t, track=0):
    return np.array([-6.15 + 8.15 * t,
                     0.1 + 1.07 * track + 0.55 * np.sin(np.pi * t) + 0.47 * (track + 0.5) * t * t, 0])


def jump(t):
    return Arrow(point(t), point(0), color=GOLD, buff=0.11, stroke_width=3,
                 max_tip_length_to_length_ratio=0.12)


class ConsistencyModels(Scene):
    def construct(self):
        self.camera.background_color = "#000000"
        durations = json.loads(os.environ["CONSISTENCY_DURATIONS"])
        curves = VGroup(*(ParametricFunction(lambda t, k=k: point(t, k), t_range=[0, 1],
                                              color=BLUE, stroke_width=3)
                          for k in (-1, 0, 1)))
        endpoints = VGroup(*(Dot(point(0, k), color=GOLD, radius=0.065) for k in (-1, 0, 1)))
        axis = VGroup(
            Arrow([2, -2, 0], [-6.15, -2, 0], buff=0, color=GRAY, stroke_width=2),
            label("Nearly clean · ε", -6.15, -2.35, 22, GRAY),
            label("Strong noise · T", 0.2, -2.35, 22, GRAY),
        )
        legend = VGroup(
            label("●  Probability flow", 2.8, 2.5, 24, BLUE),
            label("●  Endpoint prediction", 2.8, 2.06, 24, GOLD),
            label("●  Pair or noise update", 2.8, 1.62, 24, PINK),
            Line([2.8, 1.27, 0], [6.45, 1.27, 0], color="#343946", stroke_width=2),
        )
        headings = {
            0: "Can one call turn noise into an image?",
            1: "Setup · A path from noise to data",
            4: "1 · Points on one path agree",
            7: "2 · Two ways to learn agreement",
            14: "3 · One call, with optional refinement",
            19: "Lesson · Learn where the curve ends",
        }
        notes = {
            4: [("Self-consistency", GOLD), ("f(xₜ, t) = f(xₜ′, t′)", "#FFFFFF")],
            6: [("Boundary condition", GOLD), ("f(xε, ε) = xε", "#FFFFFF")],
            7: [("Consistency distillation", PINK), ("Score model + solver", "#FFFFFF")],
            9: [("Match the two predictions", PINK), ("Student ↔ EMA target", "#FFFFFF")],
            11: [("Consistency training", PINK), ("x + t′z  and  x + tz", "#FFFFFF"), ("Shared Gaussian noise z", GRAY)],
            13: [("Finer grid during training", PINK), ("Smaller gap between t and t′", "#FFFFFF")],
            14: [("Multistep sampling", PINK), ("Predict → re-noise → predict", "#FFFFFF")],
            16: [("Distillation · 1 → 2 calls", GOLD), ("CIFAR-10   3.55 → 2.93", "#FFFFFF"), ("FID ↓ · arXiv v2", GRAY)],
            17: [("Distillation · 1 → 2 calls", GOLD), ("CIFAR-10   3.55 → 2.93", "#FFFFFF"), ("ImageNet   6.20 → 4.70", "#FFFFFF"), ("FID ↓ · arXiv v2", GRAY)],
            18: [("From scratch · 1 call", GOLD), ("CIFAR-10   8.70", "#FFFFFF"), ("ImageNet   13.0", "#FFFFFF"), ("FID ↓ · arXiv v2", GRAY)],
            19: [("Predict the endpoint", GOLD), ("from any time on the path.", "#FFFFFF")],
        }
        header = panel = overlay = None
        for cue, seconds in enumerate(durations):
            changes = []
            if cue in headings:
                if header is not None:
                    changes.append(FadeOut(header))
                header = label(headings[cue], -6.55, 3.46, 36)
                changes.append(FadeIn(header))
            if cue in notes:
                if panel is not None:
                    changes.append(FadeOut(panel))
                panel = VGroup(*(label(value, 2.8, 0.82 - 0.49 * i, 23, color)
                                 for i, (value, color) in enumerate(notes[cue])))
                changes.append(FadeIn(panel))
            new_overlay = None
            if cue == 0:
                changes += [Create(curves), FadeIn(endpoints), FadeIn(legend),
                            FadeIn(label("Illustrative trajectories", -6.15, 2.54, 22, GRAY))]
            if cue == 2:
                changes.append(FadeIn(axis))
            if cue == 3:
                new_overlay = VGroup(*(Dot(point(t), radius=0.046, color=BLUE)
                                       for t in np.linspace(0, 1, 14)))
            if cue in (5, 19):
                new_overlay = VGroup(*(jump(t) for t in (0.32, 0.65, 1)))
            if cue == 6:
                changes.append(Indicate(endpoints[1], color=GOLD))
            if cue in (8, 9, 12, 13):
                t = 0.51 if cue == 13 else 0.69
                second = point(t) + ([0, 0.19, 0] if cue in (12, 13) else [0, 0, 0])
                new_overlay = VGroup(Dot(point(0.82 if cue == 13 else 0.87), color=PINK),
                                     Dot(second, color=PINK))
                if cue == 13:
                    new_overlay = VGroup(Dot(point(0.60), color=PINK), Dot(second, color=PINK))
                if cue == 9:
                    new_overlay.add(jump(t), jump(0.87))
            if cue == 14:
                new_overlay = VGroup(jump(1))
            if cue == 15:
                second = point(0.48) + [0, -0.51, 0]
                new_overlay = VGroup(jump(1), Dot(second, color=PINK),
                                     Arrow(point(0), second, buff=0.1, color=PINK),
                                     Arrow(second, point(0) + [0, -0.17, 0], buff=0.1, color=GOLD))
            if new_overlay is not None:
                if overlay is not None:
                    changes.append(FadeOut(overlay))
                overlay = new_overlay
                changes.append(FadeIn(overlay))
            if changes:
                self.play(*changes, run_time=0.75)
            self.wait(seconds - (0.75 if changes else 0))
