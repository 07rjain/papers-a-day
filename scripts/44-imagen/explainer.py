"""Render the narration-timed Imagen diagram with Manim Community Edition."""
import json
import os

from manim import (
    Arrow, Create, DOWN, FadeIn, FadeOut, LEFT, Line, Rectangle, RIGHT,
    RoundedRectangle, Scene, Text, UP, VGroup,
)


class Imagen(Scene):
    def construct(self):
        self.camera.background_color = "#000000"
        teal, amber, purple = "#64E6D0", "#FFD078", "#B6A1FF"
        muted = "#99ABC2"
        durations = json.loads(os.environ["IMAGEN_DURATIONS"])

        def label(value, size=28, color="#F1F5FC"):
            return Text(value, font="DejaVu Sans", font_size=size, color=color)

        def tile(title, subtitle, color, x):
            frame = RoundedRectangle(width=2.65, height=1.28, corner_radius=0.16,
                                     color=color, fill_color=color, fill_opacity=0.09)
            words = VGroup(label(title, 24), label(subtitle, 16, color)).arrange(DOWN, buff=0.14)
            return VGroup(frame, words).move_to([x, 0.1, 0])

        def bars(values, color):
            group = VGroup()
            for value in values:
                bar = Rectangle(width=0.23, height=value * 0.57,
                                fill_color=color, fill_opacity=0.9, stroke_width=0)
                group.add(bar)
            return group.arrange(RIGHT, buff=0.12, aligned_edge=DOWN)

        def detail(lines):
            return VGroup(*(label(value, size, color) for value, size, color in lines)).arrange(
                DOWN, buff=0.21
            ).move_to([0, -1.65, 0])

        headings = {
            0: "Why does reading text help a model draw?",
            1: "Setup · A prompt, an encoder, three denoisers",
            3: "1 · Scale the frozen text encoder",
            6: "2 · Guide strongly without flattening detail",
            11: "3 · Build the image in stages",
            15: "Results · COCO and DrawBench",
            18: "One-line lesson",
        }
        annotations = [
            [("Photorealistic Text-to-Image Diffusion Models", 33, "#F1F5FC"),
             ("Saharia, Chan, Saxena et al. · Google Research · 2022", 19, muted)],
            [("“A small blue book on a large red book”", 32, teal)],
            [("The same sequence of text embeddings conditions all three stages.", 25, teal)],
            [("T5-XXL · 4.6B encoder parameters", 32, teal),
             ("Frozen during image-model training", 21, muted)],
            [("Encoder pretraining: text only", 28, teal),
             ("Denoiser training: paired images and text", 24, muted)],
            [("Larger text encoder → bigger improvement in the reported ablations", 25, teal),
             ("Image fidelity and text alignment · Figure 4a–b", 20, muted)],
            [("One network · two clean-image predictions", 30, amber),
             ("With prompt: c       Without prompt: u", 22, muted)],
            [("Guided prediction = u + w(c − u)", 32, amber),
             ("w = 1 gives c · w > 1 amplifies the difference", 21, muted)],
            [("Static: clip to [−1, 1]", 26, amber), ("Toy positive pixel values", 18, muted)],
            [("Dynamic: clip to [−s, s] and divide by s", 28, amber),
             ("s = max(1, percentile(|guided prediction|))", 21, muted)],
            [("Toy output · more bright pixels stay distinct", 24, amber)],
            [("64 × 64 · lay out the scene from noise", 31, purple)],
            [("256 × 256 → 1024 × 1024 · refine the scene twice", 29, purple)],
            [("Low-resolution image → add Gaussian noise → condition upsampler", 25, purple),
             ("The upsampler receives the noise level too", 21, muted)],
            [("Efficient U-Net · 2–3× steps per second", 32, purple),
             ("First upsampler compared with the authors’ baseline · §2.5", 20, muted)],
            [("7.27 zero-shot COCO FID-30K", 38, "#F1F5FC"),
             ("Measured at 256 × 256 · Table 1", 20, muted)],
            [("91.4 Imagen  /  91.9 real COCO images", 33, "#F1F5FC"),
             ("Human caption-alignment score out of 100 · Table 2", 20, muted)],
            [("DrawBench · 200 prompts across 11 categories", 29, "#F1F5FC"),
             ("Imagen led all four pairwise comparisons on both criteria · Figure 3", 21, muted)],
            [("Understand the prompt, control guidance, then build detail.", 28, "#F1F5FC")],
        ]
        tiles = VGroup(tile("T5-XXL", "FROZEN ENCODER", teal, -5.15),
                       tile("64 × 64", "BASE DIFFUSION", amber, -1.72),
                       tile("256 × 256", "SUPER-RESOLUTION", purple, 1.72),
                       tile("1024 × 1024", "SUPER-RESOLUTION", purple, 5.15))
        arrows = VGroup(*(Arrow(a.get_right(), b.get_left(), buff=0.09, color=muted)
                          for a, b in zip(tiles, list(tiles)[1:])))
        legend = VGroup(label("●  Language", 19, teal), label("●  Guidance", 19, amber),
                        label("●  Cascade", 19, purple)).arrange(RIGHT, buff=0.55)
        legend.to_edge(UP, buff=1.05).to_edge(LEFT, buff=0.62)
        rule = Line([-6.5, 2.2, 0], [6.5, 2.2, 0], color="#243144")
        bus = VGroup(Line([-5.15, 0.75, 0], [-5.15, 1.35, 0], color=teal),
                     Line([-5.15, 1.35, 0], [5.15, 1.35, 0], color=teal),
                     *(Arrow([x, 1.35, 0], [x, 0.75, 0], buff=0, color=teal)
                       for x in [-1.72, 1.72, 5.15]))
        self.add(tiles, arrows, legend, rule)
        header = None
        previous = None
        for index, (duration, lines) in enumerate(zip(durations, annotations, strict=True)):
            animations = []
            if index in headings:
                if header is not None:
                    animations.append(FadeOut(header))
                header = label(headings[index], 36).to_edge(UP, buff=0.36).to_edge(LEFT, buff=0.62)
                animations.append(FadeIn(header))
            if index == 2:
                animations.append(Create(bus))
            active = 0 if index < 6 else 1 if index < 12 else 2 if index < 14 else 3
            if index < 15:
                for i, (frame, words) in enumerate(tiles):
                    animations.append(frame.animate.set_fill(opacity=0.22 if i == active else 0.07)
                                      .set_stroke(opacity=1 if i == active else 0.55))
                    animations.append(words.animate.set_opacity(1 if i == active else 0.78))
            elif index == 15:
                for frame, words in tiles:
                    animations.append(frame.animate.set_fill(opacity=0.13).set_stroke(opacity=1))
                    animations.append(words.animate.set_opacity(1))
            card = detail(lines)
            if index in (8, 10):
                values = [0.35, 0.75, 1, 1, 1] if index == 8 else [0.17, 0.36, 0.57, 0.81, 1]
                card.add(bars(values, amber).next_to(card, DOWN, buff=0.17))
            if previous is not None:
                animations.append(FadeOut(previous))
            animations.append(FadeIn(card, shift=0.10 * UP))
            self.play(*animations, run_time=0.5)
            self.wait(duration - 0.5)
            previous = card
