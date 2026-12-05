"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { Scene } from "@/components/study/BlockScene";
import { QuizSync } from "@/components/study/progress";

const patchSizes = [2, 4, 8] as const;
const blue = "#73d8ff";
const purple = "#c4a0ff";
const gold = "#ffd178";

function PatchPlayground() {
  const [patch, setPatch] = useState("4");
  const side = 32 / Number(patch);
  const tokens = side ** 2;
  return (
    <Section heading="Patchify a noisy latent" caption="Each block represents one patch token. The blue shades distinguish neighbouring patches.">
      <Segmented options={patchSizes.map(String)} value={patch} onChange={setPatch} />
      <Text>Patch width {patch} · {side} × {side} patches · {tokens} tokens from a 32 × 32 × 4 latent.</Text>
      <Scene key={side} viewScale={Math.max(1, side / 5)} blocks={Array.from({ length: tokens }, (_, i) => {
        const x = i % side;
        const z = Math.floor(i / side);
        return { x: (x - (side - 1) / 2) * 0.79, z: (z - (side - 1) / 2) * 0.79,
          height: 0.21, color: (x + z) % 2 ? blue : "#368ac4" };
      })} description={`A ${side} by ${side} grid of ${tokens} patch tokens`} />
      <Text>Each token comes from all four channels within its square. Halving patch width gives four times the tokens and sixteen times the query–key pairs in full self-attention.</Text>
    </Section>
  );
}

function ConditioningPlayground() {
  const [time, setTime] = useState("Early");
  const [category, setCategory] = useState("Dog");
  const [phase, setPhase] = useState("At initialization");
  const input = 0.8;
  const normalized = 0.5;
  const scale = time === "Early" ? 0.6 : 1.2;
  const shift = category === "Dog" ? 0.15 : 0.4;
  const gate = phase === "At initialization" ? 0 : 0.7;
  const modulated = scale * normalized + shift;
  const output = input + gate * modulated;
  return (
    <Section heading="Open and close the adaLN-Zero residual gate"
      caption="Toy scalar values. The real model learns scale, shift and gates from the sum of the time and class embeddings.">
      <Text>Sampling phase</Text>
      <Segmented options={["Early", "Late"]} value={time} onChange={setTime} />
      <Text>Image class</Text>
      <Segmented options={["Dog", "Bird"]} value={category} onChange={setCategory} />
      <Text>Training state</Text>
      <Segmented options={["At initialization", "After learning"]} value={phase} onChange={setPhase} />
      <Scene blocks={[input, modulated, gate * modulated, output].map((height, i) => ({
        x: (i - 1.5) * 1.2, height: Math.max(0.01, height), color: [blue, purple, purple, gold][i],
      }))} description={`Input ${input}, modulated feature ${modulated.toFixed(2)}, gated update ${(gate * modulated).toFixed(2)}, output ${output.toFixed(2)}`} />
      <Text>Left to right: input {input.toFixed(2)}, modulated feature {modulated.toFixed(2)}, gated update {(gate * modulated).toFixed(2)}, output {output.toFixed(2)}. The toy residual branch uses the modulated value directly. Real DiT applies attention or a feed-forward network before gating the update.</Text>
    </Section>
  );
}

// Table 4. Each pair is Gflops per forward pass and FID-50K at 400k steps.
const scaling = {
  S: [[6.06, 68.40], [1.41, 100.41], [0.36, 153.60]],
  B: [[23.01, 43.47], [5.56, 68.38], [1.42, 122.74]],
  L: [[80.71, 23.33], [19.70, 45.64], [5.01, 118.87]],
  XL: [[118.64, 19.47], [29.05, 43.01], [7.39, 106.41]],
} as const;

function computePosition(compute: number) {
  return `${(Math.log10(compute) + 0.6) / 2.85 * 100}%`;
}

