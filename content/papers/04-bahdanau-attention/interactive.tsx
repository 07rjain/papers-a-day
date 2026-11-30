"use client";

import { Page, Section, Text, Callout, Segmented, Button, Table, LinkCards, useState, useGrokTheme } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";

const SRC: string[] = ["the", "European", "Economic", "Area"];
const TGT: string[] = ["la", "zone", "économique", "européenne"];
// Toy alignment scores (e_ij), hand-written to mimic Figure 3(a) of the paper. Rows = French word being written, columns = English words.
const SCORES: number[][] = [
  [3.0, 0.4, 0.2, 1.6],
  [0.2, 0.3, 0.6, 3.2],
  [0.1, 0.5, 3.1, 0.6],
  [0.2, 3.3, 0.7, 0.4],
];

function softmax(xs: number[], sharp: number): number[] {
  const m = Math.max(...xs.map((x: number) => x * sharp));
  const ex = xs.map((x: number) => Math.exp(x * sharp - m));
  const s = ex.reduce((a: number, b: number) => a + b, 0);
  return ex.map((e: number) => e / s);
}

// Toy 3-number "annotation" vectors for each English word (made up).
const ANN: number[][] = [
  [0.9, 0.1, 0.0],
  [0.1, 0.8, 0.3],
  [0.2, 0.3, 0.9],
  [0.7, 0.6, 0.6],
];

type Q = { q: string; options: string[]; answer: number; why: string };
const QUIZ: Q[] = [
  {
    q: "What problem with seq2seq was this paper trying to fix?",
    options: ["It was too slow to train", "It had to squeeze the whole source sentence into one fixed-length vector", "It couldn't output French"],
    answer: 1,
    why: "The authors call the single fixed-length vector a bottleneck. In the paper’s comparison, the baseline’s quality dropped as sentences got longer.",
  },
  {
    q: "What does the decoder get at each step instead of one fixed summary?",
    options: ["A fresh context vector: a weighted mix of all the encoder's per-word vectors", "The raw English text", "The same vector every step, just bigger"],
    answer: 0,
    why: "Each output word gets its own context vector c_i, built as a weighted sum of the annotations h_j. The weights change every step depending on what the decoder is about to write.",
  },
  {
    q: "Why are the attention weights passed through a softmax?",
    options: ["To make them positive and add up to 1, like a probability split", "To make the network deeper", "To remove unknown words"],
    answer: 0,
    why: "Softmax turns raw match scores into weights between 0 and 1 that sum to 1, so the context is an average over source words with the best matches counting the most.",
  },
  {
    q: "Why use a bidirectional encoder (one RNN reading forward, one backward)?",
    options: ["It's twice as fast", "So each word's vector summarizes the words both before and after it", "So it can read French too"],
    answer: 1,
    why: "The annotation for each word glues together a forward and a backward state, so it carries context from both sides with a focus on the words around it.",
  },
  {
    q: "What happened on long sentences in the paper's experiments?",
    options: ["Both models collapsed equally", "The plain encoder-decoder dropped sharply, while RNNsearch-50 showed no drop even at 50+ words", "Attention only helped short sentences"],
    answer: 1,
    why: "Figure 2 of the paper shows RNNencdec falling off as length grows, while RNNsearch-50 stays steady. The authors attribute this robustness to direct access to source annotations.",
  },
];

