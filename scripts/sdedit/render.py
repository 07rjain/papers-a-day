"""Render the narration-timed SDEdit explainer with Manim Community."""
import json
import os
import textwrap
from pathlib import Path

import numpy as np
from manim import (
    Arrow, Circle, DOWN, FadeIn, FadeOut, ImageMobject, LEFT, ORIGIN,
    Rectangle, RIGHT, RoundedRectangle, Scene, Text, UP, VGroup, config,
)

config.background_color = "#000000"
work = Path(os.environ["SDEDIT_WORK"])
GUIDE, NOISE, RESULT = "#65e4c4", "#ffba81", "#beaaff"
MUTED = "#b4bed0"
FONT = "DejaVu Sans"


def label(value, size, color="#ffffff"):
    return Text(value, font=FONT, font_size=size, color=color)


def room(detail):
    """Illustrated bedroom, in blocks or with procedural shading."""
    y, x = np.indices((96, 128))
    floor = y > 62
    window = (x > 14) & (x < 43) & (y > 12) & (y < 51)
    bed = (y > 49) & (y < 79) & (x > 63 - (y - 49) * 0.6) & (x < 108)
    pillow = bed & (y < 59) & (x > 72) & (x < 100)
    pixels = np.full((96, 128, 3), [109., 127., 146.])
    pixels[floor] = [69, 61, 58]
    pixels[window] = [188, 227, 248]
    pixels[bed] = [152, 108, 159]
    pixels[pillow] = [230, 207, 204]
    if detail:
        pixels += ((96 - x) * 0.22 - y * 0.20)[..., None]
        pixels[floor] += (10 * np.cos((x[floor] + y[floor] / 3) / 4))[:, None]
        pixels[bed & ~pillow] += (8 * np.sin((x[bed & ~pillow] + y[bed & ~pillow]) / 3))[:, None]
        pixels[window & ((x == 29) | (y == 32))] = [100, 121, 145]
    return pixels


def image(pixels, center):
    return ImageMobject(np.clip(pixels, 0, 255).astype("uint8")).scale_to_fit_width(2.40).move_to(center)


class SDEdit(Scene):
    def construct(self):
        sections = Path(__file__).with_name("story.txt").read_text().strip().split("\n\n")
        cues = json.loads((work / "cues.json").read_text())
        centers = [np.array([x, 0.34, 0]) for x in (-5.1, -1.7, 1.7, 5.1)]
        rng = np.random.default_rng(53)
        random_pattern = rng.normal(0, 1, (96, 128, 3))
        guide, result = room(False), room(True)
        visuals = []
        for center, title, tint in zip(
            centers, ("Guide image", "Add noise to t₀", "Reverse SDE", "Edited output"),
            (GUIDE, NOISE, RESULT, RESULT),
        ):
            frame = RoundedRectangle(width=2.57, height=2.00, corner_radius=0.12,
                                     stroke_color=tint, stroke_width=2).move_to(center)
            text = label(title, 23, tint).next_to(frame, DOWN, buff=0.20)
            visuals.extend((frame, text))
        for start, stop in zip(centers, centers[1:]):
            visuals.append(Arrow(start + RIGHT * 1.32, stop + LEFT * 1.32, buff=0,
                                 stroke_width=2, color=MUTED, max_tip_length_to_length_ratio=0.24))
        legend = VGroup(*(VGroup(Circle(radius=0.055, color=tint, fill_opacity=1), label(name, 19, MUTED))
                          .arrange(RIGHT, buff=0.12)
                          for name, tint in (("Guide", GUIDE), ("Noise", NOISE), ("Denoising", RESULT))))
        legend.arrange(RIGHT, buff=0.48).to_corner(UP + RIGHT, buff=0.42)
        note = label("SDEdit  /  Meng et al. · ICLR 2022             Bedroom panels are schematic", 18, MUTED)
        note.next_to(ORIGIN, UP, buff=1.65)
        self.add(*visuals, legend, note, image(guide, centers[0]))
        captions_bg = Rectangle(width=12.8, height=0.95, fill_color="#111722",
                                fill_opacity=1, stroke_width=0).move_to(DOWN * 3.42)
        self.add(captions_bg)
        section_index = -1
        heading = caption = detail = None
        panels = []
        details = [
            ["A sketch gives the layout. The model supplies the detail."],
            ["VE forward noise   ·   x(t₀) = guide + σ(t₀) z,   z ~ N(0, I)",
             "Reverse sampling   ·   Start at t₀ and step toward 0",
             "Same guide + fresh randomness → another plausible image"],
            ["Low t₀   ·   More of the guide survives",
             "High t₀   ·   More freedom to redraw",
             "Figure 3   ·   Lower KID, larger squared pixel distance"],
            ["98.09% realism   ·   91.72% satisfaction",
             "Table 1   ·   Pairwise against StyleGAN2-ADA on LSUN Bedroom",
             "Table 2   ·   Bedroom KID   ·   0.0030 SDEdit  /  0.0464 e4e"],
            ["Set the noise level by deciding what must survive."],
        ]
        for section, start, end, words in cues:
            first = section != section_index
            if first:
                section_index = section
                if heading:
                    self.remove(heading)
                heading = label(sections[section].splitlines()[0], 38).to_corner(UP + LEFT, buff=0.46)
                heading.shift(DOWN * 0.36)
                self.add(heading)
                cue_index = 0

            fraction = min(cue_index // 2, len(details[section]) - 1)
            strength = [0.24, 0.50, (0.18, 0.77, 0.48)[fraction] if section == 2 else 0.50, 0.48, 0.35][section]
            if caption:
                self.remove(caption)
            caption = label("\n".join(textwrap.wrap(words, 68)), 27).move_to(captions_bg)
            if caption.width > 12:
                caption.scale_to_fit_width(12)
            self.add(caption)
            animated = first or (section in (1, 2, 3) and cue_index % 2 == 0)
            duration = end - start
            if animated:
                if detail:
                    self.remove(detail)
                detail = label(details[section][fraction], 29).move_to(DOWN * 1.92)
                self.add(detail)
                if panels:
                    self.remove(*panels)
                preview = result.copy()
                if strength > 0.7:
                    preview = np.roll(preview, 14, axis=1)
                panels = [
                    image(guide + random_pattern * strength * 135, centers[1]),
                    image(preview * 0.75 + guide * 0.25 + random_pattern * strength * 32, centers[2]),
                    image(preview, centers[3]),
                ]
                highlight = Circle(radius=0.07, color=NOISE, fill_opacity=1).move_to(centers[min(section + 1, 3)] + UP * 1.12)
                if duration > 0.7:
                    self.play(*(FadeIn(panel) for panel in panels), FadeIn(highlight), run_time=0.32)
                    self.wait(duration - 0.64)
                    self.play(FadeOut(highlight), run_time=0.32)
                else:
                    self.add(*panels)
                    self.wait(duration)
            else:
                self.wait(duration)
            cue_index += 1
        self.wait(0.5)
