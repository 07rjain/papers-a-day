"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { Scene } from "@/components/study/BlockScene";
import { QuizSync } from "@/components/study/progress";
import styles from "./vit.module.css";

const patches = Array.from({ length: 9 }, (_, i) => i);
// Normalized mean RGB of the nine 16 × 16 patches in patch-sample.jpg.
const patchMeans = [
  [0.137, 0.199, 0.325], [0.129, 0.189, 0.308], [0.100, 0.155, 0.264],
  [0.223, 0.300, 0.443], [0.258, 0.303, 0.399], [0.165, 0.222, 0.335],
  [0.361, 0.360, 0.400], [0.436, 0.401, 0.385], [0.245, 0.253, 0.301],
];
const classColor = "#c5a5ff";
const patchColor = "#6edcff";
const activeColor = "#a9e77a";
const stages = ["Image grid", "Token sequence"] as const;

function Patchify() {
  const [stage, setStage] = useState<(typeof stages)[number]>(stages[0]);
  const [selected, setSelected] = useState(4);
  const grid = stage === "Image grid";
  const [red, green, blue] = patchMeans[selected];
  const brightness = ((red + green + blue) / 3).toFixed(3);
  const contrast = (blue - red).toFixed(3);

  return (
    <Section heading="From pixels to tokens" caption="Work with a 48 × 48 example crop. Each tile covers exactly 16 × 16 pixels.">
      <div className={styles.patchGrid} aria-label="Select an image patch">
        {patches.map((i) => (
          <button key={i} type="button" className={styles.patch}
            style={{ backgroundPosition: `${(i % 3) * 50}% ${Math.floor(i / 3) * 50}%` }}
            aria-label={`Patch ${i + 1}`} aria-pressed={i === selected} onClick={() => setSelected(i)}>
            <span>{i + 1}</span>
          </button>
        ))}
      </div>
      <Segmented options={[...stages]} value={stage} onChange={setStage} />
      <Scene blocks={[
        { x: grid ? -3.1 : -1.9, z: grid ? 0 : -0.5, height: grid ? 0.06 : 0.9, color: classColor },
        ...patches.map((i) => ({
          x: grid ? (i % 3 - 1) * 0.92 : (((i + 1) % 5) - 2) * 0.95,
          z: grid ? (Math.floor(i / 3) - 1) * 0.92 : Math.floor((i + 1) / 5) - 0.5,
          height: grid ? 0.15 : 0.9,
          color: i === selected ? activeColor : patchColor,
        })),
      ]} description={grid
        ? "Nine blocks show the original grid. The green block marks the selected patch, and the purple block marks the separate class token."
        : "The purple class token comes first. The numbered patches follow in row order, wrapped to fit the 3D view. Green marks the selected patch."} />
      {!grid && <p className={styles.tokens} aria-label="Token order">
        {["[class]", ...patches.map((i) => `P${i + 1}`)].map((token, i) =>
          <span key={token} data-selected={i === selected + 1}>{token}</span>)}
      </p>}
      <p aria-live="polite">
        Patch {selected + 1} starts at pixel ({selected % 3 * 16}, {Math.floor(selected / 3) * 16}).
        Flatten its 16 × 16 × 3 RGB values into 768 numbers. The shared matrix E turns that vector into D numbers,
        then the learned position vector for slot {selected + 1} is added.
      </p>
      {!grid && <p aria-live="polite">
        Example two-number projection for patch {selected + 1} before adding position information.
        Average RGB = <strong>{brightness}</strong> and mean blue minus mean red = <strong>{contrast}</strong>.
        Both outputs are weighted sums of the pixels. ViT learns its projection weights.
      </p>}
      <Text>In Equation 1, each patch token is xᵢE + eᵢ. The learned [class] token uses its own position vector and starts the sequence. A 224 × 224 image gives 196 patches and 197 tokens.</Text>
      <p><small>Example crop from the public-domain DSCOVR launch photo by SpaceX.</small></p>
    </Section>
  );
}

const queries = ["[class]", ...patches.map((i) => `P${i + 1}`)];
const heads = ["Nearby patches", "Across the image"] as const;
const distance = (a: number, b: number) =>
  Math.abs(a % 3 - b % 3) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3));

