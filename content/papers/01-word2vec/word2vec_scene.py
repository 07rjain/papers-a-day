"""Render: WORD2VEC_TIMING=/path/to/timing.json manim -qh --fps 30 word2vec_scene.py Word2Vec."""
import json
import os
from pathlib import Path

from manim import (
    BLACK, WHITE, DOWN, LEFT, RIGHT, UL, Arrow, Dot, FadeIn, Line,
    RoundedRectangle, Scene, Text, Transform, VGroup,
)

CONTEXT = "#62D7F3"
CENTER = "#BCA4FF"
OFFSET = "#A9E77A"
MUTED = "#A6B3C6"
GRID = "#283548"


def label(value, x, y, size=26, color=WHITE):
    return Text(value, font="DejaVu Sans", font_size=size, color=color).move_to([x, y, 0])


def tile(word, x, color):
    box = RoundedRectangle(
        width=1.26, height=.55, corner_radius=.10,
        color=color, fill_color=color, fill_opacity=.13,
    ).move_to([x, .85, 0])
    return VGroup(box, label(word, x, .85, 22, color))


def arrow(start, end, color):
    return Arrow([*start, 0], [*end, 0], buff=0, color=color, stroke_width=4)


def window(center):
    words = ["my", "small", "puppy", "loves", "to", "chase", "balls"]
    return VGroup(*[
        tile(word, (i - 3) * 1.45, CENTER if i == center else
             CONTEXT if abs(i - center) <= 2 else MUTED)
        for i, word in enumerate(words)
    ])


def prediction(mode):
    positions = [-4.35, -2.9, 0, 1.45]
    if mode == "CBOW":
        return VGroup(
            *[arrow((x, .53), (-1.45, -.52), CONTEXT) for x in positions],
            label("average context → predict puppy", -1.45, -.98, 29, CENTER),
        )
    return VGroup(
        *[arrow((-1.45, .53), (x, -.52), CENTER) for x in positions],
        *[label(word, x, -.85, 22, CONTEXT)
          for word, x in zip(["my", "small", "loves", "to"], positions)],
        label("one context prediction per arrow", -1.45, -1.52, 25, MUTED),
    )


def vector_map(transfer):
    man, woman = (-2.6, -.9), (-.85, -.9)
    king, queen = (-1.2, .85), (.72, .95)
    grid = VGroup(
        *[Line([x, -1.38, 0], [x, 1.5, 0], color=GRID, stroke_width=1)
          for x in [-3, -2, -1, 0, 1, 2, 3]],
        *[Line([-3.4, y, 0], [3.4, y, 0], color=GRID, stroke_width=1)
          for y in [-1, 0, 1]],
    )
    words = VGroup(*[
        VGroup(Dot([*point, 0], color=CENTER), label(word, point[0], point[1] + .25, 23))
        for word, point in [("man", man), ("woman", woman), ("king", king), ("queen", queen)]
    ])
    offset = VGroup(arrow(man, woman, OFFSET), label("woman − man", -1.72, -1.25, 20, OFFSET))
    if transfer:
        offset.add(arrow(king, (.55, .85), OFFSET))
    return VGroup(grid, words, offset).shift(LEFT * .8)


def results(rows):
    return VGroup(*[Text(value, font="DejaVu Sans", font_size=size, color=color)
                    for value, size, color in rows]).arrange(
        DOWN, aligned_edge=LEFT, buff=.25,
    ).move_to([4.35, .1, 0])


class Word2Vec(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        sections = json.loads(Path(os.environ["WORD2VEC_TIMING"]).read_text())

        def heading(value):
            return Text(value, font="DejaVu Sans", font_size=37, weight="BOLD").to_corner(UL, buff=.55)

        title = heading(sections[0]["title"])
        legend = VGroup(*[
            label(value, 0, 0, 22, color)
            for value, color in [("■ Context", CONTEXT), ("■ Center / word vector", CENTER),
                                 ("■ Relationship offset", OFFSET)]
        ]).arrange(RIGHT, buff=.42)
        legend.move_to([0, 2.45, 0])
        rail = Line([-6.55, 2.05, 0], [6.55, 2.05, 0], color=GRID, stroke_width=2)
        diagram = vector_map(True)
        annotation = label("Toy vectors · king − man + woman ≈ queen", 0, -2.08, 26, OFFSET)
        self.add(title, legend, rail, diagram, annotation)

        events = {
            (0, 1): [Transform(annotation, label("A word vector is a list of numbers", 0, -2.08))],
            (1, 0): [Transform(diagram, window(2)),
                     Transform(annotation, label("Toy sentence · two words on either side", 0, -2.08))],
            (1, 1): [Transform(diagram, window(3))],
            (1, 2): [Transform(annotation, label("The sentence supplies both inputs and targets", 0, -2.08))],
            (2, 0): [Transform(diagram, VGroup(window(2), prediction("CBOW"))),
                     Transform(annotation, label("CBOW · context → center", 0, -2.08, 28, CONTEXT))],
            (2, 1): [Transform(diagram, VGroup(window(2), prediction("Skip-gram"))),
                     Transform(annotation, label("Skip-gram · center → context", 0, -2.08, 28, CENTER))],
            (2, 2): [Transform(annotation, label("Similar contexts supply similar training signals", 0, -2.08))],
            (3, 0): [Transform(diagram, vector_map(False)),
                     Transform(annotation, label("Toy vectors · same offset, different starting point", 0, -2.08))],
            (3, 1): [Transform(diagram, vector_map(True)),
                     Transform(annotation, label("king + (woman − man) ≈ queen", 0, -2.08, 30, OFFSET))],
            (3, 2): [Transform(annotation, label("Analogy test · highest cosine similarity wins", 0, -2.08))],
            (4, 0): [Transform(annotation, label("Table 3 · 320M words · 640 dimensions", 0, -2.08))],
            (5, 0): [Transform(annotation, label("Local prediction → useful word vectors", 0, -2.08, 30, OFFSET))],
        }
        metrics = results([
            ("Meaning analogies", 23, WHITE),
            ("55% Skip-gram", 29, OFFSET),
            ("24% CBOW", 26, MUTED),
        ])
        events[4, 0].append(FadeIn(metrics))
        events[4, 1] = [Transform(metrics, results([
            ("Grammar analogies", 23, WHITE),
            ("64% CBOW", 29, OFFSET),
            ("59% Skip-gram", 26, MUTED),
        ]))]
        events[4, 2] = [Transform(metrics, results([
            ("One pass · CBOW", 23, WHITE),
            ("1.6B words · 0.6 days", 25, OFFSET),
            ("36.1% overall", 26, WHITE),
        ])), Transform(annotation, label("Table 5 · 300 dimensions", 0, -2.08))]
        events[5, 0].append(Transform(metrics, results([
            ("Predict from context", 24, CONTEXT),
            ("Evaluate with analogies", 24, OFFSET),
        ])))

        elapsed_frames = 0
        elapsed = 0
        fps = self.camera.frame_rate
        transition_frames = round(.6 * fps)
        for section_index, section in enumerate(sections):
            for line_index, seconds in enumerate(section["lines"]):
                elapsed += seconds
                end_frame = round(elapsed * fps)
                animations = events.get((section_index, line_index), [])
                if section_index and line_index == 0:
                    animations = [*animations, Transform(title, heading(section["title"]))]
                if animations:
                    self.play(*animations, run_time=transition_frames / fps)
                    elapsed_frames += transition_frames
                self.wait((end_frame - elapsed_frames) / fps, frozen_frame=True)
                elapsed_frames = end_frame
