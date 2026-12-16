"""A persistent unCLIP pipeline with one animation beat per narration cue."""
import json
import os

from manim import (
    BLACK, DOWN, LEFT, RIGHT, UP, Arrow, Circle, Dot, FadeIn, FadeOut,
    Line, RoundedRectangle, Scene, Text, VGroup,
)


TEXT = "#68E5CC"
LATENT = "#BBA8FF"
PIXELS = "#FFCC80"
MUTED = "#98A8BD"

BEATS = [
    ("Can you plan an image before drawing it?", 0, "One caption can describe many pictures.", "“A red sailboat on a quiet lake”"),
    ("Setup · From words to pixels", 1, "DALL·E 2  /  unCLIP", "Ramesh et al. · OpenAI · 2022"),
    ("Setup · CLIP’s shared space", 1, "Two encoders, one space", "Matching captions and images have nearby embeddings."),
    ("1 · Sample an image embedding", 2, "Prior   p(zᵢ | caption)", "CLIP text embedding → plausible CLIP image embedding"),
    ("1 · Sample an image embedding", 2, "Autoregressive prior", "Quantize the image vector → predict codes in sequence"),
    ("1 · Sample an image embedding", 3, "Diffusion prior", "Predict the clean vector → keep the better of two by dot product"),
    ("2 · Decode the embedding into pixels", 4, "Decoder   p(image | zᵢ, caption)", "Modified GLIDE uses the image embedding to steer denoising."),
    ("2 · Decode the embedding into pixels", 5, "64 → 256 → 1024", "Two diffusion upsamplers refine the pixel image."),
    ("2 · Decode the embedding into pixels", 6, "Imagen and unCLIP", "Frozen T5 → pixel cascade   /   CLIP → prior → pixel cascade"),
    ("3 · Vary the pixels or move the embedding", 4, "Same embedding, different pixels", "Resample decoder noise to vary the output."),
    ("3 · Vary the pixels or move the embedding", 4, "DDIM inversion", "Recover a source noise state; add randomness for variations."),
    ("3 · Vary the pixels or move the embedding", 3, "Interpolate or steer", "Move along an arc in embedding space, or steer with a text difference."),
    ("4 · Measure the trade-offs", 6, "70.5% diversity   ·   48.9% photorealism", "Human preference for diffusion-prior unCLIP vs GLIDE · Table 1"),
    ("4 · Measure the trade-offs", 6, "10.39 diffusion   ·   10.63 AR   ·   12.24 GLIDE", "Zero-shot MS-COCO FID at 256 × 256 · Lower is better · Table 2"),
    ("4 · Measure the trade-offs", 4, "Attribute binding and spelling", "The decoder can mix up colors or render unreadable words."),
    ("Lesson · Sample the representation first", 6, "A plausible image embedding gives pixels a target.", "Prior → image embedding → decoder"),
]


def label(value, size, color="#F1F4F8"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color, line_spacing=1.05)


class Unclip(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        durations = json.loads(os.environ["UNCLIP_DURATIONS"])
        assert len(durations) == len(BEATS)
        names = ["Caption", "CLIP text\nembedding", "Prior", "CLIP image\nembedding", "Decoder", "Upsamplers", "Image"]
        colors = [TEXT, TEXT, LATENT, LATENT, PIXELS, PIXELS, PIXELS]
        nodes = VGroup()
        for index, (name, color) in enumerate(zip(names, colors)):
            box = RoundedRectangle(width=1.64, height=1.15, corner_radius=0.15,
                                   stroke_color=color, fill_color=color, fill_opacity=0.10)
            nodes.add(VGroup(box, label(name, 19, color)).move_to([(index - 3) * 1.91, 0.58, 0]))
        arrows = VGroup(*(Arrow(a.get_right(), b.get_left(), buff=0.015, color=MUTED,
                               stroke_width=2, max_tip_length_to_length_ratio=0.38)
                          for a, b in zip(nodes, list(nodes)[1:])))
        legend = VGroup(*(VGroup(Dot(radius=0.06, color=color), label(name, 19, color)).arrange(RIGHT, buff=0.13)
                          for name, color in zip(["Caption conditioning", "Image embedding", "Pixel diffusion"],
                                                 [TEXT, LATENT, PIXELS]))).arrange(RIGHT, buff=0.58)
        legend.move_to([0, 2.14, 0])
        self.add(arrows, nodes, legend)
        old = VGroup()
        for (heading, active, headline, detail), duration in zip(BEATS, durations):
            title = label(heading, 36).to_corner(UP + LEFT, buff=0.48)
            callout = VGroup(label(headline, 30, colors[active]), label(detail, 23, MUTED))
            callout.arrange(DOWN, buff=0.24).move_to([0, -1.51, 0])
            node = nodes[active][0]
            halo = RoundedRectangle(width=1.77, height=1.29, corner_radius=0.19,
                                     color=colors[active], stroke_width=2).move_to(node)
            pointer = Line(node.get_bottom() + DOWN * 0.09, node.get_bottom() + DOWN * 0.32,
                           color=colors[active], stroke_width=2)
            signal = Circle(radius=0.05, color=colors[active], fill_opacity=1).next_to(pointer, DOWN, buff=0.03)
            current = VGroup(title, callout, halo, pointer, signal)
            self.play(FadeOut(old), FadeIn(current), run_time=0.5)
            self.wait(duration - 0.5, frozen_frame=True)
            old = current