function Attention() {
  const [query, setQuery] = useState(0);
  const [head, setHead] = useState<(typeof heads)[number]>(heads[0]);
  const queryPatch = query - 1;
  const center = queryPatch < 0 ? 4 : queryPatch;
  const scores = [0, ...patches.map((i) => {
    const separation = distance(center, i);
    return head === heads[0] ? 2 - separation : separation;
  })];
  const normalizer = scores.reduce((sum, score) => sum + Math.exp(score), 0);
  const weights = scores.map((score) => Math.exp(score) / normalizer);
  const percent = (weight: number) => `${(weight * 100).toFixed(1)}%`;

  return (
    <Section heading="See what a token attends to" caption="Toy attention scores, with softmax across all ten keys. The two example heads use distance rules to illustrate different patterns.">
      <p><label>Query token{" "}
        <select value={query} onChange={(event) => setQuery(Number(event.target.value))}>
          {queries.map((token, i) => <option key={token} value={i}>{token}</option>)}
        </select>
      </label></p>
      <Segmented options={[...heads]} value={head} onChange={setHead} />
      <p aria-live="polite">{queries[query]} → [class] {percent(weights[0])}. Select a patch to use it as the query.</p>
      <div className={styles.heatmap} aria-label="Patch attention weights">
        {patches.map((i) => (
          <button key={i} type="button" aria-pressed={queryPatch === i}
            style={{ backgroundColor: `rgba(79, 159, 241, ${0.1 + weights[i + 1] / Math.max(...weights) * 0.52})` }}
            onClick={() => setQuery(i + 1)}>
            P{i + 1} <strong>{percent(weights[i + 1])}</strong>
          </button>
        ))}
      </div>
      <Scene blocks={[
        { x: -2.7, z: 0, color: classColor, height: weights[0] * 4 + 0.05 },
        ...patches.map((i) => ({ x: i % 3 - 0.5, z: Math.floor(i / 3) - 1, height: weights[i + 1] * 4 + 0.05, color: i === queryPatch ? activeColor : patchColor })),
      ]} description="Bar heights show the same weights as the heatmap. The purple bar at left is the class key. A green bar marks the selected image patch." />
      <Text>In ViT, the weights come from learned queries and keys. They determine how much of each value vector flows into a token’s attention output. Global attention lets a head favor nearby or distant patches.</Text>
    </Section>
  );
}

const datasets = ["ImageNet-1k", "ImageNet-21k", "JFT-300M"] as const;
const transfer = [
  { model: "ViT-B/16", values: [77.91, 83.97, 84.15], color: "#2969bb" },
  { model: "ViT-L/16", values: [76.53, 85.15, 87.12], color: "#9461bf" },
  { model: "ViT-H/14", values: [null, 85.13, 88.04], color: "#397629" },
];
const comparison = [
  "Large ViTs trail the BiT ResNet band in Figure 3. Here ViT-L/16 also trails ViT-B/16.",
  "ViT-L/16 reaches 85.15%, within the BiT ResNet band in Figure 3. Some comparisons favor ViT and others favor the CNN.",
  "ViT-H/14 reaches 88.04% in Table 5, above the BiT band in Figure 3. With the Table 2 recipe it reaches 88.55%, compared with 87.54% for JFT-pre-trained BiT-L.",
];
// Read to one decimal place from the shaded BiT range in Figure 3.
const bitRange = [
  { low: 76.8, high: 81.3 },
  { low: 80.0, high: 85.4 },
  { low: 79.0, high: 87.8 },
];
const chartX = (index: number) => 78 + index * 143;
const chartY = (accuracy: number) => 166 - (accuracy - 75) * 9.5;

