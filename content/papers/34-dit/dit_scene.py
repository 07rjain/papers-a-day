"""Render with Manim CE. Set DIT_TIMING to the timing.json from synthesize.py."""
import json
import os
from pathlib import Path

from manim import *


BLUE = "#73D8FF"
VIOLET = "#C4A0FF"
GOLD = "#FFD178"
MUTED = "#A6B2C7"


def label(value, size=28, color=WHITE):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def stage(name, x, color, detail):
    frame = RoundedRectangle(width=2.7, height=1.43, corner_radius=0.16,
                             color=color, fill_color=color, fill_opacity=0.09)
    title = label(name, 25, color).shift(UP * 0.25)
    subtitle = label(detail, 18, MUTED).shift(DOWN * 0.29)
    return VGroup(frame, title, subtitle).move_to([x, 0.65, 0])


def grid(side, color):
    return VGroup(*(Square(0.82 / side, color=color, stroke_width=1.3,
                           fill_opacity=0.13 + (i % 3) * 0.13)
                    for i in range(side ** 2))).arrange_in_grid(side, side, buff=0.025)


class DiTExplainer(Scene):
    def construct(self):
        timing = json.loads(Path(os.environ["DIT_TIMING"]).read_text())
        self.camera.background_color = BLACK
        columns = [-5.13, -1.71, 1.71, 5.13]
        pipeline = VGroup(*(stage(*args) for args in [
            ("Noisy latent", columns[0], BLUE, "feature grid"),
            ("Patch tokens", columns[1], BLUE, "linear projection"),
            ("DiT blocks", columns[2], VIOLET, "adaLN-Zero"),
            ("Predicted noise", columns[3], GOLD, "plus variance"),
        ]))
        arrows = VGroup(*(Arrow(a.get_right(), b.get_left(), buff=0.08,
                                stroke_width=3, color=MUTED)
                          for a, b in zip(pipeline, pipeline[1:])))
        legend = VGroup(label("■  Latent & tokens", 19, BLUE),
                        label("■  Conditioning", 19, VIOLET),
                        label("■  Prediction & results", 19, GOLD)).arrange(RIGHT, buff=0.55)
        legend.move_to([0, -2.55, 0])
        headline = label("Can a Transformer denoise an image?", 40).move_to([-6.45, 3.28, 0], aligned_edge=LEFT)
        credit = label("PEEBLES & XIE  /  ICCV 2023", 17, MUTED).move_to([-6.45, 2.67, 0], aligned_edge=LEFT)
        focus = SurroundingRectangle(pipeline[2], color=VIOLET, buff=0.08, corner_radius=0.16)
        self.add(headline, credit, pipeline, arrows, legend, focus)
        self.wait(timing[0])

        def switch(title, detail, index):
            return [
                Transform(headline, label(title, 40).move_to([-6.45, 3.28, 0], aligned_edge=LEFT)),
                Transform(credit, label(detail, 19, MUTED).move_to([-6.45, 2.67, 0], aligned_edge=LEFT)),
                Transform(focus, SurroundingRectangle(pipeline[index], color=[BLUE, BLUE, VIOLET, GOLD][index],
                                                      buff=0.08, corner_radius=0.16)),
            ]

        def note(value, color=WHITE, y=-1.24):
            return label(value, 28, color).move_to([0, y, 0])

        setup = note("256 × 256 pixels  →  32 × 32 × 4 latent  →  denoise  →  decode", BLUE)
        self.play(*switch("Setup · Diffusion in latent space", "A fixed autoencoder handles pixels", 0), FadeIn(setup), run_time=0.8)
        self.wait(timing[1] - 0.8)

        tiles = VGroup(*(VGroup(grid(side, BLUE), label(value, 21, BLUE)).arrange(DOWN, buff=0.17)
                         for side, value in [(2, "p = 8 · 16 tokens"), (4, "p = 4 · 64 tokens"),
                                             (8, "p = 2 · 256 tokens")])).arrange(RIGHT, buff=1.15)
        tiles.move_to([0, -1.35, 0])
        self.play(*switch("1 · Patchify the noisy latent", "Token count = (32 / patch width)²", 1),
                  FadeOut(setup), LaggedStart(*(FadeIn(tile, shift=UP * 0.16) for tile in tiles), lag_ratio=0.45), run_time=1.5)
        self.wait(timing[2] - 1.5)

        condition = label("timestep + class", 23, VIOLET).next_to(pipeline[2], UP, buff=0.56)
        feed = Arrow(condition.get_bottom(), pipeline[2].get_top(), buff=0.06, color=VIOLET, stroke_width=3)
        equation = note("Residual update   x → x + α ⊙ F(modulated LN(x))", VIOLET, -0.75)
        identity = label("α starts at zero  •  Each block starts as the identity", 21, MUTED).next_to(equation, DOWN, buff=0.22)
        result = note("400k updates   ·   adaLN-Zero 19.47 FID   ·   in-context 35.24 FID", GOLD, -1.85)
        self.play(*switch("2 · Condition the block with adaLN-Zero", "Time and class predict scale, shift and residual gates", 2),
                  FadeOut(tiles), FadeIn(condition), GrowArrow(feed), FadeIn(equation), FadeIn(identity), run_time=1)
        self.wait(timing[3] * 0.72 - 1)
        self.play(FadeIn(result), run_time=0.6)
        self.wait(timing[3] * 0.28 - 0.6)

        sweep = note("XL/8 → XL/2    ·    7.39 → 118.64 Gflops    ·    106.41 → 19.47 FID", GOLD, -0.83)
        guided = note("Guided ImageNet FID   ·   2.27 at 256²   ·   3.04 at 512²", GOLD, -1.68)
        self.play(*switch("3 · Scale model size and token count", "XL patch-size sweep at 400k updates · Table 4", 3),
                  FadeOut(equation, identity, result), FadeIn(sweep), run_time=1)
        self.wait(timing[4] * 0.72 - 1)
        self.play(FadeIn(guided), run_time=0.6)
        self.wait(timing[4] * 0.28 - 0.6)

        lesson = note("The token grid is a compute dial for a diffusion transformer.", BLUE)
        self.play(*switch("Lesson · Choose the token grid", "A ViT-style denoiser inside latent diffusion", 1),
                  FadeOut(sweep, guided), FadeIn(lesson), run_time=0.8)
        self.wait(timing[5] - 0.8)
