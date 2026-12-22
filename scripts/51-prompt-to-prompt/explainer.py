"""A persistent two-branch schematic, timed to the individual narration cues."""
import json
import os

from manim import Arrow, BLACK, FadeIn, FadeOut, Rectangle, RoundedRectangle, Scene, Square, Text, UP, VGroup

TEAL = "#62e6c7"
GOLD = "#ffd381"
PURPLE = "#c4adff"
MUTED = "#b8c2d1"


def label(value, x, y, size=34, color="#ffffff"):
    return Text(value, font="DejaVu Sans", font_size=size, color=color).move_to([x, y, 0])


def grid(x, y, focus, color, strength=1):
    return VGroup(*[
        Square(side_length=0.25, stroke_width=1, stroke_color="#566071",
               fill_color=color,
               fill_opacity=min(1, strength * (0.9 if column in focus else 0.12)))
        .move_to([x + (column - 2) * 0.28, y + (0.5 - row) * 0.28, 0])
        for row in range(2) for column in range(5)
    ])


def layout(x, y, center, color, kind):
    frame = RoundedRectangle(width=2.3, height=1.1, corner_radius=0.1, color="#566071", stroke_width=2)
    frame.move_to([x, y, 0])
    cat = Square(side_length=0.23, color=TEAL, fill_opacity=0.85).move_to([x + center, y + 0.26, 0])
    vehicle = RoundedRectangle(width=0.63 if kind == "bike" else 0.95, height=0.27,
                               corner_radius=0.06, color=color, fill_opacity=0.6)
    vehicle.move_to([x + center, y - 0.06, 0])
    wheels = VGroup(*(Square(side_length=0.12, color=color).move_to([x + center + offset, y - 0.28, 0])
                      for offset in (-0.23, 0.23)))
    return VGroup(frame, cat, vehicle, wheels)


class PromptToPrompt(Scene):
    def construct(self):
        self.camera.background_color = BLACK
        self.add(
            label("PAPER 51  /  PROMPT-TO-PROMPT  /  TOY DIAGRAM", -3.13, 2.73, 20, MUTED),
            label("Prompt tokens", -4.18, 1.94, 30),
            label("Cross-attention map", 0, 1.94, 30),
            label("Image layout", 4.1, 1.94, 30),
            label("SOURCE", -6.23, 0.96, 17, TEAL),
            label("EDITED", -6.23, -0.96, 17, PURPLE),
            grid(0, 0.96, (1, 2), TEAL),
            label("●  Source map", -4.3, -2.35, 23, TEAL),
            label("●  Edited prompt / map", -0.12, -2.35, 23, PURPLE),
            label("●  Source weights reused", 4.35, -2.35, 23, GOLD),
        )
        for y in (0.96, -0.96):
            for start, end in ((-2.55, -0.98), (0.96, 2.59)):
                self.add(Arrow([start, y, 0], [end, y, 0], color=MUTED, stroke_width=2, buff=0.06))
        titles = ["Can one word change without moving the scene?"] * 2 + ["How attention links words to locations"] * 4
        titles += ["1 · Swap a word"] * 4 + ["2 · Add a phrase"] * 3 + ["3 · Reweight a token"] * 2
        titles += ["4 · What was demonstrated?"] * 2 + ["5 · Editing real images starts with inversion"] * 3
        titles += ["Reuse where. Edit what."]
        notes = [
            "The same scene, with a different vehicle?",
            "Same seed alone  →  layout can drift",
            "Source and edited runs start from the same noise",
            "Q: image locations     K and V: prompt tokens",
            "Equation 1   ·   M = Softmax(QKᵀ / √d)",
            "Edited output = chosen weights × edited text values",
            "Edit(Mₜ, M*ₜ, t) selects the weights at each step",
            "Copy the bicycle map into the car token’s slot",
            "Figure 6   ·   0% to 100% of denoising steps",
            "Use source maps early, edited maps later",
            "Align tokens after inserting a new word",
            "cat ↔ cat     car ↔ car",
            "rusty has no source match → use its edited map",
            "Multiply the selected token’s weights by c",
            "Reported scale   ·   −2 ≤ c ≤ 2",
            "Imagen   ·   64 × 64 → 256 × 256 → 1024 × 1024",
            "Public code   ·   Latent Diffusion and Stable Diffusion",
            "DDIM inversion   ·   photo → estimated starting noise",
            "Lower guidance can improve reconstruction",
            "Restore original pixels outside the attention-derived mask",
            "Source weights place content. Edited text supplies the change.",
        ]
        durations = json.loads(os.environ["EDIT_DURATIONS"])
        assert len(titles) == len(notes) == len(durations)
        previous = None
        for index, (title, note, duration) in enumerate(zip(titles, notes, durations)):
            header = label(title, 0, 3.28, 37).to_edge(UP, buff=0.45)
            header.shift((-6.64 - header.get_left()[0], 0, 0))
            reuse = index in {5, 6, 7, 8, 10, 11, 12, 19, 20}
            refinement = 10 <= index <= 14
            edited = grid(0, -0.96, (1, 2) if reuse or index >= 9 else (3, 4),
                          GOLD if reuse else PURPLE, 1.4 if index == 14 else 1)
            current = VGroup(
                             label("cat + car" if refinement else "cat + bicycle", -3.93, 0.96, 31, TEAL),
                             layout(4.1, 0.96, -0.37, TEAL, "car" if refinement else "bike"),
                             header, label(note, 0, -1.79, 27, MUTED), edited,
                             label("cat + rusty car" if refinement else "cat + car", -3.93, -0.96,
                                   31, PURPLE),
                             layout(4.1, -0.96, -0.37 if index >= 5 else 0.45, PURPLE, "car"))
            if refinement:
                current.add(Square(side_length=0.25, stroke_width=1, fill_opacity=0.8 if index == 14 else 0.44,
                                   color=PURPLE).move_to([0.56, -0.82, 0]))
            if reuse:
                current.add(Arrow([0, 0.61, 0], [0, -0.6, 0], buff=0.08, color=GOLD,
                                  stroke_width=4), label("inject source weights", 1.6, 0, 21, GOLD))
            if index == 19:
                current.add(Rectangle(width=1.12, height=0.55, color=GOLD, stroke_width=2)
                            .move_to([3.73, -1.11, 0]))
            if previous is None:
                self.play(FadeIn(current), run_time=0.5)
            else:
                self.play(FadeOut(previous), FadeIn(current), run_time=0.5)
            self.wait(duration - 0.5)
            previous = current
