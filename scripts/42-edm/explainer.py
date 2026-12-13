"""A single noise-to-data diagram, animated against Piper cue durations."""

import json
import os

import numpy as np
from manim import (
    Arrow, Create, Dot, FadeIn, FadeOut, Group, LEFT,
    RIGHT, Scene, Text, UP, VGroup, VMobject,
)

CYAN = "#66D9FD"
PINK = "#FF96C5"
GOLD = "#FFD278"
GRAY = "#B8C6D9"


def label(value, size=32, color="#FFFFFF"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def point(x, y):
    return np.array([x, y, 0])


class EDM(Scene):
    def construct(self):
        durations = json.loads(os.environ["EDM_DURATIONS"])
        self.camera.background_color = "#000000"
        legend = VGroup(label("●  Noise levels", 23, CYAN),
                        label("●  Solver", 23, PINK),
                        label("●  Denoiser", 23, GOLD)).arrange(RIGHT, buff=0.48)
        legend.move_to(point(0, 2.45))

        def curve(u):
            return point(-5.3 + 10.6 * u, -0.75 + 2.45 * (1 - u)**2)

        track = VMobject(color=CYAN, stroke_width=5)
        track.set_points_smoothly([curve(u) for u in np.linspace(0, 1, 80)])
        axis = Arrow(point(-5.55, -1.32), point(5.65, -1.32), buff=0, color=GRAY,
                     stroke_width=2, max_tip_length_to_length_ratio=0.025)
        ends = VGroup(label("High noise", 21, CYAN).move_to(point(-4.75, -1.62)),
                      label("Clean image", 21, CYAN).move_to(point(4.75, -1.62)),
                      label("Toy trajectory", 19, GRAY).move_to(point(4.5, 1.65)))
        progress = Dot(curve(0), radius=0.105, color=GOLD)
        self.add(track, axis, ends, legend, progress)

        titles = [
            "Can better steps make better pictures?", "Setup · From static to an image",
            "Setup · The probability flow", "1 · Read the slope twice",
            "1 · Read the slope twice", "1 · Read the slope twice",
            "2 · Spend more steps near the clean end",
            "3 · Scale the denoiser by noise level",
            "3 · Scale the denoiser by noise level",
            "3 · Scale the denoiser by noise level",
            "Results · CIFAR-10", "Results · ImageNet-64",
            "One lesson · Measure each choice separately",
        ]
        details = [
            ("One path, several choices", CYAN),
            ("Noisy state  →  denoised estimate  →  sampling direction", GOLD),
            ("σ(t) = t     s(t) = 1     dx/dt = (x − D(x, t)) / t", CYAN),
            ("Euler  ·  x_next = x + h d₁", PINK),
            ("Heun  ·  x_next = x + h (d₁ + d₂) / 2", PINK),
            ("Final interval to σ = 0  ·  Euler", PINK),
            ("ρ = 7  ·  Shorter intervals at low noise", CYAN),
            ("D = c_skip x + c_out F(c_in x, c_noise)", GOLD),
            ("λ(σ) = 1 / c_out(σ)²", GOLD),
            ("Training noise  ·  log σ ~ Normal(−1.2, 1.2²)", GOLD),
            ("FID 1.79 conditional  ·  1.97 unconditional  ·  35 calls", GOLD),
            ("FID 1.36  ·  Class-conditional  ·  Stochastic sampling", GOLD),
            ("Noise levels  +  Solver  +  Denoiser training", CYAN),
        ]
        header = label(titles[0], 42).to_corner(UP + LEFT, buff=0.46)
        footer = label(details[0][0], size=30, color=details[0][1]).move_to(point(0, -2.35))
        self.add(header, footer)

        start = curve(0.18)
        slope = (curve(0.181) - start) / 0.001
        predict = start + 0.42 * slope
        euler = Arrow(start, predict, buff=0, color=PINK, stroke_width=5)
        end_slope = (curve(0.601) - curve(0.60)) / 0.001
        second = Arrow(predict, predict + 0.16 * end_slope, buff=0, color=GOLD)
        corrected = Arrow(start, start + 0.42 * (slope + end_slope) / 2,
                          buff=0, color=PINK, stroke_width=5)

        def markers(rho):
            high, low = 80, 0.002
            levels = np.linspace(high**(1 / rho), low**(1 / rho), 14)**rho
            return VGroup(*(Dot(curve(1 - level / high), radius=0.047, color=CYAN)
                            for level in levels))

        regular = markers(1)
        spaced = markers(7)
        for index, duration in enumerate(durations):
            animations = []
            if index:
                if titles[index] != titles[index - 1]:
                    new_header = label(titles[index], 42).to_corner(UP + LEFT, buff=0.46)
                    animations += [FadeOut(header), FadeIn(new_header)]
                    header = new_header
                value, color = details[index]
                new_footer = label(value, 30, color).move_to(footer)
                animations += [FadeOut(footer), FadeIn(new_footer)]
                footer = new_footer
            if index == 1:
                animations.append(progress.animate.move_to(curve(0.18)))
            elif index == 3:
                animations.append(Create(euler))
            elif index == 4:
                animations.extend([Create(second), Create(corrected)])
            elif index == 5:
                animations.extend([FadeOut(Group(euler, second, corrected)),
                                   progress.animate.move_to(curve(1)), FadeIn(regular)])
            elif index == 6:
                animations.extend([FadeOut(regular), FadeIn(spaced)])
            elif index == 7:
                animations.append(progress.animate.move_to(curve(0.63)))
            elif index == 10:
                animations.append(progress.animate.move_to(curve(1)))
            transition = 0.75
            if animations:
                self.play(*animations, run_time=transition)
                self.wait(duration - transition)
            else:
                self.wait(duration)
