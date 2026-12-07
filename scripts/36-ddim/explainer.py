"""Render with Manim CE using cue timings from render.py."""
import json
import os

from manim import (
    Arrow, Create, Dot, FadeIn, GOLD, Line, ReplacementTransform, Scene,
    Text, VGroup, VMobject, WHITE, config, np,
)

BLUE = "#73D8FF"
PURPLE = "#C4A0FF"
MUTED = "#9CA7B5"
config.background_color = "#000000"


def label(value, size, x, y, color=WHITE):
    return Text(value, font="DejaVu Sans", font_size=size, color=color).move_to([x, y, 0])


def left(value, size, y, color=WHITE):
    mob = label(value, size, 0, y, color)
    return mob.set_x(-6.55 + mob.width / 2)


def route(indices, color, shift=0, dots=True):
    points = [[-5.7 + i * 0.9, 0.31 + shift * np.sin(i * 0.68), 0] for i in indices]
    path = VMobject(color=color, stroke_width=4).set_points_as_corners(points)
    return VGroup(path, VGroup(*(Dot(point, radius=0.07, color=color) for point in points)) if dots else VGroup())


class DDIM(Scene):
    def construct(self):
        durations = json.loads(os.environ["DDIM_DURATIONS"])
        headers = {
            0: "Can diffusion skip most of its steps?",
            4: "Setup · Train one noise predictor",
            7: "1 · Change the sampler, keep the denoiser",
            11: "2 · Visit fewer noise levels",
            16: "3 · Use the starting noise as a code",
            21: "Lesson · Train once, choose the route at sampling",
        }
        annotations = {
            0: ("Denoising Diffusion Implicit Models", "Song, Meng & Ermon · arXiv 2020"),
            2: ("A denoiser call at every checkpoint", "Toy trajectory · horizontal position shows progress"),
            4: ("xₜ = √αₜ x₀ + √(1 − αₜ) ε", "Eq. 4 · training example at noise level t"),
            6: ("Same distribution at each noise level", "Different connections across noise levels"),
            7: ("Predict noise ε̂ and estimate the clean image x̂₀", "The model weights stay fixed"),
            8: ("Next state = clean estimate + noise direction + fresh noise", "Eq. 12 · each term has a level-dependent weight"),
            9: ("Fresh noise:  σ(η) z", "Eq. 16 · η scales the standard deviation σ"),
            10: ("η = 0  ·  no fresh noise", "Fixed initial code and schedule → fixed result"),
            11: ("Use a subsequence of training timesteps", "Gold dots mark the denoiser calls"),
            12: ("Jump to the next retained noise level", "Use both levels’ coefficients for each jump"),
            13: ("CelebA · DDIM at 20 steps: FID 13.73", "Table 1 · lower is better"),
            14: ("CelebA · η = 1 at 100 steps: FID 13.93", "Table 1 · same dataset and trained denoiser"),
            15: ("20–100 steps vs. 1,000", "Reported wall-clock speedup · 10×–50×"),
            16: ("x_T at the noisiest level is the starting code", "A deterministic decoder maps each code to an image"),
            17: ("Same code · 20 vs. 1,000 steps", "Figure 5 · often similar high-level features"),
            18: ("Move between two starting codes", "Figure 6 · semantic interpolation at 50 steps"),
            19: ("Deterministic updates approximate an ODE", "Eq. 14 · continuous-time limit"),
            20: ("Encode toward noise · decode toward data", "Table 2 · CIFAR-10 MSE at 100 steps: 0.0009"),
            21: ("One noise predictor, a choice of sampling routes", "Song, Meng & Ermon · Denoising Diffusion Implicit Models"),
        }
        diagram = VGroup(
            Line([-6.1, 0.31, 0], [5.65, 0.31, 0], color="#394759"),
            label("Starting noise", 26, -5.3, -0.75, MUTED),
            label("Clean image", 26, 4.65, -0.75, MUTED),
        )
        legend = VGroup(
            left("●  Denoiser checkpoint", 24, 2.55, GOLD),
            label("━  Deterministic update", 24, 0, 2.55, BLUE),
            label("━  Fresh-noise route", 24, 4.50, 2.55, PURPLE),
        )
        dense = list(range(13))
        sparse = [0, 3, 7, 10, 12]
        stages = {
            0: route(dense, GOLD), 2: route(dense, PURPLE, 0.66),
            6: VGroup(route(dense, PURPLE, 0.66), route(dense, BLUE, 0, False)),
            10: route(dense, BLUE, 0, False), 11: route(sparse, GOLD),
            12: VGroup(route(sparse, BLUE, 0, False), route(sparse, GOLD)[1]),
            14: route(sparse, PURPLE, 0.66),
            15: VGroup(route(sparse, BLUE, 0, False), route(sparse, GOLD)[1]),
            17: VGroup(route(dense, BLUE), route(sparse, GOLD, 0.16)),
            18: VGroup(route(sparse, BLUE, -0.64), route(sparse, GOLD, 0.64)),
            19: route(sparse, BLUE, 0, False),
            20: VGroup(route(sparse, BLUE, 0, False),
                       Arrow([5.1, 1.03, 0], [-5.7, 1.03, 0], buff=0,
                             color=GOLD, stroke_width=3),
                       label("Encode", 24, 0, 1.45, GOLD)),
            21: VGroup(route(sparse, BLUE, 0, False), route(sparse, GOLD)[1]),
        }
        header = detail = current = None
        for index, seconds in enumerate(durations):
            animations = []
            if index == 0:
                animations.extend([FadeIn(diagram), FadeIn(legend)])
            if index in headers:
                new_header = left(headers[index], 39, 3.40)
                animations.append(ReplacementTransform(header, new_header) if header else FadeIn(new_header))
                header = new_header
            if index in annotations:
                headline, note = annotations[index]
                new_detail = VGroup(left(headline, 31, -1.49), left(note, 25, -2.07, MUTED))
                animations.append(ReplacementTransform(detail, new_detail) if detail else FadeIn(new_detail))
                detail = new_detail
            if index in stages:
                target = stages[index]
                animations.append(ReplacementTransform(current, target) if current else Create(target))
                current = target
            if animations:
                self.play(*animations, run_time=0.5)
            self.wait(seconds - (0.5 if animations else 0))
