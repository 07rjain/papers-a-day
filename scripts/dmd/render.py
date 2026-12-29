"""Render the narration-timed DMD training diagram in Manim Community."""
import json
import os
import textwrap
from pathlib import Path

import numpy as np
from manim import (Arrow, Circle, Create, Dot, DOWN, FadeIn, FadeOut, LEFT, Line, Rectangle, RIGHT,
                   Scene, Text, Transform, UP, VGroup, config)

config.background_color = "#000000"
TEAL, AMBER, LILAC, WHITE, GRAY = "#69e7c8", "#ffc381", "#c5afff", "#ffffff", "#b8c5d5"


def label(value, size, color=WHITE):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def node(value, x, y, color, width=2.7):
    frame = Rectangle(width=width, height=0.6, color=color, stroke_width=2)
    text = label(value, 20, color)
    if text.width > width - 0.25:
        text.scale_to_fit_width(width - 0.25)
    return VGroup(frame, text).move_to([x, y, 0])


def arrow(start, end, color):
    return Arrow([*start, 0], [*end, 0], color=color, buff=0.05, stroke_width=3,
                 max_tip_length_to_length_ratio=0.2)


def cloud(centers, spread, color, seed, count=14):
    rng = np.random.default_rng(seed)
    dots = VGroup()
    for i in range(count):
        cx, cy = centers[i % len(centers)]
        dx, dy = rng.normal(0, spread, 2)
        dots.add(Dot([cx + dx, cy + dy, 0], radius=0.045, color=color))
    return dots


