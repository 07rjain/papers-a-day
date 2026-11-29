"""Manim CE scene. Render from the directory containing Piper's timing.json."""
import json
from math import exp
from pathlib import Path

from manim import (
    DOWN, LEFT, RIGHT, Arrow, Dot, FadeIn, FadeOut, Line, RoundedRectangle,
    Scene, Text, VGroup, VMobject, config,
)

BLUE, GOLD, PURPLE = "#74CAFF", "#FFCF7B", "#C2A5FF"
WHITE, GRAY = "#F1F5FA", "#A0AEC0"


def label(value, size=28, color=WHITE):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def left_at(item, x, y):
    return item.move_to([x, y, 0], aligned_edge=LEFT)


def card(text, x, y, width, color):
    box = RoundedRectangle(
        width=width, height=0.78, corner_radius=0.11, color=color,
        stroke_width=2, fill_color="#121722", fill_opacity=1,
    ).move_to([x, y, 0])
    return VGroup(box, label(text, 24, color).move_to(box))


def bell_curve():
    axis = Line([-4.72, -1.97, 0], [-1.15, -1.97, 0], color=GRAY, stroke_width=1)
    curve = VMobject(color=BLUE, stroke_width=2)
    curve.set_points_smoothly([
        [-2.93 + z * 1.74, -1.97 + 0.60 * exp(-4.5 * z * z), 0]
        for z in (step / 20 for step in range(-20, 21))
    ])
    levels = (-1, -.696, -.525, -.395, -.284, -.185, -.091, 0,
              .080, .161, .246, .338, .441, .563, .723, 1)
    dots = [Dot([-2.93 + z * 1.74, -1.97, 0], radius=0.032, color=BLUE) for z in levels]
    return VGroup(axis, curve, *dots, label("NF4 levels / normal reference", 18, BLUE).move_to([-2.93, -2.23, 0]))


