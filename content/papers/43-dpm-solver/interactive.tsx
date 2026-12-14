"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";

const slug = "43-dpm-solver";
const cyan = "#66d9fd";
const gold = "#ffd278";
const pink = "#ff96c5";
type Point = [number, number, number];

function exact(t: number): Point {
  return [
    3 * (t - 1),
    Math.exp(-2 * t) + (2 * Math.cos(t) + Math.sin(t) - 2 * Math.exp(-2 * t)) / 5,
    Math.exp(-t) + (Math.sin(t) - Math.cos(t) + Math.exp(-t)) / 2,
  ];
}

function solve(steps: number, exponential: boolean): Point[] {
  const h = 2 / steps;
  let x = 1;
  let y = 1;
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index * h;
    const point: Point = [3 * (t - 1), x, y];
    if (exponential) {
      x = Math.exp(-2 * h) * x - Math.expm1(-2 * h) * Math.cos(t) / 2;
      y = Math.exp(-h) * y - Math.expm1(-h) * Math.sin(t);
    } else {
      x += h * (-2 * x + Math.cos(t));
      y += h * (-y + Math.sin(t));
    }
    return point;
  });
}

function SolverPlayground() {
  const [steps, setSteps] = useState(4);
  const target = exact(2);
  const euler = solve(steps, false);
  const exponential = solve(steps, true);
  const error = (path: Point[]) => Math.hypot(path[steps][1] - target[1], path[steps][2] - target[2]);
  return (
    <Section heading="Compare Euler with an exponential step"
      caption="Toy ODE. Left to right is time from 0 to 2. Height and depth are the sample coordinates x and y.">
      <Text>Start at x = y = 1 and follow x′ = −2x + cos(t), y′ = −y + sin(t). Both solvers read the forcing once per interval. Euler freezes the whole slope. The exponential step freezes just the forcing and solves the decay exactly.</Text>
      <label>Steps {steps}{" "}
        <input type="range" min="2" max="24" value={steps} onChange={(event) => setSteps(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={[
        { color: cyan, points: Array.from({ length: 65 }, (_, index) => exact(index / 32)) },
        { color: pink, points: euler },
        { color: gold, points: exponential },
      ]} description="Blue exact path, pink Euler path, and gold exponential steps." />
      <Text>Distance from the blue exact endpoint after {steps} forcing evaluations: {error(euler).toFixed(4)} for pink Euler and {error(exponential).toFixed(4)} for the gold exponential steps.</Text>
    </Section>
  );
}

function SchedulePlayground() {
  const [steps, setSteps] = useState(8);
  const alpha = (t: number) => Math.cos(Math.PI * t / 2);
  const sigma = (t: number) => Math.sin(Math.PI * t / 2);
  const lambda = (t: number) => Math.log(alpha(t) / sigma(t));
  const point = (t: number): Point => [6 * (0.5 - t), lambda(t) / 2, sigma(t)];
  const uniformTime = Array.from({ length: steps + 1 }, (_, i) => point(0.95 - 0.9 * i / steps));
  const uniformLambda = Array.from({ length: steps + 1 }, (_, i) => {
    const level = lambda(0.95) + (lambda(0.05) - lambda(0.95)) * i / steps;
    return point(2 * Math.atan(Math.exp(-level)) / Math.PI);
  });
  const x = (t: number) => 25 + 550 * (0.95 - t) / 0.9;
  return (
    <Section heading="Change the sampling clock"
      caption="Toy cosine schedule. Read time from left to right as it runs backward, half log-SNR λ vertically, and noise scale σ in depth.">
      <label>Intervals {steps}{" "}
        <input type="range" min="3" max="16" value={steps} onChange={(event) => setSteps(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={[
        { color: cyan, points: Array.from({ length: 61 }, (_, i) => point(0.95 - 0.9 * i / 60)) },
        ...uniformLambda.map((sample) => ({ color: gold, points: [sample] })),
      ]} description="Blue half log-SNR schedule in three dimensions. Gold nodes are evenly spaced in half log-SNR." />
      <svg viewBox="0 0 600 106" width="100%" role="img"
        aria-label="Two rows compare the locations of equal time steps and equal half log-SNR steps on the time axis."
        style={{ background: "#101623", borderRadius: 12 }}>
        {[uniformTime, uniformLambda].map((points, row) => (
          <g key={row} transform={`translate(0 ${row * 47})`} fill={row ? gold : cyan}>
            <text x="25" y="21" fontSize="13">{row ? "Uniform in λ" : "Uniform in t"}</text>
            <line x1="25" x2="575" y1="37" y2="37" stroke="#71839e" />
            {points.map(([position]) => <circle key={position} cx={x(0.5 - position / 6)} cy="37" r="3" />)}
          </g>
        ))}
      </svg>
      <Text>Equal jumps in λ become smaller jumps in t near the ends of this example. The exact noise correction weights the predictor by e⁻λ.</Text>
    </Section>
  );
}

const orders = ["Constant", "Linear", "Quadratic"];

function IntegralPlayground() {
  const [order, setOrder] = useState(orders[0]);
  const [interval, setInterval] = useState(1.5);
  // Toy predictor with a nonzero slope and curvature at u = 0.
  const prediction = (u: number) => 1 + 0.5 * Math.sin(u) + 0.5 * (1 - Math.cos(u));
  const approximation = (u: number) => 1 + (order === "Constant" ? 0 : 0.5 * u)
    + (order === "Quadratic" ? 0.25 * u * u : 0);
  const weight = Math.exp(-interval);
  const constantArea = 1 - weight;
  const slopeArea = 1 - (1 + interval) * weight;
  const curvatureArea = 2 - (interval * interval + 2 * interval + 2) * weight;
  const reference = 1.5 * constantArea - 0.5 * weight * Math.sin(interval);
  const estimate = constantArea + (order === "Constant" ? 0 : 0.5 * slopeArea)
    + (order === "Quadratic" ? 0.25 * curvatureArea : 0);
  const nodes = Array.from({ length: 41 }, (_, i) => interval * i / 40);
  const x = (u: number) => 25 + 550 * u / 3;
  const y = (v: number) => 128 - 94 * v;
  const plot = (predict: (u: number) => number) => nodes.map((u) => `${x(u)},${y(Math.exp(-u) * predict(u))}`).join(" ");
  return (
    <Section heading="Integrate the weighted prediction"
      caption="Toy integral. The local clock u starts at 0. Blue is the weighted predictor, gold is the weighted Taylor approximation.">
      <label>Interval length {interval.toFixed(1)}{" "}
        <input type="range" min="0.2" max="3" step="0.1" value={interval} onChange={(event) => setInterval(Number(event.target.value))} />
      </label>
      <Segmented options={orders} value={order} onChange={setOrder} />
      <svg viewBox="0 0 600 155" width="100%" role="img"
        aria-label="Weighted prediction curves from the start to the chosen endpoint."
        style={{ background: "#101623", borderRadius: 12 }}>
        <line x1="25" x2="575" y1="128" y2="128" stroke="#71839e" />
        <polyline points={plot(prediction)} stroke={cyan} strokeWidth="3" fill="none" />
        <polyline points={plot(approximation)} stroke={gold} strokeWidth="2" strokeDasharray="6 3" fill="none" />
        <text x="25" y="147" fill="white" fontSize="13">u = 0</text>
        <text x="575" y="147" fill="white" fontSize="13" textAnchor="end">u = 3</text>
      </svg>
      <Text>Exact weighted area {reference.toFixed(4)}. Approximation {estimate.toFixed(4)}. Absolute error {Math.abs(reference - estimate).toFixed(4)}. This demo uses known Taylor coefficients. DPM-Solver estimates them from network calls.</Text>
    </Section>
  );
}

const quiz = [
  { question: "Which term does variation of constants propagate exactly?", options: ["The known linear evolution", "The network’s full trajectory", "The final FID"], answer: 0, explanation: "The linear contribution is the starting state scaled by αₜ/αₛ." },
  { question: "What is λ?", options: ["The noise scale σ", "The natural log of α/σ", "The number of solver intervals"], answer: 1, explanation: "SNR is (α/σ)², so half its log is log(α/σ)." },
  { question: "Which sampler equals DPM-Solver-1 on the same grid?", options: ["Heun", "Reverse SDE Euler", "Deterministic DDIM"], answer: 2, explanation: "Both freeze the starting noise prediction and apply the same exact scaling and weight." },
  { question: "What do the extra calls in orders 2 and 3 help estimate?", options: ["How the prediction changes along the trajectory", "New training weights", "The image class frequency"], answer: 0, explanation: "Interior evaluations approximate the derivatives in the Taylor expansion along λ." },
  { question: "What does the adaptive algorithm do when the two orders disagree beyond tolerance?", options: ["Adds training examples", "Rejects the step and retries with a smaller interval", "Takes a larger step"], answer: 1, explanation: "Comparing proposed endpoints supplies a local error estimate." },
  { question: "What did Table 4 report on ImageNet 64 × 64 at 20 evaluations?", options: ["Both methods scored 18.59", "DDIM 18.59 and DPM-Solver 30.67", "DDIM 30.67 and Type-1 DPM-Solver 18.59"], answer: 2, explanation: "These FIDs come from the discrete cosine-schedule benchmark. Lower is better on the same dataset." },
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

export default function DPMSolverInteractive() {
  return (
    <Page title="Explore DPM-Solver">
      <SolverPlayground />
      <SchedulePlayground />
      <IntegralPlayground />
      <Section heading="What the paper actually claimed"
        caption="FID measures the distance between generated and reference image feature distributions. Lower is better within each benchmark. NFE counts network evaluations.">
        <Table columns={["Discrete model (Table 4)", "Sampler", "FID at 10 NFE", "FID at 20 NFE"]} rows={[
          ["CIFAR-10 · linear schedule", "DDIM", "13.58", "6.94"],
          ["CIFAR-10 · linear schedule", "DPM-Solver Type-1, ε = 10⁻³", "6.37", "4.28"],
          ["ImageNet 64 × 64 · cosine schedule", "DDIM", "67.07", "30.67"],
          ["ImageNet 64 × 64 · cosine schedule", "DPM-Solver Type-1, ε = 10⁻³", "24.44", "18.59"],
        ]} />
        <Text>In the separate continuous-time CIFAR-10 benchmark (Table 3), DPM-Solver scored 4.70 at 10 NFE with a terminal time ε of 10⁻³, and 2.87 at 20 NFE with ε of 10⁻⁴. These are sampling results on pretrained models. The number of network evaluations can exceed the number of intervals because a higher-order interval uses several predictions.</Text>
        <p><a href="https://arxiv.org/pdf/2206.00927">Read Tables 3 and 4 in the paper</a></p>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <p><a href="/glossary#probability-flow-ode">Probability flow ODE</a> · <a href="/glossary#half-log-snr">Half log-SNR</a> · <a href="/glossary#variation-of-constants">Variation of constants</a> · <a href="/glossary#exponential-integrator">Exponential integrator</a> · <a href="/glossary#adaptive-step-size">Adaptive step size</a> · <a href="/glossary#nfe">NFE</a> · <a href="/glossary#fid">FID</a></p>
      </Section>
    </Page>
  );
}
