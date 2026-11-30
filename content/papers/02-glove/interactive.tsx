"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { Scene } from "@/components/study/BlockScene";
import { QuizSync } from "@/components/study/progress";

const ICE = "#62d7f3";
const STEAM = "#ffbe8c";
const MUTED = "#526079";
const words = ["solid", "gas", "water", "fashion"] as const;
const targets = ["ice", "steam"] as const;
const corpus = [
  "solid ice floats in water",
  "hot steam is a gas",
  "water can become ice or steam",
  "solid ice melts into water",
  "water turns to steam gas",
].map((sentence) => sentence.split(" "));

function Counts() {
  const [radius, setRadius] = useState(2);
  const counts = targets.map((target) => {
    const row = new Map<string, number>();
    for (const sentence of corpus) {
      sentence.forEach((word, index) => {
        if (word !== target) return;
        const first = Math.max(0, index - radius);
        const last = Math.min(sentence.length - 1, index + radius);
        for (let neighbor = first; neighbor <= last; neighbor++) {
          if (neighbor === index) continue;
          const context = sentence[neighbor];
          row.set(context, (row.get(context) ?? 0) + 1);
        }
      });
    }
    return row;
  });

  return (
    <Section heading="Build two rows of the co-occurrence matrix" caption="Toy corpus with equal weight for every neighbor. The paper weights neighbors by inverse distance.">
      <ul>{corpus.map((sentence) => <li key={sentence.join(" ")}>{sentence.join(" ")}</li>)}</ul>
      <p><label>Words on either side: {radius}{" "}
        <input type="range" min={1} max={4} value={radius} onChange={(event) => setRadius(event.target.valueAsNumber)} />
      </label></p>
      <Table columns={["Target", ...words, "All neighbors"]} rows={counts.map((row, index) => [
        targets[index], ...words.map((word) => row.get(word) ?? 0), [...row.values()].reduce((sum, count) => sum + count, 0),
      ].map(String))} />
      <Text>Widen the window and watch “water” enter both rows. Divide by “All neighbors” to get a toy probability. The denominator includes context words outside the four displayed columns.</Text>
    </Section>
  );
}

const probes = {
  solid: { ice: "1.9 × 10⁻⁴", steam: "2.2 × 10⁻⁵", ratio: "8.9", note: "Solid favors ice." },
  gas: { ice: "6.6 × 10⁻⁵", steam: "7.8 × 10⁻⁴", ratio: "0.085", note: "Gas favors steam." },
  water: { ice: "3.0 × 10⁻³", steam: "2.2 × 10⁻³", ratio: "1.36", note: "Water is relatively frequent near both targets." },
  fashion: { ice: "1.7 × 10⁻⁵", steam: "1.8 × 10⁻⁵", ratio: "0.96", note: "Fashion is rare near both targets." },
};

function Ratios() {
  const [probe, setProbe] = useState<(typeof words)[number]>("solid");
  const selected = probes[probe];
  const blocks = words.map((word, index) => {
    const logRatio = Math.log(Number(probes[word].ratio));
    return {
      x: (index - 1.5) * 1.3,
      z: logRatio * .7,
      height: .18 + Math.abs(logRatio) * .48,
      color: word === probe ? (logRatio >= 0 ? ICE : STEAM) : MUTED,
    };
  });

  return (
    <Section heading="Compare ice and steam" caption="Table 1, measured on 6 billion tokens. The paper reports ratios alongside rounded probabilities.">
      <Segmented options={[...words]} value={probe} onChange={setProbe} />
      <Table columns={["Context", "P(context | ice)", "P(context | steam)", "Reported ratio"]} rows={words.map((word) => [
        word, probes[word].ice, probes[word].steam, probes[word].ratio,
      ])} />
      <Scene blocks={blocks} description={`Left to right: solid, gas, water, fashion. Height shows the magnitude of the log ratio. Selected: ${probe}, ratio ${selected.ratio}. ${selected.note}`} />
      <Text>A ratio of one becomes zero on the log scale. Water and fashion are close to zero even though their probabilities differ greatly.</Text>
    </Section>
  );
}

