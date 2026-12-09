"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { centers, colors, conditional, marginal, seeds, trace, type Schedule } from "./toy";

function TimeSlider({ time, setTime }: { time: number; setTime: (value: number) => void }) {
  return (
    <label>Time {time.toFixed(2)}{" "}
      <input type="range" min="0" max="1" step="0.02" value={time}
        onChange={(event) => setTime(Number(event.target.value))} />
    </label>
  );
}

function SampleFlow() {
  const [time, setTime] = useState(0.56);
  const paths = seeds.map((seed) => ({ points: trace(seed, time), color: colors.diffusion }));
  const endpoints = paths.map(({ points }) => ({ points: points.slice(-1), color: colors.ot }));
  return (
    <Section heading="Follow a field from noise to data" caption="Toy 3D scene. Time runs left to right. The other axes are the two sample coordinates. Purple shows the trajectories so far and gold marks their current positions.">
      <TimeSlider time={time} setTime={setTime} />
      <TrajectoryScene paths={[...paths, ...endpoints]}
        description="A single cloud separates into two clusters as time advances, tracing paths through a two-dimensional sample space." />
      <Text>This example integrates the exact marginal velocity field of two equally likely training examples using the midpoint method. In an image model the network approximates that field. Scrub toward time one to see which paths gather around each example.</Text>
    </Section>
  );
}

function ComparePaths() {
  const [time, setTime] = useState(0.52);
  const [side, setSide] = useState("Example A");
  const center = centers[side === "Example A" ? 0 : 1];
  const schedules: Schedule[] = ["Conditional OT", "Diffusion-style"];
  const paths = schedules.flatMap((schedule) => {
    const color = schedule === "Conditional OT" ? colors.ot : colors.diffusion;
    return seeds.slice(0, 4).flatMap((noise) => [
      { points: Array.from({ length: 33 }, (_, i) => [6 * i / 32 - 3, ...conditional(noise, center, i / 32, schedule)] as const), color },
      { points: [[6 * time - 3, ...conditional(noise, center, time, schedule)] as const], color: colors.average },
    ]);
  });
  return (
    <Section heading="Compare straight and curved paths" caption="Toy 3D scene with identical start and end samples for both schedules. Gold is conditional optimal transport, purple is diffusion-style, and white marks the current time.">
      <Segmented options={["Example A", "Example B"]} value={side} onChange={setSide} />
      <TimeSlider time={time} setTime={setTime} />
      <TrajectoryScene paths={paths} description="Gold lines interpolate at constant speed. Purple trajectories bend because the mean and spread change at different rates." />
      <p><code>x(t) = μ(t) + σ(t) x₀</code></p>
      <Text>The OT mean moves linearly toward the selected example and the spread shrinks linearly. This makes the conditional velocity constant along each trajectory. The diffusion-style toy uses a variance-preserving-shaped schedule with matched endpoints. Both schedules end with a small spread around the example.</Text>
    </Section>
  );
}

