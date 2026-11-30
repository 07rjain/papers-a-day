"""Render with SEQ2SEQ_TIMING=/path/to/timing.json manim -qh --fps 30 seq2seq_scene.py Seq2Seq."""

import json
import os
from pathlib import Path

from manim import (
    Arrow, BLACK, FadeIn, FadeOut, Line, RoundedRectangle,
    Scene, Text, Transform, UL, VGroup, WHITE,
)

SOURCE = "#76DBFA"
MEMORY = "#D6AEFF"
TARGET = "#FFC787"
MUTED = "#A9B5C6"
RULE = "#394759"


def label(value, x, y, size=28, color=WHITE, weight="NORMAL"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color, weight=weight).move_to((x, y, 0))


def heading(value):
    return label(value, 0, 0, 39, weight="BOLD").to_corner(UL, buff=.52)


def node(name, value, x, color):
    frame = RoundedRectangle(width=3.64, height=1.48, corner_radius=.16,
                             stroke_width=2, color=color, fill_color=color, fill_opacity=.08)
    frame.move_to((x, .86, 0))
    return VGroup(frame, label(name, x, 1.19, 27, color, "BOLD"), label(value, x, .54, 23))


def diagram(source, memory, target):
    return VGroup(
        node("Encoder LSTM", source, -4.63, SOURCE),
        node("Fixed vector", memory, 0, MEMORY),
        node("Decoder LSTM", target, 4.63, TARGET),
    )


def panel(title, detail, color):
    return VGroup(label(title, 0, -.6, 34, color, "BOLD"), label(detail, 0, -1.36, 25, MUTED))


def link(start, end, color):
    return Arrow((start, .86, 0), (end, .86, 0), buff=.1, color=color, stroke_width=3)


class Seq2Seq(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        sections = json.loads(Path(os.environ["SEQ2SEQ_TIMING"]).read_text())
        legend = VGroup(
            label("● Source tokens", -3.25, 2.49, 22, SOURCE),
            label("● Encoder state", 0, 2.49, 22, MEMORY),
            label("● Target tokens", 3.25, 2.49, 22, TARGET),
        )
        header = heading(sections[0]["title"])
        flow = diagram("Source sentence", "?", "Target sentence")
        facts = panel("Sequence to Sequence Learning", "Sutskever, Vinyals & Le · 2014", WHITE)
        self.add(header, legend, Line((-6.46, 2.14, 0), (6.46, 2.14, 0), color=RULE),
                 flow, link(-2.81, -1.82, MEMORY), link(1.82, 2.81, TARGET), facts)
        events = (
            (
                None,
                ("Reads in order", "One memory", "Writes in order", "Variable length → fixed size → variable length",
                 "The source and target can have different lengths.", MEMORY),
            ),
            (
                ("I", "State after “I”", "Waiting", "Read one token, update the state", "Toy translation · I love cats", SOURCE),
                ("I → love → cats → EOS", "Final encoder state", "Waiting", "v = Encoder(source)", "EOS marks the end of the source.", MEMORY),
                ("Finished reading", "8,000 numbers", "Starts from v", "Initialize the decoder with v", "State size reported in Section 3.4", MEMORY),
            ),
            (
                ("Finished reading", "Source summary v", "J’aime …", "p(yₜ | v, y₁, …, yₜ₋₁)", "Each output depends on the summary and earlier tokens.", TARGET),
                ("Finished reading", "Source summary v", "J’aime les chats → EOS", "p(y | x) = ∏ₜ p(yₜ | v, y₁, …, yₜ₋₁)", "Toy translation · the product includes the end token.", TARGET),
                ("Finished reading", "Source summary v", "Best complete candidate", "Greedy keeps one prefix. Beam keeps several.", "A stronger continuation can rescue a weaker first choice.", TARGET),
            ),
            (
                ("a → b → c", "Fixed-size state", "α → β → γ", "a · b · c   |   α · β · γ", "Toy alignment · a and α are three steps apart (EOS omitted).", SOURCE),
                ("c → b → a", "Fixed-size state", "α → β → γ", "c · b · a   |   α · β · γ", "a and α are one step apart. The mean gap stays at three.", SOURCE),
                ("Reversed source", "Fixed-size state", "Normal target order", "5.8 → 4.7 test perplexity", "Section 3.3 · shorter early connections may help optimization.", SOURCE),
            ),
            (
                ("Reversed English", "Five LSTMs", "French · beam 12", "34.81 vs 33.30 BLEU", "WMT’14 English → French · direct ensemble vs phrase-based baseline", TARGET),
                ("Reversed English", "Five LSTMs", "Reranked candidates", "36.5 BLEU with reranking", "The phrase-based baseline supplies the 1,000 candidates.", TARGET),
            ),
            (
                ("Longer source", "Same state size", "One initial summary", "Long sentences held up well in this test", "Figure 3 reports a minor decline on the longest sentences.", MEMORY),
                ("Source states", "Weighted mix per step", "Looks back as it writes", "Design the path that information takes", "Bahdanau attention recomputes the source summary for each output.", MEMORY),
            ),
        )

        for section_index, (section, section_events) in enumerate(zip(sections, events, strict=True)):
            for line_index, (duration, event) in enumerate(zip(section["lines"], section_events, strict=True)):
                animations = []
                if section_index and line_index == 0:
                    animations.append(Transform(header, heading(section["title"])))
                if event:
                    source, memory, target, title, detail, color = event
                    next_flow = diagram(source, memory, target)
                    animations.extend(Transform(old[2], new[2]) for old, new in zip(flow, next_flow))
                    next_facts = panel(title, detail, color)
                    animations.extend((FadeOut(facts), FadeIn(next_facts)))
                    facts = next_facts
                transition = .5 if animations else 0
                if animations:
                    self.play(*animations, run_time=transition)
                self.wait(max(1 / 30, duration - transition))