function Scale() {
  const [dataset, setDataset] = useState<(typeof datasets)[number]>(datasets[0]);
  const index = datasets.indexOf(dataset);
  return (
    <Section heading="Compare pre-training scales" caption="Measured ImageNet top-1 accuracy after fine-tuning at 384 pixels (Figure 3 and Table 5). Dataset spacing is categorical.">
      <Segmented options={[...datasets]} value={dataset} onChange={setDataset} />
      <svg viewBox="0 0 442 200" width="100%" role="img" aria-label="ImageNet accuracy rises with larger pre-training sets. The gray band is the BiT ResNet range from Figure 3. Exact ViT results are in the table.">
        <rect x={chartX(index) - 21} y="14" width="42" height="152" fill="currentColor" opacity="0.07" />
        {[75, 80, 85, 90].map((value) => <g key={value}>
          <line x1="48" x2="412" y1={chartY(value)} y2={chartY(value)} stroke="currentColor" opacity="0.24" />
          <text x="43" y={chartY(value) + 4} textAnchor="end" fill="currentColor" fontSize="12">{value}%</text>
        </g>)}
        <polygon fill="currentColor" opacity="0.17" points={[
          ...bitRange.map(({ high }, i) => `${chartX(i)},${chartY(high)}`),
          ...bitRange.map(({ low }, i) => `${chartX(i)},${chartY(low)}`).reverse(),
        ].join(" ")} />
        {transfer.map(({ model, values, color }) => {
          const points = values.flatMap((value, i) => value === null ? [] : [{ x: chartX(i), y: chartY(value) }]);
          return <g key={model}>
            <polyline points={points.map(({ x, y }) => `${x},${y}`).join(" ")} fill="none" stroke={color} strokeWidth="2" />
            {points.map(({ x, y }) => <circle key={x} cx={x} cy={y} r="4" fill={color} />)}
          </g>;
        })}
        {datasets.map((name, i) => <text key={name} x={chartX(i)} y="189" textAnchor="middle" fill="currentColor" fontSize="12">{name}</text>)}
      </svg>
      <p className={styles.legend}>
        <span><span className={styles.band} />BiT ResNet range (approx. from Fig. 3)</span>
        {transfer.map(({ model, color }) => <span key={model}><span style={{ background: color }} />{model}</span>)}
      </p>
      <p aria-live="polite"><strong>{dataset}.</strong> {comparison[index]}</p>
      <Table columns={["ViT model", ...datasets]} rows={transfer.map(({ model, values }) =>
        [model, ...values.map((value) => value === null ? "—" : `${value.toFixed(2)}%`)])} />
      <Text>Figure 3 compares the ViT series with a reference band spanning BiT ResNets of different sizes. Figure 4 also varies the size of the JFT training subset for both families and finds a crossover in few-shot ImageNet accuracy.</Text>
    </Section>
  );
}

const quiz = [
  { question: "How many patch tokens does a 224 × 224 image yield with 16 × 16 patches?", options: ["14", "196", "197"], answer: 1, explanation: "There are 14 patches along each dimension, so 14 × 14 = 196. Adding the class token brings the total sequence length to 197." },
  { question: "How does a patch become an encoder input?", options: ["Use a separate projection for each position", "Use the patch number as the token", "Flatten RGB values, apply a shared projection, and add position information"], answer: 2, explanation: "All patches use the same projection. Learned position embeddings distinguish their spatial slots." },
  { question: "Which output does the classifier read?", options: ["The final [class] vector", "The first image patch", "The raw pixel grid"], answer: 0, explanation: "The class token mixes information from the sequence through the encoder. Its final state represents the image for classification." },
  { question: "Which image patches can a token attend to in one encoder layer?", options: ["Only adjacent patches", "Every patch", "Only patches in the same row"], answer: 1, explanation: "ViT uses global self-attention, so each token can weight distant as well as neighboring patches." },
  { question: "Which model reached 88.55% on ImageNet in Table 2?", options: ["ViT-L/16 trained on ImageNet-21k", "JFT-pre-trained BiT-L", "ViT-H/14 pre-trained on JFT-300M"], answer: 2, explanation: "The 14-pixel-patch Huge model pre-trained on JFT-300M produced that result." },
  { question: "Why did large ViTs benefit from more pre-training data?", options: ["Their encoder builds in fewer spatial assumptions than a CNN", "More data makes the patches physically larger", "ResNets stop using convolution at scale"], answer: 0, explanation: "CNNs build in local processing and reuse filters across locations. ViT can learn useful spatial patterns from enough examples." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="30-vit" picks={picks} answers={answers} />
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

export default function ViTInteractive() {
  return (
    <Page title="Explore the Vision Transformer">
      <Patchify />
      <Attention />
      <Scale />
      <Section heading="What the paper actually claimed">
        <Text>A pure Transformer encoder can classify images directly from patches. With large-scale pre-training, it can match or exceed strong CNNs on several transfer benchmarks.</Text>
        <Table columns={["Benchmark", "ViT-H/14", "ViT-L/16", "BiT-L (ResNet152×4)"]} rows={[
          ["ImageNet", "88.55%", "87.76%", "87.54%"],
          ["ImageNet ReaL", "90.72%", "90.54%", "90.54%"],
          ["CIFAR-100", "94.55%", "93.90%", "93.51%"],
          ["VTAB (19 tasks)", "77.63%", "76.28%", "76.29%"],
          ["Pre-training TPUv3-core-days", "2,500", "680", "9,900"],
        ]} />
        <Text>All three columns use JFT-300M pre-training (Table 2). The ViT-L/16 run pre-trained on public ImageNet-21k reached 85.30% on ImageNet at 230 TPUv3-core-days. Figure 5 and Table 6 compare compute more directly across model families.</Text>
        <p><a href="https://arxiv.org/pdf/2010.11929">Read Equation 1, Figures 3–5, and Tables 2, 5, and 6 (PDF)</a></p>
      </Section>
      <Quiz />
    </Page>
  );
}
