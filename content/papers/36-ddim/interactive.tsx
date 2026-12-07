"use client";

import { useState } from "react";
import { Button, Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "./TrajectoryScene";
import { fid, settings, steps } from "./results";
import { colors, encode, endpoint, sample, sphericalInterpolate, type Point } from "./toy";

const noise: Point = [-1.4, 1.15];
const stepOptions = ["3", "6", "12", "24"];
const format = (point: Point) => "(" + point.map((value) => value.toFixed(2)).join(", ") + ")";

function RandomnessPlayground() {
  const [eta, setEta] = useState(1);
  const [seed, setSeed] = useState(123);
  const deterministic = sample(noise, 24, 0, seed, colors.deterministic);
  const adjusted = sample(noise, 24, eta, seed, colors.stochastic);
  return (
    <Section heading="Change the amount of fresh noise" caption="Toy example with a two-dimensional Gaussian and its exact noise predictor. Left to right is sampling progress. Height and depth are the two sample coordinates.">
      <label>Fresh noise multiplier η = {eta.toFixed(2)}{" "}
        <input type="range" min="0" max="1" step="0.05" value={eta} onChange={(event) => setEta(Number(event.target.value))} />
      </label>
      <Button label="Resample fresh noise" onClick={() => setSeed((previous) => previous + 197)} />
      <TrajectoryScene paths={eta === 0 ? [deterministic] : [deterministic, adjusted]} description="Blue shows deterministic DDIM. Purple shows the adjustable sampler; at zero the two paths coincide." />
      <p aria-live="polite">Shared start {format(noise)} · Blue DDIM endpoint {format(endpoint(deterministic))} · Adjustable endpoint {format(endpoint(adjusted))}</p>
      <Text>At η = 1 the adjacent-step update uses the DDPM posterior variance. At η = 0 both paths coincide, and resampling the fresh noise leaves the endpoint fixed. The starting noise can still be drawn randomly when generating new samples.</Text>
    </Section>
  );
}

function SubsequencePlayground() {
  const [count, setCount] = useState("6");
  const dense = sample(noise, 24, 0, 0, colors.deterministic);
  const sparse = sample(noise, Number(count), 0, 0, colors.highlight);
  const visits = Array.from({ length: Number(count) }, (_, index) => 24 - index * 24 / Number(count));
  return (
    <Section heading="Skip noise levels" caption="Toy example with a 24-level training schedule. Blue uses every level. Gold marks the selected route when levels are skipped.">
      <Text>Denoiser calls</Text>
      <Segmented options={stepOptions} value={count} onChange={setCount} />
      <TrajectoryScene paths={count === "24" ? [dense] : [dense, sparse]} description="The full schedule and a subsampled schedule start at the same noise code. Dots show their states at visited levels." />
      <p aria-live="polite">Visit {visits.join(" → ")} → 0 (clean output). Full endpoint {format(endpoint(dense))} · Selected endpoint {format(endpoint(sparse))}</p>
      <Text>For a jump from t to s, take the noise prediction ε̂ at t. Estimate x̂₀ = (xₜ − √(1 − αₜ) ε̂) / √αₜ. Then use xₛ = √αₛ x̂₀ + √(1 − αₛ − σ²) ε̂ + σz, with fresh standard Gaussian z and σ = η √((1 − αₛ)/(1 − αₜ)) √(1 − αₜ/αₛ). Here α is the paper’s cumulative signal coefficient, written ᾱ in the DDPM entry.</Text>
    </Section>
  );
}

function LatentPlayground() {
  const [mode, setMode] = useState("Interpolate");
  const [fraction, setFraction] = useState(0.5);
  const [count, setCount] = useState("6");
  const other: Point = [1.4, 1.15];
  const clean: Point = [1.8, -1.35];
  const encoded = encode(clean, Number(count));
  const decoded = sample(endpoint(encoded), Number(count), 0, 0, colors.deterministic);
  const code = sphericalInterpolate(noise, other, fraction);
  const blend = sample(code, 24, 0, 0, colors.highlight);
  const interpolating = mode === "Interpolate";
  const paths = interpolating
    ? [sample(noise, 24, 0, 0, colors.deterministic), sample(other, 24, 0, 0, colors.stochastic), blend]
    : [encoded, decoded];
  const result = endpoint(decoded);
  const error = Math.hypot(result[0] - clean[0], result[1] - clean[1]);

  return (
    <Section heading="Interpolate and encode" caption="Toy coordinates with the same Gaussian denoiser. Noise codes sit on the left and clean points on the right.">
      <Segmented options={["Interpolate", "Encode and decode"]} value={mode} onChange={setMode} />
      {interpolating ? (
        <label>Interpolate between codes · {Math.round(fraction * 100)}% toward purple{" "}
          <input type="range" min="0" max="1" step="0.01" value={fraction} onChange={(event) => setFraction(Number(event.target.value))} />
        </label>
      ) : (
        <>
          <Text>Steps in each direction</Text>
          <Segmented options={stepOptions} value={count} onChange={setCount} />
        </>
      )}
      <TrajectoryScene paths={paths} description={interpolating ? "Gold decodes the interpolated noise code between the blue and purple endpoints." : "Gold encodes right to left. Blue decodes left to right."} />
      <p aria-live="polite">{interpolating
        ? `Gold code ${format(code)} · Decoded point ${format(endpoint(blend))}`
        : `Clean point ${format(clean)} · Encoded point ${format(endpoint(encoded))} · Reconstructed point ${format(result)} · Round-trip distance ${error.toFixed(3)}`}</p>
      <Text>{interpolating
        ? "Spherical interpolation walks along an arc in noise space. Decode every intermediate code with the same deterministic schedule. The paper does this with images in Figure 6."
        : "Take Euler steps toward noise with the rescaled ODE in Equation 14, then run DDIM back toward the data. A finite-step round trip can leave reconstruction error."}</Text>
    </Section>
  );
}

function Benchmarks() {
  const [dataset, setDataset] = useState<keyof typeof fid>("CIFAR-10");
  return (
    <Section heading="What the paper actually claimed">
      <Text>Table 1 reports FID (lower is better) for the same trained denoiser within each dataset. The columns count sampling steps out of the original 1,000 training timesteps. The σ̂ row is the separately reported larger-variance DDPM variant.</Text>
      <Segmented options={["CIFAR-10", "CelebA"]} value={dataset} onChange={(value) => setDataset(value === "CelebA" ? "CelebA" : "CIFAR-10")} />
      <Text>{dataset === "CIFAR-10" ? "CIFAR-10 · 32 × 32" : "CelebA · 64 × 64"}</Text>
      <Table columns={["Sampler", ...steps]} rows={fid[dataset].map((row, i) => [settings[i], ...row])} />
      <Text>At 20 steps on CelebA, DDIM gets 13.73, close to the η = 1 sampler’s 13.93 at 100 steps. At 1,000 steps the larger-variance σ̂ variant reaches 3.17 on CIFAR-10 and 3.26 on CelebA, the best FIDs shown for those budgets.</Text>
      <Text>Section 5.1 reports comparable-quality samples in 20–100 steps and a 10×–50× wall-clock speedup over the original 1,000-step DDPM. Figure 4 measures time to generate 50,000 images on one Nvidia 2080 Ti and finds time scales roughly linearly with step count.</Text>
      <Text>In Figure 5, samples from the same noise often retain broad features at 20 and 1,000 steps, with differences in detail. Figure 6 shows meaningful image changes along interpolated noise codes at 50 steps. Table 2 reports CIFAR-10 per-dimension reconstruction MSE on the [0, 1] scale of 0.014 at 10 steps and 0.0009 at 100 steps, using the specified count in each direction.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What does DDIM reuse from DDPM?", options: ["The trained noise predictor", "Every reverse transition", "The sampled images"], answer: 0, explanation: "The shared training objective lets the same network estimate noise on a different sampling route." },
  { question: "What happens at η = 0?", options: ["The initial noise becomes zero", "Fresh noise disappears from each update", "The denoiser skips every call"], answer: 1, explanation: "The starting noise can still be random, but each update is fixed given the current state and schedule." },
  { question: "How does the shorter schedule save work?", options: ["It shrinks the denoiser", "It batches dependent steps together", "It evaluates only selected timesteps"], answer: 2, explanation: "Each jump uses the coefficients of the current level and the next retained level." },
  { question: "What did the paper observe at 20 and 1,000 DDIM steps from the same noise?", options: ["Often similar broad image features", "Always identical pixels", "Always different scene layouts"], answer: 0, explanation: "Figure 5 shows qualitative consistency across schedules while details can vary." },
  { question: "What does following the ODE toward higher noise approximate?", options: ["Training a new denoiser", "Encoding an image into a latent code", "Adding independent noise at every step"], answer: 1, explanation: "The reverse integration maps data toward a code that can be decoded approximately with finite steps." },
  { question: "Which setting achieved the lowest CIFAR-10 FID at 1,000 steps in Table 1?", options: ["η = 0", "η = 1", "The larger-variance σ̂ variant"], answer: 2, explanation: "The σ̂ sampler scored 3.17 at 1,000 steps, while η = 0 scored 4.04." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="36-ddim" picks={picks} answers={answers} />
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

export default function DdimInteractive() {
  return (
    <Page title="Explore DDIM">
      <RandomnessPlayground />
      <SubsequencePlayground />
      <LatentPlayground />
      <Benchmarks />
      <Quiz />
      <Section heading="Glossary">
        <dl>
          <dt><strong>Marginal corruption distribution</strong></dt><dd>The distribution of a noisy image at one timestep, given the clean image.</dd>
          <dt><strong>η (eta)</strong></dt><dd>The multiplier on the standard deviation of fresh Gaussian noise in each sampling jump.</dd>
          <dt><strong>Sampling subsequence</strong></dt><dd>The selected training timesteps visited in reverse order, ending at the clean state.</dd>
          <dt><strong>Latent code</strong></dt><dd>The initial high-noise state that the deterministic sampler maps to an image.</dd>
          <dt><strong>Ordinary differential equation (ODE)</strong></dt><dd>A rule for the instantaneous change of the state that DDIM approximates in rescaled coordinates.</dd>
          <dt><strong>Fréchet Inception Distance (FID)</strong></dt><dd>A distance between feature statistics from generated and reference images. Lower is better under the same evaluation protocol.</dd>
        </dl>
      </Section>
    </Page>
  );
}
