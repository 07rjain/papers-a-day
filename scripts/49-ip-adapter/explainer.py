"""A persistent diagram of the two conditioning branches."""
import json
import os

from manim import (
    Arrow, BLACK, Create, FadeIn, ManimColor, RoundedRectangle,
    Scene, Text, VGroup,
)

TEXT = ManimColor("#b8b4ff")
IMAGE = ManimColor("#68ebcc")
MERGE = ManimColor("#ffd381")
MUTED = ManimColor("#a3acbb")


def label(value, size, color="#f4f6fb"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def node(title, subtitle, x, y, color, width=3.0):
    outline = RoundedRectangle(width=width, height=0.93, corner_radius=0.15,
                               stroke_width=2, color=color)
    outline.set_fill(BLACK, opacity=1)
    words = VGroup(label(title, 24, color), label(subtitle, 16, MUTED)).arrange(
        direction=(0, -1, 0), buff=0.10)
    if words.width > width - 0.24:
        words.scale_to_fit_width(width - 0.24)
    words.move_to(outline)
    return VGroup(outline, words).move_to((x, y, 0))


def arrow(start, end, color):
    return Arrow((*start, 0), (*end, 0), buff=0, color=color, stroke_width=2.3,
                 max_tip_length_to_length_ratio=0.18)


class IPAdapter(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        durations = json.loads(os.environ["IP_ADAPTER_DURATIONS"])
        title = label("IP-ADAPTER   /   YE ET AL. 2023", 18, MUTED).move_to((-6.35, 3.52, 0), aligned_edge=(-1, 0, 0))
        legend = VGroup(label("●  Frozen text path", 17, TEXT),
                        label("●  Added image path", 17, IMAGE),
                        label("●  Weighted sum", 17, MERGE)).arrange(buff=0.40)
        legend.move_to((-6.35, 2.13, 0), aligned_edge=(-1, 0, 0))
        query = node("Shared query Q", "Frozen U-Net projection", -4.85, 0.03, MUTED)
        text_input = node("Text Kₜ, Vₜ", "Frozen text encoder + K/V", -1.32, 1.33, TEXT)
        image_input = node("Image Kᵢ, Vᵢ", "CLIP → 4 tokens → learned K/V", -1.32, -1.27, IMAGE)
        text_attention = node("Text attention", "Softmax over text keys", 2.12, 0.75, TEXT, 2.65)
        image_attention = node("Image attention", "Softmax over image keys", 2.12, -0.69, IMAGE, 2.65)
        output = node("Z new", "Text + λ × image", 5.20, 0.03, MERGE, 2.10)
        text_arrows = VGroup(arrow((-3.35, 0.19), (0.79, 0.62), TEXT),
                             arrow((0.18, 1.33), (0.79, 0.99), TEXT),
                             arrow((3.45, 0.75), (4.15, 0.22), TEXT))
        image_arrows = VGroup(arrow((-3.35, -0.13), (0.79, -0.56), IMAGE),
                              arrow((0.18, -1.27), (0.79, -0.93), IMAGE),
                              arrow((3.45, -0.69), (4.15, -0.17), IMAGE))
        diagram = VGroup(query, text_input, text_attention, text_arrows, output)
        image_path = VGroup(image_input, image_attention, image_arrows)
        diagram.set_opacity(0.52)
        image_path.set_opacity(0.32)
        self.add(title, legend, diagram, image_path)

        headings = {
            0: "Can a picture become a prompt?", 2: "Setup · A reusable adapter",
            6: "1 · Turn the reference into four tokens",
            9: "2 · Give images their own attention",
            13: "3 · Scale the image contribution",
            19: "Lesson · Separate attention, then combine",
        }
        details = [
            "Reference image + written prompt", "Example · Ceramic fox in a snowy forest",
            "DreamBooth · Subject weights     |     Textual Inversion · Subject embedding",
            "One trained adapter   →   New references at inference",
            "Stable Diffusion v1.5   /   Q comes from denoising features",
            "Text attention = Softmax(QKₜᵀ / √d)Vₜ",
            "Frozen OpenCLIP ViT-H/14", "Reference image   →   One global embedding",
            "Linear projection   →   4 text-width tokens   →   Layer normalization",
            "One query   /   Two independent softmax operations",
            "Initialize image K/V projections from the original text K/V projections",
            "16 added image branches", "≈22M trainable parameters, including the image projection",
            "Z_new = Softmax(QKₜᵀ / √d)Vₜ + λ · Softmax(QKᵢᵀ / √d)Vᵢ   (Eq. 8)",
            "λ = 0 restores the original text-to-image model",
            "COCO 2017 validation   /   5,000 references × 4 generations",
            "CLIP-I   /   IP-Adapter 0.828   ·   SD Image Variations 0.760",
            "CLIP-I   /   Versatile Diffusion 0.830",
            "Fine-grained variant   /   Penultimate grid features → 16 learned tokens",
            "Give each prompt its own attention, then scale the image contribution.",
        ]
        detail = None
        header = None
        for index, duration in enumerate(durations):
            animations = []
            if index in headings:
                new_header = label(headings[index], 38).move_to((-6.35, 2.87, 0), aligned_edge=(-1, 0, 0))
                if header is not None:
                    self.remove(header)
                animations.append(FadeIn(new_header))
                header = new_header
            new_detail = label(details[index], 24, MERGE if index >= 13 else "#f4f6fb")
            new_detail.move_to((0, -2.29, 0))
            if detail is not None:
                self.remove(detail)
            animations.append(FadeIn(new_detail))
            detail = new_detail
            if index == 4:
                animations.append(diagram.animate.set_opacity(1))
            if index == 6:
                animations.append(image_input.animate.set_opacity(1))
            if index == 9:
                animations.extend([image_attention.animate.set_opacity(1),
                                   image_arrows.animate.set_opacity(1)])
            if index == 13:
                animations.append(Create(output[0].copy().set_fill(opacity=0).set_stroke(MERGE, width=3)))
            if index == 14:
                animations.append(image_arrows[2].animate.set_opacity(0.25))
            if index == 15:
                animations.append(image_arrows[2].animate.set_opacity(1))
            self.play(*animations, run_time=0.5)
            # Cairo truncates frozen holds to an integer frame count.
            self.wait(duration - 0.5 + 1e-6)
