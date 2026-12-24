"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { glossary } from "@/content/study";

type Point = [number, number, number];

const green = "#62e6c7";
const orange = "#ffb779";
const violet = "#c4adff";
const blue = "#83b8ff";
const guide: Point = [-1.6, 1.5, 0];
const ridge: Point[] = Array.from({ length: 33 }, (_, i) => realisticPoint((i - 16) / 5));
const seeds = ["A", "B", "C"] as const;
type Seed = typeof seeds[number];
const perturbations: Record<Seed, Point> = { A: [3.1, 0.8, 1.2], B: [-1.4, 0.7, -1.6], C: [2.4, 1.7, -2] };

function realisticPoint(x: number): Point {
  return [x, 0.35 * Math.sin(x), 0.7 * Math.cos(x)];
}

function toyEdit(strength: number, seed: Seed) {
  const noisy: Point = [
    guide[0] + strength * perturbations[seed][0],
    guide[1] + strength * perturbations[seed][1],
    guide[2] + strength * perturbations[seed][2],
  ];
  const target = realisticPoint(noisy[0]);
  const path = Array.from({ length: 9 }, (_, i): Point => {
    const progress = i / 8;
    const pull = strength * progress * (2 - progress);
    const bend = strength * Math.sin(Math.PI * progress);
    return [
      noisy[0] - 0.35 * bend,
      noisy[1] + (target[1] - noisy[1]) * pull,
      noisy[2] + (target[2] - noisy[2]) * pull + 0.4 * bend,
    ];
  });
  const result = path[8];
  return { noisy, target, path, result };
}

