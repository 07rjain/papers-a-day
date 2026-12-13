"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";

const slug = "42-edm";
const cyan = "#66d9fd";
const pink = "#ff96c5";
const gold = "#ffd278";

function noiseGrid(count: number, rho: number, high: number, low: number) {
  const start = high ** (1 / rho);
  const end = low ** (1 / rho);
  return [...Array.from({ length: count }, (_, i) =>
    (start + (end - start) * i / (count - 1)) ** rho), 0];
}

function NoiseSpacing() {
  const [rho, setRho] = useState(7);
  const grid = noiseGrid(18, rho, 80, 0.002);
  const x = (sigma: number) => 24 + 550 * (1 - sigma / 80);
  return (
    <Section heading="Move the sampling steps" caption="Example grid using the paper’s σ endpoints. Each row uses 18 intervals including the final step to zero.">
      <label>ρ = {rho}{" "}
        <input type="range" min="1" max="12" value={rho} onChange={(event) => setRho(Number(event.target.value))} />
      </label>
      <svg viewBox="0 0 600 126" width="100%" role="img" aria-label="Two linear noise axes compare uniform and adjustable spacing."
        style={{ background: "#101623", borderRadius: 12 }}>
        {[noiseGrid(18, 1, 80, 0.002), grid].map((levels, row) => (
          <g key={row} transform={`translate(0 ${row * 49})`} fill={row ? cyan : gold}>
            <text x="24" y="21" fontSize="13">{row ? `ρ = ${rho}` : "Uniform in σ"}</text>
            <line x1="24" x2="574" y1="38" y2="38" stroke="#71839e" />
            {levels.map((level) => <circle key={level} cx={x(level)} cy="38" r="3" />)}
          </g>
        ))}
        <text x="24" y="113" fill="white" fontSize="13">σ = 80</text>
        <text x="574" y="113" fill="white" fontSize="13" textAnchor="end">σ = 0</text>
      </svg>
      <Text>The first gap is { (grid[0] - grid[1]).toFixed(3) }. The last gap between positive levels is { (grid[16] - grid[17]).toFixed(3) }. Increasing ρ crowds the dots toward zero without increasing the number of steps.</Text>
    </Section>
  );
}

type Vec = [number, number];
type Solver = "Euler" | "Heun";

// Exact probability flow for a centered Gaussian with independent coordinates.
function slope([x, y]: Vec, t: number): Vec {
  return [x * t / (0.25 + t * t), y * t / (1 + t * t)];
}

function trajectory(times: number[], solver: Solver) {
  let state: Vec = [2, 1.8];
  const plot = (t: number, [x, y]: Vec): [number, number, number] => [3 - 2 * t, x - 1, y - 1];
  return times.map((t, i) => {
    const next = times[i + 1];
    const point = plot(t, state);
    if (next === undefined) return point;
    const h = next - t;
    const [dx, dy] = slope(state, t);
    const prediction: Vec = [state[0] + h * dx, state[1] + h * dy];
    if (solver === "Heun" && next > 0) {
      const [ex, ey] = slope(prediction, next);
      state = [state[0] + h * (dx + ex) / 2, state[1] + h * (dy + ey) / 2];
    } else {
      state = prediction;
    }
    return point;
  });
}

