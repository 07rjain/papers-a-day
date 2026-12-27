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

function point(t: number, w = 0): Point {
  return [3 - 6 * t, 1.65 * Math.sin(Math.PI * t) + w / 12 * (1 - t), t - w / 9 * (1 - t)];
}

function curve(start = 0, end = 1, w = 0) {
  return Array.from({ length: 41 }, (_, index) => point(start + (end - start) * index / 40, w));
}

function EndpointPlayground() {
  const [noise, setNoise] = useState(75);
  const position = point(noise / 100);
  return (
    <Section heading="Jump to the clean endpoint" caption="Toy 3D geometry. Teal is the teacher route from noise on the left to the clean latent on the right. Orange shows a direct prediction.">
      <p><label>Starting noise level · {noise}%
        <input type="range" min={5} max={100} value={noise} onChange={(event) => setNoise(Number(event.target.value))} />
      </label></p>
      <TrajectoryScene paths={[
        { points: curve(), color: teal },
        { points: [position, point(0)], color: orange },
      ]} description={`At ${noise}% toy noise, the prediction jumps to the same clean endpoint.`} />
      <Text>Move the starting point. Every point on this idealized route predicts the same origin at t = 0. A real student learns an approximation, so another pass can improve the first prediction.</Text>
    </Section>
  );
}

function SkipPlayground() {
  const [gap, setGap] = useState(20);
  const start = 0.73;
  // Magnify the displayed time window so adjacent grid positions are visible.
  const end = start - gap / 120;
  return (
    <Section heading="Move the training pair farther apart" caption="Toy 3D close-up of the time grid. Orange is the interval that the teacher solver estimates.">
      <p><label>Training gap k · {gap}
        <input type="range" min={1} max={50} value={gap} onChange={(event) => setGap(Number(event.target.value))} />
      </label></p>
      <TrajectoryScene paths={[
        { points: curve(), color: teal },
        { points: curve(end, start), color: orange },
      ]} description={`The training pair is separated by ${gap} positions on the example grid.`} />
      <p aria-live="polite">Teacher estimate · index 700 → index {700 - gap}</p>
      <Text>At k = 1 the predictions can already look similar. Try k = 20, the main experiment setting. A larger gap can give the model more to learn while making the solver’s estimate less accurate.</Text>
    </Section>
  );
}

function GuidancePlayground() {
  const [scale, setScale] = useState(8);
  const prompted = 0.4;
  const unprompted = 0.3;
  const guided = (1 + scale) * prompted - scale * unprompted;
  return (
    <Section heading="Change the guidance input" caption="Toy 3D routes from the same noisy latent. Teal shows w = 0 for comparison. Purple shows the selected guided route.">
      <p><label>Guidance scale w · {scale}
        <input type="range" min={2} max={14} value={scale} onChange={(event) => setScale(Number(event.target.value))} />
      </label></p>
      <TrajectoryScene paths={[
        { points: curve(), color: teal },
        { points: curve(0, 1, scale), color: purple },
      ]} description={`The route with w = ${scale} reaches a different clean endpoint from the w = 0 reference.`} />
      <p aria-live="polite">Example for one coordinate · (1 + {scale}) × {prompted} − {scale} × {unprompted} = {guided.toFixed(2)}</p>
      <Text>The teacher combines both noise predictions during training. The student takes w as an input and learns the guided endpoint. A larger value can improve prompt alignment while hurting FID.</Text>
    </Section>
  );
}

const results = {
  "512 × 512": [
    ["DDIM", "183.29 / 6.03", "81.05 / 14.13", "22.38 / 25.89", "13.83 / 29.29"],
    ["DPM-Solver", "185.78 / 6.35", "72.81 / 15.10", "18.53 / 26.64", "12.24 / 29.54"],
    ["DPM-Solver++", "185.78 / 6.35", "72.81 / 15.10", "18.43 / 26.64", "12.20 / 29.55"],
    ["Guided-Distill", "108.21 / 12.08", "33.25 / 22.71", "15.12 / 27.25", "13.89 / 28.17"],
    ["LCM", "35.36 / 24.14", "13.31 / 27.83", "11.10 / 28.69", "11.84 / 28.84"],
  ],
  "768 × 768": [
    ["DDIM", "186.83 / 6.93", "77.26 / 16.32", "24.28 / 26.48", "15.66 / 29.49"],
    ["DPM-Solver", "188.92 / 7.40", "67.14 / 17.11", "20.11 / 27.25", "14.08 / 29.80"],
    ["DPM-Solver++", "188.91 / 7.41", "67.14 / 17.11", "20.08 / 27.26", "14.11 / 29.84"],
    ["Guided-Distill", "120.28 / 12.88", "30.70 / 24.88", "16.70 / 28.45", "14.12 / 29.16"],
    ["LCM", "34.22 / 25.32", "16.32 / 27.92", "13.53 / 28.60", "14.97 / 28.49"],
  ],
};
type Resolution = keyof typeof results;

