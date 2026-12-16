"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";

type Point = [number, number, number];
const slug = "45-dalle-2";
const teal = "#64e6d0";
const violet = "#b6a1ff";
const amber = "#ffd078";

const views = ["Side view", "Bow view", "Distant view"];
const candidates: Point[] = [[1.8, 1.15, 1.2], [2.4, 0.3, -1.15], [1.25, -0.85, 0.3]];
const textPoint: Point = [-2.4, 0, 0];

function PriorPlayground() {
  const [view, setView] = useState(views[0]);
  const endpoint = candidates[views.indexOf(view)];
  const [x, y, z] = endpoint;
  return (
    <Section heading="Sample an image embedding from a caption"
      caption="Toy coordinates and candidates for “a red sailboat on a quiet lake.” Teal is the text embedding and violet points are plausible image embeddings.">
      <Segmented options={views} value={view} onChange={setView} />
      <TrajectoryScene paths={[
        { color: teal, points: [textPoint] },
        ...candidates.map((point) => ({ color: violet, points: [point] })),
        { color: amber, points: [textPoint, endpoint, [x - 0.34, y + 0.16, z], endpoint, [x - 0.34, y - 0.16, z]] },
      ]} description={`An arrow points from the text embedding to the ${view.toLowerCase()} image embedding.`} />
      <Text>The prior can sample different plausible image embeddings for one caption. This arrow shows the selected input and output of the prior.</Text>
    </Section>
  );
}

function DecoderPlayground() {
  const [seed, setSeed] = useState(0);
  const tilt = Math.sin(seed * 1.9) * 0.7;
  const depth = Math.cos(seed * 2.4) * 0.7;
  const mast: Point = [tilt, 1.4, depth];
  const base: Point = [0, -0.38, 0];
  const sail: Point[] = [base, mast, [1.05, -0.22, depth - 0.25], base];
  const hull: Point[] = [[-1.6, -0.42, 0], [1.6, -0.42, 0], [0.95, -0.95, 0.3], [-1.12, -0.95, 0.3], [-1.6, -0.42, 0]];
  return (
    <Section heading="Resample the decoder while holding the image embedding fixed"
      caption="Toy wireframe draws the same sailboat subject with different details. The seed changes the sketch; this playground runs no diffusion model.">
      <button type="button" onClick={() => setSeed((previous) => previous + 1)}>Resample decoder noise</button>
      <Text>Fixed condition · red sailboat. Toy decoder sample {seed + 1}.</Text>
      <TrajectoryScene paths={[
        { color: "#ff8080", points: sail },
        { color: amber, points: hull },
        ...[-1.2, 0, 1.2].map((offset) => ({
          color: teal,
          points: Array.from({ length: 17 }, (_, index): Point =>
            [(index - 8) * 0.37, -1.04 + 0.07 * Math.sin(index + seed + offset), offset]),
        })),
      ]} description="Toy sailboat with a red sail, a yellow hull, and teal waves." />
      <Text>In the paper’s source-centered variations, DDIM inversion supplies the starting noise and stochastic sampling changes details while keeping the CLIP image embedding fixed.</Text>
    </Section>
  );
}

const editModes = ["Interpolate images", "Steer with text"];
const start: Point = [2, 0, 0];

