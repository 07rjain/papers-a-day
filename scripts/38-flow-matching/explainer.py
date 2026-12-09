"""A single noise-to-data diagram, timed against the Piper narration cues."""
import json
import os

from manim import (
    Arrow, Axes, Create, DashedLine, Dot, FadeIn, FadeOut, Group,
    Line, ReplacementTransform, Scene, Text, Transform, UpdateFromAlphaFunc, VGroup, VMobject,
    linear,
)
import numpy as np

BLUE = "#69D9FF"
GOLD = "#FFCB70"
VIOLET = "#D3A5FF"
WHITE = "#F1F4F8"

LESSONS = [
    ("How can noise become an image?", "Flow Matching for Generative Modeling"),
    ("Setup · From noise to data", "Each dot represents one whole sample"),
    ("Setup · From noise to data", "Sampling ODE   dx/dt = v(t, x)"),
    ("1 · Learn local velocities", "Choose a data example, noise and a time"),
    ("1 · Learn local velocities", "Conditional target   u = dψₜ(x₀)/dt"),
    ("1 · Learn local velocities", "Training   minimize squared velocity error"),
    ("2 · Average at each position", "Two possible targets at the same (t, x)"),
    ("2 · Average at each position", "Marginal velocity   u = E[target | t, x]"),
    ("2 · Average at each position", "Theorem 2   ∇ L(CFM) = ∇ L(FM)"),
    ("3 · Choose the path", "Diffusion   nonlinear mean and spread"),
    ("3 · Choose the path", "Conditional OT   ψₜ = [1 − (1 − σₘᵢₙ)t] x₀ + t x₁"),
    ("3 · Choose the path", "Straight conditional paths can yield a curved marginal flow"),
    ("4 · Measure the cost", "ImageNet 64 × 64 · unconditional · Table 1"),
    ("4 · Measure the cost", "ImageNet 64 × 64 · unconditional · Table 1"),
    ("4 · Measure the cost", "ImageNet 64 × 64 · unconditional · Table 1"),
    ("Choose a path. Learn its velocities.", "Generate by following the learned field"),
]


def label(value, size, color=WHITE):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def curve(start, end, bend, color):
    return VMobject(color=color, stroke_width=2.4).set_points_smoothly([
        path_point(start, end, bend, t) for t in np.linspace(0, 1, 25)
    ])


def path_point(start, end, bend, time):
    return (1 - time) * start + time * end + np.array([0, bend * np.sin(np.pi * time), 0])