function ScalingPlayground() {
  const [size, setSize] = useState<keyof typeof scaling>("XL");
  const points = scaling[size];
  return (
    <Section heading="Compare compute and FID"
      caption="Measured on 256 × 256 class-conditional ImageNet at 400,000 training steps (Table 4). Lower FID is better.">
      <Segmented options={Object.keys(scaling)} value={size} onChange={(value) => setSize(value as keyof typeof scaling)} />
      <div role="img" aria-label="Plot of Gflops on the logarithmic horizontal axis and FID on the linear vertical axis. Exact values are in the table."
        style={{ position: "relative", height: "14rem", margin: "1rem 1rem 1.75rem 2rem", borderBottom: "1px solid", borderLeft: "1px solid" }}>
        {[0, 40, 80, 120, 160].map((tick) => <span key={tick} style={{
          position: "absolute", bottom: `${tick / 1.7}%`, right: "100%", paddingRight: "0.35rem", fontSize: "0.75rem",
        }}>{tick}</span>)}
        {[0.3, 1, 3, 10, 30, 100].map((tick) => <span key={tick} style={{
          position: "absolute", top: "100%", left: computePosition(tick),
          transform: "translateX(-50%)", fontSize: "0.75rem",
        }}>{tick}</span>)}
        {points.map(([compute, fid], i) => <span key={compute} title={`${compute} Gflops · ${fid} FID`}
          style={{ position: "absolute", left: computePosition(compute),
            bottom: `${fid / 1.7}%`, transform: "translateX(-50%)", color: "var(--foreground, currentColor)", whiteSpace: "nowrap" }}>
          <span style={{ color: "#b45100" }}>●</span> /{patchSizes[i]}
        </span>)}
      </div>
      <Text>Vertical axis: FID-50K. Horizontal axis: Gflops per forward pass (log scale).</Text>
      <Table columns={["Model", "Gflops", "FID-50K"]} rows={points.map(([compute, fid], i) => [
        `DiT-${size}/${patchSizes[i]}`, compute.toFixed(2), fid.toFixed(2),
      ])} />
      <Text>For each model size, smaller patches raise compute and lower FID at the same training step. Compare S/2 with B/4: they reach almost identical FID at similar Gflops through different combinations of model size and token count. The comparison holds training steps fixed, so the more expensive models also use more total training compute.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What does DiT replace in latent diffusion?", options: ["The autoencoder decoder", "The U-Net denoiser", "The noise schedule"], answer: 1, explanation: "A ViT-style transformer takes over the denoiser’s job in the latent space." },
  { question: "How many tokens does patch size 4 give on a 32 × 32 latent?", options: ["16", "256", "64"], answer: 2, explanation: "Eight patches fit along each side, so there are 8 × 8 tokens." },
  { question: "What makes an adaLN-Zero block initially act as the identity?", options: ["Zero residual gates", "Zero class labels", "Zero patch embeddings"], answer: 0, explanation: "The attention and feed-forward updates start gated off, leaving the skip path." },
  { question: "Which conditioning design had the lowest FID at 400,000 steps?", options: ["Cross-attention", "adaLN-Zero", "In-context conditioning"], answer: 1, explanation: "At 19.47 FID, adaLN-Zero beat the three other conditioning variants in Table 4." },
  { question: "What happened when the authors switched XL from patch size 8 to 2?", options: ["Gflops fell and FID rose", "Both rose", "Gflops rose and FID fell"], answer: 2, explanation: "Compute rose from 7.39 to 118.64 Gflops and FID fell from 106.41 to 19.47 at 400,000 steps." },
  { question: "What guided FIDs did DiT-XL/2 report at 256 and 512 pixels, respectively?", options: ["2.27 and 3.04", "3.04 and 2.27", "9.62 and 11.93"], answer: 0, explanation: "Tables 2 and 3 report 2.27 and 3.04 with guidance scale 1.50. The 9.62 and 11.93 figures are unguided." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="34-dit" picks={picks} answers={answers} />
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

export default function DiTInteractive() {
  return (
    <Page title="Explore Diffusion Transformers">
      <PatchPlayground />
      <ConditioningPlayground />
      <ScalingPlayground />
      <Section heading="What the paper actually claimed">
        <Text>The conditioning comparison held the XL/2 backbone and training steps fixed. In-context appends the timestep and class as tokens. Cross-attention lets the patch tokens query those two embeddings through a separate attention layer. AdaLN uses their sum to predict normalization scale and shift. AdaLN-Zero adds zero-initialized gates on the residual branches.</Text>
        <Table columns={["Conditioning at 400k (Fig. 5, Table 4)", "Gflops", "FID-50K"]} rows={[
          ["In-context", "119.37", "35.24"],
          ["Cross-attention", "137.62", "26.14"],
          ["AdaLN", "118.56", "25.21"],
          ["AdaLN-Zero", "118.64", "19.47"],
        ]} />
        <Text>Across twelve combinations of S, B, L and XL with 2-, 4- and 8-cell patches, the paper found a strong negative correlation between forward-pass Gflops and FID at 400k updates (Fig. 8). Changing patch size within a model family increased compute with nearly unchanged parameter count.</Text>
        <Table columns={["Class-conditional ImageNet", "Unguided FID", "Guided FID (scale 1.50)"]} rows={[
          ["256 × 256 · DiT-XL/2 · Table 2", "9.62", "2.27"],
          ["512 × 512 · DiT-XL/2 · Table 3", "11.93", "3.04"],
        ]} />
        <Text>These benchmark runs trained longer than the 400k-step scaling sweep. Classifier-free guidance combines denoiser predictions with and without the class label to strengthen its effect during sampling.</Text>
      </Section>
      <Quiz />
    </Page>
  );
}
