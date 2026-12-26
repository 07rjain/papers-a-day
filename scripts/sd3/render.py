"""Render a persistent, narration-timed SD3 diagram with Manim Community."""
import json
import math
import os
import textwrap
from pathlib import Path

from manim import (
    Arrow, Create, Dot, DOWN, FadeIn, FadeOut, LEFT, Line, Rectangle, RIGHT,
    RoundedRectangle, Scene, Text, UP, VGroup, VMobject, config,
)

config.background_color = "#000000"
work = Path(os.environ["SD3_WORK"])
ROUTE, TRAIN, PROMPT = "#69e7c8", "#ffc381", "#c5afff"
MUTED = "#bdc8d8"


def label(value, size, color="#ffffff"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def node(title, subtitle, x):
    border = RoundedRectangle(width=2.25, height=1.1, corner_radius=0.13,
                              stroke_color=ROUTE, stroke_width=2)
    copy = VGroup(label(title, 23), label(subtitle, 16, MUTED)).arrange(DOWN, buff=0.12)
    return VGroup(border, copy).move_to([x, 0, 0])


def connect(start, end, color=ROUTE):
    return Arrow(start, end, buff=0.08, color=color, stroke_width=2.4,
                 max_tip_length_to_length_ratio=0.23)


class SD3(Scene):
    def construct(self):
        story = Path(__file__).with_name("story.txt").read_text().strip().split("\n\n")
        cues = json.loads((work / "cues.json").read_text())
        nodes = [
            node("Noise", "Random grid", -5.15),
            node("MM-DiT", "Predict velocity", -1.72),
            node("Image latent", "Clean grid", 1.72),
            node("Decoder", "Image pixels", 5.15),
        ]
        arrows = [connect(a.get_right(), b.get_left()) for a, b in zip(nodes, nodes[1:])]
        legend = VGroup(label("● Image route", 18, ROUTE), label("● Training schedule", 18, TRAIN),
                        label("● Prompt features", 18, PROMPT)).arrange(RIGHT, buff=0.38)
        legend.to_corner(UP + RIGHT, buff=0.42)
        caption_bg = Rectangle(width=13, height=0.96, fill_color="#131a25",
                               fill_opacity=1, stroke_width=0).move_to(DOWN * 3.42)
        self.add(*nodes, *arrows, legend, caption_bg)

        straight = Line([-5.15, 1.1, 0], [1.72, 1.1, 0], color=ROUTE)
        curved = VMobject(color=MUTED, stroke_width=2)
        curved.set_points_smoothly([
            [-5.15 + 6.87 * t / 40, 1.1 + 0.62 * math.sin(math.pi * t / 40), 0]
            for t in range(41)
        ])
        route = VGroup(straight, curved,
                       label("Example learned route", 17, MUTED).move_to([-1.72, 2.0, 0]))
        samples = VGroup(*[
            Dot([-5.15 + 6.87 * t, 1.1, 0], radius=0.065, color=TRAIN)
            for t in (0.12, 0.26, 0.36, 0.42, 0.47, 0.5, 0.53, 0.58, 0.64, 0.74, 0.88)
        ])
        prompt = VGroup(
            label("Prompt  ·  two CLIP encoders + T5-XXL", 21, PROMPT).move_to([-1.72, 1.85, 0]),
            connect([-1.72, 0.92, 0], nodes[1].get_top(), PROMPT),
        )
        joint = label("Text weights   ↔   Joint attention   ↔   Image weights", 22, PROMPT)
        joint.move_to([-1.72, 1.06, 0])

        details = [
            [("A robot holding a sign that says HELLO", PROMPT)],
            [("16 numbers at each location in the compressed image grid", ROUTE)],
            [("Training line   z(t) = (1 − t) · image + t · noise", ROUTE),
             ("Generation follows the predicted velocity from t = 1 to t = 0.", MUTED)],
            [("Training sampler   t = sigmoid(N(0, 1))", TRAIN),
             ("Average rank  1.54 logit-normal   ·   5.67 uniform   |   Table 1", MUTED)],
            [("Separate weights prepare tokens for one shared attention operation", PROMPT)],
            [("Resolution shift   t′ = 3t / (1 + 2t)   at   1024 × 1024", TRAIN),
             ("QK-normalization keeps attention scores from growing out of control.", MUTED)],
            [("GenEval   0.74 SD3 (8B, 1024², DPO)   ·   0.67 DALL·E 3   |   Table 5", ROUTE),
             ("Without T5 vs full model   50% aesthetics   ·   46% prompts   ·   38% typography", PROMPT)],
            [("Practice the route. Let the prompt and picture exchange information.", ROUTE)],
        ]
        header = detail = caption = None
        section_index = -1
        elapsed_frames = 0
        fps = config.frame_rate
        for section, _, end, words in cues:
            if caption is not None:
                self.remove(caption)
            caption = label("\n".join(textwrap.wrap(words, 65)), 25).move_to(caption_bg)
            self.add(caption)
            target_frames = round(end * fps)
            duration = (target_frames - elapsed_frames) / fps
            elapsed_frames = target_frames
            if section != section_index:
                if header is not None:
                    self.remove(header, detail)
                section_index = section
                header = label(story[section].splitlines()[0], 38).to_corner(UP + LEFT, buff=0.45).shift(DOWN * 0.5)
                self.add(header)
                detail = VGroup(*(label(line, 22, tint) for line, tint in details[section]))
                detail.arrange(DOWN, buff=0.22).move_to(DOWN * 1.75)
                animations = [FadeIn(detail)]
                if section == 2:
                    animations.extend([Create(straight), Create(curved), FadeIn(route[2])])
                if section == 3:
                    animations.append(FadeIn(samples))
                if section == 4:
                    self.remove(straight, curved, route[2], samples)
                    animations.extend([FadeIn(prompt), FadeIn(joint)])
                transition = round(fps * 0.3) / fps
                self.play(*animations, run_time=transition)
                duration -= transition
            self.wait(duration, frozen_frame=True)
        self.play(FadeOut(caption), run_time=0.25)
        self.wait(0.5)