function SolverPlayground() {
  const [steps, setSteps] = useState(4);
  const times = noiseGrid(steps, 2, 3, 0.05);
  const euler = trajectory(times, "Euler");
  const heun = trajectory(times, "Heun");
  const exact = (t: number): [number, number, number] =>
    [3 - 2 * t, 2 * Math.sqrt((0.25 + t * t) / 9.25) - 1, 1.8 * Math.sqrt((1 + t * t) / 10) - 1];
  const error = (path: typeof euler) => Math.hypot(path[steps][1] - exact(0)[1], path[steps][2] - exact(0)[2]).toFixed(4);
  return (
    <Section heading="Trace Euler and Heun through the same noise levels" caption="Toy 3D Gaussian flow. Left to right is high noise to clean. The other axes are sample coordinates.">
      <label>Intervals {steps}{" "}
        <input type="range" min="2" max="12" value={steps} onChange={(event) => setSteps(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={[
        { color: cyan, points: Array.from({ length: 61 }, (_, i) => exact(3 - i / 20)) },
        { color: pink, points: euler },
        { color: gold, points: heun },
      ]} description={`Blue exact curve, pink Euler, gold Heun. Endpoint errors are ${error(euler)} for Euler and ${error(heun)} for Heun.`} />
      <Text>Blue is the exact curve. Pink Euler has endpoint error {error(euler)} in {steps} calls. Gold Heun has error {error(heun)} in {2 * steps - 1} calls. The final interval to zero costs one call for either solver.</Text>
    </Section>
  );
}

const coefficients = [
  { name: "Skip", color: cyan, value: (sigma: number, data: number) => data ** 2 / (sigma ** 2 + data ** 2) },
  { name: "Output", color: gold, value: (sigma: number, data: number) => sigma * data / Math.hypot(sigma, data) },
  { name: "Input", color: pink, value: (sigma: number, data: number) => 1 / Math.hypot(sigma, data) },
  { name: "Noise encoding", color: "#b4a1ff", value: (sigma: number) => Math.log(sigma) / 4 },
];

function Preconditioning() {
  const [data, setData] = useState(0.5);
  const [logSigma, setLogSigma] = useState(-0.3);
  const sigma = 10 ** logSigma;
  const paths = coefficients.flatMap(({ color, value }, lane) => {
    const z = (lane - 1.5) * 0.55;
    const point = (log: number): [number, number, number] => [2 * log, value(10 ** log, data) - 0.8, z];
    return [
      { color, points: Array.from({ length: 49 }, (_, i) => point(-1.5 + i / 16)) },
      { color: "#ffffff", points: [point(logSigma)] },
    ];
  });
  return (
    <Section heading="Look inside the denoiser" caption="Example 3D plot of the EDM equations. The axes show log₁₀ σ (left to right), coefficient magnitude with sign (vertical), and one depth lane per coefficient.">
      <label>Data standard deviation {data.toFixed(2)}{" "}
        <input type="range" min="0.35" max="1" step="0.05" value={data} onChange={(event) => setData(Number(event.target.value))} />
      </label>
      <label>Noise level σ = {sigma.toFixed(3)}{" "}
        <input type="range" min="-1.5" max="1.5" step="0.05" value={logSigma} onChange={(event) => setLogSigma(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={paths} description="Four colored coefficient curves in separate depth lanes. White dots mark the selected noise level." />
      <ul>
        {coefficients.map(({ color, name, value }) =>
          <li key={name}><span aria-hidden="true" style={{ color }}>● </span>{name} {value(sigma, data).toFixed(3)}</li>)}
      </ul>
      <Text>At low noise the skip coefficient tends toward one and the network output coefficient shrinks. Try moving σ around σ_data, where the skip coefficient is one half. The paper uses σ_data = 0.5.</Text>
    </Section>
  );
}

const quiz = [
  { question: "Which schedule and scaling simplify EDM’s sampling equation?", options: ["σ(t) = t and s(t) = 1", "σ(t) = 1 and s(t) = t", "σ(t) = t² and s(t) = t"], answer: 0, explanation: "Time itself is the noise level, and the signal is left unscaled." },
  { question: "What does Heun do at a positive-noise endpoint?", options: ["Injects fresh noise", "Averages the starting slope and the slope at an Euler prediction", "Keeps only the predicted slope"], answer: 1, explanation: "Averaging both slopes accounts for how the direction changes across the interval. The step to zero falls back to Euler." },
  { question: "What does ρ = 7 control?", options: ["The training loss weight", "The number of image classes", "The spacing of positive sampling noise levels"], answer: 2, explanation: "Larger ρ values give finer spacing near low noise. Training uses a separate lognormal draw." },
  { question: "Which loss weight cancels the effect of output scaling?", options: ["1/c_out²", "c_skip", "c_noise²"], answer: 0, explanation: "Expressing the error in network output units introduces a c_out² factor, and its reciprocal cancels it." },
  { question: "What were the CIFAR-10 FIDs at 35 network evaluations?", options: ["1.97 conditional and 1.79 unconditional", "1.79 conditional and 1.97 unconditional", "1.36 conditional and 1.79 unconditional"], answer: 1, explanation: "Table 2 reports 1.79 with class labels and 1.97 without labels using deterministic sampling." },
  { question: "What achieved FID 1.36 on ImageNet-64?", options: ["An unchanged pretrained sampler", "Unconditional deterministic generation", "Training a class-conditional model from scratch and using stochastic sampling"], answer: 2, explanation: "Section 5 and Figure 5c report this setting. That figure used 511 network evaluations." },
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

export default function EDMInteractive() {
  return (
    <Page title="Explore EDM">
      <NoiseSpacing />
      <SolverPlayground />
      <Preconditioning />
      <Section heading="What the paper actually claimed" caption="FID compares generated and real image distributions. Lower is better under the same evaluation protocol.">
        <Table columns={["Dataset", "Setting", "FID", "Network evaluations"]} rows={[
          ["CIFAR-10", "Class-conditional, deterministic", "1.79", "35"],
          ["CIFAR-10", "Unconditional, deterministic", "1.97", "35"],
          ["ImageNet-64", "Class-conditional, stochastic", "1.36", "511"],
        ]} />
        <Text>Table 2’s CIFAR-10 results use the improved training recipe with augmentation. Figure 5c’s ImageNet-64 result uses an ADM architecture trained from scratch with EDM’s training recipe and stochastic sampling. The authors also report that swapping in their sampler for a pretrained ImageNet-64 model improved FID from 2.07 to 1.55, with the original weights held fixed.</Text>
        <p><a href="https://arxiv.org/pdf/2206.00364">Read Table 2, Figure 5c, and Section 6 in the paper</a></p>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <p><a href="/glossary#probability-flow-ode">Probability flow ODE</a> · <a href="/glossary#heun-method">Heun’s method</a> · <a href="/glossary#edm-noise-grid">EDM noise grid</a> · <a href="/glossary#edm-preconditioning">Preconditioning</a> · <a href="/glossary#lognormal-noise">Lognormal noise levels</a> · <a href="/glossary#nfe">NFE</a> · <a href="/glossary#fid">FID</a></p>
      </Section>
    </Page>
  );
}
