"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";

type Point = [number, number, number];
const teal = "#64e6d0";
const violet = "#b6a1ff";
const amber = "#ffd078";

function DenoisingPlayground() {
  const [step, setStep] = useState(0);
  const [seed, setSeed] = useState(1);
  const progress = step / 10;
  const pixels = Array.from({ length: 64 }, (_, index) => {
    const row = Math.floor(index / 8);
    const col = index % 8;
    const jitter = Math.sin((index + 1) * (seed + 2) * 12.9898);
    const sail = row >= 2 && row <= 4 && col >= 3 && col <= row + 1;
    const hull = row === 5 && col >= 2 && col <= 6;
    const color = sail ? "#ff7575" : hull ? amber : row >= 5 ? teal : "#5375a5";
    return {
      color: Math.abs(jitter) < progress ? color : violet,
      points: [[(col - 3.5) * 0.4, (3.5 - row) * 0.4, jitter * (1 - progress)] as Point],
    };
  });

  return (
    <Section heading="Reveal a captioned image from noise"
      caption="Toy 3D pixel grid for “a red sailboat on a lake.” The slider reveals a fixed sketch. GLIDE learns its updates from data.">
      <label>Reverse step {step} of 10{" "}
        <input type="range" min="0" max="10" value={step} onChange={(event) => setStep(Number(event.target.value))} />
      </label>{" "}
      <button type="button" onClick={() => { setSeed(seed + 1); setStep(0); }}>Resample toy noise</button>
      <TrajectoryScene paths={pixels} description={`Toy pixel grid at denoising step ${step} of 10, revealing a red sailboat.`} />
    </Section>
  );
}

const guidanceModes = ["Classifier-free", "CLIP"];
const empty: Point = [0.8, 0.1, -0.5];
const captioned: Point = [1.25, 0.65, 0.1];
const origin: Point = [0, 0, 0];

