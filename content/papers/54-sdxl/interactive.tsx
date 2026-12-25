"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { glossary } from "@/content/study";

type Point = [number, number, number];
const teal = "#69e7c8";
const orange = "#ffc381";
const purple = "#c5afff";

function frame(width: number, height: number, x: number, y: number, z: number): Point[] {
  return [
    [x, y, z], [x + width, y, z], [x + width, y - height, z],
    [x, y - height, z], [x, y, z],
  ];
}

function Slider({ name, value, max, step, onChange }: {
  name: string; value: number; max: number; step: number; onChange: (value: number) => void;
}) {
  return <p><label>{name} · {value} px{" "}
    <input type="range" min={0} max={max} step={step} value={value}
      onChange={(event) => onChange(Number(event.target.value))} />
  </label></p>;
}

function FramingPlayground() {
  const sources = ["Small original", "Large original"];
  const [size, setSize] = useState(sources[0]);
  const [left, setLeft] = useState(0);
  const [top, setTop] = useState(0);
  const original = size === sources[0] ? 256 : 768;
  return (
    <Section heading="Give the model framing clues" caption="Toy training geometry. Teal is the original square before resizing. Orange is the crop at the selected offset on the purple resized square.">
      <Segmented options={sources} value={size} onChange={setSize} />
      <Slider name="Crop from top" value={top} max={128} step={32} onChange={setTop} />
      <Slider name="Crop from left" value={left} max={128} step={32} onChange={setLeft} />
      <TrajectoryScene paths={[
        { points: frame(original / 256, original / 256, -1.5, 1.5, -1.1), color: teal },
        { points: frame(3, 3, -1.5, 1.5, 0), color: purple },
        { points: frame(2.4, 2.4, -1.5 + left * 3 / 640, 1.5 - top * 3 / 640, 0.55), color: orange },
      ]} description="Three stacked outlines show the original square, the resized square and its smaller crop. Increasing an offset moves the crop down or right." />
      <p aria-live="polite">Original (height, width) · ({original}, {original}). Crop (top, left) · ({top}, {left}).</p>
      <Text>This toy resizes both originals to 640 × 640 and takes a 512 × 512 crop. Different originals can produce the same crop dimensions. The training algorithm in the paper resizes to match the target on one edge and samples the offset along the other. The toy leaves room on both axes to show both coordinates.</Text>
    </Section>
  );
}

const buckets = [
  { name: "Landscape", width: 1216, height: 832 },
  { name: "Square", width: 1024, height: 1024 },
  { name: "Portrait", width: 832, height: 1216 },
];

function BucketPlayground() {
  const [shape, setShape] = useState(buckets[0].name);
  const bucket = buckets.find(({ name }) => name === shape) ?? buckets[0];
  return (
    <Section heading="Sort canvases by shape" caption="Three real dimensions from Appendix I, drawn as example canvas stacks. The stacks stand for batches and their heights are illustrative.">
      <Segmented options={buckets.map(({ name }) => name)} value={shape} onChange={setShape} />
      <TrajectoryScene paths={buckets.flatMap(({ name, width, height }, index) =>
        [0, 1, 2].map((layer) => ({
          points: frame(width / 620, height / 620, (index - 1) * 2.2 - width / 1240, height / 1240, (layer - 1) * 0.45),
          color: name === shape ? orange : teal,
        })),
      )} description="Stacks of wide, square and tall frames sit side by side. The selected batch is orange." />
      <p aria-live="polite">{bucket.name} · {bucket.width} × {bucket.height} · {(bucket.width * bucket.height).toLocaleString("en-US")} pixels.</p>
      <Text>Each batch uses one target shape. The paper keeps the area near the area of a 1024 × 1024 square and chooses both side lengths in multiples of 64.</Text>
    </Section>
  );
}

const stages = ["Base latent", "Add noise", "Refine latent", "Decode"];

