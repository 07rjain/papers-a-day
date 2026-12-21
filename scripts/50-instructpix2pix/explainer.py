"""A persistent source → editor → result diagram, timed to the spoken cues."""
import json
import os

from manim import (
    Arrow, Create, FadeIn, FadeOut, LEFT, Line, Polygon, Rectangle, RoundedRectangle,
    RIGHT, Scene, Text, Transform, VGroup, Write, config,
)

TEAL = "#62E6C7"
PURPLE = "#C4ADFF"
GOLD = "#FFD381"
MUTED = "#A2ADC1"


def label(value, size=27, color="#F1F4FA"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color)


def at(value, x, y, size=27, color="#F1F4FA"):
    return label(value, size, color).move_to([x, y, 0])


def cabin(x, wall):
    bg = RoundedRectangle(width=2.8, height=2.15, corner_radius=0.16,
                          stroke_color=MUTED, stroke_width=2, fill_color="#172B3B", fill_opacity=1)
    water = Rectangle(width=2.72, height=0.60, stroke_width=0, fill_color="#235773",
                      fill_opacity=1).move_to([0, -0.62, 0])
    hill = Polygon([-1.26, -.35, 0], [-.65, .56, 0], [.05, -.35, 0],
                   stroke_width=0, fill_color="#396B62", fill_opacity=1)
    walls = Rectangle(width=1.04, height=.69, stroke_width=0, fill_color=wall,
                      fill_opacity=1).move_to([.40, -.25, 0])
    roof = Polygon([-.24, .085, 0], [.4, .58, 0], [1.04, .085, 0],
                   stroke_width=0, fill_color="#EBB386", fill_opacity=1)
    door = Rectangle(width=.24, height=.41, stroke_width=0, fill_color="#182634",
                     fill_opacity=1).move_to([.4, -.39, 0])
    return VGroup(bg, water, hill, walls, roof, door).move_to([x, .20, 0])


