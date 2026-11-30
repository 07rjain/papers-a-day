"""Animate the same source tokens through the Transformer encoder."""
import json
import os
from pathlib import Path

from manim import LEFT, UP, Arrow, Line, RoundedRectangle, Scene, Text, Transform, VGroup

QUERY = "#82C9FF"
KEY = "#FFD184"
VALUE = "#A5EFBD"
POSITION = "#CFB5FF"
MUTED = "#BBC8DA"


def label(text, x, y, size=28, color="#FFFFFF", max_width=12.6):
    item = Text(text, font="DejaVu Sans", font_size=size, color=color)
    if item.width > max_width:
        item.scale_to_fit_width(max_width)
    return item.move_to((x, y, 0))


def box(text, x, y, color, width=2.6):
    border = RoundedRectangle(width=width, height=.55, corner_radius=.10,
                              stroke_width=1.5, color=color, fill_opacity=.12)
    border.move_to((x, y, 0))
    return VGroup(border, label(text, x, y, 25, color, width - .22))


def arrow(x, y, to_x, to_y, color, weight=2):
    return Arrow((x, y, 0), (to_x, to_y, 0), buff=.04, color=color,
                 stroke_width=weight, max_tip_length_to_length_ratio=.15)


def attention(mode):
    columns = (-3.9, 0, 3.9)
    items = VGroup()
    for index, x in enumerate(columns):
        key = ("K cats", "K chase", "K mice")[index]
        value = ("V cats", "V chase", "V mice")[index]
        items.add(box(key, x, .76, KEY), box(value, x, -.14, VALUE))
        items.add(arrow(0, 1.37, x, 1.05, QUERY))
        items.add(arrow(x, .47, x, .15, MUTED))
    items.add(box("Q chase", 0, 1.66, QUERY))
    weights = (6, 2, 4) if mode == "weights" else (2, 2, 2)
    if mode == "heads":
        for target_x, name, widths in [(-2.55, "Head A mix", (6, 2, 3)),
                                       (2.55, "Head B mix", (3, 2, 6))]:
            for x, width in zip(columns, widths, strict=True):
                items.add(arrow(x, -.44, target_x, -.98, VALUE, width))
            items.add(box(name, target_x, -1.29, VALUE, 3.4))
            items.add(arrow(target_x, -1.58, 0, -1.68, MUTED))
        items.add(box("Concatenate + project", 0, -1.98, MUTED, 4.6))
    else:
        for x, width in zip(columns, weights, strict=True):
            items.add(arrow(x, -.44, 0, -.98, VALUE, width))
        items.add(box("Weighted sum", 0, -1.29, VALUE, 3.4))
    return items


def architecture(show_position=False):
    items = VGroup(
        box("Encoder • 6 layers", -2.8, .88, KEY, 4.1),
        box("Decoder • 6 layers", 2.8, .88, QUERY, 4.1),
        box("Source embeddings", -2.8, -.90, VALUE, 4.1),
        box("Shifted target embeddings", 2.8, -.90, VALUE, 4.1),
        arrow(-.69, .88, .69, .88, KEY),
        label("Cross-attention", 0, 1.48, 24, KEY),
        arrow(-2.8, -.60, -2.8, .57, VALUE),
        arrow(2.8, -.60, 2.8, .57, VALUE),
    )
    if show_position:
        items.add(box("+ position signal", -2.8, -1.67, POSITION, 3.5),
                  box("+ position signal", 2.8, -1.67, POSITION, 3.5))
    return items


EVENTS = [
    [("intro", "Can tokens connect without recurrence?"),
     ("intro", "Who is chasing? What is being chased?"),
     ("keys", "One token can gather information from the whole source.")],
    [("stacks", "Attention + position-wise feed-forward networks"),
     ("stacks", "The decoder retrieves information from the encoder.")],
    [("keys", "Each token is projected into Q, K, and V."),
     ("keys", "Scaled score = (query · key) / √dₖ"),
     ("weights", "Attention(Q, K, V) = softmax(QKᵀ / √dₖ) V"),
     ("weights", "Encoder queries run in parallel. Decoder queries mask future keys.")],
    [("heads", "Base model • 8 parallel heads • 64 dimensions per key"),
     ("heads", "Each mix uses that head’s own projected queries, keys, and values.")],
    [("position", "Add position signals to embeddings in both stacks."),
     ("position", "PE(pos, 2i) = sin(pos / 10000^(2i/d))   •   odd channels use cosine")],
    [("stacks", "WMT 2014 EN→DE • 28.4 BLEU • 3.5 days on 8 P100 GPUs"),
     ("stacks", "WMT 2014 EN→FR • 41.8 BLEU in Table 2 and abstract • 41.0 in §6.1")],
    [("position", "Let tokens exchange information directly. Add a signal for order.")],
]


def diagram(mode):
    if mode == "intro":
        return VGroup(*(box(word, x, .4, VALUE) for word, x in
                        zip(("cats", "chase", "mice"), (-3.9, 0, 3.9), strict=True)))
    if mode in ("stacks", "position"):
        return architecture(mode == "position")
    return attention(mode)


class TransformerExplainer(Scene):
    def construct(self):
        self.camera.background_color = "#000000"
        sections = json.loads(Path(os.environ["TRANSFORMER_TIMING"]).read_text())
        header = label("Hook", 0, 3.33, 41).to_edge(LEFT, buff=.65)
        legend = VGroup(
            label("Query", -4.6, 2.67, 24, QUERY), label("Key", -2.4, 2.67, 24, KEY),
            label("Value", -.2, 2.67, 24, VALUE), label("Position", 2, 2.67, 24, POSITION),
            label("Toy tokens", 4.6, 2.67, 24, MUTED),
        )
        flow = diagram("intro")
        detail = label(EVENTS[0][0][1], 0, -2.48, 32)
        source = label("Attention Is All You Need  ·  Vaswani et al. (2017)", 0, 0, 18, MUTED)
        source.to_corner(UP + LEFT, buff=.17)
        self.add(source, header, legend, Line((-6.45, 2.33, 0), (6.45, 2.33, 0),
                                              stroke_width=1, color=MUTED), flow, detail)
        elapsed = 0
        frame = 0
        for section_index, (section, events) in enumerate(zip(sections, EVENTS, strict=True)):
            for step, (duration, (mode, message)) in enumerate(zip(section["lines"], events, strict=True)):
                elapsed += duration
                end_frame = round(elapsed * 30)
                frames = end_frame - frame
                frame = end_frame
                if section_index or step:
                    updates = [Transform(flow, diagram(mode)), Transform(detail, label(message, 0, -2.48, 32))]
                    if step == 0:
                        updates.append(Transform(header, label(section["title"], 0, 3.33, 41).to_edge(LEFT, buff=.65)))
                    self.play(*updates, run_time=.6)
                    frames -= 18
                self.wait(frames / 30)
