"""Render with manim -r 1920,1080 --fps 24 and GPT3_TIMING set to timing.json."""
import json
import os
from pathlib import Path

from manim import (
    Arrow, BLACK, DOWN, FadeIn, FadeOut, LEFT, Line, RoundedRectangle,
    Scene, Text, Transform, UP, VGroup,
)

BLUE = "#8FC5FF"
GOLD = "#FFD38A"
GREEN = "#9EE9C0"
WHITE = "#F5F7FA"
MUTED = "#A6ABB7"
LEFT_EDGE = 6.35


def label(value, size=28, color=WHITE, mono=False):
    return Text(value, font="DejaVu Sans Mono" if mono else "DejaVu Sans",
                font_size=size, color=color)


def left_at(item, x, y):
    return item.move_to([x, y, 0], aligned_edge=LEFT)


def card(x, width, title, tint):
    border = RoundedRectangle(width=width, height=2.65, corner_radius=0.15,
                              stroke_color=tint, stroke_width=2,
                              fill_color="#11151C", fill_opacity=1).move_to([x, 0.45, 0])
    heading = left_at(label(title, 23, tint), x - width / 2 + 0.28, 1.43)
    return VGroup(border, heading)


def prompt(*lines):
    return VGroup(*(left_at(label(value, 24, color, mono=True), -6.03, 0.93 - 0.41 * index)
                    for index, (value, color) in enumerate(lines)))


def result(*lines):
    return VGroup(*(left_at(label(value, 26, color), 2.92, 0.9 - 0.54 * index)
                    for index, (value, color) in enumerate(lines)))


class GPT3Explainer(Scene):
    def construct(self):
        sections = json.loads(Path(os.environ["GPT3_TIMING"]).read_text())
        self.camera.background_color = BLACK
        title = left_at(label(sections[0]["title"], 42), -LEFT_EDGE, 3.28)
        subtitle = left_at(label("GPT-3  /  LANGUAGE MODELS ARE FEW-SHOT LEARNERS", 18, MUTED),
                           -LEFT_EDGE, 2.68)
        rule = Line([-LEFT_EDGE, 2.35, 0], [LEFT_EDGE, 2.35, 0], color="#343D4B")
        diagram = VGroup(
            card(-3.85, 5, "Prompt", BLUE),
            card(0.35, 2.35, "GPT-3", WHITE),
            card(4.5, 3.7, "Continuation", GREEN),
            Arrow([-1.33, 0.44, 0], [-0.84, 0.44, 0], buff=0.04, stroke_width=2),
            Arrow([1.54, 0.44, 0], [2.63, 0.44, 0], buff=0.13, stroke_width=2),
        )
        output_title = diagram[2][1]
        legend = VGroup(label("●  Instruction / query", 19, BLUE),
                        label("●  Worked examples", 19, GOLD),
                        label("●  Predicted text", 19, GREEN)).arrange(buff=0.65)
        legend.move_to([0, -1.32, 0])
        task = ("Label by temperature.", BLUE)
        query = ("Ice →", BLUE)
        examples = (("Tea → hot", GOLD), ("Snow → cold", GOLD))
        context = prompt(task, query)
        model = label("Fixed weights", 22).move_to([0.35, 0.5, 0])
        output = result(("?", GREEN))
        note = left_at(label("Toy example  ·  illustrative output", 23, MUTED), -LEFT_EDGE, -2.13)
        self.add(title, subtitle, rule, diagram, legend, context, model, output, note)

        changes = [
            [(), ()],
            [(), (Transform(output, result(("cold", GREEN))),),
             (Transform(model, VGroup(label("175B", 39), label("parameters", 18))
                        .arrange(DOWN, buff=0.11).move_to(model)),),
             (Transform(note, left_at(label("Table 2.1  ·  Largest GPT-3 model", 23, MUTED),
                                      -LEFT_EDGE, -2.13)),)],
            [(Transform(output, result(("cold", GREEN), ("Zero-shot", MUTED))),),
             (Transform(context, prompt(task, examples[0], query)),
              Transform(output, result(("cold", GREEN), ("One-shot", MUTED)))),
             (Transform(context, prompt(task, *examples, query)),
              Transform(output, result(("cold", GREEN), ("Few-shot", MUTED)))),
             (Transform(note, left_at(label("Toy example  ·  examples show the answer format",
                                           23, MUTED), -LEFT_EDGE, -2.13)),),
             (Transform(model, label("Fixed weights", 22).move_to(model)),)],
            [(Transform(context, prompt(("Question → answer", GOLD),
                                        ("New question →", BLUE))),
              Transform(output_title, left_at(label("Accuracy", 23, GREEN), 2.93, 1.43)),
              Transform(output, result(("TriviaQA", GREEN))),
              Transform(note, left_at(label("Appendix H  ·  TriviaQA development accuracy", 23, MUTED),
                                      -LEFT_EDGE, -2.13))),
             (Transform(model, label("13B", 35).move_to(model)),
              Transform(output, result(("Zero  41.8%", WHITE), ("Few    57.5%", GREEN)))),
             (Transform(model, label("175B", 35).move_to(model)),
              Transform(output, result(("Zero  64.3%", WHITE), ("One   68.0%", WHITE), ("Few    71.2%", GREEN)))),
             ()],
            [(Transform(context, prompt(("Pond froze into ___", BLUE))),
              Transform(output, result(("LAMBADA", GREEN))),
              Transform(note, left_at(label("§3.1.2 and Table 3.2  ·  Last-word accuracy", 23, MUTED),
                                      -LEFT_EDGE, -2.13))),
             (Transform(context, prompt(("She baked ___ → bread", GOLD),
                                        ("Pond froze into ___ →", BLUE))),),
             (Transform(output, result(("Zero  76.2%", WHITE), ("One   72.5%", GOLD), ("Few    86.4%", GREEN))),),
             ()],
            [(Transform(context, prompt(task, *examples, query)),
              Transform(model, label("Fixed weights", 22).move_to(model)),
              Transform(output_title, left_at(label("Continuation", 23, GREEN), 2.93, 1.43)),
              Transform(output, result(("cold", GREEN))),
              Transform(note, left_at(label("Change the prompt. Keep the weights fixed.", 28),
                                      -LEFT_EDGE, -2.13)))],
        ]

        elapsed = 0
        for index, section in enumerate(sections):
            for line_index, duration in enumerate(section["lines"]):
                animations = changes[index][line_index]
                if index and line_index == 0:
                    next_title = left_at(label(section["title"], 42), -LEFT_EDGE, 3.28)
                    animations = (*animations, FadeOut(title, shift=UP * 0.1),
                                  FadeIn(next_title, shift=UP * 0.1))
                    title = next_title
                start = round(elapsed * self.camera.frame_rate)
                elapsed += duration
                frames = round(elapsed * self.camera.frame_rate) - start
                if animations:
                    transition = round(0.55 * self.camera.frame_rate)
                    self.play(*animations, run_time=transition / self.camera.frame_rate)
                    frames -= transition
                if frames:
                    self.wait(frames / self.camera.frame_rate)