class InstructPix2Pix(Scene):
    def construct(self):
        self.camera.background_color = "#000000"
        d = json.loads(os.environ["EDIT_DURATIONS"])
        left = -config.frame_width / 2 + .65

        def heading(value):
            return label(value, 38).move_to([left, 3.38, 0], aligned_edge=LEFT)

        def left_label(value, y, size, color):
            return label(value, size, color).move_to([left, y, 0], aligned_edge=LEFT)

        header = heading("How can diffusion change just the cabin?")
        legend = VGroup(label("●  Source image", 20, TEAL),
                        label("●  Edit instruction", 20, PURPLE),
                        label("●  Edited image", 20, GOLD)).arrange(RIGHT, buff=.48)
        legend.move_to([left, 2.73, 0], aligned_edge=LEFT)
        rule = Line([left, 2.42, 0], [-left, 2.42, 0], color="#343D50", stroke_width=1)
        self.add(left_label("INSTRUCTPIX2PIX   /   BROOKS, HOLYNSKI & EFROS   /   CVPR 2023", 3.78, 14, MUTED),
                 at("ILLUSTRATIVE EDIT", 0, -.99, 14, MUTED), header, legend, rule)

        source = cabin(-4.75, "#BD5451")
        result = cabin(4.75, "#548FD1")
        shell = RoundedRectangle(width=3.55, height=2.15, corner_radius=.18,
                                 color="#69748C", fill_color="#101622", fill_opacity=1).move_to([0, .20, 0])
        arrows = VGroup(Arrow([-3.29, .20, 0], [-1.83, .20, 0], buff=.02, color=TEAL),
                        Arrow([1.83, .20, 0], [3.29, .20, 0], buff=.02, color=GOLD))
        cards = VGroup(at("BEFORE", -4.75, 1.52, 18, TEAL), at("AFTER", 4.75, 1.52, 18, GOLD))
        stage = at("InstructPix2Pix", 0, .20, 29)
        instruction = at("“Paint the cabin blue”", 0, 1.76, 25, PURPLE)
        detail = VGroup(at("What changes? The cabin color.", 0, -1.60, 25),
                        at("What stays? The scene around it.", 0, -2.04, 25, TEAL))
        self.play(FadeIn(source), FadeIn(shell), FadeIn(stage), FadeIn(cards[0]), run_time=.70)
        self.wait(d[0] - .70)
        self.play(FadeIn(result), FadeIn(cards[1]), Create(arrows), FadeIn(instruction), run_time=.70)
        self.wait(d[1] - .70)
        self.play(FadeIn(detail), run_time=.50)
        self.wait(d[2] - .50)
        self.wait(d[3])
        self.wait(d[4])
        self.wait(d[5])

        def change(index, lines, title=None, center=None):
            nonlocal detail
            replacement = VGroup(*(at(value, 0, -1.58 - n * .45, size, color)
                                    for n, (value, size, color) in enumerate(lines)))
            actions = [FadeOut(detail), FadeIn(replacement)]
            if title:
                actions.append(Transform(header, heading(title)))
            if center:
                actions.append(Transform(stage, center))
            self.play(*actions, run_time=.50)
            detail = replacement
            self.wait(d[index] - .50)

        change(6, [("LAION caption → GPT-3 → instruction + edited caption", 26, PURPLE)],
               "1 · Make paired training examples", VGroup(at("GPT-3", 0, .48, 25, PURPLE), at("Stable Diffusion", 0, -.10, 23, GOLD)))
        change(7, [("700 human-written text triplets", 29, PURPLE),
                   ("Used to fine-tune GPT-3 Davinci", 22, MUTED)])
        self.wait(d[8])
        change(9, [("A red cabin by a lake  →  A blue cabin by a lake", 26, PURPLE),
                   ("Instruction  ·  Paint the cabin blue", 22, MUTED)])
        change(10, [("Render the before and after captions as a pair", 26, GOLD)], center=VGroup(at("Stable Diffusion", 0, .47, 24), at("Prompt-to-Prompt", 0, -.09, 21, GOLD)))
        change(11, [("Shared latent noise  +  early shared attention", 27, TEAL),
                    ("Shared-step fraction p ∼ Uniform(0.1, 0.9)", 22, MUTED)])
        change(12, [("100 image-pair candidates per caption pair", 26, GOLD)])
        change(13, [("CLIP checks resemblance and direction of change", 26, GOLD),
                    ("Keep up to 4 passing pairs per caption pair", 22, MUTED)])
        change(14, [("454,445 generated text triplets", 30, PURPLE),
                    ("Count reported for the instruction-and-caption corpus", 20, MUTED)])

        change(15, [("Encode the source image once", 26, TEAL),
                    ("Use that latent at each denoising step", 23, MUTED)],
               "2 · Feed the source into the denoiser", at("U-Net", 0, .20, 27))
        change(16, [("Current noisy output latent  ·  4 channels", 26, GOLD)])
        channel_stack = VGroup(*(Rectangle(width=.18, height=.42, stroke_width=0,
                                             fill_color=GOLD if i < 4 else TEAL, fill_opacity=1)
                                 for i in range(8))).arrange(RIGHT, buff=.07).move_to([0, .03, 0])
        change(17, [("[ noisy output latent  |  encoded source ]", 29, GOLD),
                    ("4 channels + 4 channels = 8 U-Net input channels", 23, TEAL)],
               center=VGroup(at("U-Net input", 0, .59, 23), channel_stack))
        change(18, [("Image → first convolution", 27, TEAL),
                    ("Instruction → text cross-attention", 24, PURPLE)])
        change(19, [("Training target  ·  Noise added to the edited image latent", 26, GOLD)])
        change(20, [("Inference  ·  Start from noise and denoise repeatedly", 26, GOLD),
                    ("Paper setup  ·  100 steps at 512 × 512", 22, MUTED)])

        change(21, [("Three predictions at the same denoising step", 26, GOLD)],
               "3 · Guide the image and text separately",
               VGroup(at("Three U-Net passes", 0, .61, 22),
                      at("U", -.83, .01, 27, MUTED), at("I", 0, .01, 27, TEAL),
                      at("B", .83, .01, 27, PURPLE)))
        change(22, [("U = neither condition     •     I = image only", 25, TEAL),
                    ("B = both image and instruction", 24, PURPLE)])
        self.wait(d[23])
        equation = VGroup(label("ε̃ = U", 31), label("+ sᵢ (I − U)", 31, TEAL),
                          label("+ sₜ (B − I)", 31, PURPLE)).arrange(RIGHT, buff=.18)
        equation.move_to([0, -1.65, 0])
        equation_note = at("Equation 3   ·   unconditional + image increment + instruction increment", 0, -2.19, 20, MUTED)
        self.play(FadeOut(detail), Write(equation), FadeIn(equation_note), run_time=.75)
        detail = VGroup(equation, equation_note)
        self.wait(d[24] - .75)
        for index in range(25, 28):
            self.wait(d[index])
        change(28, [("Image guidance  ·  sᵢ = 1–1.5", 26, TEAL),
                    ("Text guidance  ·  sₜ = 5–10", 26, PURPLE),
                    ("Typical ranges reported in Section 4.2", 19, MUTED)])
        change(29, [("Real images and human-written edits", 26, GOLD),
                    ("Counting and spatial rearrangement remain hard", 22, MUTED)])
        change(30, [("Teach the change with pairs. Give preservation its own control.", 27, GOLD)],
               "Lesson", at("InstructPix2Pix", 0, .20, 29))
