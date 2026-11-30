"use client";

import { Button, Callout, LinkCards, Page, Section, Segmented, Steps, Table, Text, useState } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";

const WORDS = ["cats", "chase", "mice"];
const HEADS = [
  { queries: [[1, 1], [2, 0], [0, 1]], keys: [[2, 0], [0, 1], [1, 1]], values: [[2, 0], [0, 1], [1, 2]] },
  { queries: [[0, 1], [0, 2], [1, 1]], keys: [[1, 1], [1, 0], [0, 2]], values: [[0, 1], [1, 0], [2, 1]] },
];

const QUIZ = [
  {
    question: "Which vectors determine the attention weights?",
    options: ["Queries and keys", "Keys and values", "Values alone"],
    answer: 0,
    why: "Scaled query–key dot products go through softmax. The resulting weights multiply the values to produce the output.",
  },
  {
    question: "How does multi-head attention combine its outputs?",
    options: ["Average the weights before mixing values", "Concatenate the head outputs and apply a learned projection", "Keep only the most confident head"],
    answer: 1,
    why: "Each head mixes its own projected values. Concatenation preserves the separate outputs for the final projection to combine.",
  },
  {
    question: "What supplies source token order in the original Transformer?",
    options: ["The decoder’s causal mask", "The feed-forward network", "Sinusoidal signals added to the input embeddings"],
    answer: 2,
    why: "Without position signals, permuting the input to unmasked self-attention permutes the corresponding outputs. Adding positional encodings lets the same token enter with a different representation at each position.",
  },
  {
    question: "Where do the keys and values come from in decoder cross-attention?",
    options: ["The encoder output", "Future target tokens", "The decoder state alone"],
    answer: 0,
    why: "The decoder supplies the queries, and the encoder output supplies the keys and values. The causal mask belongs to the decoder’s self-attention.",
  },
];

function attend(head: (typeof HEADS)[number], token: number, causal: boolean) {
  const query = head.queries[token];
  const scores = head.keys.map(([x, y], index) =>
    causal && index > token ? -Infinity : (query[0] * x + query[1] * y) / Math.sqrt(query.length),
  );
  const max = Math.max(...scores);
  const exponentials = scores.map((score) => Math.exp(score - max));
  const total = exponentials.reduce((sum, value) => sum + value, 0);
  const weights = exponentials.map((value) => value / total);
  const output = query.map((_, component) => head.values.reduce(
    (sum, value, index) => sum + weights[index] * value[component], 0,
  ));
  return { query, scores, weights, output };
}

function vector(values: number[]) {
  return `[${values.map((value) => Number(value.toFixed(3))).join(", ")}]`;
}

