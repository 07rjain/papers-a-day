"use client";

import { useState } from "react";
import { Page, Section, Segmented, Text } from "grok/canvas";
import { Scene } from "@/components/study/BlockScene";
import { QuizSync } from "@/components/study/progress";

const BASE = "#74caff";
const ADAPTER = "#ffcf7b";
const OPTIMIZER = "#c2a5ff";
const MUTED = "#526079";

// NF4 reconstruction values from Appendix E, rounded for display and snapped examples.
const nf4 = [-1, -.69619, -.52507, -.39492, -.28444, -.18477, -.09105, 0,
  .07958, .16093, .24611, .33792, .44071, .56262, .72296, 1];
const uniform = Array.from({ length: 16 }, (_, index) => -1 + 2 * index / 15);
const codebooks = { NF4: nf4, Uniform: uniform };
const chartX = (value: number) => 200 + value * 174;

function Quantization() {
  const [mode, setMode] = useState<keyof typeof codebooks>("NF4");
  const [weight, setWeight] = useState(0.12);
  const levels = codebooks[mode];
  const index = levels.reduce((best, level, i) =>
    Math.abs(weight - level) < Math.abs(weight - levels[best]) ? i : best, 0);
  const snapped = levels[index];
  const curve = Array.from({ length: 81 }, (_, i) => {
    const value = i / 40 - 1;
    return `${chartX(value)},${99 - 74 * Math.exp(-4.5 * value ** 2)}`;
  }).join(" ");

  return (
    <Section heading="Round a weight to one of 16 values" caption="Toy normalized weight with block scale 1. The curve is a normal-density reference. Vertical divisions mark nearest-value bin boundaries.">
      <Segmented options={["NF4", "Uniform"]} value={mode} onChange={setMode} />
      <p><label>Normalized weight {weight.toFixed(2)}{" "}
        <input type="range" min={-1} max={1} step={0.01} value={weight} onChange={(event) => setWeight(event.target.valueAsNumber)} />
      </label></p>
      <svg viewBox="0 0 400 160" width="100%" role="img" aria-label={`${mode} levels under a bell curve. Selected value ${snapped.toFixed(3)}.`}>
        {levels.slice(1).map((level, i) => {
          const x = chartX((level + levels[i]) / 2);
          return <line key={level} x1={x} x2={x} y1="92" y2="119" stroke={MUTED} />;
        })}
        <polyline points={curve} fill="none" stroke={BASE} strokeWidth="2" />
        <line x1="26" x2="374" y1="109" y2="109" stroke={MUTED} />
        {levels.map((level, i) => <circle key={level} cx={chartX(level)} cy="109" r={index === i ? 5 : 2.8} fill={index === i ? ADAPTER : BASE} />)}
        <path d={`M ${chartX(weight)} 120 l -4 7 h 8 z`} fill={ADAPTER} />
        {[-1, 0, 1].map((value) => <text key={value} x={chartX(value)} y="148" textAnchor="middle" fontSize="12" fill="currentColor">{value}</text>)}
      </svg>
      <p aria-live="polite"><strong>{weight.toFixed(2)} → {snapped.toFixed(3)}</strong> via code <code>{index.toString(2).padStart(4, "0")}</code>. Absolute error {Math.abs(weight - snapped).toFixed(3)}.</p>
      <Text>Try zero with each codebook. This uniform grid includes both endpoints, which places zero between two levels. NF4 reserves a code for exact zero.</Text>
    </Section>
  );
}

