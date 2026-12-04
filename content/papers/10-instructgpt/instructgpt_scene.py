"""Render with Manim CE and --save_sections, then assemble with assemble.py."""
import json
import os
from pathlib import Path

from manim import (
    Arrow, FadeIn, FadeOut, RoundedRectangle, Scene, SurroundingRectangle,
    Text, VGroup, BLACK, DOWN, LEFT, RIGHT, UL, UP,
)

BLUE = "#82d9ff"
GOLD = "#ffca82"
GREEN = "#9ceba6"
GRAY = "#aebacb"


def label(value, size=28, color="#ffffff"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def card(title, subtitle, color):
    frame = RoundedRectangle(width=2.65, height=1.18, corner_radius=0.15,
                             color=color, stroke_width=2, fill_opacity=0.08)
    copy = VGroup(label(title, 25, color), label(subtitle, 17, GRAY))
    return VGroup(frame, copy.arrange(DOWN, buff=0.15).move_to(frame))


class InstructGPT(Scene):
    def construct(self):
        sections = json.loads(Path(os.environ["INSTRUCTGPT_TIMING"]).read_text())
        self.camera.background_color = BLACK
        base = card("GPT-3", "Continue text", GRAY)
        sft = card("SFT writer", "Imitate examples", BLUE)
        reward = card("Reward model", "Score replies", GOLD)
        policy = card("PPO writer", "Practice with reward", GREEN)
        pipeline = VGroup(base, sft, policy).arrange(RIGHT, buff=1.55).shift(DOWN * 0.12)
        reward.move_to((sft.get_center() + policy.get_center()) / 2 + UP * 1.57)
        arrows = VGroup(
            Arrow(base.get_right(), sft.get_left(), buff=0.10, color=BLUE),
            Arrow(sft.get_right(), policy.get_left(), buff=0.10, color=GREEN),
        )
        score_arrow = Arrow(reward.get_bottom(), policy.get_top(), buff=0.12, color=GOLD)
        legend = VGroup(
            label("■  Human demonstrations", 18, BLUE),
            label("■  Human rankings and reward", 18, GOLD),
            label("■  Policy updates and results", 18, GREEN),
        ).arrange(RIGHT, buff=0.52).to_edge(UP, buff=1.14)
        notes = [
            [("“Why is the sky blue?”", "Toy example   ·   A continuation could ask another question.")],
            [("Change the feedback after pretraining", "Start with the same language model."),
             ("Demonstrate → rank → practice", "The writer and the scorer have different jobs.")],
            [("Prompt + a labeler’s answer", "Supervised fine-tuning makes the demonstrated answer more likely.")],
            [("Toy ranking   ·   A > B > C", "Train on A over B, A over C, and B over C."),
             ("Preference probability = sigmoid(score A − score B)", "Reward-model comparison   ·   §3.5, Equation 1")],
            [("Prompt → sampled reply → reward score → writer update", "PPO changes the probabilities of future replies."),
             ("Reward − β × divergence from the supervised writer", "KL penalty   ·   §3.5, Equation 2 (simplified)"),
             ("PPO-ptx also trains on pretraining text", "This reduced benchmark regressions   ·   §4.2")],
            [("1.3B InstructGPT preferred over 175B GPT-3", "Human ratings on the API prompt distribution   ·   Figure 1"),
             ("175B vs. 175B   ·   85 ± 3% / 71 ± 4%", "Preferred over base / few-shot GPT-3   ·   §4.1")],
            [("Train for the behavior you want", "The learned score reflects whose answers were ranked.")],
        ]
        focus = [[base], [base, pipeline], [sft], [reward, reward],
                 [policy, policy, policy], [policy, policy], [pipeline]]
        colors = [GRAY, GRAY, BLUE, GOLD, GREEN, GREEN, GREEN]
        self.add(pipeline, arrows, legend)
        heading = detail = outline = None
        for group, section in enumerate(sections):
            for index in range(len(section["lines"])):
                self.next_section(f"{group}-{index}")
                changes = []
                if index == 0:
                    if heading is not None:
                        changes.append(FadeOut(heading))
                    heading = label(section["title"], 36).to_corner(UL, buff=0.53)
                    changes.append(FadeIn(heading))
                if detail is not None:
                    changes.extend([FadeOut(detail), FadeOut(outline)])
                headline, description = notes[group][index]
                detail = VGroup(label(headline, 29, colors[group]), label(description, 19, GRAY))
                detail.arrange(DOWN, buff=0.22).move_to(DOWN * 1.77)
                outline = SurroundingRectangle(focus[group][index], color=colors[group], buff=0.12,
                                               stroke_width=2, corner_radius=0.17)
                changes.extend([FadeIn(detail), FadeIn(outline)])
                if group == 3 and index == 0:
                    changes.append(FadeIn(reward))
                if group == 4 and index == 0:
                    changes.append(FadeIn(score_arrow))
                self.play(*changes, run_time=0.5)
                self.wait(0.125, frozen_frame=True)