export default function App() {
  const t = useGrokTheme();
  const blue = t.dataviz.categorical[0];
  const yellow = t.dataviz.categorical[1];

  // Demo 1
  const [row, setRow] = useState<string>("1");
  const [sharp, setSharp] = useState<number>(10);
  const sharpness = sharp / 10;
  const ri = Number(row);
  const weights = softmax(SCORES[ri], sharpness);
  const context = [0, 1, 2].map((k: number) => weights.reduce((acc: number, w: number, j: number) => acc + w * ANN[j][k], 0));
  const top = weights.indexOf(Math.max(...weights));

  // Demo 2: drag the scores yourself
  const [mine, setMine] = useState<number[]>([1, 1, 1, 1]);
  const mineW = softmax(mine, 1);

  const [length, setLength] = useState(4);
  const mixed = ANN[0].map((_, k) => ANN.reduce((sum, vector, j) => sum + mineW[j] * vector[k], 0));

  const [picks, setPicks] = useState<(number | null)[]>(QUIZ.map(() => null));

  return (
    <Page title="Attention at each decoding step" summary="Explore how the decoder aligns a target word with the source and builds a fresh context vector.">
      <Section heading="Playground 1 · Align a target word" caption="Toy scores and vectors. The phrase and its reordering come from Figure 3(a).">
        <Text>“The European Economic Area” becomes “la zone économique européenne.” Pick a target word to see which source positions receive the most weight.</Text>
        <Segmented options={TGT.map((w: string, i: number) => ({ value: String(i), label: `writing "${w}"` }))} value={row} onChange={(v: string) => setRow(v)} />
        <svg width="100%" viewBox="0 0 700 180" style={{ display: "block" }}>
          <rect x={0} y={0} width={700} height={180} fill={t.bg.base} />
          {SRC.map((w: string, j: number) => (
            <g key={j}>
              <rect x={40 + j * 165} y={140 - weights[j] * 120} width={120} height={Math.max(2, weights[j] * 120)} rx={4} fill={j === top ? yellow : blue} />
              <text x={100 + j * 165} y={132 - weights[j] * 120} textAnchor="middle" fill={t.text.primary} fontSize={13} fontFamily={t.font.family}>{(weights[j] * 100).toFixed(0) + "%"}</text>
              <text x={100 + j * 165} y={165} textAnchor="middle" fill={t.text.secondary} fontSize={14} fontFamily={t.font.family}>{w}</text>
            </g>
          ))}
        </svg>
        <Text>{`Sharpness of focus: ${sharpness.toFixed(1)}x (this just scales the scores before softmax, to show soft vs nearly hard attention)`}</Text>
        <input aria-label="Score multiplier" type="range" min={1} max={30} value={sharp} onChange={(e) => setSharp(Number(e.target.value))} style={{ width: "100%" }} />
        <Callout>{`To write "${TGT[ri]}", the decoder puts ${(weights[top] * 100).toFixed(0)}% of its attention on "${SRC[top]}". Its context vector is the weighted mix [${context.map((x: number) => x.toFixed(2)).join(", ")}].`}</Callout>
        <Text>The paper’s example jumps from “Area” back to “Economic” and “European.” A soft alignment can draw on several words at the same step.</Text>
      </Section>

      <Section heading="Playground 2 · Mix source vectors" caption="Toy scores and three-coordinate annotations.">
        <Text>Move a score to change the softmax weights. Add the weighted annotations coordinate by coordinate to get the context vector.</Text>
        {SRC.map((w: string, j: number) => (
          <div key={j} style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 90, fontFamily: t.font.family, color: t.text.primary }}>{w}</span>
            <input aria-label={`Score for ${w}`} type="range" min={-30} max={50} value={Math.round(mine[j] * 10)} onChange={(e) => setMine(mine.map((x: number, k: number) => (k === j ? Number(e.target.value) / 10 : x)))} style={{ flex: 1 }} />
            <span style={{ width: 150, fontFamily: t.font.family, color: t.text.secondary }}>{`score ${mine[j].toFixed(1)} → ${(mineW[j] * 100).toFixed(0)}%`}</span>
          </div>
        ))}
        <Table columns={["Annotation", "Vector", "Weight × vector"]} rows={SRC.map((word, j) => [
          word,
          ANN[j].map((value) => value.toFixed(2)).join(", "),
          ANN[j].map((value) => (value * mineW[j]).toFixed(3)).join(", "),
        ])} />
        <Callout>{`Context cᵢ = [${mixed.map((value) => value.toFixed(3)).join(", ")}]. The weights sum to 1 before rounding.`}</Callout>
        <Button label="Reset scores" variant="quiet" onClick={() => setMine([1, 1, 1, 1])} />
      </Section>

      <Section heading="Playground 3 · Find a detail in a longer source" caption="Toy example showing access to source positions. It does not simulate translation quality.">
        <Text>Grow the source and imagine the decoder needs “Mira,” a name at the start, while writing a late target word.</Text>
        <label>
          {length} source positions
          <input type="range" min={2} max={16} value={length} onChange={(event) => setLength(Number(event.target.value))} style={{ width: "100%" }} />
        </label>
        <Table columns={["Encoder design", "What the decoder can access"]} rows={[
          ["Fixed-vector encoder–decoder", `One summary of all ${length} positions. The encoder has to preserve the name in that summary.`],
          ["Attention", `${length} annotations. The decoder can emphasize h₁ (Mira) even while drawing on later positions.`],
        ]} />
        <Text>In Figure 2, the fixed-vector baseline dropped sharply as sentences grew longer. RNNsearch-50 showed no deterioration even at 50 words or more in this test.</Text>
      </Section>

      <Section heading="What the paper actually claimed">
        <Table columns={["Model (English to French, WMT'14)", "BLEU, all sentences", "BLEU, no unknown words"]} rows={[
          ["RNNencdec-30 (plain seq2seq style)", "13.93", "24.19"],
          ["RNNsearch-30 (attention)", "21.50", "31.44"],
          ["RNNencdec-50", "17.82", "26.71"],
          ["RNNsearch-50", "26.75", "34.16"],
          ["RNNsearch-50, trained longer", "28.45", "36.15"],
          ["Moses (classic phrase-based system)", "33.30", "35.63"],
        ]} />
        <Text>Table 1. Model suffixes indicate the longest training sentences in words. The No-UNK subset excludes sentences with unknown words in the source or reference, and the evaluation disallowed the models from generating UNK. The longer-trained run exceeds Moses on this subset. Moses scores higher on the full test set.</Text>
      </Section>

      <QuizSync slug="04-bahdanau-attention" picks={picks} answers={QUIZ.map((item) => item.answer)} />
      <Section heading="Check your understanding">
        {QUIZ.map((item: Q, qi: number) => (
          <Section key={qi} heading={`${qi + 1}. ${item.q}`}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {item.options.map((o: string, oi: number) => (
                <Button key={oi} label={o} variant={picks[qi] === oi ? "primary" : "quiet"} onClick={() => setPicks(picks.map((x: number | null, k: number) => (k === qi ? oi : x)))} />
              ))}
            </div>
            {picks[qi] === null ? null : picks[qi] === item.answer ? (
              <Callout tone="success" lead="Right.">{item.why}</Callout>
            ) : (
              <Callout tone="warning" lead="Not quite.">{item.why}</Callout>
            )}
          </Section>
        ))}
        <Text>In your own words, how the context vector here differs from the single vector in seq2seq, and why that helps on long sentences.</Text>
      </Section>

      <Section heading="Read it yourself">
        <LinkCards links={[
          { title: "Neural Machine Translation by Jointly Learning to Align and Translate", site: "arxiv.org", date: "2014", href: "https://arxiv.org/abs/1409.0473" },
          { title: "Paper PDF", site: "arxiv.org", date: "2014", href: "https://arxiv.org/pdf/1409.0473" },
        ]} />
      </Section>
    </Page>
  );
}