function Evidence() {
  const [resolution, setResolution] = useState<Resolution>("768 × 768");
  const isLarge = resolution === "768 × 768";
  return (
    <Section heading="What the paper actually claimed" caption="Published results at w = 8. Each cell shows FID ↓ / CLIP score ↑.">
      <Segmented options={Object.keys(results)} value={resolution} onChange={(value) => setResolution(value as Resolution)} />
      <p aria-live="polite">{isLarge ? "Table 2 · LAION-Aesthetics-6.5+" : "Table 1 · LAION-Aesthetics-6+"}</p>
      <Table columns={["Method", "1 step", "2 steps", "4 steps", "8 steps"]} rows={results[resolution]} />
      <Text>FID compares distributions of image features with a reference set. The CLIP score estimates how well images match their prompts. The evaluation generated 30,000 images from 10,000 prompts. LCM led on both metrics at one, two and four steps in both tables. At eight steps DPM-Solver++ had a higher CLIP score at both resolutions and a lower FID at 768 × 768.</Text>
      <Text>The authors reproduced Guided-Distill with a smaller training batch than its original paper used and note that more compute can improve it. Figure 1 separately reports about 32 A100 GPU-hours and 4,000 training iterations to distill Dreamer-V7 for 768 × 768 generation in two to four steps. The table experiments used 100,000 iterations.</Text>
      <Text>Figure 3 shows that a moderate training gap speeds convergence. With DDIM, k = 50 suffered from solver error in the reported comparison. Figure 4 shows that larger guidance can improve CLIP scores at the cost of FID. Figure 6 shows four-step samples after fine-tuning on Pokémon and Simpsons datasets. The authors report these examples qualitatively.</Text>
      <p><a href="https://arxiv.org/pdf/2310.04378">Read the paper</a></p>
    </Section>
  );
}

const quiz = [
  { question: "What does one student pass predict?", options: ["The clean latent at t = 0", "Only the next noisy point", "A new prompt"], answer: 0, explanation: "LCM learns the endpoint of the guided latent route." },
  { question: "Why does the student take w as an input?", options: ["To choose image width", "To predict the endpoint for the requested guidance strength", "To choose k"], answer: 1, explanation: "Different guidance scales change the teacher’s denoising direction." },
  { question: "What did k = 20 control?", options: ["Twenty passes per image", "Twenty prompts per example", "The distance between two training time indices"], answer: 2, explanation: "The solver estimates the earlier training point across a 20-position interval." },
  { question: "How does LCM make another generation pass?", options: ["Add fresh noise at a lower noise level, then predict the endpoint again", "Decode and resize the pixels", "Train a new teacher"], answer: 0, explanation: "Multistep sampling repeats endpoint prediction after re-noising." },
  { question: "What was LCM’s two-step FID at 768 × 768?", options: ["30.70", "16.32", "27.92"], answer: 1, explanation: "Table 2 reports FID 16.32 and CLIP 27.92. Guided-Distill scored FID 30.70." },
  { question: "How does Latent Consistency Fine-tuning build a training pair?", options: ["Use unrelated image latents", "Train a separate custom diffusion teacher", "Noise one latent at two levels using the same noise draw"], answer: 2, explanation: "The two versions train the pretrained student to agree about the clean latent." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="56-latent-consistency-models" picks={picks} answers={answers} />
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
  ["latent", "probability-flow-ode", "augmented-probability-flow-ode", "guided-distillation",
    "guidance-scale", "skipping-step", "latent-consistency-fine-tuning", "fid"].includes(id));

export default function LcmInteractive() {
  return (
    <Page title="Explore Latent Consistency Models">
      <EndpointPlayground />
      <SkipPlayground />
      <GuidancePlayground />
      <Evidence />
      <Quiz />
      <Section heading="Glossary">
        <dl>{terms.map(({ id, term, definition }) => (
          <div key={id}><dt>{term}</dt><dd>{definition}</dd></div>
        ))}</dl>
      </Section>
    </Page>
  );
}
