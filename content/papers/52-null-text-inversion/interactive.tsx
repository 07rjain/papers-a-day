"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { glossary } from "@/content/study";

type Point = [number, number, number];

const teal = "#62e6c7";
const orange = "#ffb779";
const violet = "#c4adff";
const pivots: Point[] = [[-2.5, 0, 0], [-1.5, 0.3, -0.3], [-0.5, 0.2, 0.1],
  [0.5, 0.1, 0.4], [1.5, -0.1, 0.2], [2.5, -0.15, 0]];
const disturbances = [0.12, 0.28, 0.14, 0.34, 0.18];

function toyTrajectory(guidance: number, correction: number): Point[] {
  let residual = 0;
  return pivots.map(([x, y, z], step) => {
    if (step > 0) {
      residual = (residual + disturbances[step - 1] * (guidance - 1) / 6.5) * (1 - correction);
    }
    return [x, y + residual, z];
  });
}

function Slider({ name, value, min, max, step, onChange }: {
  name: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void;
}) {
  return <p><label>{name} · {value}{" "}
    <input type="range" min={min} max={max} step={step} value={value}
      onChange={(event) => onChange(Number(event.target.value))} />
  </label></p>;
}

function DriftPlayground() {
  const [guidance, setGuidance] = useState(7.5);
  const path = toyTrajectory(guidance, 0);
  const error = path[5][1] - pivots[5][1];
  return (
    <Section heading="Follow the guided trajectory" caption="Toy 3D paths, arranged from starting noise on the left to the encoded photo on the right. Teal shows the saved pivots. Orange shows a reconstruction with accumulated drift.">
      <Slider name="Guidance scale" min={1} max={8} step={0.5} value={guidance} onChange={setGuidance} />
      <TrajectoryScene paths={[{ points: pivots, color: teal }, { points: path, color: orange }]}
        description="Teal reference pivots and orange reconstruction. Compare their vertical separation." />
      <p aria-live="polite">Final toy endpoint error · {error.toFixed(2)} latent units</p>
      <Text>The toy adds an error proportional to guidance above 1 and carries it forward. Its paths overlap at guidance 1 by construction. Real DDIM inversion is approximate even at guidance 1.</Text>
    </Section>
  );
}

function FitPlayground() {
  const [step, setStep] = useState(3);
  const [correction, setCorrection] = useState(0.75);
  const tuned = toyTrajectory(7.5, correction);
  const current = tuned[step - 1];
  const target = pivots[step];
  const [x, y, z] = target;
  const before: Point = [x, y + current[1] - pivots[step - 1][1] + disturbances[step - 1], z];
  const after = tuned[step];
  return (
    <Section heading="Fit one step, then carry it forward" caption="Toy 3D reconstruction at fixed guidance 7.5. Orange shows the selected step before correction. Purple shows the fitted path up through that step. Teal shows the targets.">
      <Slider name="Denoising step" min={1} max={5} step={1} value={step} onChange={setStep} />
      <Slider name="Toy correction fraction" min={0} max={1} step={0.05} value={correction} onChange={setCorrection} />
      <TrajectoryScene paths={[
        { points: pivots, color: teal },
        { points: [current, before], color: orange },
        { points: tuned.slice(0, step + 1), color: violet },
      ]} description="One orange proposal leaves the current fitted state. The purple update comes closer to the next teal target as correction increases." />
      <p aria-live="polite">Toy squared error · {((before[1] - y) ** 2).toFixed(3)} before → {((after[1] - y) ** 2).toFixed(3)} after</p>
      <Text>This control directly removes a fraction of the error. The paper instead uses gradient descent on an embedding, so the resulting step can retain some error. Its next step starts from that actual result.</Text>
    </Section>
  );
}

function GuidancePlayground() {
  const [unconditional, setUnconditional] = useState(0.2);
  const conditional = 0.4;
  const guided = unconditional + 7.5 * (conditional - unconditional);
  return (
    <Section heading="Change the unconditional prediction" caption="Toy scalar predictions. In the model these are noise tensors, and the unconditional prediction changes through its text embedding.">
      <p><code>εguided = εuncond + w(εcond − εuncond)</code> · Equation 1</p>
      <Slider name="Toy unconditional noise prediction" min={0} max={0.6} step={0.05}
        value={unconditional} onChange={setUnconditional} />
      <p aria-live="polite">Caption prediction {conditional.toFixed(2)} · guidance 7.5 · guided prediction {guided.toFixed(2)}</p>
      <Text>The unconditional coefficient is 1 − w. At guidance 7.5, increasing the unconditional prediction decreases the combined prediction even with the caption fixed.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What is a pivot?", options: ["A saved DDIM inversion latent", "The word being edited", "A new model weight"], answer: 0, explanation: "Each saved latent is the reconstruction target at its noise level." },
  { question: "What changes during fitting?", options: ["The caption embedding", "The per-step unconditional embedding", "The denoiser weights"], answer: 1, explanation: "The model and source caption stay fixed. Only the unconditional embedding is tuned." },
  { question: "What is compared in the step loss?", options: ["The source and edited captions", "The image and CLIP embedding", "The proposed next latent and its pivot"], answer: 2, explanation: "Equation 3 minimizes squared distance to the next saved latent." },
  { question: "Where does the next fitting step start?", options: ["At the actual reconstructed latent", "At a randomly sampled latent", "At the saved pivot"], answer: 0, explanation: "Carrying the actual endpoint keeps the fitted sequence usable at inference." },
  { question: "What is reused when editing the same photo?", options: ["The old caption as the edit caption", "The estimated noise and fitted embeddings", "Only the final decoded image"], answer: 1, explanation: "The noisy start and per-step embeddings can support multiple caption edits." },
  { question: "Why name an editable detail in the source caption?", options: ["To increase the number of DDIM steps", "To change the image resolution", "To give attention a token that can locate the detail"], answer: 2, explanation: "Prompt-to-Prompt uses the source attention maps to guide where the edit takes effect." },
];

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="52-null-text-inversion" picks={picks} answers={quiz.map(({ answer }) => answer)} />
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
  ["ddim-pivot", "null-text-embedding", "ddim-inversion", "attention-injection"].includes(id));

export default function NullTextInversionInteractive() {
  return (
    <Page title="Explore Null-text Inversion">
      <DriftPlayground />
      <GuidancePlayground />
      <FitPlayground />
      <Section heading="What the paper actually claimed" caption="Algorithm 1, Section 4, Section 5.1, Table 1, and Appendix D.">
        <Table columns={["Experiment", "Reported details"]} rows={[
          ["Inversion setup", "The authors use 50 DDIM steps, guidance 1 to obtain pivots, and guidance 7.5 for fitted reconstruction."],
          ["Reconstruction ablation", "On 100 COCO validation image-caption pairs, the method approaches the autoencoder’s reconstruction ceiling by 500 optimization iterations (10 per step). It gives high-quality inversion after 250 iterations, about one minute on an A100."],
          ["Editing preference", "In the four-method user study, 50 participants chose the edit that best matched both the input image and edit text. The authors report 65.1% for their method, 16.6% for Text2LIVE, 14.5% for SDEdit and 3.8% for VQGAN+CLIP."],
          ["Timing and limits", "Appendix D reports 40–120 seconds for one inversion on an A100 with early stopping. The autoencoder’s reconstruction limits how faithfully the method can recover the original, and the caption affects which details have useful attention maps for editing."],
        ]} />
        <p><a href="https://arxiv.org/pdf/2211.09794">Read the paper</a></p>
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
