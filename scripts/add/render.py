"""Render the narration-timed ADD training diagram in Manim Community."""
import json
import os
import textwrap
from pathlib import Path

from manim import Arrow, Create, DOWN, FadeIn, FadeOut, LEFT, Rectangle, RIGHT, Scene, Text, UP, VGroup, config

config.background_color = "#000000"
TEAL, AMBER, LILAC, GRAY = "#69e7c8", "#ffc381", "#c5afff", "#b8c5d5"


def label(value, size, color="#ffffff"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def node(value, x, y, color, width=3.1):
    frame = Rectangle(width=width, height=0.58, color=color, stroke_width=2)
    text = label(value, 21, color)
    if text.width > width - 0.3:
        text.scale_to_fit_width(width - 0.3)
    return VGroup(frame, text).move_to([x, y, 0])


def arrow(start, end, color):
    return Arrow([*start, 0], [*end, 0], color=color, buff=0.06, stroke_width=3,
                 max_tip_length_to_length_ratio=0.22)


class ADD(Scene):
    def construct(self):
        story = Path(__file__).with_name("story.txt").read_text().strip().split("\n\n")
        work = Path(os.environ["ADD_WORK"])
        cues = json.loads((work / "cues.json").read_text())

        legend = VGroup(label("● Student", 19, TEAL), label("● Score distillation", 19, AMBER),
                        label("● Adversarial loss", 19, LILAC)).arrange(RIGHT, buff=0.48)
        legend.to_corner(UP + RIGHT, buff=0.45)
        caption_box = Rectangle(width=13, height=0.96, stroke_width=0, fill_color="#131a25",
                                fill_opacity=1).move_to(DOWN * 3.42)
        student = VGroup(node("Noisy input + prompt", -4.7, 1.65, TEAL),
                         node("Student generator", 0, 1.65, TEAL),
                         node("Clean prediction", 4.7, 1.65, TEAL),
                         arrow((-3.15, 1.65), (-1.55, 1.65), TEAL),
                         arrow((1.55, 1.65), (3.15, 1.65), TEAL))
        teacher = VGroup(node("Frozen diffusion teacher", -4.45, 0.18, AMBER, 3.65),
                         label("Re-noise the prediction", 19, AMBER).move_to([-4.45, 0.83, 0]),
                         arrow((3.75, 1.35), (-2.62, 0.25), AMBER),
                         label("Clean target → student loss", 19, AMBER).move_to([-4.45, -0.5, 0]))
        critic = VGroup(node("Frozen feature network", 4.4, 0.18, LILAC, 3.55),
                        node("Trainable discriminator heads", 4.4, -0.91, LILAC, 3.9),
                        arrow((4.7, 1.35), (4.4, 0.49), LILAC),
                        arrow((4.4, -0.13), (4.4, -0.6), LILAC),
                        label("Real images", 19, LILAC).move_to([0.85, 0.18, 0]),
                        arrow((1.65, 0.18), (2.62, 0.18), LILAC),
                        label("Realism feedback → student loss", 19, LILAC).move_to([4.4, -1.5, 0]))
        self.add(student, legend, caption_box)

        details = [
            [("Many denoising passes → one clean prediction?", GRAY)],
            [("Initialize the student from a pretrained diffusion model", TEAL)],
            [("Score loss ≈ weighted squared distance to the teacher’s clean target", AMBER)],
            [("Student loss = adversarial loss + 2.5 × distillation loss", LILAC)],
            [("Table 2 · ADD-M · 1 step · 0.09 s · FID 19.7 · CLIP 0.326", GRAY),
             ("Figure 6 · ADD-XL (4 steps) preferred over SDXL Base (50 steps)", TEAL)],
            [("Two training signals. One student at generation time.", TEAL)],
        ]
        animations = [
            lambda: [],
            lambda: [Create(Rectangle(width=3.34, height=0.82, color=TEAL, stroke_width=1)
                            .move_to([0, 1.65, 0]))],
            lambda: [FadeIn(teacher)],
            lambda: [FadeIn(critic)],
            lambda: [],
            lambda: [FadeOut(teacher), FadeOut(critic)],
        ]

        current = -1
        elapsed = 0
        heading = detail = caption = None
        fps = config.frame_rate
        for section, _, end, words in cues:
            if caption is not None:
                self.remove(caption)
            caption = label("\n".join(textwrap.wrap(words, 62)), 25).move_to(caption_box)
            self.add(caption)
            target = round(end * fps)
            frames = target - elapsed
            elapsed = target
            if section != current:
                if heading is not None:
                    self.remove(heading, detail)
                current = section
                heading = label(story[section].splitlines()[0], 38).to_corner(UP + LEFT, buff=0.45)
                heading.shift(DOWN * 0.52)
                detail = VGroup(*(label(line, 23, tint) for line, tint in details[section]))
                detail.arrange(DOWN, buff=0.19).move_to([0, -2.05, 0])
                self.add(heading)
                transition = min(frames, round(fps * 0.75))
                self.play(FadeIn(detail), *animations[section](), run_time=transition / fps)
                frames -= transition
            if frames:
                self.wait(frames / fps)
