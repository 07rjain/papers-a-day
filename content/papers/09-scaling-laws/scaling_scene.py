"""Render with Manim CE at 1080p30 using timings from synthesize.py."""
import json
import os
from pathlib import Path

from manim import Axes, Create, Dot, DOWN, LEFT, ReplacementTransform, Scene, Text, VGroup, Write

MODEL = "#82CFFF"
DATA = "#FFC96E"
COMPUTE = "#B9A5FF"
MUTED = "#ADB6C7"

BEATS = [
    [(0, "Training budget → next-token test loss"),
     (0, "Lower loss means better next-token predictions")],
    [(1, "Log scale on both axes"),
     (1, "Model-size fit:  L ∝ N⁻⁰·⁰⁷⁶  ·  §1.2"),
     (2, "Separate fits for parameters, dataset tokens and compute  ·  §1.2")],
    [(3, "Fixed dataset size → diminishing returns"),
     (3, "8× parameters → roughly 5× dataset tokens  ·  §1.1"),
     (3, "Dataset size counts the text available. Training can reuse it.")],
    [(4, "Larger models can reach the same loss with fewer tokens  ·  Fig. 2"),
     (4, "10× compute → about 5× parameters and 2× tokens processed  ·  Fig. 14"),
     (5, "Far outside the experiments, the projected curves cross  ·  §6.3")],
    [(5, "Use scaling curves to plan. Check what limits the prediction.")],
]


def label(message, size, color="#F1F4FA"):
    return Text(message, font="DejaVu Sans", font_size=size, color=color)


class ScalingExplainer(Scene):
    def construct(self):
        sections = json.loads(Path(os.environ["SCALING_TIMING"]).read_text())
        self.camera.background_color = "#000000"
        axis = Axes(x_range=[0, 10, 2], y_range=[0, 5, 1], x_length=9.6, y_length=3.55,
                    axis_config={"color": MUTED, "stroke_width": 2, "include_tip": True})
        axis.move_to([.05, .24, 0])
        legend = VGroup(label("Parameters", 25, MODEL), label("Dataset tokens", 25, DATA),
                        label("Training compute", 25, COMPUTE)).arrange(buff=.65).move_to([0, 2.58, 0])
        self.add(
            label("KAPLAN ET AL.  /  SCALING LAWS FOR NEURAL LANGUAGE MODELS", 16, MUTED)
            .move_to([0, 3.68, 0]).to_edge(LEFT, buff=.62),
            legend,
            label("Test loss", 21, MUTED).next_to(axis.c2p(0, 5), LEFT, buff=.15),
            label("Scale →", 21, MUTED).next_to(axis.c2p(10, 0), DOWN, buff=.18),
            label("Schematic · see cited figures for measurements", 16, MUTED).move_to([0, -1.96, 0]),
        )
        model = axis.plot(lambda x: 4.25 - .32*x, x_range=[.45, 9.4], color=MODEL)
        data = axis.plot(lambda x: 4.77 - .39*x, x_range=[.45, 9.4], color=DATA)
        compute = axis.plot(lambda x: 3.28 - .18*x, x_range=[.45, 9.4], color=COMPUTE)
        limited = axis.plot(lambda x: 2.65 + 1.65*(1-x/10)**3, x_range=[.45, 9.4], color=MODEL)
        frontier = axis.plot(lambda x: 4.5 - .42*x, x_range=[.45, 9.4], color=COMPUTE)
        bound = axis.plot(lambda x: 3.73 - .29*x, x_range=[.45, 9.4], color=DATA)
        intersection = Dot(axis.c2p(.77/.13, 4.5-.42*(.77/.13)), color=DATA)
        initial_points = VGroup(*(Dot(axis.c2p(x, 4.25 - .32*x), color=MODEL, radius=.055)
                                 for x in (1, 3, 5, 7, 9)))
        header = None
        detail = None
        elapsed = 0
        frame = 0
        previous = -1
        for section, beats in zip(sections, BEATS, strict=True):
            for index, (duration, (stage, message)) in enumerate(zip(section["lines"], beats, strict=True)):
                animations = []
                if index == 0:
                    next_header = label(section["title"], 40).move_to([0, 3.2, 0]).to_edge(LEFT, buff=.62)
                    if header is None:
                        self.add(next_header)
                    else:
                        animations.append(ReplacementTransform(header, next_header))
                    header = next_header
                next_detail = label(message, 25).move_to([0, -2.52, 0])
                if detail is None:
                    self.add(next_detail)
                else:
                    animations.append(ReplacementTransform(detail, next_detail))
                detail = next_detail
                if stage != previous:
                    if stage == 0:
                        animations.extend([Create(axis), Create(initial_points)])
                    elif stage == 1:
                        self.remove(initial_points)
                        animations.append(Create(model))
                    elif stage == 2:
                        animations.extend([Create(data), Create(compute)])
                    elif stage == 3:
                        self.remove(compute, data)
                        animations.append(ReplacementTransform(model, limited))
                    elif stage == 4:
                        animations.append(ReplacementTransform(limited, frontier))
                    else:
                        animations.extend([Create(bound), Write(intersection)])
                elapsed += duration
                end_frame = round(elapsed * 30)
                self.play(*animations, run_time=.7)
                self.wait((end_frame - frame - 21) / 30)
                frame = end_frame
                previous = stage