function EditPlayground() {
  const [mode, setMode] = useState(editModes[0]);
  const [amount, setAmount] = useState(35);
  const steer = mode === editModes[1];
  const arcPoint = (fraction: number): Point => {
    const angle = fraction * Math.PI / 2;
    const spread = steer ? Math.SQRT1_2 : 1;
    return [2 * Math.cos(angle), 2 * spread * Math.sin(angle), steer ? 2 * spread * Math.sin(angle) : 0];
  };
  return (
    <Section heading="Move along an arc in CLIP space"
      caption="Toy unit directions drawn at radius two. Purple connects the endpoints along the sphere and amber marks the current embedding.">
      <Segmented options={editModes} value={mode} onChange={setMode} />
      <label>Position along arc {amount}%{" "}
        <input type="range" min="0" max="100" value={amount} onChange={(event) => setAmount(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={[
        { color: violet, points: Array.from({ length: 25 }, (_, index) => arcPoint(index / 24)) },
        { color: teal, points: [start] },
        { color: teal, points: [arcPoint(1)] },
        { color: amber, points: [[0, 0, 0], arcPoint(amount / 100)] },
      ]} description={`The selected embedding is ${amount}% of the way from the source toward the ${steer ? "text difference direction" : "second image embedding"}.`} />
      <Text>{steer
        ? "Subtract a source description vector from a target description vector, normalize the difference, and rotate the source image embedding toward that direction. Keep starting decoder noise fixed to examine the edit."
        : "Spherical interpolation blends the directions of two image embeddings. The paper also interpolates both inverted noise states when it wants the endpoints to reconstruct the two source images."}</Text>
    </Section>
  );
}

const quiz = [
  { question: "What does the prior sample?", options: ["Final pixels", "A CLIP image embedding", "A new caption"], answer: 1, explanation: "The caption and its text embedding condition the prior over plausible image embeddings." },
  { question: "How do the two priors differ?", options: ["AR predicts codes and diffusion denoises a vector", "Both predict pixel grids", "AR and diffusion use identical targets"], answer: 0, explanation: "The AR prior discretizes the representation. The diffusion prior works with a continuous image vector." },
  { question: "What resolution does the modified GLIDE decoder produce?", options: ["1024 × 1024", "256 × 256", "64 × 64"], answer: 2, explanation: "Two additional diffusion models increase the resolution to 256 × 256 and then 1024 × 1024." },
  { question: "What stays fixed when probing variation around a source image?", options: ["Every pixel", "The CLIP image embedding", "Every random denoising step"], answer: 1, explanation: "Stochastic DDIM decoding can vary details while conditioning on the same embedding." },
  { question: "On which axis was diffusion-prior unCLIP most often preferred to GLIDE?", options: ["Diversity", "Photorealism", "Caption similarity"], answer: 0, explanation: "Table 1 reports 70.5% for diversity, 48.9% for photorealism, and 45.3% for caption similarity." },
  { question: "Which problem appears in the paper’s qualitative examples?", options: ["The upsamplers cannot raise resolution", "CLIP cannot embed images", "The decoder can swap which cube is red"], answer: 2, explanation: "The model can capture two objects and their attributes while confusing which attribute belongs to which object." },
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

export default function DalleInteractive() {
  return (
    <Page title="Explore DALL·E 2">
      <PriorPlayground />
      <DecoderPlayground />
      <EditPlayground />
      <Section heading="What the paper actually claimed"
        caption="Tables 1–2. The human preference values compare each unCLIP model to GLIDE with 95% confidence intervals.">
        <Table columns={["Prior", "Photorealism", "Caption similarity", "Diversity"]} rows={[
          ["Autoregressive", "47.1% ± 3.1%", "41.1% ± 3.0%", "62.6% ± 3.0%"],
          ["Diffusion", "48.9% ± 3.1%", "45.3% ± 3.0%", "70.5% ± 2.8%"],
        ]} />
        <Text>Raters compared two grids of 16 images for the same caption when judging diversity. The diversity evaluation used 1,000 COCO validation captions. At similar photorealism and caption matching, unCLIP’s samples remained more diverse across the guidance comparisons.</Text>
        <Table columns={["Model", "Zero-shot MS-COCO FID at 256 × 256"]} rows={[
          ["GLIDE", "12.24"], ["unCLIP (autoregressive)", "10.63"], ["unCLIP (diffusion)", "10.39"],
        ]} />
        <Text>FID compares distributions of image features, and lower is better on the same benchmark. The models were evaluated without training on COCO. In qualitative examples, unCLIP struggled to bind colors and sizes to the right objects, render readable text, and preserve details in complex scenes.</Text>
        <p><a href="https://arxiv.org/pdf/2204.06125">Read Sections 5 and 7 for the evaluations and limitations</a></p>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <dl>
          <dt>Prior</dt><dd>A model that samples a plausible image embedding for the caption.</dd>
          <dt>CLIP image embedding</dt><dd>A vector representing an image in a space shared with text.</dd>
          <dt>Decoder</dt><dd>The pixel diffusion model that produces a low-resolution image conditioned on the embedding.</dd>
          <dt>Text difference</dt><dd>The normalized difference of two text embeddings, used as an editing direction.</dd>
          <dt>Attribute binding</dt><dd>Associating a color, size, or other property with the correct object.</dd>
        </dl>
        <p><a href="/glossary#fid">Fréchet Inception Distance (FID)</a> · <a href="/glossary#classifier-free-guidance">Classifier-free guidance</a> · <a href="/glossary#diffusion-cascade">Diffusion cascade</a></p>
      </Section>
    </Page>
  );
}
