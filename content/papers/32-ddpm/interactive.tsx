"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { Scene } from "@/components/study/BlockScene";
import { QuizSync } from "@/components/study/progress";

type Point = [number, number];

const T = 1000;
const beta = Array.from({ length: T + 1 }, (_, t) => t === 0 ? 0 : 0.0001 + (0.02 - 0.0001) * (t - 1) / (T - 1));
const retained = [1];
for (let t = 1; t <= T; t++) retained.push(retained[t - 1] * (1 - beta[t]));

const centers: Point[] = [[-1.6, -0.75], [0, 1.5], [1.6, -0.75]];
const variance = 0.09;

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed + 0.5) / 4294967296;
  };
}

function normal(uniform: () => number): Point {
  const radius = Math.sqrt(-2 * Math.log(uniform()));
  const angle = 2 * Math.PI * uniform();
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
}

const forwardRandom = random(32);
const clean = Array.from({ length: 120 }, (_, i) => {
  const [x, y] = centers[i % centers.length];
  const [dx, dy] = normal(forwardRandom);
  return [x + 0.3 * dx, y + 0.3 * dy] as Point;
});
const noise = clean.map(() => normal(forwardRandom));

function reverseChain(seed: number) {
  const uniform = random(seed);
  let points = clean.map(() => normal(uniform));
  const snapshots = [points];
  for (let t = T; t > 0; t--) {
    const a = 1 - beta[t];
    const previousVariance = 1 - retained[t - 1] * (1 - variance);
    const currentVariance = 1 - retained[t] * (1 - variance);
    const gain = Math.sqrt(a) * previousVariance / currentVariance;
    const spread = Math.sqrt(previousVariance * beta[t] / currentVariance);
    points = points.map(([x, y]) => {
      // Bayes' rule gives the cluster probabilities given the current noisy point.
      const scores = centers.map(([cx, cy]) => -(
        (x - Math.sqrt(retained[t]) * cx) ** 2 + (y - Math.sqrt(retained[t]) * cy) ** 2
      ) / (2 * currentVariance));
      const peak = Math.max(...scores);
      const weights = scores.map((score) => Math.exp(score - peak));
      const u = uniform() * weights.reduce((sum, weight) => sum + weight, 0);
      const index = u < weights[0] ? 0 : u < weights[0] + weights[1] ? 1 : 2;
      const [cx, cy] = centers[index];
      const offset = Math.sqrt(retained[t - 1]) - gain * Math.sqrt(retained[t]);
      const [dx, dy] = normal(uniform);
      return [gain * x + offset * cx + spread * dx, gain * y + offset * cy + spread * dy];
    });
    if ((t - 1) % 10 === 0) snapshots.push(points);
  }
  return snapshots;
}

function Cloud({ points, label, color }: { points: Point[]; label: string; color: string }) {
  return (
    <svg viewBox="-4 -3.2 8 6.4" role="img" aria-label={label}
      style={{ display: "block", width: "100%", height: 245, background: "#101623", borderRadius: 12 }}>
      <path d="M-4 0H4 M0 -3.2V3.2" stroke="#55617b" strokeWidth=".022" />
      {points.map(([x, y], i) => <circle key={i} cx={x} cy={-y} r=".061" fill={color} fillOpacity=".85" />)}
    </svg>
  );
}

function ForwardPlayground() {
  const [t, setT] = useState(0);
  const signal = retained[t];
  const points = clean.map(([x, y], i): Point => [
    Math.sqrt(signal) * x + Math.sqrt(1 - signal) * noise[i][0],
    Math.sqrt(signal) * y + Math.sqrt(1 - signal) * noise[i][1],
  ]);
  return (
    <>
      <Section heading="Add noise to a toy point cloud" caption="Move through the forward marginals with one fixed noise draw per point.">
        <p><label>Forward step t · {t}{" "}
          <input type="range" min="0" max={T} value={t} onChange={(event) => setT(event.currentTarget.valueAsNumber)} />
        </label></p>
        <Cloud points={points} label={`Toy forward cloud at step ${t}`} color="#75dcff" />
        <Text>Each slider position uses the direct formula from Equation 4. A step-by-step forward chain would draw fresh noise at every step.</Text>
      </Section>
      <Section heading="Read the noise schedule" caption="The slider above also controls this 3D view of signal and noise variance coefficients.">
        <p>βₜ per step {t === 0 ? "—" : beta[t].toFixed(5)} · ᾱₜ retained {signal.toFixed(5)} · 1 − ᾱₜ added {(1 - signal).toFixed(5)}</p>
        <svg viewBox="0 0 400 126" role="img" aria-label="Linear beta rises while cumulative alpha falls across the forward schedule"
          style={{ display: "block", width: "100%", maxHeight: 180, background: "#101623", borderRadius: 12 }}>
          <path d="M16 106H384" stroke="#55617b" />
          <path d="M16.368 105.55L384 16" stroke="#ffca72" fill="none" strokeWidth="2" />
          <polyline points={retained.filter((_, i) => i % 10 === 0).map((a, i) => `${16 + i * 3.68},${106 - 90 * a}`).join(" ")}
            stroke="#75dcff" fill="none" strokeWidth="2" />
          <line x1={16 + t * 0.368} x2={16 + t * 0.368} y1="12" y2="110" stroke="white" />
        </svg>
        <Text>The blue curve shows ᾱₜ on a 0–1 scale. The gold line shows βₜ on its own scale from 0 to 0.02. The white marker shows the selected step.</Text>
        <Scene blocks={[
          { x: -0.8, height: 2 * signal + 0.01, color: "#75dcff" },
          { x: 0.8, height: 2 * (1 - signal) + 0.01, color: "#ffca72" },
        ]} description={`Left blue bar shows signal coefficient ${signal.toFixed(5)}. Right gold bar shows noise coefficient ${(1 - signal).toFixed(5)}.`} />
      </Section>
    </>
  );
}

