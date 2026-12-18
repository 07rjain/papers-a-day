"""A single evolving diagram of DreamBooth's training objective."""
import json
import os

from manim import (
    DOWN, LEFT, RIGHT, UP, Arrow, FadeIn, FadeOut, RoundedRectangle,
    Indicate, Scene, Text, VGroup,
)

SUBJECT = "#70E8CF"
PRIOR = "#FFC577"
MODEL = "#BBA8FF"
MUTED = "#A5AEC4"


def label(value, size=28, color="#F6F7FF"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def card(title, detail, color, x, y, width=3.55):
    frame = RoundedRectangle(width=width, height=1.08, corner_radius=0.16,
                             color=color, stroke_width=2, fill_color=color, fill_opacity=0.10)
    words = VGroup(label(title, 24, color), label(detail, 15)).arrange(DOWN, buff=0.12)
    return VGroup(frame, words).move_to([x, y, 0])


def connect(start, end, color):
    return Arrow(start, end, color=color, buff=0.12, stroke_width=3,
                 max_tip_length_to_length_ratio=0.22)


class DreamBooth(Scene):
    def construct(self):
        self.camera.background_color = "#000000"
        durations = json.loads(os.environ["DREAMBOOTH_DURATIONS"])
        legend = VGroup(label("● Subject", 20, SUBJECT), label("● Class prior", 20, PRIOR),
                        label("● Shared denoiser", 20, MODEL)).arrange(RIGHT, buff=0.52)
        legend.to_edge(LEFT, buff=0.58).set_y(2.45)
        subject = card("a [V] dog", "3–5 photos of one dog", SUBJECT, -4.35, 0.9)
        prior = card("a dog", "Generic dogs from frozen model", PRIOR, -4.35, -0.75)
        model = card("Denoiser", "Same trainable weights", MODEL, 0, 0.12, 2.8)
        subject_loss = card("Subject loss", "Recover each subject photo", SUBJECT, 4.35, 0.9)
        prior_loss = card("Prior loss", "Recover each class sample", PRIOR, 4.35, -0.75)
        upper = VGroup(connect(subject.get_right(), model.get_left(), SUBJECT),
                       connect(model.get_right(), subject_loss.get_left(), SUBJECT))
        lower = VGroup(connect(prior.get_right(), model.get_left(), PRIOR),
                       connect(model.get_right(), prior_loss.get_left(), PRIOR))
        note = None
        header = None
        beats = [
            ("Can a generator learn one specific dog?", "DreamBooth · Ruiz et al. · CVPR 2023", []),
            (None, "Same dog · a new setting", []),
            ("Setup · Start with a pretrained model", "The model already knows the class.", [model]),
            (None, "Every reference photo gets the same caption.", []),
            ("1 · Bind an identifier to the subject", "V comes from a rare token sequence in the vocabulary.", []),
            (None, "Identifier: which dog     •     Class noun: what kind of subject", []),
            (None, "Noisy photo + text → clean-image estimate", [upper, subject_loss]),
            ("2 · Preserve the original class", "Language drift: even “a dog” may start producing this dog.", []),
            (None, "Overfitting: new prompts may repeat the training poses or backgrounds.", []),
            (None, "The original frozen model generates the class targets.", [prior]),
            (None, "Two sets of noisy inputs train one denoiser.", [lower, prior_loss]),
            (None, "Total loss = subject reconstruction + λ × prior preservation    (λ = 1)", []),
            ("3 · Measure identity, diversity and prompt match", "Imagen prior-loss ablation · 15 subjects", []),
            (None, "With prior loss: PRES 0.664 → 0.493     •     DIV 0.371 → 0.391", []),
            (None, "30 subjects × 25 prompts × 4 images = 3,000 outputs per method", []),
            (None, "Stable Diffusion DINO: DreamBooth 0.668    •    Textual Inversion 0.569", []),
            (None, "Human preference for DreamBooth: 68% subject    •    81% prompt", []),
            ("Lesson · Learn the instance and rehearse the class", "Total loss = subject reconstruction + λ × prior preservation", []),
        ]
        for index, (heading, detail, objects) in enumerate(beats):
            animation = [FadeIn(item) for item in objects]
            if index == 0:
                animation.extend([FadeIn(legend), FadeIn(subject)])
            if heading:
                if header is not None:
                    animation.append(FadeOut(header))
                header = label(heading, 36).to_corner(UP + LEFT, buff=0.58)
                animation.append(FadeIn(header))
            if note is not None:
                animation.append(FadeOut(note))
            note = label(detail, 25, MUTED).move_to([0, -2.02, 0])
            animation.append(FadeIn(note))
            self.play(*animation, run_time=0.5)
            emphasis = {4: (subject, SUBJECT), 6: (model, MODEL),
                        8: (subject_loss, SUBJECT), 10: (model, MODEL),
                        11: (prior_loss, PRIOR), 13: (prior, PRIOR)}
            if index in emphasis:
                target, color = emphasis[index]
                self.play(Indicate(target, color=color, scale_factor=1.05), run_time=0.75)
            self.wait(durations[index] - (1.25 if index in emphasis else 0.5), frozen_frame=True)
