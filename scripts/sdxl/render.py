"""Render the narration-timed SDXL pipeline with Manim Community."""
import json
import os
import textwrap
from pathlib import Path

from manim import (
    Arrow, DashedLine, DOWN, FadeIn, FadeOut, LEFT, Rectangle, RIGHT,
    RoundedRectangle, Scene, Text, UP, VGroup, config,
)

config.background_color = "#000000"
work = Path(os.environ["SDXL_WORK"])
TEXT, FRAME, REFINE = "#69e7c8", "#ffc381", "#c5afff"
MUTED = "#bdc8d8"


def label(value, size, color="#ffffff"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def box(title, subtitle, tint, x):
    border = RoundedRectangle(width=2.75, height=1.48, corner_radius=0.15,
                              stroke_color=tint, stroke_width=2)
    copy = VGroup(label(title, 23, tint), label(subtitle, 17, MUTED)).arrange(DOWN, buff=0.18)
    return VGroup(border, copy).move_to([x, 0.3, 0])


def panel(lines):
    return VGroup(*(label(line, 24 if index == 0 else 20, tint)
                    for index, (line, tint) in enumerate(lines))).arrange(DOWN, buff=0.15).move_to(DOWN * 1.86)


class SDXL(Scene):
    def construct(self):
        story = Path(__file__).with_name("story.txt").read_text().strip().split("\n\n")
        cues = json.loads((work / "cues.json").read_text())
        nodes = [
            box("Prompt", "Wide lighthouse photo", TEXT, -5.15),
            box("Base denoiser", "Noise → image latent", FRAME, -1.72),
            box("Optional refiner", "Re-noise → denoise", REFINE, 1.72),
            box("Decoder", "Latent → pixels", MUTED, 5.15),
        ]
        arrows = [Arrow(a.get_right(), b.get_left(), buff=0.07, color=MUTED,
                        stroke_width=2, max_tip_length_to_length_ratio=0.28)
                  for a, b in zip(nodes, nodes[1:])]
        bypass = VGroup(
            DashedLine([-1.72, 1.65, 0], [5.15, 1.65, 0], color=MUTED, stroke_width=2),
            DashedLine([-1.72, 1.04, 0], [-1.72, 1.65, 0], color=MUTED, stroke_width=2),
            Arrow([5.15, 1.65, 0], [5.15, 1.04, 0], buff=0, color=MUTED, stroke_width=2),
            label("Decode base directly", 17, MUTED).move_to([3.9, 1.92, 0]),
        )
        legend = VGroup(label("● Prompt features", 18, TEXT), label("● Framing", 18, FRAME),
                        label("● Refinement", 18, REFINE)).arrange(RIGHT, buff=0.4).to_corner(UP + RIGHT, buff=0.4)
        caption_bg = Rectangle(width=12.8, height=0.94, fill_color="#131a25",
                               fill_opacity=1, stroke_width=0).move_to(DOWN * 3.42)
        self.add(*nodes, *arrows, legend, caption_bg)
        subtitles = [
            [[("One image, three jobs", FRAME), ("Frame the lighthouse  ·  build the scene  ·  resolve fine detail", MUTED)]],
            [[("Start in compressed image space", FRAME), ("Random noise → denoised image latent → decoded pixels", MUTED)]],
            [[("2.6 billion parameters in the base U-Net", TEXT), ("CLIP ViT-L + OpenCLIP ViT-bigG → combined text features", MUTED)]],
            [[("Original size = (height, width)", FRAME), ("Crop offset = (pixels from top, pixels from left)", MUTED)],
             [("Target shape comes from a training bucket", FRAME), ("Landscape   ▭      Square   □      Portrait   ▯       Area ≈ 1024 × 1024 pixels", MUTED)]],
            [[("Same prompt · same latent space", REFINE), ("Base latent + noise → refiner → decoder", MUTED)],
             [("A better autoencoder preserves fine detail", REFINE), ("It learns to compress and reconstruct images", MUTED)]],
            [[("Share of picks in the four-way study", REFINE), ("SDXL + refiner 48.44%   ·   SDXL base 36.93%", MUTED),
              ("Stable Diffusion 1.5  7.91%   ·   Stable Diffusion 2.1  6.71%", MUTED)]],
            [[("Plan the frame, build the scene, polish the detail.", TEXT)]],
        ]
        focus = [0, 1, 0, 1, 2, 2, 3]
        heading = caption = detail = marker = None
        section_index = beat = -1
        inputs = None
        elapsed_frames = 0
        fps = config.frame_rate
        for section, _, end, words in cues:
            first = section != section_index
            if first:
                section_index, beat = section, 0
            else:
                beat += 1
            if caption is not None:
                self.remove(caption)
            caption = label("\n".join(textwrap.wrap(words, 67)), 26).move_to(caption_bg)
            self.add(caption)
            target_frames = round(end * fps)
            duration = (target_frames - elapsed_frames) / fps
            elapsed_frames = target_frames
            changed = first or (len(subtitles[section]) > 1 and beat == 4)
            if changed:
                if first:
                    if heading is not None:
                        self.remove(heading)
                    heading = label(story[section].splitlines()[0], 38).to_corner(UP + LEFT, buff=0.45).shift(DOWN * 0.43)
                    self.add(heading)
                if detail is not None:
                    self.remove(detail, marker)
                detail = panel(subtitles[section][0 if first else 1])
                active = nodes[focus[section]]
                marker = Rectangle(width=2.4, height=0.045, stroke_width=0,
                                   fill_color=(TEXT, FRAME, REFINE, MUTED)[focus[section]],
                                   fill_opacity=1).next_to(active, UP, buff=0.26)
                transition = round(fps * 0.25) / fps
                reveals = [FadeIn(detail), FadeIn(marker)]
                if first and section in (2, 3):
                    if inputs is not None:
                        self.remove(inputs)
                    names = ("CLIP ViT-L", "OpenCLIP ViT-bigG") if section == 2 else ("Original size", "Crop offset", "Target size")
                    tint = TEXT if section == 2 else FRAME
                    tags = VGroup(*(label(name, 17, tint) for name in names)).arrange(RIGHT, buff=0.36)
                    tags.move_to([-1.72, 2.0, 0])
                    feed = Arrow([-1.72, 1.78, 0], [-1.72, 1.38, 0], buff=0, color=tint, stroke_width=2)
                    inputs = VGroup(tags, feed)
                    reveals.append(FadeIn(inputs))
                if first and section == 4:
                    self.remove(inputs)
                    reveals.append(FadeIn(bypass))
                self.play(*reveals, run_time=transition)
                self.wait(duration - transition, frozen_frame=True)
            else:
                self.wait(duration, frozen_frame=True)
        self.play(FadeOut(caption), run_time=0.25)
        self.wait(0.5)