class QLoRA(Scene):
    def construct(self):
        self.camera.background_color = "#000000"
        timing = json.loads(Path("timing.json").read_text())
        x = card("Input X", -5.52, 0.82, 1.62, GRAY)
        base = card("Pretrained weights", -2.38, 1.54, 3.36, BLUE)
        adapter = card("LoRA · L₁ L₂", -2.38, 0.10, 3.36, GOLD)
        add = card("+", 0.39, 0.82, 0.66, WHITE)
        output = card("Output Y", 2.02, 0.82, 1.55, GRAY)
        connectors = VGroup(
            Arrow(x.get_right(), base.get_left(), buff=0.08, color=BLUE),
            Arrow(x.get_right(), adapter.get_left(), buff=0.08, color=GOLD),
            Arrow(base.get_right(), add.get_left(), buff=0.08, color=BLUE),
            Arrow(adapter.get_right(), add.get_left(), buff=0.08, color=GOLD),
            Arrow(add.get_right(), output.get_left(), buff=0.08, color=GRAY),
        )
        legend = VGroup(*[
            label("●  " + name, 22, color)
            for name, color in (("Frozen weights", BLUE), ("Trainable adapter", GOLD), ("Optimizer state", PURPLE))
        ]).arrange(DOWN, aligned_edge=LEFT, buff=0.29)
        left_at(legend, 3.47, 1.43)
        divider = Line([3.20, -2.42, 0], [3.20, 2.28, 0], color="#324153", stroke_width=1)
        self.add(x, base, adapter, add, output, connectors, legend, divider)

        notes = [
            [("65 billion weights", "LLaMA 65B"), ("Over 780 GB", "Conventional 16-bit fine-tuning"),
             ("One 48 GB GPU", "QLoRA fine-tuning")],
            [("One input, two paths", "Both paths receive X."), ("Low-rank adapter", "L₁ and L₂ are small trainable matrices."),
             ("Layer output", "Y = XW + sXL₁L₂  ·  s scales the adapter")],
            [("16 choices", "4 bits per stored weight"), ("NormalFloat", "More representable values near zero"),
             ("Dequantize for arithmetic", "64 weights per block · compute with BF16")],
            [("FP32 scale overhead", "32 / 64 = 0.500 bits per weight"),
             ("FP8 scale + shared FP32 scale", "8 / 64 + 32 / (64 × 256) ≈ 0.127 bits per weight"),
             ("≈ 3 GB saved at 65B", "(0.500 − 0.127) × 65B / 8 ≈ 3 GB")],
            [("A long batch raises the peak", "Optimizer state can leave GPU memory."),
             ("GPU ⇄ CPU RAM", "Unified memory migrates optimizer pages."),
             ("Layer arithmetic stays on GPU", "Optimizer pages return when needed.")],
            [("5-shot MMLU · Table 4", "53.1% QLoRA  /  53.0% BF16 LoRA"),
             ("Vicuna benchmark · Table 6", "Guanaco 65B · 99.3% of ChatGPT’s score"),
             ("GPT-4 judged the answers", "95% confidence interval: ±4.4 percentage points")],
            [("Store compactly. Compute in BF16.", "Train the small adapter.")],
        ]
        base_names = {(1, 2): "Frozen base · W", (2, 0): "Frozen base · NF4",
                      (2, 2): "NF4 → BF16", (3, 1): "NF4 + 8-bit scales"}
        header = note = detail = None
        elapsed = 0.0
        frame = 0
        fps = config.frame_rate
        for section_index, section in enumerate(timing):
            for beat, (duration, (title, explanation)) in enumerate(
                zip(section["lines"], notes[section_index], strict=True)
            ):
                animations = []
                if beat == 0:
                    next_header = left_at(label(section["title"], 38), -6.36, 3.13)
                    if header:
                        animations.append(FadeOut(header))
                    animations.append(FadeIn(next_header))
                    header = next_header

                name = base_names.get((section_index, beat))
                if name:
                    next_label = label(name, 24, BLUE).move_to(base[0])
                    animations.extend((FadeOut(base[1]), FadeIn(next_label)))
                    base.remove(base[1])
                    base.add(next_label)

                if (section_index, beat) == (2, 1):
                    detail = bell_curve()
                    detail.scale(0.78).move_to([4.92, -1.18, 0])
                    animations.append(FadeIn(detail))
                if (section_index, beat) == (3, 0):
                    animations.append(FadeOut(detail))
                if (section_index, beat) == (4, 0):
                    detail = card("Optimizer state", 4.83, -0.29, 2.71, PURPLE)
                    animations.append(FadeIn(detail))
                if (section_index, beat) == (4, 1):
                    ram = card("CPU RAM", 4.83, -1.72, 2.71, PURPLE)
                    down = Arrow(detail.get_bottom(), ram.get_top(), buff=0.02, color=PURPLE)
                    animations.extend((FadeIn(ram), FadeIn(down)))
                if (section_index, beat) == (4, 2):
                    up = Arrow(ram.get_top(), detail.get_bottom(), buff=0.02, color=PURPLE)
                    animations.extend((FadeOut(down), FadeIn(up)))
                if (section_index, beat) == (5, 0):
                    animations.extend((FadeOut(ram), FadeOut(up), FadeOut(detail)))

                accent = {1: GOLD, 2: BLUE, 3: BLUE, 4: PURPLE}.get(section_index, WHITE)
                y = -1.04 if section_index == 2 else -1.65
                next_note = VGroup(label(title, 30, accent), label(explanation, 23))
                next_note.arrange(DOWN, aligned_edge=LEFT, buff=0.16)
                left_at(next_note, -6.36, y)
                if note:
                    animations.append(FadeOut(note))
                animations.append(FadeIn(next_note, shift=0.08 * RIGHT))
                note = next_note
                # Align each cue to the narration, rounded to the render frame rate.
                elapsed += duration
                next_frame = round(elapsed * fps)
                transition = round(0.30 * fps)
                self.play(*animations, run_time=transition / fps)
                self.wait((next_frame - frame - transition + 0.001) / fps)
                frame = next_frame
