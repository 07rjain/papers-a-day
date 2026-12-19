"""A persistent diagram of training and prompt reuse."""
import json
import os

from manim import (
    Arrow, BLACK, Create, DashedLine, DOWN, FadeIn, FadeOut, LEFT, Line,
    RIGHT, RoundedRectangle, Scene, Text, Transform, UP, VGroup,
)

TEAL = "#6CE3C9"
BLUE = "#9BAFFF"
GOLD = "#FFD384"
MUTED = "#ACB5C4"


def label(value, size=28, color="#F1F4F9"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def node(title, subtitle, x, color):
    frame = RoundedRectangle(width=2.88, height=1.38, corner_radius=0.15,
                             stroke_color=color, stroke_width=2, fill_color=color, fill_opacity=0.09)
    words = VGroup(label(title, 24), label(subtitle, 18, color)).arrange(DOWN, buff=0.20)
    if words.width > 2.56:
        words.scale_to_fit_width(2.56)
    return VGroup(frame, words).move_to([x, 0.6, 0])


def left_at(obj, y):
    return obj.move_to([-6.45, y, 0], aligned_edge=LEFT)


class TextualInversion(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        durations = json.loads(os.environ["TEXTUAL_INVERSION_DURATIONS"])
        title = left_at(label("Can a picture become a word?", 42), 3.28)
        kicker = left_at(label("Paper 48  /  Textual Inversion", 20, MUTED), 3.72)
        legend = VGroup(label("●  learned embedding", 19, TEAL),
                        label("●  frozen model", 19, BLUE),
                        label("●  reference supervision", 19, GOLD)).arrange(RIGHT, buff=0.52)
        left_at(legend, 2.64)
        nodes = [
            node("Prompt + S*", "A photo of S*", -4.95, TEAL),
            node("Lookup → encoder", "v* → frozen BERT", -1.65, BLUE),
            node("LDM U-Net", "frozen noise predictor", 1.65, BLUE),
            node("Denoising loss", "actual − predicted noise", 4.95, GOLD),
        ]
        arrows = [Arrow(a.get_right(), b.get_left(), buff=0.04, stroke_width=3,
                        max_tip_length_to_length_ratio=0.5, color=MUTED) for a, b in zip(nodes, nodes[1:])]
        reference = label("Reference photo → frozen image encoder → noisy latent", 21, GOLD).move_to([1.62, 1.98, 0])
        ref_arrow = Arrow([1.65, 1.76, 0], [1.65, 1.32, 0], buff=0, color=GOLD, stroke_width=3)
        gradient = VGroup(
            Line([4.95, -0.1, 0], [4.95, -0.72, 0], color=TEAL),
            DashedLine([4.95, -0.72, 0], [-1.65, -0.72, 0], color=TEAL, dash_length=0.16),
            Arrow([-1.65, -0.72, 0], [-1.65, -0.12, 0], buff=0, color=TEAL, stroke_width=4),
            label("Gradient updates only v*", 25, TEAL).move_to([1.65, -1.08, 0]),
        )
        self.add(kicker)
        self.play(FadeIn(title, legend, *nodes, *arrows), run_time=0.8)
        note = left_at(label("3–5 photos of one concept", 30, GOLD), -2.05)
        self.play(FadeIn(note), run_time=0.45)
        self.wait(durations[0] - 1.25)
        steps = [
            (None, "Same object, different views", "Learn what the photos share.", GOLD),
            ("1 · Freeze the generator", "Train one embedding vector", "All pretrained model weights stay fixed.", TEAL),
            (None, "1.4B-parameter latent diffusion model", "Original experiments use BERT text conditioning.", BLUE),
            (None, "S* is the placeholder. v* is its vector.", "The token lookup supplies v* to the text encoder.", TEAL),
            (None, "Start with an ordinary word vector", "Example initializer: teapot.", TEAL),
            ("2 · Learn from denoising", "Encode a reference photo and add noise", "The model works on image latents.", GOLD),
            (None, "Predict the noise from the latent, time step, and prompt", "The U-Net parameters stay fixed.", BLUE),
            (None, "Eq. 2    v* = argminᵥ E[ ‖ ε − ε̂(zₜ, t, c(y; v)) ‖² ]", "Average over reference latents, prompt templates, noise, and time steps.", GOLD),
            (None, "Send the gradient back through the frozen networks", "Apply the optimizer only to v*.", TEAL),
            (None, "5,000 optimization steps", "Training prompts include the same pseudo-word across reference photos.", TEAL),
            ("3 · Reuse the word in new prompts", "A photo of S* on the moon", "The learned embedding carries the concept into the new setting.", TEAL),
            (None, "An oil painting of S*", "A separately learned pseudo-word can also name a style.", TEAL),
            ("4 · Balance likeness and editability", "One word vs. two or three words", "Figure 10(a), approximate: one word 0.79 likeness / 0.27 editability · three words 0.80 / 0.24.", GOLD),
            (None, "64 samples per prompt for CLIP evaluation", "Reference-image similarity and prompt alignment are scored separately.", GOLD),
            (None, "600 responses per ranking study · 1,200 total", "Figure 10(b): human rankings show a similar trade-off.", GOLD),
            ("One word for the concept", "Let the rest of the sentence tell the model what to do.", "Gal et al. · arXiv:2208.01618 · ICLR 2023", TEAL),
        ]
        subnote = left_at(label("A new subject in an existing generator", 21, MUTED), -2.58)
        self.add(subnote)
        for index, (header, headline, detail, color) in enumerate(steps, start=1):
            animations = [
                Transform(note, left_at(label(headline, 30, color), -2.05)),
                Transform(subnote, left_at(label(detail, 21, MUTED), -2.58)),
            ]
            if header:
                animations.append(Transform(title, left_at(label(header, 42), 3.28)))
            if index == 6:
                animations.extend([FadeIn(reference), Create(ref_arrow)])
            if index == 9:
                animations.append(FadeIn(gradient))
            if index == 11:
                animations.extend([
                    FadeOut(reference, ref_arrow, gradient),
                    Transform(nodes[0], node("New prompt + S*", "S* on the moon", -4.95, TEAL)),
                    Transform(nodes[3], node("New image", "frozen image decoder", 4.95, BLUE)),
                ])
            if index == 12:
                animations.append(Transform(nodes[0], node("New prompt + S*", "An oil painting of S*", -4.95, TEAL)))
            self.play(*animations, run_time=0.65)
            self.wait(durations[index] - 0.65)