class FlowMatching(Scene):
    def construct(self):
        self.camera.background_color = "#000000"
        times = json.loads(os.environ["FLOW_DURATIONS"])
        assert len(times) == len(LESSONS)
        axes = Axes(x_range=[0, 1, 0.25], y_range=[-1, 1, 1], x_length=8.5, y_length=3.35,
                    tips=False, axis_config={"include_ticks": False, "stroke_opacity": 0.25})
        axes.shift([-0.5, 0.05, 0])
        left = axes.c2p(0, 0)
        right = axes.c2p(1, 0)
        rng = np.random.default_rng(38)
        seeds = rng.normal(0, 0.53, 26).clip(-1.04, 1.04)
        def marginal_velocity(y, t):
            sigma = 1 - 0.82 * t
            centers = np.array([-0.86, 0.86])
            residuals = y - t * centers
            log_weights = -residuals**2 / (2 * sigma**2)
            weights = np.exp(log_weights - max(log_weights))
            return np.average(centers - 0.82 * residuals / sigma, weights=weights)

        def sample_path(seed):
            y = seed
            points = [left + [0, y, 0]]
            step = 1 / 64
            for index in range(64):
                t = index * step
                mid = y + step * marginal_velocity(y, t) / 2
                y += step * marginal_velocity(mid, t + step / 2)
                points.append(left + (t + step) * (right - left) + [0, y, 0])
            return np.array(points)

        trajectories = np.array([sample_path(seed) for seed in seeds])
        starts = trajectories[:, 0]
        ends = trajectories[:, -1]

        def advance(cloud, progress):
            step = progress * (trajectories.shape[1] - 1)
            index = min(int(step), trajectories.shape[1] - 2)
            fraction = step - index
            positions = (1 - fraction) * trajectories[:, index] + fraction * trajectories[:, index + 1]
            for dot, position in zip(cloud, positions):
                dot.move_to(position)
        dots = VGroup(*(Dot(point, radius=0.036, color=BLUE) for point in starts))
        targets = VGroup(*(Dot(point, radius=0.026, color=GOLD, fill_opacity=0.65) for point in ends))
        legend = VGroup()
        for index, (name, color) in enumerate([("Noise / state", BLUE), ("Conditional path", GOLD),
                                                ("Marginal field", VIOLET)]):
            y = 1.02 - index * 0.44
            legend.add(Dot([4.3, y, 0], color=color, radius=0.054),
                       label(name, 19, color).move_to([4.47, y, 0], aligned_edge=[-1, 0, 0]))
        diagram = Group(axes, dots, targets, legend,
                        label("Noise · t = 0", 22, BLUE).move_to(left + [0, -1.95, 0]),
                        label("Data · t = 1", 22, GOLD).move_to(right + [0, -1.95, 0]),
                        label("Toy sample space", 17, "#A4ACBB").move_to([4.92, -0.84, 0]))
        header = label(LESSONS[0][0], 38).move_to([-6.45, 3.28, 0], aligned_edge=[-1, 0, 0])
        subtitle = label(LESSONS[0][1], 25, "#BFCBDD").move_to([-6.45, 2.67, 0], aligned_edge=[-1, 0, 0])
        self.add(diagram, header, subtitle)

        paths = VGroup(*(VMobject(color=VIOLET, stroke_width=2.4).set_points_as_corners(points)
                         for points in trajectories[::3]))
        probe_start, probe_end = left + [0, -0.75, 0], right + [0, 0.75, 0]
        probe = path_point(probe_start, probe_end, 0, 0.49)
        straight = Line(probe_start, probe_end, color=GOLD, stroke_width=4)
        bent = curve(probe_start, probe_end, -0.95, BLUE).set_stroke(width=4)
        marker = Dot(probe, radius=0.082, color=BLUE)
        arrow_one = Arrow(probe, probe + 0.16 * (probe_end - probe_start), color=GOLD, buff=0)
        arrow_two = Arrow(probe, probe + [1.05, -0.88, 0], color=GOLD, buff=0)
        average = Arrow(probe, probe + 0.75 * (arrow_one.get_end() - probe)
                        + 0.25 * (arrow_two.get_end() - probe), color=VIOLET, buff=0, stroke_width=8)
        crossing = DashedLine(probe - [2.4, -0.6, 0], probe + [2.4, -0.6, 0], color=GOLD)
        results = [
            label("Model calls   187 → 138", 26, VIOLET).move_to([0, 1.87, 0]),
            label("FID   16.88 → 14.45", 24, GOLD).move_to([0, 1.36, 0]),
            label("NLL   3.33 → 3.31 bits/dim", 24, BLUE).move_to([0, 0.86, 0]),
        ]
        for index, (duration, (heading, detail)) in enumerate(zip(times, LESSONS)):
            changes = []
            if index:
                changes = [
                    Transform(header, label(heading, 38).move_to([-6.45, 3.28, 0], aligned_edge=[-1, 0, 0])),
                    Transform(subtitle, label(detail, 25, "#BFCBDD").move_to(
                        [-6.45, 2.67, 0], aligned_edge=[-1, 0, 0])),
                ]
            if index in (2, 15):
                if index == 15:
                    for dot, start in zip(dots, starts):
                        dot.move_to(start)
                    changes.extend(FadeOut(item) for item in results)
                else:
                    changes.append(Create(paths))
                self.play(*changes, run_time=0.75)
                self.play(UpdateFromAlphaFunc(dots, advance),
                          run_time=duration - 1.25, rate_func=linear)
                self.wait(0.5)
                continue
            if index == 3:
                changes.extend([FadeOut(paths), Create(straight), FadeIn(marker)])
            if index == 4:
                changes.append(Create(arrow_one))
            if index == 6:
                changes.extend([Create(crossing), Create(arrow_two)])
            if index == 7:
                changes.append(Create(average))
            if index == 9:
                changes.extend(FadeOut(item) for item in [crossing, arrow_one, arrow_two, average, marker])
                changes.append(ReplacementTransform(straight, bent))
            if index == 10:
                changes.append(Create(straight))
            if index == 11:
                changes.extend([FadeOut(bent), FadeOut(straight), FadeIn(paths)])
            if index == 12:
                changes.extend([FadeOut(paths), FadeIn(results[0])])
            if index in (13, 14):
                changes.append(FadeIn(results[index - 12]))
            if changes:
                self.play(*changes, run_time=0.75)
                self.wait(duration - 0.75)
            else:
                self.wait(duration)
