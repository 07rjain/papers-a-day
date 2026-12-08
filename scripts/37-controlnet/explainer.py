"""Render the ControlNet explainer using the narration timings from render.py."""

import json
import os

from manim import (
    Arrow, Circle, Dot, FadeIn, FadeOut, Indicate, Line, MoveAlongPath,
    ReplacementTransform, RoundedRectangle, Scene, Text, VGroup, VMobject, WHITE, config,
)

BLUE = "#73D8FF"
PURPLE = "#C4A0FF"
GOLD = "#FFD375"
MUTED = "#B4BBC8"
config.background_color = "#000000"


def label(value, size, x, y, color=WHITE):
    return Text(value, font="DejaVu Sans", font_size=size, color=color).move_to([x, y, 0])


def left(value, size, y, color=WHITE):
    item = label(value, size, 0, y, color)
    return item.set_x(-6.45 + item.width / 2)


def box(value, x, y, width, color):
    frame = RoundedRectangle(width=width, height=0.68, corner_radius=0.12,
                             stroke_width=2.2, color=color, fill_color=color, fill_opacity=0.1)
    return VGroup(frame.move_to([x, y, 0]), label(value, 24, x, y, color))


def wire(x1, y1, x2, y2, color=MUTED):
    return Line([x1, y1, 0], [x2, y2, 0], color=color, stroke_width=2.5)


def arrow(x1, y1, x2, y2, color=MUTED):
    return Arrow([x1, y1, 0], [x2, y2, 0], buff=0, color=color,
                 stroke_width=2.5, max_tip_length_to_length_ratio=0.22, tip_length=0.15)


