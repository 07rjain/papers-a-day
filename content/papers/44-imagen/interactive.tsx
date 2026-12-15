"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";

type Point = [number, number, number];
const slug = "44-imagen";
const teal = "#64e6d0";
const amber = "#ffd078";
const violet = "#b6a1ff";

function GuidancePlayground() {
  const [weight, setWeight] = useState(6);
  const unconditional = [-0.46, -0.25, -0.1, 0.02, 0.14, 0.28, 0.38, 0.45];
  const guided = unconditional.map((value, i) => value + weight * (i - 3.2) / 18);
  const magnitudes = guided.map(Math.abs).sort((a, b) => a - b);
  const threshold = Math.max(1, magnitudes[Math.ceil(0.9 * magnitudes.length) - 1]);
  const clip = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
  const clipped = guided.map((value) => clip(value, 1));
  const dynamic = guided.map((value) => clip(value, threshold) / threshold);
  const trace = (values: number[], depth: number, color: string) => ({
    color,
    points: values.map((value, i): Point => [(i - 3.5) * 0.75, value * 0.7, depth]),
  });
  const saturated = (values: number[]) => values.filter((value) => Math.abs(value) === 1).length;
  return (
    <Section heading="Turn up guidance and compare thresholds"
      caption="Toy clean-image prediction with eight grayscale pixels. Left to right is pixel index, height is predicted intensity, and depth separates three methods.">
      <label>Guidance weight {weight}{" "}
        <input type="range" min="1" max="12" value={weight} onChange={(event) => setWeight(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={[trace(guided, -1.35, violet), trace(clipped, 0, amber), trace(dynamic, 1.35, teal)]}
        description="Purple raw guidance, yellow static clipping, and teal dynamic thresholding." />
      <Text>The raw guided prediction is purple. Static clipping in yellow clamps to [−1, 1]. Dynamic thresholding in teal clips at ±{threshold.toFixed(2)} and divides by {threshold.toFixed(2)}, using the toy 90th percentile with a floor of 1.</Text>
      <Table columns={["Pixel", "Raw", "Static", "Dynamic"]} rows={guided.map((value, i) => [
        String(i + 1), value.toFixed(2), clipped[i].toFixed(2), dynamic[i].toFixed(2),
      ])} />
      <Text>Pixels exactly at an extreme: {saturated(clipped)} with static clipping and {saturated(dynamic)} with dynamic thresholding.</Text>
    </Section>
  );
}

const stages = ["64 × 64", "256 × 256", "1024 × 1024"];
const stageNotes = [
  "The base model uses text and starts from Gaussian noise. It establishes the broad composition.",
  "The first super-resolution model sees the prompt and a noised 64 × 64 image along with its noise level.",
  "The second super-resolution model sees the prompt and a noised 256 × 256 image along with its noise level. It uses text cross-attention and drops image self-attention.",
];

function CascadePlayground() {
  const [stage, setStage] = useState(stages[0]);
  const [noise, setNoise] = useState(20);
  const selected = stages.indexOf(stage);
  const planes = stages.flatMap((_, index) => {
    const divisions = 2 ** (index + 1);
    const center = (index - 1) * 2.45;
    const color = index === selected ? violet : "#62728c";
    const lowResolutionInput = selected > 0 && index === selected - 1;
    return Array.from({ length: divisions + 1 }, (_, row) => {
      const offset = (row / divisions - 0.5) * 1.6;
      const height = lowResolutionInput ? (noise / 100) * Math.sin(row * 2.6) : 0;
      const across: Point[] = [[center - 0.8, height, offset], [center + 0.8, -height, offset]];
      const back: Point[] = [[center + offset, -height, -0.8], [center + offset, height, 0.8]];
      return [{ color, points: across }, { color, points: back }];
    }).flat();
  });
  return (
    <Section heading="Walk through the resolution cascade"
      caption="Toy 3D grids represent relative detail. Distortion illustrates corruption of the input grid.">
      <Segmented options={stages} value={stage} onChange={setStage} />
      <label>Illustrative conditioning noise {noise}%{" "}
        <input type="range" min="0" max="100" disabled={selected === 0} value={noise}
          onChange={(event) => setNoise(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={planes} description={`Left-to-right resolution cascade. The ${stage} grid is highlighted.`} />
      <Text>{stageNotes[selected]} Each upsampler quadruples the number of pixels along each side, producing 16 times as many pixels.</Text>
    </Section>
  );
}

const scalingOptions = ["Scale the text encoder", "Scale the image U-Net"];
const comparisons = [
  { fidelity: [0.2, 0.44, 0.6, 0.87], alignment: [0.14, 0.37, 0.56, 0.9] },
  { fidelity: [0.26, 0.4, 0.49, 0.58], alignment: [0.52, 0.54, 0.56, 0.57] },
];

function ScalingPlayground() {
  const [option, setOption] = useState(scalingOptions[0]);
  const [size, setSize] = useState(3);
  const isEncoder = option === scalingOptions[0];
  const result = comparisons[isEncoder ? 0 : 1];
  const sizes = isEncoder ? ["T5-Small", "T5-Large", "T5-XL", "T5-XXL"] : ["300M", "500M", "1B", "2B"];
  const points = result.fidelity.map((value, i): Point => [(i - 1.5) * 1.5, (value - 0.5) * 3, (result.alignment[i] - 0.5) * 3]);
  return (
    <Section heading="Choose where to add model capacity"
      caption="Toy quality scores illustrate the qualitative pattern in Figure 4a–b. Horizontal position is size, height is fidelity, and depth is alignment. Higher toy scores mean better.">
      <Segmented options={scalingOptions} value={option} onChange={setOption} />
      <label>Size {sizes[size]}{" "}
        <input type="range" min="0" max="3" value={size} onChange={(event) => setSize(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={[{ color: teal, points }, { color: amber, points: [points[size]] }]}
        description={`Toy size-versus-quality trajectory with ${sizes[size]} highlighted.`} />
      <Text>{sizes[size]} · Toy fidelity {result.fidelity[size].toFixed(2)} · Toy alignment {result.alignment[size].toFixed(2)}</Text>
      <Text>The paper sweeps guidance weights to compare FID and CLIP score. Its encoder sweep showed a larger improvement than its U-Net sweep.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What stays frozen during image-model training?", options: ["The 64 × 64 denoiser", "The pretrained T5-XXL encoder", "All three denoisers"], answer: 1, explanation: "T5-XXL encodes the prompt using weights learned from text before image-model training." },
  { question: "Which scaling choice helped more in the paper’s ablations?", options: ["Scaling the text encoder", "Scaling the image U-Net", "Scaling both made no difference"], answer: 0, explanation: "Increasing the text encoder size produced the larger reported gain in fidelity and alignment." },
  { question: "How is dynamic thresholding applied?", options: ["Clip at ±1 only", "Use one bound for the whole run", "Clip at a per-step percentile bound and rescale"], answer: 2, explanation: "The bound has a floor of 1. Dividing by the bound maps the clipped values back into range." },
  { question: "What does each super-resolution model receive?", options: ["Only the caption", "Text, a noised low-resolution image, and its noise level", "A clean full-resolution target at inference"], answer: 1, explanation: "Noise conditioning augmentation teaches the model to handle imperfect inputs from previous stages." },
  { question: "What is the reported zero-shot COCO FID-30K?", options: ["7.27", "10.39", "12.24"], answer: 0, explanation: "Table 1 reports 7.27 for Imagen at 256 × 256. The other numbers are DALL-E 2 and GLIDE." },
  { question: "What does DrawBench add to the evaluation?", options: ["Another training set", "A replacement for the text encoder", "Prompt categories for comparing how well models follow difficult instructions"], answer: 2, explanation: "Its 200 prompts cover 11 categories, including counting, spatial relations, and rare words." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug={slug} picks={picks} answers={answers} />
      {quiz.map((item, index) => {
        const options = item.options.map((option, i) => `${"ABC"[i]}. ${option}`);
        return (
          <Section key={item.question} heading={`${index + 1}. ${item.question}`}>
            <Segmented options={options} value={options[picks[index] ?? -1] ?? ""}
              onChange={(choice) => setPicks((previous) => previous.map((pick, i) => i === index ? options.indexOf(choice) : pick))} />
            <div aria-live="polite">
              {picks[index] !== null && <Text>{picks[index] === item.answer ? "Correct. " : `Answer · ${options[item.answer]}. `}{item.explanation}</Text>}
            </div>
          </Section>
        );
      })}
    </Section>
  );
}

export default function ImagenInteractive() {
  return (
    <Page title="Explore Imagen">
      <ScalingPlayground />
      <GuidancePlayground />
      <CascadePlayground />
      <Section heading="What the paper actually claimed"
        caption="Tables 1–2 and Figure 3. FID compares distributions of image features. Lower is better on the same benchmark.">
        <Table columns={["Zero-shot COCO at 256 × 256", "FID-30K"]} rows={[
          ["Imagen", "7.27"], ["DALL-E 2", "10.39"], ["GLIDE", "12.24"],
        ]} />
        <Text>Table 2 reports Imagen photorealism preference at 39.5 ± 0.75% against real COCO images and 43.9 ± 1.01% on the filtered “no people” subset. Caption alignment averaged 91.4 ± 0.44 out of 100 for Imagen and 91.9 ± 0.42 for real COCO images.</Text>
        <Text>DrawBench contains 200 prompts in 11 categories, including object counts, spatial relations, and combinations of attributes. Raters compared sets of eight samples per model and could declare a tie. Imagen led DALL-E 2, GLIDE, VQ-GAN+CLIP, and Latent Diffusion in both prompt alignment and image fidelity in the aggregated comparisons. Figure 3 shows the preference rates and confidence intervals.</Text>
        <p><a href="https://arxiv.org/pdf/2205.11487#page=7">Read the tables and DrawBench comparisons in the paper</a></p>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <p><a href="/glossary#dynamic-thresholding">Dynamic thresholding</a> · <a href="/glossary#noise-conditioning-augmentation">Noise conditioning augmentation</a> · <a href="/glossary#diffusion-cascade">Diffusion cascade</a> · <a href="/glossary#drawbench">DrawBench</a> · <a href="/glossary#classifier-free-guidance">Classifier-free guidance</a> · <a href="/glossary#fid">FID</a></p>
      </Section>
    </Page>
  );
}
