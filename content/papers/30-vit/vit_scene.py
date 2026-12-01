"""Render with Manim CE. Set VIT_TIMING to the JSON produced by synthesize.py."""
import json
import os
from pathlib import Path

from manim import (
    Arrow, Create, FadeIn, FadeOut, Group, ImageMobject, Line, RoundedRectangle,
    Scene, SurroundingRectangle, Text, VGroup, BLACK, DOWN, LEFT, RIGHT, UL, UP,
)

BLUE = "#6edcff"
PURPLE = "#c5a5ff"
GREEN = "#a9e77a"
GRAY = "#aebacb"


def label(value, size=28, color="#ffffff"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def box(value, color, width=2.1):
    frame = RoundedRectangle(width=width, height=1.28, corner_radius=0.13,
                             color=color, stroke_width=2, fill_color=color, fill_opacity=0.09)
    return VGroup(frame, label(value, 23, color).move_to(frame))


class VisionTransformer(Scene):
    def construct(self):
        sections = json.loads(Path(os.environ["VIT_TIMING"]).read_text())
        self.camera.background_color = BLACK
        photo = ImageMobject(str(Path(__file__).resolve().parents[3] / "public/videos/30-vit/sample.jpg")).scale_to_fit_width(1.45)
        thumbnail = Group(photo, label("Image", 20, GRAY).next_to(photo, DOWN, buff=0.15))
        patches = box("16×16 patches", BLUE, 2.60)
        embeddings = box("Embeddings\n+ [class]", PURPLE)
        encoder = box("Transformer\nencoder", PURPLE)
        output = box("Label", GREEN, 1.35)
        pipeline = Group(thumbnail, patches, embeddings, encoder, output).arrange(RIGHT, buff=0.52).shift(UP * 0.30)
        arrows = VGroup(*(Arrow(a.get_right(), b.get_left(), buff=0.07, stroke_width=2,
                                 color=GRAY, max_tip_length_to_length_ratio=0.32)
                          for a, b in zip(pipeline, list(pipeline)[1:])))
        legend = VGroup(label("■  Image patches", 19, BLUE), label("■  Token processing", 19, PURPLE),
                        label("■  Prediction & results", 19, GREEN)).arrange(RIGHT, buff=0.68).to_edge(UP, buff=1.28)
        grid = VGroup()
        for index in range(1, 14):
            fraction = index / 14
            grid.add(Line(photo.get_corner(UL) + RIGHT * photo.width * fraction,
                          photo.get_corner(UL) + RIGHT * photo.width * fraction + DOWN * photo.height,
                          color=BLUE, stroke_width=0.8))
            grid.add(Line(photo.get_corner(UL) + DOWN * photo.height * fraction,
                          photo.get_corner(UL) + DOWN * photo.height * fraction + RIGHT * photo.width,
                          color=BLUE, stroke_width=0.8))
        notes = [
            ["Pixels in, one label out", "Image patches are the input sequence", "Follow the image through the encoder"],
            ["Split the image into non-overlapping squares", "(224 ÷ 16)² = 196 patches",
             "Flatten RGB values → shared linear projection", "Patch token = projected patch + position embedding",
             "197 tokens including [class]"],
            ["Self-attention mixes information across tokens", "Every patch can use local and distant context",
             "Classification head reads the final [class] state"],
            ["ImageNet-1k  ·  large ViT trails BiT ResNets",
             "ImageNet-21k narrows the gap  ·  JFT-300M puts large ViT ahead",
             "ViT-H/14   ·   ImageNet 88.55%   ·   ReaL 90.72%",
             "ViT-H/14   ·   CIFAR-100 94.55%   ·   VTAB (19) 77.63%",
             "ViT-L/16  680 vs. BiT-L  9,900 TPUv3-core-days  ·  Table 2"],
            ["At scale, the encoder can learn spatial patterns from patches."],
        ]
        focus = [[thumbnail, patches, output], [patches, patches, embeddings, embeddings, embeddings],
                 [encoder, encoder, output], [encoder, encoder, output, output, output], [pipeline]]
        self.add(pipeline, arrows, legend)
        heading = None
        detail = None
        highlight = None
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
                detail = label(notes[group][index], 27).move_to(DOWN * 1.55)
                highlight = SurroundingRectangle(focus[group][index], color=GREEN if group >= 3 else BLUE,
                                                 buff=0.13, stroke_width=2, corner_radius=0.15)
                animations.extend([FadeIn(detail), FadeIn(highlight)])
                if group == 1 and index == 0:
                    animations.append(Create(grid))
                self.play(*animations, run_time=0.45)
                self.wait(duration - 0.45)
