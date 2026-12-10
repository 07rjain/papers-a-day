"""A single time-versus-position diagram carried through the narration."""
import json
import os

from manim import (
    Arrow, BLACK, BLUE_B, Circle, Create, Dot, DOWN, FadeIn, FadeOut, GRAY_B,
    LEFT, Line, ParametricFunction, RED_B, ReplacementTransform, RIGHT, Scene,
    Text, Transform, UL, UP, VGroup, WHITE, YELLOW,
)
import numpy as np


class RectifiedFlow(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        durations = json.loads(os.environ["RECTIFIED_DURATIONS"])
        headings = [
            "Can one prediction turn noise into an image?",
            "Setup · Pair noise and data",
            "Setup · Pair noise and data",
            "1 · Learn a single velocity field",
            "1 · Learn a single velocity field",
            "1 · Learn a single velocity field",
            "2 · Re-pair and train again",
            "2 · Re-pair and train again",
            "3 · Straighter paths need fewer steps",
            "3 · Straighter paths need fewer steps",
            "4 · One-call generation on CIFAR-10",
            "4 · One-call generation on CIFAR-10",
            "The lesson",
        ]
        notes = [
            "Rectified Flow  /  Liu, Gong & Liu  /  2022",
            "Toy diagram · time and one sample coordinate",
            "Training position  Xₜ = (1 − t) X₀ + t X₁     •     Target velocity  X₁ − X₀",
            "Regression at the same position and time averages competing velocities",
            "A unique flow trajectory has one velocity at each position and time",
            "Same endpoint distributions · different assignments",
            "New training pair  (Z₀, Z₁)  →  interpolate  →  regress again",
            "Exact straightness means constant velocity along each trajectory",
            "Euler update  z ← z + Δt · v(z, t)",
            "Distillation learns the teacher’s endpoint from the starting noise",
            "One Euler step · FID   378 → 12.21 → 8.15   (1-, 2-, 3-rectified)",
            "2-rectified + distillation   4.85 FID / 1 call     •     1-rectified RK45   2.58 / 127",
            "Straighter paths make generation cheaper.",
        ]

        def label(value, size=28, color=WHITE):
            return Text(value, font="DejaVu Sans", font_size=size, color=color)

        def point(t, y):
            return np.array([-4.4 + 8.8 * t, y + 0.25, 0])

        def pair(mode):
            def height(t):
                if mode == "cross":
                    return 1.12 * (1 - 2 * t)
                if mode == "bend":
                    return 1.12 - 2.0 * t * (1 - t)
                return 1.12

            color = {"cross": RED_B, "bend": BLUE_B, "straight": YELLOW}[mode]
            return VGroup(*(ParametricFunction(
                lambda t, sign=sign: point(t, sign * height(t)),
                t_range=[0, 1, 0.02], color=color, stroke_width=5,
            ) for sign in [1, -1]))

        def footer(value):
            return label(value, 25).move_to(DOWN * 2.38)

        def header(value):
            return label(value, 37).to_corner(UL, buff=0.46)

        legend = VGroup(label("●  Training pairs", 21, RED_B), label("●  ODE trajectories", 21, BLUE_B),
                        label("●  After reflow", 21, YELLOW)).arrange(RIGHT, buff=0.47).move_to(UP * 2.48)
        axis = Arrow(point(0, -1.65), point(1.05, -1.65), buff=0, color=GRAY_B, stroke_width=2)
        anchors = VGroup(*(Dot(point(t, y), radius=0.07) for t in (0, 1) for y in (-1.12, 1.12)))
        labels = VGroup(label("Noise  /  t = 0", 22).move_to(point(0, -2)),
                        label("Data  /  t = 1", 22).move_to(point(1, -2)))
        title, note, routes = header(headings[0]), footer(notes[0]), pair("cross")
        focus = Circle(radius=0.18, color=WHITE).move_to(point(0.5, 0))
        tangent = Arrow(point(0, 1.12), point(1, 1.12), buff=0, color=WHITE, stroke_width=3)
        miss = Arrow(point(0, 1.12), point(1, -0.88), buff=0, color=WHITE, stroke_width=3)
        self.add(title, legend, axis, labels, anchors, note)
        for i, duration in enumerate(durations):
            animations = []
            if i == 0:
                animations.append(Create(routes))
            if i and headings[i] != headings[i - 1]:
                new_title = header(headings[i])
                animations.extend([FadeOut(title), FadeIn(new_title)])
                title = new_title
            if i:
                new_note = footer(notes[i])
                animations.extend([FadeOut(note), FadeIn(new_note)])
                note = new_note
            if i == 3:
                animations.append(FadeIn(focus))
            if i == 4:
                animations.extend([FadeOut(focus), Transform(routes, pair("bend"))])
            if i == 6:
                animations.append(Transform(routes, pair("straight")))
            if i == 8:
                animations.extend([Transform(routes, pair("bend")), FadeIn(miss)])
            if i == 9:
                animations.extend([Transform(routes, pair("straight")), ReplacementTransform(miss, tangent)])
            if i == 10:
                animations.append(FadeOut(tangent))
            self.play(*animations, run_time=1.25)
            self.wait(duration - 1.25)
