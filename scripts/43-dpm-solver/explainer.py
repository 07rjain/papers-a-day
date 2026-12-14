"""Animate one diffusion interval against the durations of the narration cues."""

import json
import os

import numpy as np
from manim import (
    Arrow, Create, Dot, FadeIn, FadeOut, LEFT, Polygon, RIGHT, Scene,
    Text, Transform, UP, VGroup, VMobject,
)

CYAN = "#66D9FD"
PINK = "#FF96C5"
GOLD = "#FFD278"
GRAY = "#B8C6D9"


def point(x, y):
    return np.array([x, y, 0])


def label(text, size=30, color="#FFFFFF"):
    return Text(text, font="DejaVu Sans", font_size=size, color=color)


def curve(u):
    return point(-5.3 + 10.6 * u, -0.75 + 2.45 * (1 - u)**2)


def trace(start, end, color, width=5):
    path = VMobject(color=color, stroke_width=width)
    path.set_points_smoothly([curve(u) for u in np.linspace(start, end, 64)])
    return path


class DPMSolver(Scene):
    def construct(self):
        durations = json.loads(os.environ["DPM_DURATIONS"])
        self.camera.background_color = "#000000"
        legend = VGroup(
            label("●  Exact rescaling", 23, CYAN),
            label("●  Noise prediction", 23, GOLD),
            label("●  Network calls", 23, PINK),
        ).arrange(RIGHT, buff=0.46).move_to(point(0, 2.52))

        axis = Arrow(point(-5.55, -1.32), point(5.65, -1.32), buff=0,
                     color=GRAY, stroke_width=2, max_tip_length_to_length_ratio=0.025)
        ends = VGroup(
            label("High noise", 21, GRAY).move_to(point(-4.75, -1.68)),
            label("Toward data", 21, GRAY).move_to(point(4.75, -1.68)),
            label("Toy trajectory", 19, GRAY).move_to(point(4.5, 1.65)),
        )
        track = trace(0, 1, GRAY, 3)
        progress = Dot(curve(0), radius=0.105, color=PINK)
        self.add(track, axis, ends, legend, progress)

        cues = [
            ("Can ten network calls be enough?", "DPM-Solver · Lu et al. · NeurIPS 2022", GRAY),
            ("Setup · From noise to data", "Euler follows the starting tangent", PINK),
            ("Setup · Split the diffusion ODE", "dx/dt = f(t)x + [g(t)² / 2σ(t)] εθ(x,t)", GRAY),
            ("1 · Solve the linear part exactly", "Exact linear contribution  ·  (αₜ / αₛ) xₛ", CYAN),
            ("1 · Solve the linear part exactly", "Change clocks  ·  λ = log(α / σ) = ½ log SNR", CYAN),
            ("1 · Solve the linear part exactly", "Exact update:  xₜ = (αₜ / αₛ)xₛ − αₜ ∫ e⁻λ εθ dλ", GOLD),
            ("2 · Approximate the noise prediction", "Constant  ·  DPM-Solver-1 = deterministic DDIM", GOLD),
            ("2 · Approximate the noise prediction", "Slope and curvature  ·  DPM-Solver-2 and -3", GOLD),
            ("2 · Approximate the noise prediction", "Integrate each Taylor term with the exact weight", GOLD),
            ("3 · Choose the interval", "Fixed budget  ·  Uniform steps in λ, mixed orders", PINK),
            ("3 · Choose the interval", "Adaptive  ·  Compare two orders and retry if needed", PINK),
            ("Results · CIFAR-10", "Table 4 · Type-1 discrete solver · FID ↓", GRAY),
            ("Results · ImageNet 64 × 64", "Table 4 · Type-1 discrete solver · FID ↓", GRAY),
            ("One lesson", "Solve the known part exactly. Use calls to estimate the rest.", CYAN),
        ]
        header = label(cues[0][0], 42).to_corner(UP + LEFT, buff=0.46)
        footer = label(cues[0][1], 29, cues[0][2]).move_to(point(0, -2.35))
        self.add(header, footer)

        start = 0.18
        end = 0.70
        tangent = (curve(start + 0.001) - curve(start)) / 0.001
        euler = Arrow(curve(start), curve(start) + (end - start) * tangent,
                      buff=0, color=PINK, stroke_width=5)
        linear_end = point(curve(end)[0], 0.58)
        linear = Arrow(curve(start), linear_end, buff=0, color=CYAN, stroke_width=5)
        correction = Arrow(linear_end, curve(end), buff=0, color=GOLD, stroke_width=5)
        clock = label("increasing λ", 21, GRAY).move_to(point(0, -1.68))

        def markers(positions):
            return VGroup(*(Dot(curve(u), radius=0.075, color=PINK) for u in positions))

        guesses = markers([0.38, 0.56])
        fixed = markers(np.linspace(0, 1, 7))
        adaptive = markers([0, 0.12, 0.23, 0.41, 0.67, 1])
        highlight = trace(start, end, GOLD)
        weight = Polygon(curve(start), curve(end), point(curve(end)[0], -1.06),
                         point(curve(start)[0], -1.06), fill_color=GOLD,
                         fill_opacity=0.12, stroke_opacity=0)

        def result(budget, ddim, solver):
            return VGroup(label(budget, 24, GRAY), label(f"DDIM  {ddim}     →     DPM-Solver  {solver}", 34, GOLD)
                          ).arrange(UP, buff=0.17).move_to(point(1.0, 1.45))

        cifar = result("10 network calls", "13.58", "6.37")
        imagenet = result("20 network calls", "30.67", "18.59")
        changes = {
            1: [progress.animate.move_to(curve(start)), Create(euler)],
            3: [FadeOut(euler), Create(linear)],
            4: [FadeIn(clock)],
            5: [Create(correction), FadeIn(weight)],
            6: [Create(highlight)],
            7: [FadeIn(guesses)],
            9: [FadeOut(VGroup(linear, correction, weight, highlight, guesses)), FadeIn(fixed)],
            10: [Transform(fixed, adaptive)],
            11: [FadeIn(cifar)],
            12: [FadeOut(cifar), FadeIn(imagenet)],
            13: [FadeOut(imagenet)],
        }
        for index, (duration, (title, detail, color)) in enumerate(zip(durations, cues, strict=True)):
            if index == 0:
                self.wait(duration)
                continue
            animations = changes.get(index, [])
            if index == 13:
                animations.append(progress.animate.move_to(curve(1)))
            if title != cues[index - 1][0]:
                animations.append(Transform(header, label(title, 42).to_corner(UP + LEFT, buff=0.46)))
            animations.append(Transform(footer, label(detail, 29, color).move_to(point(0, -2.35))))
            self.play(*animations, run_time=0.75)
            self.wait(duration - 0.75)