function GuidancePlayground() {
  const [mode, setMode] = useState(guidanceModes[0]);
  const [scale, setScale] = useState(1);
  const cfg = mode === guidanceModes[0];
  const result: Point = cfg
    ? [empty[0] + scale * 0.45, empty[1] + scale * 0.55, empty[2] + scale * 0.6]
    : [captioned[0] + scale * 0.35, captioned[1] - scale * 0.2, captioned[2] + scale * 0.45];

  return (
    <Section heading="Compare two ways to steer one step"
      caption="Toy 3D vectors. Teal marks the captioned estimate, purple marks the empty-caption estimate in classifier-free mode, and amber marks the guidance adjustment. Each mode shows a different quantity from the sampler.">
      <Segmented options={guidanceModes} value={mode} onChange={setMode} />
      <label>Guidance scale {scale.toFixed(1)}{" "}
        <input type="range" min="1" max="4" step="0.5" value={scale} onChange={(event) => setScale(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={[
        { color: teal, points: [origin, captioned] },
        ...(cfg ? [{ color: violet, points: [origin, empty] }] : []),
        { color: amber, points: [cfg ? empty : captioned, result] },
      ]} description={`Toy ${mode} update at scale ${scale}. The guided endpoint is ${result.map((value) => value.toFixed(2)).join(", ")}.`} />
      <Text>{cfg
        ? "Noise estimate = empty-caption estimate + scale × (captioned estimate − empty-caption estimate). At scale 1, the result lands on the captioned estimate."
        : "CLIP guidance adds a scaled similarity gradient, weighted by the reverse-step covariance, to the reverse-step mean. The gradient comes from a separate model trained on noisy images."}</Text>
    </Section>
  );
}

const editPrompts = ["Masked", "Yellow sail", "Red sail"];
const sail: Point[] = [[-0.65, 0, 0], [-0.65, 1.24, 0.2], [0.75, 0, 0], [-0.65, 0, 0]];
const hull: Point[] = [[-1.6, -0.18, 0], [1.6, -0.18, 0], [0.95, -0.58, 0.3], [-1.12, -0.58, 0.3], [-1.6, -0.18, 0]];

function InpaintingPlayground() {
  const [prompt, setPrompt] = useState(editPrompts[0]);
  const masked = prompt === editPrompts[0];
  return (
    <Section heading="Fill the masked patch"
      caption="Toy 3D sketches. The outline marks the edit region. The hull and water show the visible context.">
      <Segmented options={editPrompts} value={prompt} onChange={setPrompt} />
      <TrajectoryScene paths={[
        { color: violet, points: [[-0.85, -0.1, 0], [-0.85, 1.45, 0], [0.95, 1.45, 0], [0.95, -0.1, 0], [-0.85, -0.1, 0]] },
        { color: "#b57158", points: hull },
        ...(masked ? [] : [{ color: prompt === editPrompts[1] ? amber : "#ff7575", points: sail }]),
        ...[-1, 0, 1].map((z) => ({
          color: teal,
          points: Array.from({ length: 15 }, (_, index): Point =>
            [(index - 7) * 0.38, -0.86 + 0.08 * Math.sin(index + z), z]),
        })),
      ]} description={masked ? "The sail is hidden within the mask. The hull and lake remain visible." : `The ${prompt.toLowerCase()} fills the mask above the same hull and water.`} />
      <Text>During fine-tuning, the denoiser gets the visible RGB pixels and the mask in four extra channels. The caption describes what to draw, and the visible image helps the model draw it in context.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What does the base model draw before upsampling?", options: ["A CLIP image embedding", "A 64 × 64 pixel image", "A 256 × 256 pixel image"], answer: 1, explanation: "The 3.5B base model draws at 64 × 64. The 1.5B upsampler raises the resolution to 256 × 256." },
  { question: "What does classifier-free guidance combine?", options: ["Captioned and empty-caption predictions from the same denoiser", "Two separate CLIP scores", "A low-resolution image and a mask"], answer: 0, explanation: "The difference between two predictions from the same denoiser supplies the caption’s direction of influence." },
  { question: "Which method did people prefer for both realism and caption match at the tested scales?", options: ["Unguided sampling", "CLIP guidance", "Classifier-free guidance"], answer: 2, explanation: "Classifier-free guidance led both human Elo comparisons even though CLIP guidance could raise the automated CLIP score further." },
  { question: "What extra inputs does the inpainting denoiser get?", options: ["Only a larger caption", "Visible RGB pixels and a mask", "A second caption and a CLIP score"], answer: 1, explanation: "The mask marks the hole and the visible pixels give the denoiser clean context for filling it." },
  { question: "What zero-shot MS-COCO FID did Table 2 report for GLIDE on the full validation reference?", options: ["12.24", "12.89", "About 28"], answer: 0, explanation: "GLIDE scored 12.24 on the full reference and 12.89 on the filtered reference. Table 2 reports approximately 28 for DALL·E." },
  { question: "Which model did the authors release?", options: ["The full 3.5B base model", "The original DALL·E", "A filtered 300M base model"], answer: 2, explanation: "Filtering and downsizing reduced some capabilities, but the released model still exhibited biases and could inpaint." },
];

const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="46-glide" picks={picks} answers={answers} />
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

export default function GlideInteractive() {
  return (
    <Page title="Explore GLIDE">
      <DenoisingPlayground />
      <GuidancePlayground />
      <InpaintingPlayground />
      <Section heading="What the paper actually claimed"
        caption="Tables 1–3. The guidance comparison uses 256 × 256 images on COCO validation captions.">
        <Table columns={["Guidance", "Photorealism Elo", "Caption similarity Elo"]} rows={[
          ["Unguided", "−88.6", "−106.2"], ["CLIP, scale 2.0", "−73.2", "29.3"],
          ["Classifier-free, scale 3.0", "82.7", "110.9"],
        ]} />
        <Text>Raters chose which sample looked more realistic or matched the caption better. CLIP guidance could increase the automated CLIP score more, but the authors hypothesized that it was exploiting the evaluator’s similarity signal. Human ratings favored classifier-free guidance on both questions.</Text>
        <Table columns={["Original DALL·E comparison at temperature 0.85", "GLIDE realism wins", "GLIDE caption wins"]} rows={[
          ["No reranking", "84%", "80%"], ["DALL·E with CLIP reranking", "87%", "69%"],
          ["DALL·E reranked, GLIDE passed through DALL·E’s image codec", "66%", "61%"],
        ]} />
        <Table columns={["Model", "Zero-shot MS-COCO FID at 256 × 256"]} rows={[
          ["Original DALL·E", "≈28"], ["GLIDE, classifier-free scale 1.5", "12.24"],
          ["GLIDE, filtered validation reference", "12.89"],
        ]} />
        <Text>For GLIDE, the authors sampled 30,000 COCO captions and compared the generated images with validation images. Lower FID indicates closer distributions of image features. The filtered-reference result removes validation images similar to training examples. It evaluates the full research model.</Text>
        <Text>The public release used a 300M-parameter base model trained on a smaller dataset filtered for people and some violent imagery and hate symbols. The red-team prompts tried did not yield recognizable people, but tests still found gender and cultural stereotypes, sometimes amplified by guidance. Convincing edits remain possible, and the full model could fail on unusual objects or relationships.</Text>
        <p><a href="https://arxiv.org/pdf/2112.10741">Read Sections 5–7 and Appendix F for the evaluations, safety analysis, and limitations</a></p>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <dl>
          <dt>Text-conditioned diffusion</dt><dd>Gradually removing noise from an image while using a caption to influence each step.</dd>
          <dt>Classifier-free guidance</dt><dd>Extrapolating from an empty-caption prediction toward a captioned prediction from the same denoiser.</dd>
          <dt>Noised CLIP guidance</dt><dd>Steering the reverse step with a gradient from a separate image–text model trained on noisy inputs.</dd>
          <dt>Inpainting</dt><dd>Filling in a selected image region using visible pixels and, in GLIDE, a caption.</dd>
          <dt>Upsampler</dt><dd>A diffusion model that turns a low-resolution image into a higher-resolution one.</dd>
          <dt>Zero-shot FID</dt><dd>A feature-distribution distance measured on a benchmark the model was not explicitly trained on.</dd>
        </dl>
      </Section>
    </Page>
  );
}