function RefinementPlayground() {
  const [stage, setStage] = useState(stages[0]);
  const index = stages.indexOf(stage);
  const states: Point[] = [[-2.8, 0, 0], [-1, 1.2, 0.9], [0.8, 0, 0.15], [2.7, 0, 0.15]];
  const descriptions = [
    "The base model has already built a scene in latent space.",
    "Fresh noise perturbs the latent, giving the refiner room to revise local details.",
    "The second denoiser uses the same prompt and returns a cleaner latent.",
    "The shared decoder turns the final latent into pixels. With refinement off, it can decode the base latent directly.",
  ];
  return (
    <Section heading="Follow the base-to-refiner handoff" caption="Toy 3D pipeline. Height illustrates the rise and fall of noise. The final jump represents decoding into pixels. Positions have no measured units.">
      <Segmented options={stages} value={stage} onChange={setStage} />
      <TrajectoryScene paths={[
        { points: states.slice(0, index + 1), color: purple },
        { points: [states[index]], color: orange },
      ]} description="The orange point advances through four stages. The path rises during noising, falls during refinement and ends at decoding." />
      <p aria-live="polite">{descriptions[index]}</p>
    </Section>
  );
}

const quiz = [
  { question: "Where does the SDXL base model denoise?", options: ["In a compressed image space", "On the caption’s letters", "Directly in the final pixels"], answer: 0, explanation: "The base works on a latent. The decoder later turns it into pixels." },
  { question: "What do the two text encoders receive?", options: ["Separate crops of the image", "The same prompt", "The raters’ preferences"], answer: 1, explanation: "CLIP ViT-L and OpenCLIP ViT-bigG both encode the prompt and the base combines their features." },
  { question: "What do crop coordinates tell SDXL?", options: ["The amount of random noise", "The original picture’s width alone", "How far down and right the crop starts"], answer: 2, explanation: "The coordinates are offsets from the resized image’s top-left corner." },
  { question: "What stays the same within an aspect-ratio bucket?", options: ["The target height and width", "The wording of the prompt", "The original size of every photo"], answer: 0, explanation: "Images are prepared at a common target shape so they can be processed together." },
  { question: "What happens just before the refiner denoises?", options: ["The decoder redraws the pixels", "Noise is added to the base latent", "The prompt is replaced"], answer: 1, explanation: "As in SDEdit, noising gives the denoiser freedom to revise an existing guide." },
  { question: "What does 48.44% describe?", options: ["A drop in autoencoder error", "A pairwise win rate against SD 2.1", "The refined model’s share of picks in the four-way study"], answer: 2, explanation: "Users chose a favorite among refined SDXL, base SDXL, Stable Diffusion 1.5 and Stable Diffusion 2.1." },
];

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="54-sdxl" picks={picks} answers={quiz.map(({ answer }) => answer)} />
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

const terms = glossary.filter(({ id }) =>
  ["sdxl-unet", "autoencoder", "size-conditioning", "crop-conditioning", "aspect-ratio-bucket", "sdxl-refiner", "text-encoder"].includes(id));

export default function SdxlInteractive() {
  return (
    <Page title="Explore SDXL">
      <FramingPlayground />
      <BucketPlayground />
      <RefinementPlayground />
      <Section heading="What the paper actually claimed" caption="Figure 1, Tables 1–3, Section 2.5 and Appendix F.">
        <Table columns={["Experiment", "Reported details"]} rows={[
          ["Base architecture · Table 1", "The SDXL U-Net has 2.6B parameters. The SD 1.5 and 2.1 U-Nets have 860M and 865M. SDXL concatenates token features from CLIP ViT-L and OpenCLIP ViT-bigG and also uses the larger encoder’s pooled text features."],
          ["Size conditioning · Table 2", "In the class-conditioned ImageNet experiment, FID-5k fell from 39.76 with all data and no size conditioning to 36.53 with original sizes supplied. Lower is better on this measure."],
          ["Autoencoder · Table 3", "On 256 × 256 COCO2017 validation images, reconstruction FID was 4.4 for SDXL’s autoencoder, versus 5.0 for SD 1.x and 4.7 for SD 2.x. The authors retrained the original architecture from scratch."],
          ["Refinement · Section 2.5", "The authors trained a separate denoiser for the first 200 noise scales of the 1,000-step training schedule. It revisits the base latent using the same prompt. Both stages share the autoencoder."],
          ["Four-way user preferences · Figure 1", "Shares of picks were 48.44% for refined SDXL, 36.93% for base SDXL, 7.91% for SD 1.5 and 6.71% for SD 2.1. FID and CLIP scores did not reflect the preference advantage."],
        ]} />
        <p><a href="https://arxiv.org/pdf/2307.01952">Read the paper</a></p>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <dl>{terms.map(({ id, term, definition }) => (
          <div key={id}><dt>{term}</dt><dd>{definition}</dd></div>
        ))}</dl>
      </Section>
    </Page>
  );
}