function ScaleMemory() {
  const [billions, setBillions] = useState(65);
  const [double, setDouble] = useState(true);
  const plain = 32 / 64;
  const overhead = double ? 8 / 64 + 32 / (64 * 256) : plain;
  const gb = (bits: number) => (bits * billions / 8).toFixed(2);

  return (
    <Section heading="Count the bytes used by block scales" caption="Storage estimate using the paper’s block sizes. It counts quantized weights and scale overhead in decimal GB. Training also needs adapters, activations, and optimizer state.">
      <p><label>Weights (billions) {billions}{" "}
        <input type="range" min={7} max={65} value={billions} onChange={(event) => setBillions(event.target.valueAsNumber)} />
      </label></p>
      <p><label><input type="checkbox" checked={double} onChange={(event) => setDouble(event.target.checked)} /> Quantize the scales</label></p>
      <Scene blocks={[
        { x: -1, height: 2 * billions / 65, color: BASE },
        { x: 1, height: overhead * billions / 130, color: OPTIMIZER },
      ]} description={`Blue, packed weights: ${gb(4)} GB. Purple, scale storage: ${gb(overhead)} GB.`} />
      <p aria-live="polite"><code>{double ? "8 / 64 + 32 / (64 × 256)" : "32 / 64"}</code> = <strong>{overhead.toFixed(3)} bits per weight</strong> for scales. Estimated total {gb(4 + overhead)} GB. Saved {gb(plain - overhead)} GB.</p>
    </Section>
  );
}

function AdapterUpdate() {
  const [steps, setSteps] = useState(0);
  const target = 2;
  const base = 1;
  const delta = 1 - 0.5 ** steps;
  const output = base + delta;
  return (
    <Section heading="Train the adapter while the base stays frozen" caption="Toy scalar projection with x = 1, a frozen decoded weight of 1, and target 2. One adapter factor is held at 1 to make the update easy to see.">
      <p><label>Gradient steps {steps}{" "}
        <input type="range" min={0} max={5} value={steps} onChange={(event) => setSteps(event.target.valueAsNumber)} />
      </label></p>
      <Scene blocks={[
        { x: -1.5, height: base, color: BASE },
        { x: 0, height: Math.max(0.015, delta), color: ADAPTER },
        { x: 1.5, height: output, color: "#dce5f1" },
      ]} description={`Left to right: frozen base ${base}, adapter contribution ${delta.toFixed(3)}, and output ${output.toFixed(3)}.`} />
      <p aria-live="polite"><code>Y = XW + sXL₁L₂</code> → {base} + {delta.toFixed(3)} = <strong>{output.toFixed(3)}</strong>. Each step halves the gap to {target}.</p>
      <Text>Blue stays fixed. Gold grows as the trainable correction learns. In the paper, the large matrix is reconstructed in BF16 from NF4 and the optimizer updates the adapter weights.</Text>
    </Section>
  );
}

const phases = ["Ordinary batch", "Long-sequence spike", "Optimizer step"] as const;