function distance(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function Slider({ name, value, max, step, onChange }: {
  name: string; value: number; max: number; step: number; onChange: (value: number) => void;
}) {
  return <p><label>{name} · {value}{" "}
    <input type="range" min={0} max={max} step={step} value={value}
      onChange={(event) => onChange(Number(event.target.value))} />
  </label></p>;
}

function StrengthPlayground() {
  const [strength, setStrength] = useState(0.5);
  const { noisy, target, path, result } = toyEdit(strength, "A");
  return (
    <Section heading="Choose the starting noise" caption="Toy 3D geometry. The blue curve stands for plausible images. Teal marks the guide, orange marks the perturbation, and purple traces the return.">
      <Slider name="Starting noise t₀" value={strength} max={1} step={0.05} onChange={setStrength} />
      <TrajectoryScene paths={[
        { points: ridge, color: blue },
        { points: [guide, noisy], color: orange },
        { points: path, color: violet },
        { points: [guide], color: green },
      ]} description="Toy guide above a curved ridge. Orange connects the guide to the noisy start. Purple continues from that start toward the blue ridge." />
      <p aria-live="polite">Toy gap to target on ridge · {distance(result, target).toFixed(2)}. Toy distance from guide · {distance(result, guide).toFixed(2)}.</p>
      <Text>At zero noise, the toy returns the guide. Higher noise gives the toy a stronger pull toward the ridge but lets its endpoint move farther sideways. The distances are arbitrary units and the ridge is a hand-drawn stand-in for the much more complex space of real images.</Text>
    </Section>
  );
}

function PathPlayground() {
  const [seed, setSeed] = useState<Seed>("B");
  const [step, setStep] = useState(4);
  const { noisy, path } = toyEdit(0.75, seed);
  return (
    <Section heading="Walk the reverse path" caption="Toy 3D states at a fixed t₀ of 0.75. Step 0 is the orange noisy start. Switch example seeds and advance the purple path.">
      <p>Example noise draw</p>
      <Segmented options={[...seeds]} value={seed} onChange={setSeed} />
      <Slider name="Denoising step" value={step} max={8} step={1} onChange={setStep} />
      <TrajectoryScene paths={[
        { points: ridge, color: blue },
        { points: [guide, noisy], color: orange },
        { points: path.slice(0, step + 1), color: violet },
        { points: [guide], color: green },
      ]} description="Orange leads to the noisy starting point for the chosen example seed. Purple extends toward the ridge as the selected step increases." />
      <p aria-live="polite">Toy state {step} of 8 · distance from guide {distance(path[step], guide).toFixed(2)}.</p>
      <Text>Changing the noise draw changes where denoising begins. These paths are scripted curves. The actual reverse SDE uses a learned score and can also draw fresh noise during each update.</Text>
    </Section>
  );
}

const datasets = ["LSUN Bedroom", "LSUN Church"];
const typicalScores = [
  ["StyleGAN2-ADA", "74.03", "0.1750", "72.41", "0.1544"],
  ["e4e", "52.40", "0.0464", "68.53", "0.0354"],
  ["SDEdit", "36.76", "0.0030", "37.67", "0.0156"],
];

function ScorePlayground() {
  const [dataset, setDataset] = useState(datasets[0]);
  const bedroom = dataset === datasets[0];
  return (
    <Section heading="Read two scores side by side" caption="Reported results from Table 2 on algorithm-simulated stroke guides. The comparison shows the three methods reported for both datasets.">
      <Segmented options={datasets} value={dataset} onChange={setDataset} />
      <Table columns={["Method", "Guide distance ↓", "KID ↓"]} rows={typicalScores.map(
        ([method, bedroomDistance, bedroomKid, churchDistance, churchKid]) =>
          [method, bedroom ? bedroomDistance : churchDistance, bedroom ? bedroomKid : churchKid],
      )} />
      <Text>Guide distance sums squared pixel differences against each input. Kernel Inception Distance compares groups of outputs with real images. A low guide distance can reward keeping rough strokes intact. A low KID can reward producing plausible rooms even if the furniture moved.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What does SDEdit start from?", options: ["A guide with noise added at t₀", "The guide's fitted text embedding", "A caption attention map"], answer: 0, explanation: "The guide is an image. SDEdit perturbs its pixels at a chosen noise level." },
  { question: "What does increasing t₀ usually do?", options: ["Preserves the guide more closely", "Gives denoising more freedom to redraw", "Trains a better denoiser"], answer: 1, explanation: "More noise removes more of the guide's clues, allowing a different-looking result." },
  { question: "Which method supplies the reverse diffusion formulation?", options: ["Prompt-to-Prompt", "Null-text Inversion", "Score SDE"], answer: 2, explanation: "Score SDE describes the learned direction and random update used in reverse diffusion." },
  { question: "Can two edits from the same guide differ at the same t₀?", options: ["Yes, the process is random", "Only if the guide is a photograph", "Only if the model is retrained"], answer: 0, explanation: "Both the starting perturbation and reverse sampling can introduce variation." },
  { question: "What does 98.09% describe?", options: ["The drop in pixel error", "Realism preferences against StyleGAN2-ADA on human-drawn bedroom guides", "Satisfaction on CelebA-HQ composites"], answer: 1, explanation: "Workers chose between two methods in Table 1. Satisfaction against the same baseline was 91.72%." },
  { question: "Which metric compares generated and real image groups?", options: ["Squared pixel distance to the guide", "Starting noise t₀", "Kernel Inception Distance"], answer: 2, explanation: "KID uses features from a recognition model to compare two sets. Lower KID means the sets are closer on that measure." },
];

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="53-sdedit" picks={picks} answers={quiz.map(({ answer }) => answer)} />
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
  ["guide-image", "ddpm-gaussian-noise", "reverse-sde", "faithfulness", "kernel-inception-distance", "squared-pixel-distance"].includes(id));

export default function SDEditInteractive() {
  return (
    <Page title="Explore SDEdit">
      <StrengthPlayground />
      <PathPlayground />
      <ScorePlayground />
      <Section heading="What the paper actually claimed" caption="Figure 3, Section 5, and Tables 1–3.">
        <Table columns={["Experiment", "Reported details"]} rows={[
          ["Noise sweep", "The Figure 3 example suggests t₀ between 0.3 and 0.6 for balancing realism and faithfulness. As t₀ rises, the output generally has lower KID and higher squared pixel distance from its guide."],
          ["Human drawings · LSUN Bedroom", "Against StyleGAN2-ADA, workers preferred SDEdit in 98.09% of realism comparisons and 91.72% of overall satisfaction comparisons. Against e4e, the figures were 80.34% and 75.43%. Guide distance was 32.55 for SDEdit and 53.76 for e4e."],
          ["Simulated drawings · LSUN", "SDEdit had lower KID and guide distance than the GAN baselines reported for each dataset. The authors used pretrained variance-preserving diffusion models for the LSUN experiments."],
          ["Editing and compositing", "Figure 6 shows images edited with painted strokes on LSUN Bedroom, LSUN Church and CelebA-HQ. For CelebA-HQ composites, SDEdit scored 0.03 on masked LPIPS, a perceptual distance outside the edit, compared with 0.05 for Poisson blending."],
        ]} />
        <p><a href="https://arxiv.org/pdf/2108.01073">Read the paper</a></p>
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