function MixVelocities() {
  const [time, setTime] = useState(0.52);
  const [x, setX] = useState(0);
  const { local, velocity, weights } = marginal([x, 0], time);
  const paths = [...local.map((entry) => entry.velocity), velocity].map(([vx, vy], i) => ({
    points: [[0, x, 0], [i === 2 ? 0.06 : 0, x + vx * 0.65, vy * 0.65]] as const,
    color: [colors.ot, colors.diffusion, colors.average][i],
  }));
  const vector = (components: readonly number[]) => components.map((value) => value.toFixed(2)).join(", ");
  return (
    <Section heading="Mix velocities at one location" caption="Toy 3D view of a fixed time slice. Gold and purple show the two conditional vectors from a shared origin. White shows their weighted average.">
      <TimeSlider time={time} setTime={setTime} />
      <label>Probe position {x.toFixed(2)}{" "}
        <input type="range" min="-1.6" max="1.6" step="0.05" value={x}
          onChange={(event) => setX(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={paths} description="Two conditional velocity vectors and their weighted average at the selected location." />
      <p aria-live="polite">
        Example A ({vector(local[0].velocity)}) has {(100 * weights[0]).toFixed(1)}% weight.
        {" "}Example B ({vector(local[1].velocity)}) has {(100 * weights[1]).toFixed(1)}%.
        {" "}Average velocity ({vector(velocity)}).
      </p>
      <Text>Each weight is the probability that its example produced the probe, given this position and time. Early on, the two clouds overlap. Later, the nearer cloud supplies most of the weight. The network learns this conditional average by seeing one velocity target at a time.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What does the network predict?", options: ["The training image index", "Velocity at a position and time", "The solver’s step size"], answer: 1, explanation: "The field tells the solver how the sample should move at its current position and time." },
  { question: "Which phase needs to solve the learned ODE to produce samples?", options: ["Generation", "Making each training target", "Both phases"], answer: 0, explanation: "A training target comes from a formula at one time. Generation integrates the learned velocity." },
  { question: "How are the conditional velocities combined?", options: ["Use the fastest one", "Give every example equal weight everywhere", "Weight by each example’s probability given position and time"], answer: 2, explanation: "The marginal field is a posterior-weighted mean. Equal priors alone do not make those posterior weights equal." },
  { question: "What does Theorem 2 say the two objectives share?", options: ["Identical loss values", "The same parameter gradients", "Identical minibatches"], answer: 1, explanation: "The population losses can differ by a constant independent of the model parameters." },
  { question: "What is guaranteed straight at constant speed under the paper’s OT construction?", options: ["A path conditioned on one example", "Every trajectory of the marginal field", "Every Gaussian diffusion path"], answer: 0, explanation: "The guarantee concerns the Gaussian-to-Gaussian conditional transport. Position-dependent mixing can bend marginal trajectories." },
  { question: "How many average model evaluations did FM with OT use on ImageNet 64 × 64?", options: ["187", "264", "138"], answer: 2, explanation: "Table 1 reports 138 for FM with OT, 187 for FM with diffusion, and 264 for the DDPM baseline." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="38-flow-matching" picks={picks} answers={answers} />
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

export default function FlowMatchingInteractive() {
  return (
    <Page title="Explore Flow Matching">
      <SampleFlow />
      <ComparePaths />
      <MixVelocities />
      <Section heading="What the paper actually claimed" caption="Table 1. Unconditional ImageNet. NLL is in bits per dimension. ImageNet 32 and 64 use the same U-Net architecture for all five methods.">
        <Table columns={["ImageNet", "Method", "NLL ↓", "FID ↓", "NFE ↓"]} rows={[
          ["32 × 32", "DDPM", "3.54", "6.99", "262"],
          ["32 × 32", "Score Matching", "3.56", "5.68", "178"],
          ["32 × 32", "ScoreFlow", "3.55", "14.14", "195"],
          ["32 × 32", "FM with diffusion", "3.54", "6.37", "193"],
          ["32 × 32", "FM with OT", "3.53", "5.02", "122"],
          ["64 × 64", "DDPM", "3.32", "17.36", "264"],
          ["64 × 64", "Score Matching", "3.40", "19.74", "441"],
          ["64 × 64", "ScoreFlow", "3.36", "24.95", "601"],
          ["64 × 64", "FM with diffusion", "3.33", "16.88", "187"],
          ["64 × 64", "FM with OT", "3.31", "14.45", "138"],
          ["128 × 128", "FM with OT", "2.90", "20.9", "Unreported"],
        ]} />
        <Text>Table 1 reports mean NFE over 50,000 samples for an adaptive Dormand–Prince solver at absolute and relative tolerances of 10⁻⁵. In a separate ImageNet 32 fixed-step comparison in Figure 7, FM with OT used roughly 60% of the diffusion models’ evaluations to reach the same numerical error against a 1,000-evaluation reference. That comparison measures solver work under the tested settings.</Text>
        <Text>Table 2 also reports super-resolution from 64 × 64 to 256 × 256. FM with OT reached 3.4 FID versus 5.2 for SR3, with lower PSNR (24.7 versus 26.4) and SSIM (0.747 versus 0.762). The paper’s theorems concern learning the chosen path. The quality and solver gains are empirical.</Text>
        <p><a href="https://arxiv.org/pdf/2210.02747">Read the paper PDF, especially Sections 3–4 and 6</a></p>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <dl>
          <dt><strong>Probability path</strong></dt><dd>A sequence of distributions indexed by continuous time, from noise to the data distribution or an approximation.</dd>
          <dt><strong>Vector field</strong></dt><dd>A velocity assigned to each position and time.</dd>
          <dt><strong>Continuous normalizing flow</strong></dt><dd>A model that transports probability by integrating a learned vector field.</dd>
          <dt><strong>Conditional Flow Matching</strong></dt><dd>Training by squared-error regression on velocities computed for individual data examples.</dd>
          <dt><strong>Marginal field</strong></dt><dd>The average of conditional fields weighted by which examples could have produced the current point.</dd>
          <dt><strong>Optimal transport (OT)</strong></dt><dd>Moving one distribution to another at minimum transport cost. Here the paper applies it between two Gaussians for each example.</dd>
          <dt><strong>NFE</strong></dt><dd>Number of function evaluations. Here it counts model calls made by the numerical solver.</dd>
          <dt><strong>FID and NLL</strong></dt><dd>FID measures distance between real and generated image feature distributions. NLL measures how much probability the model assigns to held-out data, expressed here in bits per dimension. Lower is better for each metric under the same protocol.</dd>
        </dl>
      </Section>
    </Page>
  );
}