function Paging() {
  const [phase, setPhase] = useState<(typeof phases)[number]>(phases[0]);
  const spike = phase === phases[1];
  const working = spike ? 42 : phase === phases[2] ? 36 : 38;
  const cpu = Math.max(0, working + 8 - 48);
  const gpu = 8 - cpu;
  return (
    <Section heading="Move optimizer pages during a memory spike" caption="Toy memory budget with a 48 GB GPU and 8 GB of optimizer state. Migration is illustrated as just enough pages leaving to fit the batch.">
      <Segmented options={[...phases]} value={phase} onChange={setPhase} />
      <Scene blocks={[
        { x: -1.5, height: working / 20, color: BASE },
        { x: 0, height: gpu / 20, color: OPTIMIZER },
        { x: 1.5, height: Math.max(0.015, cpu / 20), color: OPTIMIZER },
      ]} description={`Left to right: other GPU allocations ${working} GB, optimizer state on GPU ${gpu} GB, optimizer state in CPU RAM ${cpu} GB.`} />
      <p aria-live="polite">GPU use <strong>{working + gpu} / 48 GB</strong>. Optimizer pages in CPU RAM <strong>{cpu} GB</strong>.</p>
      <Text>During the long batch, unified memory can evict optimizer pages. Select Optimizer step to see them return after the spike. Page transfers use bandwidth. The authors reported the same training speed as regular optimizers in their 65B run on a 48 GB GPU at batch size 16.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What hardware fit the paper’s 65B QLoRA run?", options: ["One 24 GB GPU", "One 48 GB GPU", "One 80 GB GPU"], answer: 1, explanation: "The paper reports fine-tuning below 48 GB, compared with over 780 GB for conventional 16-bit fine-tuning." },
  { question: "How many reconstruction values does NF4 have?", options: ["4", "8", "16"], answer: 2, explanation: "Four bits encode 16 values, including exact zero (Appendix E)." },
  { question: "How large is a block of base weights in QLoRA?", options: ["32", "64", "256"], answer: 1, explanation: "One scale describes 64 weights. The second quantization groups 256 scales (§3)." },
  { question: "What scale overhead remains after double quantization?", options: ["0.127 bits per weight", "0.373 bits per weight", "0.500 bits per weight"], answer: 0, explanation: "It falls from 0.500 to about 0.127 bits per weight, saving about 0.373 bits per weight or 3 GB at 65B (§3)." },
  { question: "What was the mean 5-shot MMLU score for NF4 with double quantization?", options: ["52.2%", "53.0%", "53.1%"], answer: 2, explanation: "Table 4 reports 53.1% for NF4 with double quantization and 53.0% for BF16 LoRA." },
  { question: "What did 99.3% measure?", options: ["MMLU accuracy", "Vicuna score relative to ChatGPT", "Pairwise win rate"], answer: 1, explanation: "In Table 6, GPT-4’s Vicuna benchmark ratings put Guanaco 65B at 99.3% of ChatGPT’s score, with a 95% confidence interval of ±4.4 percentage points." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="28-qlora" picks={picks} answers={answers} />
      {quiz.map((item, index) => (
        <Section key={item.question} heading={`${index + 1}. ${item.question}`}>
          <Segmented options={item.options}
            value={item.options[picks[index] ?? -1] ?? ""}
            onChange={(choice) => setPicks((previous) => previous.map((pick, i) => i === index ? item.options.indexOf(choice) : pick))} />
          <div aria-live="polite">
            {picks[index] !== null && <Text>{picks[index] === item.answer ? "Correct. " : `Answer · ${item.options[item.answer]}. `}{item.explanation}</Text>}
          </div>
        </Section>
      ))}
    </Section>
  );
}

export default function QLoRAInteractive() {
  return (
    <Page title="Explore QLoRA">
      <Quantization />
      <AdapterUpdate />
      <ScaleMemory />
      <Paging />
      <Section heading="What the paper actually claimed">
        <Text>The authors fine-tuned original LLaMA 65B on a single 48 GB GPU. They report reducing fine-tuning memory from over 780 GB for conventional 16-bit full fine-tuning to below 48 GB with QLoRA. Their separate 41 GB figure for Guanaco 65B is the model footprint reported in Table 6.</Text>
        <Text>In Table 2, NF4 with double quantization had mean perplexity of 27.41 on Pile Common Crawl, versus 34.34 for Int4. On 5-shot MMLU, NF4 with double quantization averaged 53.1% versus 53.0% for BF16 LoRA across LLaMA sizes and fine-tuning datasets (Table 4). Direct comparisons with full fine-tuning used smaller models. Figure 2 also shows that applying adapters to all linear transformer layers mattered for matching the 16-bit baseline on LLaMA 7B.</Text>
        <Text>Guanaco 65B reached 99.3% of ChatGPT’s score on the Vicuna prompts, judged by GPT-4, after about 24 hours of fine-tuning on one GPU. Table 6 gives a 95% confidence interval of ±4.4 percentage points. The result depends on those prompts and the judge.</Text>
        <p><a href="https://arxiv.org/pdf/2305.14314">Read the paper and its tables (PDF)</a></p>
      </Section>
      <Quiz />
    </Page>
  );
}