function Offset() {
  const [angle, setAngle] = useState(30);
  const radians = angle * Math.PI / 180;
  const projection = Math.cos(radians);
  const x = 160 + 88 * projection;
  const y = 125 - 88 * Math.sin(radians);
  return (
    <Section heading="Project a context vector onto an offset" caption="Toy two-dimensional vectors. The horizontal arrow represents ice − steam.">
      <p><label>Context angle: {angle}°{" "}
        <input type="range" min={0} max={180} value={angle} onChange={(event) => setAngle(event.target.valueAsNumber)} />
      </label></p>
      <svg viewBox="0 0 320 155" width="100%" style={{ maxHeight: 275 }} role="img" aria-label="Context vector and its projection onto the target offset">
        <path d="M48 125H272" stroke={MUTED} strokeWidth="2" />
        <path d="M160 125H248l-8 -5m8 5l-8 5" stroke={ICE} strokeWidth="3" fill="none" />
        <path d={`M160 125L${x} ${y}`} stroke={STEAM} strokeWidth="3" />
        <path d={`M${x} ${y}V125`} stroke={STEAM} strokeDasharray="4 4" />
        <circle cx={x} cy="125" r="4" fill={STEAM} />
        <text x="248" y="146" textAnchor="end" fill="currentColor" fontSize="12">ice − steam</text>
      </svg>
      <p aria-live="polite">Dot product of the two unit vectors: <strong>{projection.toFixed(2)}</strong>.</p>
      <Text>The dot product changes sign as the context vector crosses 90°. GloVe uses this kind of comparison to motivate a log probability ratio. Its actual training objective fits log counts with a dot product and bias terms.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What does GloVe aggregate before fitting vectors?", options: ["Word-pair co-occurrences", "Analogy answers", "Sentence translations"], answer: 0, explanation: "It scans context windows and pools the observations into a global matrix." },
  { question: "Which Table 1 context favors steam most strongly?", options: ["Water", "Gas", "Fashion"], answer: 1, explanation: "Gas has the smallest ice-to-steam ratio, 0.085." },
  { question: "Why can water and fashion both have a ratio near one?", options: ["They appear equally often as each other", "They occupy the same vector", "Each has similar probabilities across the two targets"], answer: 2, explanation: "A ratio compares each context word with itself across targets. Both probabilities can be large or both can be small." },
  { question: "What is the fitted target for an observed pair?", options: ["The log co-occurrence count", "The ratio 8.9", "The raw count squared"], answer: 0, explanation: "The target–context dot product plus two biases is fitted to the log count using weighted squared error." },
  { question: "What happens to zero-count entries?", options: ["They get the maximum weight", "They are skipped", "They are assigned the average count"], answer: 1, explanation: "The loss trains on observed pairs and downweights rare ones." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="02-glove" picks={picks} answers={answers} />
      {quiz.map((item, index) => (
        <Section key={item.question} heading={`${index + 1}. ${item.question}`}>
          <Segmented options={item.options} value={item.options[picks[index] ?? -1] ?? ""}
            onChange={(choice) => setPicks((previous) => previous.map((pick, i) => i === index ? item.options.indexOf(choice) : pick))} />
          <div aria-live="polite">
            {picks[index] !== null && <Text>{picks[index] === item.answer ? "Correct. " : `Answer · ${item.options[item.answer]}. `}{item.explanation}</Text>}
          </div>
        </Section>
      ))}
    </Section>
  );
}

export default function GloveInteractive() {
  return (
    <Page title="Explore GloVe">
      <Counts />
      <Ratios />
      <Offset />
      <Section heading="What the paper actually claimed">
        <Text>GloVe fits weighted squared error on observed pairs. The weight grows as (count / 100) raised to the power ¾ below the cutoff, and stays at 1 from 100 onward.</Text>
        <Table columns={["Table 2 model", "Tokens", "Dimensions", "Analogy accuracy"]} rows={[
          ["CBOW", "6B", "300", "65.7%"],
          ["Skip-gram", "6B", "300", "69.1%"],
          ["GloVe", "6B", "300", "71.7%"],
          ["GloVe", "42B", "300", "75.0%"],
        ]} />
        <Text>At 42B tokens, GloVe scored 81.9% on semantic analogies and 69.3% on syntactic analogies. On word similarity, Table 3 reports a WS353 Spearman score of 75.9 on the paper’s 100-point scale for that 300-dimensional model. The 6B GloVe model scored 65.8, and the authors’ 6B skip-gram baseline scored 62.8.</Text>
        <p><a href="https://aclanthology.org/D14-1162.pdf">Read Tables 1–3 and the training objective (PDF)</a></p>
      </Section>
      <Quiz />
    </Page>
  );
}
