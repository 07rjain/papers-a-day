"""One diagram with a shared time axis for all three routes."""
import json
import os

from manim import (
    Arrow, Dot, DOWN, FadeIn, FadeOut, LEFT, Line, ReplacementTransform,
    MoveAlongPath, RIGHT, Scene, Text, UP, VGroup, VMobject, linear,
)
import numpy as np


BLUE = "#69C4FA"
PINK = "#F38FBF"
GOLD = "#FFD478"
DIM = "#9CAFBF"


def label(value, size=34, color="#F1F5F9"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def route(y, color, backwards=False):
    end = -6.1 if backwards else 6.1
    start = -end
    points = []
    rng = np.random.default_rng(42 if backwards else 41)
    for u in np.linspace(0, 1, 81):
        wiggle = rng.normal(0, 0.09) if color != GOLD else 0
        points.append(np.array([start + (end - start) * u, y + wiggle, 0]))
    path = VMobject(color=color, stroke_width=3).set_points_as_corners(points)
    head = Arrow(points[-2], points[-1], color=color, buff=0, stroke_width=3, tip_length=0.15)
    return VGroup(path, head)


class ScoreSDE(Scene):
    def construct(self):
        durations = json.loads(os.environ["SCORE_SDE_DURATIONS"])
        self.camera.background_color = "#000000"
        title = label("How can noise become an image?", 39).to_corner(UP + LEFT, buff=0.55)
        tag = label("SONG ET AL.  /  ICLR 2021", 19, DIM).to_corner(UP + RIGHT, buff=0.62)
        legend = VGroup(*(label(name, 25, color) for name, color in [
            ("●  Forward SDE", BLUE), ("●  Reverse SDE", PINK), ("●  Probability flow ODE", GOLD),
        ])).arrange(RIGHT, buff=0.75).move_to([0, 2.47, 0])
        axis_y = -1.04
        axis = Line([-6.1, axis_y, 0], [6.1, axis_y, 0], color=DIM, stroke_width=2)
        left = label("DATA   t = 0", 25, DIM).move_to([-5.27, -1.42, 0])
        right = label("NOISE   t = T", 25, DIM).move_to([5.27, -1.42, 0])
        rng = np.random.default_rng(41)
        initial = rng.normal(0, 0.16, (26, 2))
        terminal = rng.normal(0, 0.38, (26, 2))
        clouds = VGroup(*[
            VGroup(*(Dot([side + x, 0.45 + y, 0], radius=0.038, color=color)
                     for x, y in positions))
            for side, positions, color in [(-5.3, initial, BLUE), (5.3, terminal, DIM)]
        ])
        self.add(title, tag, legend, axis, left, right, clouds)
        paths = [route(0.97, BLUE), route(0.40, PINK, True), route(-0.17, GOLD, True)]
        movers = [Dot(radius=0.065, color=color) for color in [BLUE, PINK, GOLD]]
        cues = [
            ("", "A population of samples, from data to noise", DIM, None),
            ("1 · Add noise", "Toy diagram  •  Each dot is a sample", DIM, 0),
            ("1 · Add noise", "Forward SDE   dx = f dt + g dw", BLUE, 0),
            ("1 · Add noise", "VE adds noise  /  VP also shrinks the signal", BLUE, 0),
            ("2 · Learn to reverse it", "Score   sₜ(x) = ∇ₓ log pₜ(x)", PINK, 1),
            ("2 · Learn to reverse it", "Reverse SDE   dx = [f − g² sₜ(x)] dt + g dw̄", PINK, 1),
            ("2 · Learn to reverse it", "Predict across time  →  Correct at fixed time", PINK, 1),
            ("3 · Follow a deterministic flow", "Probability flow ODE   dx = [f − ½g² sₜ(x)] dt", GOLD, 2),
            ("3 · Follow a deterministic flow", "Same time marginals  •  Different trajectories", GOLD, 2),
            ("3 · Follow a deterministic flow", "Integrate forward to encode and compute likelihood", GOLD, 2),
            ("4 · Guide with observations", "Class labels  /  Known pixels  /  Gray levels", PINK, 1),
            ("5 · What the authors measured", "CIFAR-10   FID 2.20  /  Inception Score 9.89", BLUE, None),
            ("5 · What the authors measured", "CIFAR-10   2.99 bits/dim  /  Deep continuous sub-VP", GOLD, None),
            ("5 · What the authors measured", "CelebA-HQ   1024 × 1024 samples", BLUE, None),
            ("One learned score, two routes", "Stochastic reversal  /  Deterministic flow", GOLD, 2),
        ]
        note = None
        visible = set()
        heading = ""
        for duration, (name, value, color, path) in zip(durations, cues, strict=True):
            next_note = label(value, 34, color).move_to([0, -2.03, 0])
            animations = [FadeIn(next_note)]
            if note is not None:
                animations.append(FadeOut(note))
            note = next_note
            if name and heading != name:
                next_title = label(name, 39).to_corner(UP + LEFT, buff=0.55)
                animations.append(ReplacementTransform(title, next_title))
                title, heading = next_title, name
            if path is not None and path not in visible:
                animations.append(FadeIn(paths[path]))
                visible.add(path)
            self.play(*animations, run_time=0.5)
            if path is not None:
                curve = paths[path][0]
                mover = movers[path]
                mover.move_to(curve.point_from_proportion(0))
                self.add(mover)
                travel = min(5, duration - 0.5)
                self.play(MoveAlongPath(mover, curve, rate_func=linear), run_time=travel)
                self.remove(mover)
                remaining = duration - 0.5 - travel
            else:
                remaining = duration - 0.5
            if remaining > 0.04:
                self.wait(remaining + 0.00001)
