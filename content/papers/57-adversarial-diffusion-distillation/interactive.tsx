"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { glossary } from "@/content/study";

type Point = [number, number, number];
const teal = "#69e7c8";
const amber = "#ffc381";
const purple = "#c5afff";

function TeacherPlayground() {
  const [noise, setNoise] = useState(55);
  const prediction: Point = [-2.5, 0, 0];
  const noisy: Point = [0, noise / 42, -noise / 65];
  const target: Point = [2.5, 0.6 - noise / 200, 0.45];

  return (
    <Section heading="Give the teacher a noisy copy" caption="Toy 3D diagram. Teal shows re-noising. Amber shows the teacher’s cleanup and the comparison back to the original prediction.">
      <p><label>Teacher noise level · {noise}%
        <input type="range" min={10} max={90} value={noise} onChange={(event) => setNoise(Number(event.target.value))} />
      </label></p>
      <TrajectoryScene paths={[
        { points: [prediction, noisy], color: teal },
        { points: [noisy, target, prediction], color: amber },
      ]} description={`Toy score distillation at ${noise}% noise. The teacher provides a clean target for the original student prediction.`} />
      <Text>The teacher receives the noisy copy. The loss compares the original student prediction with the teacher’s clean target. The target stays fixed during this update.</Text>
    </Section>
  );
}

function CriticPlayground() {
  const [detail, setDetail] = useState(25);
  const generated: Point = [-2, detail / 50 - 1, -0.5];
  const reference: Point = [2, 0.7, 0.5];
  return (
    <Section heading="Look through the critic’s features" caption="Toy 3D feature space. Purple marks the real examples and teal marks a generated example. Positions and scores are illustrative.">
      <p><label>Generated edge detail · {detail}%
        <input type="range" min={0} max={100} value={detail} onChange={(event) => setDetail(Number(event.target.value))} />
      </label></p>
      <TrajectoryScene paths={[
        { points: [[1.1, 0.3, -0.5], reference, [1.7, 0.9, 1.2]], color: purple },
        { points: [[-2.7, generated[1], -0.8], generated], color: teal },
      ]} description={`Example generated image with ${detail}% edge detail alongside real-image reference features.`} />
      <p aria-live="polite">Example critic score · {(0.1 + 0.008 * detail).toFixed(2)}</p>
      <Text>The feature network maps real and generated images into the same representation. The trainable heads learn which patterns distinguish them. Here a made-up critic rewards edge detail. The real model learns from many features.</Text>
    </Section>
  );
}

const passes = ["1 pass", "2 passes", "4 passes"];
const refinement: Point[] = [[-3, 1, 0], [-1.6, -0.7, 0.6], [-0.6, 0.5, 0.5],
  [0.2, -0.65, 0.7], [0.9, 0, 0.75], [1.6, -0.55, 0.8], [2, -0.25, 0.83], [2.8, -0.6, 0.85]];

function SamplingPlayground() {
  const [choice, setChoice] = useState(passes[0]);
  const count = Number(choice[0]);
  return (
    <Section heading="Spend more passes on a preview" caption="Toy 3D route. Teal shows student predictions. Amber shows re-noising at lower levels between passes.">
      <Segmented options={passes} value={choice} onChange={setChoice} />
      <TrajectoryScene paths={Array.from({ length: 2 * count - 1 }, (_, index) => ({
        points: [refinement[index], refinement[index + 1]],
        color: index % 2 === 0 ? teal : amber,
      }))} description={`${choice} from an initial noise sample, with re-noising between predictions.`} />
      <Text>One pass delivers a preview. Additional passes can improve detail while retaining the broad layout. The diffusion teacher and critic stay out of the generation loop.</Text>
    </Section>
  );
}