class ControlNet(Scene):
    def construct(self):
        durations = json.loads(os.environ["CONTROLNET_DURATIONS"])
        headers = {
            0: "How do you tell an image model where to draw?",
            3: "Setup · A pretrained denoiser",
            5: "1 · Copy the encoder and freeze the original",
            9: "2 · Start with a correction of zero",
            14: "3 · Learn to read spatial instructions",
            20: "Lesson · Keep the denoiser, learn the correction",
        }
        annotations = [
            ("ControlNet", "Zhang, Rao & Agrawala · ICCV 2023"),
            ("Text describes the scene", "A pose map gives the body a location and shape"),
            ("A spatial condition enters a separate branch", "Schematic of one connection in the denoiser"),
            ("Inputs at each denoising step", "Noisy latent features x · timestep · text"),
            ("Frozen route (blue)", "Encoder features are reused by the decoder at several scales"),
            ("Trainable route (purple)", "Initialize the copy with the original weights"),
            ("12 encoder blocks + 1 middle block", "Figure 3 · the original decoder receives the sums"),
            ("The condition enters through Z₁", "Project spatial features before adding them to x"),
            ("The correction exits through Z₂", "Add it to the corresponding frozen feature map"),
            ("y꜀ = F(x; Θ) + Z₂(F(x + Z₁(c); Θ꜀))", "Equation 2 · each Z has its own weights and bias"),
            ("Z₁(c) = 0    and    Z₂(features) = 0", "At initialization"),
            ("y꜀ = F(x; Θ)", "Equation 3 · the original feature map is preserved"),
            ("Z₂(h) = W₂h + b₂", "For nonzero h, changing W₂ can change the correction"),
            ("The copied encoder can now receive gradients", "After the output weights move away from zero"),
            ("Canny edges · depth", "Contour locations and relative distance provide different cues"),
            ("Pose · scribbles", "Joint locations and rough strokes guide different aspects of layout"),
            ("50% of training prompts replaced with empty strings", "Section 3.3 · train with the same noise-prediction objective"),
            ("4.28 / 5 vs. 4.09 / 5 for sketch fidelity", "Table 1 · average user rank, ControlNet vs. ControlNet-lite"),
            ("Random initialization struggled with weak text", "Figure 8 · qualitative comparison on sketches"),
            ("Depth correction + pose correction", "Figure 6 · outputs can be added at matching connections"),
            ("Keep the base features. Add a learned spatial correction.", "ControlNet · Adding Conditional Control to Text-to-Image Diffusion Models"),
        ]
        legend = VGroup(left("●  Frozen model", 23, 2.64, BLUE),
                        label("●  Trainable copy", 23, -1.02, 2.64, PURPLE),
                        label("●  Zero-initialized connectors", 23, 3.24, 2.64, GOLD))
        base = box("Frozen block F", -1.8, 1.18, 2.80, BLUE)
        copy = box("Trainable copy F", -1.8, -0.22, 2.80, PURPLE)
        source = box("Input x", -5.24, 1.18, 1.45, MUTED)
        condition = box("Condition c", -5.24, -1.38, 2.08, GOLD)
        entry = box("Z₁", -3.58, -1.38, 0.67, GOLD)
        exit_gate = box("Z₂", 0.90, -0.22, 0.80, GOLD)
        merge = VGroup(Circle(radius=0.24, color=WHITE).move_to([2.50, 1.18, 0]),
                       label("+", 24, 2.50, 1.18))
        input_sum = VGroup(Circle(radius=0.11, color=GOLD).move_to([-3.58, -0.22, 0]),
                           label("+", 12, -3.58, -0.22, GOLD))
        decoder = box("To decoder", 4.76, 1.18, 2.14, BLUE)
        flow = VGroup(
            arrow(-4.52, 1.18, -3.20, 1.18, BLUE),
            arrow(-0.4, 1.18, 2.25, 1.18, BLUE),
            arrow(2.74, 1.18, 3.69, 1.18, BLUE),
            wire(-4.31, 1.18, -4.31, -0.22, PURPLE),
            wire(-4.31, -0.22, -3.69, -0.22, PURPLE),
            arrow(-3.47, -0.22, -3.20, -0.22, PURPLE),
            arrow(-4.20, -1.38, -3.92, -1.38, GOLD),
            wire(-3.58, -1.04, -3.58, -0.53, GOLD),
            arrow(-3.58, -0.53, -3.58, -0.33, GOLD),
            arrow(-0.4, -0.22, 0.50, -0.22, PURPLE),
            wire(1.30, -0.22, 2.50, -0.22, GOLD),
            arrow(2.50, -0.22, 2.50, 0.94, GOLD),
        )
        diagram = VGroup(flow, base, copy, source, condition, entry, exit_gate, input_sum, merge, decoder)
        focus = {
            1: condition, 3: source, 4: base, 5: copy, 6: decoder, 7: entry,
            8: exit_gate, 9: VGroup(entry, exit_gate), 10: VGroup(entry, exit_gate),
            11: VGroup(base, merge), 12: exit_gate, 13: copy, 14: condition,
            15: condition, 16: copy, 18: VGroup(entry, exit_gate), 19: merge, 20: decoder,
        }
        states = {
            5: ("Copied weights", PURPLE), 10: ("Correction = 0", GOLD),
            12: ("Output connector learns", GOLD), 13: ("Gradients reach the copy", PURPLE),
            14: ("Edges or depth", GOLD), 15: ("Pose or scribbles", GOLD),
            17: ("Sketch fidelity study", GOLD), 19: ("Corrections sum", GOLD),
            20: ("Learned correction", GOLD),
        }
        routes = {
            4: ([[-4.5, 1.18, 0], [3.65, 1.18, 0]], BLUE),
            7: ([[-4.20, -1.38, 0], [-3.58, -1.38, 0], [-3.58, -0.22, 0]], GOLD),
            10: ([[-4.5, 1.18, 0], [3.65, 1.18, 0]], BLUE),
            13: ([[-0.4, -0.22, 0], [2.50, -0.22, 0], [2.50, 0.94, 0]], GOLD),
            19: ([[-0.4, -0.22, 0], [2.50, -0.22, 0], [2.50, 0.94, 0]], GOLD),
        }
        header = detail = state = None
        for index, seconds in enumerate(durations):
            animations = []
            if index == 0:
                animations.extend([FadeIn(diagram), FadeIn(legend)])
            if index in headers:
                target = left(headers[index], 37, 3.38)
                animations.append(ReplacementTransform(header, target) if header else FadeIn(target))
                header = target
            headline, note = annotations[index]
            target = VGroup(left(headline, 28, -1.97), left(note, 21, -2.41, MUTED))
            animations.append(ReplacementTransform(detail, target) if detail else FadeIn(target))
            detail = target
            if index in states:
                value, color = states[index]
                target = label(value, 19, 3.65, -0.77, color)
                animations.append(ReplacementTransform(state, target) if state else FadeIn(target))
                state = target
            self.play(*animations, run_time=0.5)
            if index in routes:
                points, color = routes[index]
                path = VMobject().set_points_as_corners(points)
                pulse = Dot(points[0], radius=0.075, color=color).set_z_index(2)
                self.play(MoveAlongPath(pulse, path), run_time=1)
                self.play(FadeOut(pulse), run_time=0.125)
                self.wait(seconds - 1.625)
            elif index in focus:
                self.play(Indicate(focus[index], color=WHITE, scale_factor=1.07), run_time=0.75)
                self.wait(seconds - 1.25)
            else:
                self.wait(seconds - 0.5)