export default function TransformerInteractive() {
  const [token, setToken] = useState("1");
  const [headIndex, setHeadIndex] = useState("0");
  const [mode, setMode] = useState("full");
  const [position, setPosition] = useState(1);
  const [picks, setPicks] = useState<(number | null)[]>(QUIZ.map(() => null));
  const head = HEADS[Number(headIndex)];
  const causal = mode === "causal";
  const selected = attend(head, Number(token), causal);
  const other = attend(HEADS[1 - Number(headIndex)], Number(token), causal);
  const outputs = headIndex === "0" ? [selected.output, other.output] : [other.output, selected.output];
  const embedding = [1, 0, 1, 0];
  const code = [Math.sin(position), Math.cos(position), Math.sin(position / 100), Math.cos(position / 100)];

  return (
    <Page title="Inside the Transformer">
      <Section heading="Follow one query" caption="Toy sentence and hand-picked 2D vectors.">
        <Text>Select the token that asks the question. Each score is its query dotted with a key and divided by √2.</Text>
        <Segmented options={WORDS.map((label, index) => ({ label, value: String(index) }))} value={token} onChange={setToken} />
        <Segmented options={[{ label: "Full context", value: "full" }, { label: "Causal mask", value: "causal" }]} value={mode} onChange={setMode} />
        <Text>{`Query for “${WORDS[Number(token)]}” = ${vector(selected.query)}`}</Text>
        <Table columns={["Token", "Key", "Value", "Scaled score", "Weight"]} rows={WORDS.map((word, index) => [
          word, vector(head.keys[index]), vector(head.values[index]),
          Number.isFinite(selected.scores[index]) ? selected.scores[index].toFixed(3) : "Masked",
          `${(selected.weights[index] * 100).toFixed(1)}%`,
        ])} />
        <Callout>{`Multiply each value by its weight and add them. The output is ${vector(selected.output)}.`}</Callout>
      </Section>

      <Section heading="Compare two heads" caption="Two toy projections applied to the same sentence.">
        <Text>Switch heads to see the query, keys, values, and weights change in the table. With full context, the query for “chase” favors “cats” in head A and “mice” in head B.</Text>
        <Segmented options={[{ label: "Head A", value: "0" }, { label: "Head B", value: "1" }]} value={headIndex} onChange={setHeadIndex} />
        <Table columns={["Head A output", "Head B output", "Concatenated"]} rows={[[...outputs.map(vector), vector(outputs.flat())]]} />
        <Text>The model applies a learned output projection to the concatenated vector. The paper’s base model uses eight heads, each with 64 key dimensions.</Text>
      </Section>

      <Section heading="Move a token" caption="Toy embedding with four channels. The original base model uses 512.">
        <Text>Keep the token embedding fixed and change its position. Each channel pair uses sine and cosine at a different frequency.</Text>
        <label>
          Position {position}
          <input type="range" min={0} max={32} value={position} onChange={(event) => setPosition(Number(event.target.value))} style={{ width: "100%", display: "block" }} />
        </label>
        <Table columns={["Token embedding", "Position encoding", "Sum passed to the encoder"]} rows={[[vector(embedding), vector(code), vector(embedding.map((value, index) => value + code[index]))]]} />
      </Section>

      <Section heading="Translation results" caption="BLEU on WMT 2014 in Table 2.">
        <Table columns={["Model", "English to German", "English to French"]} rows={[
          ["GNMT + RL", "24.6", "39.92"],
          ["ConvS2S ensemble", "26.36", "41.29"],
          ["Transformer (base)", "27.3", "38.1"],
          ["Transformer (big)", "28.4", "41.8"],
        ]} />
        <Text>The big English-to-German model trained for 3.5 days on eight NVIDIA P100 GPUs. For English to French, the abstract and Table 2 report 41.8, while §6.1 reports 41.0.</Text>
      </Section>

      <QuizSync slug="05-transformer" picks={picks} answers={QUIZ.map((item) => item.answer)} />
      <Section heading="Check your understanding">
        {QUIZ.map((item, index) => (
          <Section key={item.question} heading={item.question}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {item.options.map((option, choice) => (
                <Button key={option} label={option} variant={picks[index] === choice ? "primary" : "quiet"}
                  onClick={() => setPicks(picks.map((pick, question) => question === index ? choice : pick))} />
              ))}
            </div>
            {picks[index] !== null && (
              <Callout tone={picks[index] === item.answer ? "success" : "warning"}>{item.why}</Callout>
            )}
          </Section>
        ))}
      </Section>

      <Section heading="Key ideas">
        <Steps steps={[
          { title: "Content selects content", detail: "Query–key similarity determines which values contribute to the output." },
          { title: "Heads learn different projections", detail: "Multiple heads can gather different information from the same sequence in parallel." },
          { title: "Position is a separate signal", detail: "Adding position to token embeddings makes order available without a recurrent state." },
        ]} />
        <LinkCards links={[{ title: "Attention Is All You Need (PDF)", site: "arXiv", date: "2017", href: "https://arxiv.org/pdf/1706.03762" }]} />
      </Section>
    </Page>
  );
}