function Evidence() {
  const options = ["Loss ablation", "Speed benchmark"];
  const [choice, setChoice] = useState(options[0]);
  return (
    <Section heading="What the paper actually claimed" caption="COCO zero-shot FID5k measures the distance between image distributions. CLIP score estimates prompt alignment.">
      <Segmented options={options} value={choice} onChange={setChoice} />
      {choice === options[0] ? <>
        <Table columns={["Training loss", "FID ↓", "CLIP ↑"]} rows={[
          ["Adversarial only", "20.8", "0.315"],
          ["Distillation only", "315.6", "0.076"],
          ["Both · exponential weighting", "20.6", "0.319"],
          ["Both · SDS weighting", "22.3", "0.325"],
          ["Both · NFSD weighting", "21.8", "0.327"],
        ]} />
        <Text>Table 1d reports one-step ADD-M ablations. The teacher loss alone performed poorly. Adding the default teacher loss to adversarial training improved both reported scores. Other weightings traded higher CLIP scores for higher FID.</Text>
      </> : <>
        <Table columns={["SD 1.5-based method", "Steps", "Time (s)", "FID ↓", "CLIP ↑"]} rows={[
          ["ADD-M", "1", "0.09", "19.7", "0.326"],
          ["UFOGen", "1", "0.09", "22.5", "0.311"],
          ["InstaFlow-1.7B", "1", "0.12", "22.4", "0.309"],
          ["DPM Solver", "8", "0.34", "31.7", "0.320"],
          ["DPM Solver", "25", "0.88", "20.1", "0.318"],
        ]} />
        <Text>Table 2 compares methods based on Stable Diffusion 1.5. ADD-M had the lowest FID and highest CLIP score among the listed configurations in the paper’s full table. Runtime depends on hardware and settings.</Text>
      </>}
      <Text>Figures 5 and 6 report separate human comparisons. At 512 × 512 evaluation resolution, one-step ADD-XL was preferred over four-step LCM-XL, while SDXL Base still led one-step ADD-XL. Four-step ADD-XL beat 50-step SDXL Base without its refiner in most comparisons, on both image quality and prompt alignment.</Text>
      <p><a href="https://arxiv.org/pdf/2311.17042">Read the paper</a></p>
    </Section>
  );
}

const quiz = [
  { question: "What does one student pass produce?", options: ["A clean image prediction", "A critic rating", "A longer prompt"], answer: 0, explanation: "The student learns to predict the clean result directly from a noisy input." },
  { question: "What goes into the frozen teacher?", options: ["Only real images", "A re-noised student prediction", "The critic’s score"], answer: 1, explanation: "Re-noising gives the diffusion teacher an input at a noise level it knows how to handle." },
  { question: "What learns to recognize real image features?", options: ["The frozen teacher", "The frozen feature network", "The discriminator heads"], answer: 2, explanation: "The heads learn from features supplied by the fixed feature network." },
  { question: "Which model denoises at generation time?", options: ["The student", "The teacher", "The discriminator"], answer: 0, explanation: "The teacher and discriminator supply feedback while training." },
  { question: "What one-step time did Table 2 report for ADD-M?", options: ["0.34 seconds", "0.09 seconds", "0.88 seconds"], answer: 1, explanation: "Table 2 pairs 0.09 seconds with FID 19.7 and CLIP 0.326 for ADD-M." },
  { question: "Which SDXL baseline did four-step ADD-XL beat in most human comparisons?", options: ["SDXL with its refiner", "One-step SDXL Base", "50-step SDXL Base without its refiner"], answer: 2, explanation: "Figure 6 compares four-step ADD-XL with the base teacher without the optional refiner." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="57-adversarial-diffusion-distillation" picks={picks} answers={answers} />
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
  ["score-distillation", "frozen-teacher", "feature-network", "discriminator-head", "adversarial-loss", "fid"].includes(id));

export default function AddInteractive() {
  return (
    <Page title="Explore Adversarial Diffusion Distillation">
      <TeacherPlayground />
      <CriticPlayground />
      <SamplingPlayground />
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