function ReversePlayground() {
  const [seed, setSeed] = useState(320);
  const [snapshots, setSnapshots] = useState(() => reverseChain(320));
  const [step, setStep] = useState(0);
  const points = snapshots[step];
  return (
    <Section heading="Sample a toy reverse chain" caption="This toy sampler uses the known three-cluster distribution to calculate reverse steps. DDPM learns reverse steps from images.">
      <p><label>Steps reversed · {step * 10} of {T}{" "}
        <input type="range" min="0" max={T / 10} value={step} onChange={(event) => setStep(event.currentTarget.valueAsNumber)} />
      </label>{" "}<button type="button" onClick={() => {
        setSnapshots(reverseChain(seed + 1));
        setSeed(seed + 1);
        setStep(0);
      }}>Draw fresh noise</button></p>
      <Cloud points={points} label={`Toy reverse cloud with ${T - step * 10} steps remaining`} color="#9ce88e" />
      <Text>The 3D bars show the same points binned on a grid. Taller bars mark more points in that region.</Text>
      <Scene blocks={Array.from({ length: 25 }, (_, i) => {
        const x = i % 5 - 2;
        const z = Math.floor(i / 5) - 2;
        const count = points.filter(([px, py]) => Math.round(px) === x && Math.round(py) === z).length;
        return { x, z, height: 0.035 + count / 20, color: "#9ce88e" };
      })} description="3D histogram of the toy reverse cloud. The scatter plot above shows the same points directly." />
    </Section>
  );
}

const quiz = [
  { question: "What happens during a forward step?", options: ["The image shrinks in signal and gets fresh noise", "A caption is added", "The U-Net removes noise"], answer: 0, explanation: "The fixed forward rule scales pixel values and adds a new Gaussian draw." },
  { question: "What does ᾱₜ help compute?", options: ["The text embedding", "The noisy example at any chosen step", "The CIFAR-10 FID"], answer: 1, explanation: "Its square root scales the clean signal. The remaining variance comes from noise." },
  { question: "What does the simplified training loss compare?", options: ["Two captions", "The clean and noisy images", "The sampled noise and the predicted noise"], answer: 2, explanation: "The training procedure generated ε itself, so its value is available as the target." },
  { question: "Where does unconditional generation start?", options: ["With fresh standard Gaussian noise", "With a clean training image", "With a class name"], answer: 0, explanation: "The learned reverse chain starts from a new draw and gradually reshapes it." },
  { question: "What FID did Table 1 report for the simplified objective on CIFAR-10?", options: ["4.90", "3.17", "7.89"], answer: 1, explanation: "3.17 used the CIFAR-10 training set as the reference. The other values come from LSUN experiments." },
  { question: "What did the progressive coding experiment find?", options: ["Every bit helped equally", "All recognizable structure arrived in the last bits", "The first bits brought the steepest drop in reconstruction error"], answer: 2, explanation: "Figure 5 shows the steepest improvement at low rates. Many later bits describe tiny changes." },
];

const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="32-ddpm" picks={picks} answers={answers} />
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

export default function DdpmInteractive() {
  return (
    <Page title="Explore DDPM">
      <ForwardPlayground />
      <ReversePlayground />
      <Section heading="What the paper actually claimed">
        <Text>Section 4 used T = 1000 steps with β increasing linearly from 0.0001 to 0.02. The simplified noise-prediction objective gave the best sample quality in the paper’s experiments. The full variational objective gave shorter lossless codes.</Text>
        <Table columns={["Dataset", "Result", "Paper location"]} rows={[
          ["Unconditional CIFAR-10", "FID 3.17 against training data (5.24 against test data). Inception Score 9.46 ± 0.11.", "§4.1 and Table 1"],
          ["CelebA-HQ 256 × 256", "Generated faces and coarse-to-fine variation when branching from one intermediate latent.", "Figures 1 and 7"],
          ["LSUN 256 × 256", "FID 4.90 for Bedroom (large model), 7.89 for Church, 19.75 for Cat.", "Table 3"],
        ]} />
        <Text>In §4.3 the authors interpreted the CIFAR-10 model’s bound as 1.78 bits per dimension of rate and 1.97 bits per dimension of distortion, corresponding to 0.95 root mean squared error on a 0–255 scale. Figure 5 shows a steep drop in error for the first bits received. The paper’s supplementary “Extra information” section describes the progressive code as a proof of concept because the assumed coding procedure is intractable for high-dimensional data.</Text>
        <p><a href="https://arxiv.org/pdf/2006.11239">Read the equations, algorithms and experiments in the paper (PDF)</a></p>
      </Section>
      <Quiz />
    </Page>
  );
}