class DMD(Scene):
    def construct(self):
        story = Path(__file__).with_name("story.txt").read_text().strip().split("\n\n")
        work = Path(os.environ["DMD_WORK"])
        cues = json.loads((work / "cues.json").read_text())

        legend = VGroup(label("● Real score", 19, TEAL), label("● Fake score", 19, AMBER),
                        label("● Regression loss", 19, LILAC)).arrange(RIGHT, buff=0.45)
        legend.to_corner(UP + RIGHT, buff=0.4)
        caption_box = Rectangle(width=13.2, height=0.96, stroke_width=0, fill_color="#131a25",
                                fill_opacity=1).move_to(DOWN * 3.42)

        noise = node("Noise z", -5.5, 1.55, GRAY, 1.7)
        gen = node("Diffusion model", -2.55, 1.55, WHITE, 2.6)
        image = node("Image x", 0.35, 1.55, WHITE, 1.7)
        pipeline = VGroup(noise, gen, image, arrow((-4.65, 1.55), (-3.85, 1.55), GRAY),
                          arrow((-1.25, 1.55), (-0.5, 1.55), WHITE))
        many = VGroup(*[Line([-3.6 + i * 0.3, 0.95, 0], [-3.45 + i * 0.3, 0.95, 0], color=GRAY)
                        for i in range(8)],
                      label("many passes", 17, GRAY).move_to([-2.55, 0.65, 0]))

        # Persistent distribution panel on the right.
        panel = Rectangle(width=3.9, height=3.1, color="#3a4658", stroke_width=1.5).move_to([4.55, 0.55, 0])
        panel_title = label("Toy image space", 16, GRAY).move_to([4.55, 1.88, 0])
        modes = [(3.85, 0.95), (5.3, -0.15)]
        real_modes = VGroup(*[Circle(radius=0.48, color=TEAL, stroke_width=2).move_to([x, y, 0]) for x, y in modes])
        samples = cloud([(3.4, -0.35)], 0.16, AMBER, 1)

        noisy = node("Noisy copy xₜ", 0.35, 0.35, GRAY, 1.9)
        real = node("Frozen real denoiser", -4.6, 0.35, TEAL, 3.0)
        fake = node("Learning fake denoiser", -4.6, -0.85, AMBER, 3.0)
        matching = VGroup(noisy, real, fake,
                          arrow((0.35, 1.25), (0.35, 0.65), GRAY),
                          arrow((-0.6, 0.35), (-3.1, 0.35), TEAL),
                          arrow((-0.6, 0.15), (-3.1, -0.85), AMBER))
        update = VGroup(arrow((-4.6, 0.65), (-3.5, 1.25), WHITE),
                        label("update G", 16, WHITE).move_to([-5.4, 0.95, 0]))
        vectors = VGroup(arrow((3.4, -0.35), (3.85, 0.85), TEAL),
                         arrow((3.4, -0.35), (2.9, -0.15), AMBER),
                         arrow((3.4, -0.35), (4.3, 0.65), WHITE))

        pairs = node("Saved pairs (z, y)", 0.75, -0.85, LILAC, 2.2)
        regression = VGroup(pairs,
                            label("same noise, compare images", 15, LILAC).move_to([0.6, -1.35, 0]))
        anchors = VGroup(arrow((3.85, 0.8), (5.1, 0.0), LILAC))

        self.add(pipeline, many, legend, caption_box, panel, panel_title, real_modes, samples)

        details = [
            [("Dozens of denoising passes → a single forward pass?", GRAY)],
            [("G(z) = μ_base(z, T − 1) at the start of training", WHITE),
             ("Generator, real denoiser and fake denoiser all begin from the teacher", GRAY)],
            [("White arrow · update direction = real score − fake score", WHITE),
             ("Gradient of KL(fake ‖ real):  ∇D_KL ≈ wₜ αₜ (s_fake − s_real)", TEAL)],
            [("Regression:  L_reg = LPIPS(G(z), y)", LILAC),
             ("Generator objective:  D_KL + 0.25 · L_reg", WHITE)],
            [("ImageNet 64×64 · 1 pass · FID 2.62   vs   teacher 512 passes · 2.32", TEAL),
             ("COCO-30k · DMD 0.09 s · FID 11.49   vs   SD 1.5 2.59 s · 8.78", AMBER),
             ("ImageNet ablation · no matching 9.21 · no regression 5.61", LILAC)],
            [("Match the collection, anchor a few examples, then run one generator.", WHITE),
             ("512 × 512 images at 20 FPS with FP16 inference", TEAL)],
        ]

        def setup():
            return [FadeOut(many), Transform(gen, node("One-step generator G", -2.55, 1.55, WHITE, 2.6)),
                    FadeIn(real), FadeIn(fake)]

        def scores():
            return [FadeIn(noisy), *[Create(a) for a in matching[3:]], FadeIn(update), Create(vectors)]

        def regress():
            return [FadeIn(regression), Create(anchors)]

        def results():
            return []

        def lesson():
            return [FadeOut(matching), FadeOut(update), FadeOut(regression),
                    Transform(samples, cloud(modes, 0.2, TEAL, 1))]

        animations = [lambda: [], setup, scores, regress, results, lesson]

        current = -1
        elapsed = 0
        heading = detail = caption = None
        fps = config.frame_rate
        for section, _, end, words in cues:
            if caption is not None:
                self.remove(caption)
            caption = label("\n".join(textwrap.wrap(words, 64)), 24).move_to(caption_box)
            self.add(caption)
            target = round(end * fps)
            frames = target - elapsed
            elapsed = target
            if section != current:
                if heading is not None:
                    self.remove(heading, detail)
                current = section
                heading = label(story[section].splitlines()[0], 34).to_corner(UP + LEFT, buff=0.45)
                heading.shift(DOWN * 0.55)
                detail = VGroup(*(label(line, 20, tint) for line, tint in details[section]))
                detail.arrange(DOWN, buff=0.12).move_to([0, -2.2, 0])
                if detail.width > 13.2:
                    detail.scale_to_fit_width(13.2)
                self.add(heading)
                transition = min(frames, round(fps * 0.9))
                self.play(FadeIn(detail), *animations[section](), run_time=transition / fps)
                frames -= transition
            later = None
            if words.startswith("That difference"):
                later = [FadeOut(vectors), Transform(samples, cloud([(3.85, 0.9)], 0.2, AMBER, 1))]
            elif words.startswith("This regression loss"):
                later = [FadeOut(anchors), Transform(samples, cloud(modes, 0.2, AMBER, 1))]
            if later:
                transition = min(frames, round(fps * 0.9))
                self.play(*later, run_time=transition / fps)
                frames -= transition
            if frames:
                self.wait(frames / fps)
