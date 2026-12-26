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

function PathPlayground() {
  const [steps, setSteps] = useState(4);
  const [route, setRoute] = useState("Curved");
  const bend = route === "Curved" ? 6 : 0;
  const exact = (s: number): Point => [-3 + 6 * s, bend * s * (1 - s), 1 - 2 * s];
  const path = Array.from({ length: steps + 1 }, (_, index): Point => {
    const s = index / steps;
    const [x, y, z] = exact(s);
    // Closed form of the Euler sum for dy/ds = bend * (1 - 2s).
    return [x, y + bend * s / steps, z];
  });
  return (
    <Section heading="Steer from noise to image" caption="Toy 3D solver. Teal shows the exact route, orange connects the Euler updates. Noise is on the left.">
      <Segmented options={["Curved", "Straight"]} value={route} onChange={setRoute} />
      <p><label>Euler steps · {steps}{" "}
        <input type="range" min={1} max={16} value={steps}
          onChange={(event) => setSteps(Number(event.target.value))} />
      </label></p>
      <TrajectoryScene paths={[
        { points: Array.from({ length: 65 }, (_, index) => exact(index / 64)), color: teal },
        { points: path, color: orange },
      ]} description={`The ${route.toLowerCase()} route and its ${steps}-step approximation run left to right.`} />
      <p aria-live="polite">Endpoint error · {(bend / steps).toFixed(2)} toy units.</p>
      <Text>Each Euler step uses the current velocity for the whole interval. Try one step on each route. The straight toy route has constant velocity, so one step is exact. The curved route changes direction and benefits from smaller steps.</Text>
    </Section>
  );
}

function SamplingPlayground() {
  const [spread, setSpread] = useState(1);
  const density = Array.from({ length: 99 }, (_, index): Point => {
    const t = (index + 1) / 100;
    const logit = Math.log(t / (1 - t));
    const height = Math.exp(-0.5 * (logit / spread) ** 2) / (spread * Math.sqrt(2 * Math.PI) * t * (1 - t));
    return [-3 + 6 * t, height * 0.9 - 1.3, 0];
  });
  return (
    <Section heading="Choose where the model practices" caption="Example probability densities. Orange shows the logit-normal formula, teal shows uniform sampling. Left is clean and right is noise.">
      <p><label>Bell-curve spread · {spread.toFixed(1)}{" "}
        <input type="range" min={0.5} max={1.5} step={0.1} value={spread}
          onChange={(event) => setSpread(Number(event.target.value))} />
      </label></p>
      <TrajectoryScene paths={[
        { points: [[-3, -0.4, 0], [3, -0.4, 0]], color: teal },
        { points: [[-3, -1.3, 0], ...density, [3, -1.3, 0]], color: orange },
      ]} description="Density curves. At spread one, the orange curve peaks in the middle while the teal baseline stays flat." />
      <Text>The paper’s selected setting uses mean zero and spread one. Draw u from that bell curve and set t = 1 / (1 + exp(−u)). Try narrowing the spread to put more practice near the halfway mix. These curves show training probabilities. A generation schedule chooses the times when the solver updates an image.</Text>
    </Section>
  );
}

const textTokens = ["robot", "sign", "HELLO"];
const imageTokens = ["Left patch", "Center patch", "Right patch"];
const textPoints: Point[] = [[-2.6, 1, -0.7], [0, 1, -0.7], [2.6, 1, -0.7]];
const imagePoints: Point[] = [[-2.6, -1, 0.7], [0, -1, 0.7], [2.6, -1, 0.7]];

function AttentionPlayground() {
  const [query, setQuery] = useState(textTokens[2]);
  const textIndex = textTokens.indexOf(query);
  const source = textIndex >= 0 ? textPoints[textIndex] : imagePoints[imageTokens.indexOf(query)];
  return (
    <Section heading="Trace one query through joint attention" caption="Toy token layout. Purple marks text, teal marks image patches and orange shows which tokens the selected query can read. Links show access, with no measured attention weights.">
      <Segmented options={[...textTokens, ...imageTokens]} value={query} onChange={setQuery} />
      <TrajectoryScene paths={[
        ...textPoints.map((point) => ({ points: [point], color: purple })),
        ...imagePoints.map((point) => ({ points: [point], color: teal })),
        ...[...textPoints, ...imagePoints].filter((point) => point !== source)
          .map((point) => ({ points: [source, point], color: orange })),
      ]} description={`${query} connects to the other tokens in both rows.`} />
      <p aria-live="polite">{query} can read all six tokens, including itself.</p>
      <Text>Each stream uses its own weights to make queries, keys and values. The block joins those representations for one attention operation, then returns each output to its own stream. Select a word and then a patch to see the connection work in both directions.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What shape does a single noise–image training pair define?", options: ["A straight line", "A circle", "A path learned by the decoder"], answer: 0, explanation: "Linear interpolation between two fixed endpoints gives a straight training line." },
  { question: "Which mixes did the selected training sampler emphasize?", options: ["Only clean images", "Intermediate image–noise mixtures", "Only pure noise"], answer: 1, explanation: "The selected logit-normal distribution gives more density to intermediate timesteps." },
  { question: "How do image and text tokens exchange information?", options: ["They share all their weights", "They meet only at decoding", "They use separate weights and one joint attention operation"], answer: 2, explanation: "The streams prepare their own queries, keys and values, then attention reads across both streams." },
  { question: "What suffered most in the paper’s comparison without T5?", options: ["Typography", "Aesthetics", "The decoder’s pixel dimensions"], answer: 0, explanation: "Without T5 the model won 38% on typography, 46% on prompt adherence and 50% on aesthetics against the full model." },
  { question: "What happens to t = 0.5 under the factor-three resolution shift?", options: ["It goes to 0.25", "It goes to 0.75", "It stays at 0.5"], answer: 1, explanation: "The mapping 3t / (1 + 2t) gives 0.75. In the paper’s convention, higher t means more noise." },
  { question: "Which model scored 0.74 overall on GenEval in Table 5?", options: ["SDXL", "DALL·E 3", "The 8B SD3 model at 1024 × 1024 with DPO"], answer: 2, explanation: "Table 5 reports 0.55 for SDXL, 0.67 for DALL·E 3 and 0.74 for that SD3 configuration." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="55-sd3" picks={picks} answers={answers} />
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
  ["rectified-flow", "autoencoder", "latent", "mm-dit", "joint-attention", "logit-normal-sampling",
    "sigmoid", "validation-loss", "euler-step", "mixed-precision",
    "resolution-shift", "sd3-qk-norm", "t5-xxl", "geneval"].includes(id));

export default function Sd3Interactive() {
  return (
    <Page title="Explore SD3">
      <PathPlayground />
      <SamplingPlayground />
      <AttentionPlayground />
      <Section heading="What the paper actually claimed" caption="Reported experiments from Tables 1, 3, 5 and 6, Figures 5–9 and Appendix C.">
        <Table columns={["Experiment", "Reported details"]} rows={[
          ["Training formulations · Table 1", "Logit-normal rectified flow (mean 0, spread 1) ranked 1.54 on average across 24 settings, versus 5.67 for uniform rectified flow and 2.88 for linear-schedule epsilon prediction. The rankings combine CLIP and FID on ImageNet and CC12M. Lower rank is better."],
          ["Latent channels · Table 3", "With the same 8× spatial downsampling, increasing from 4 to 16 latent channels improved reconstruction SSIM from 0.75 to 0.86 and PSNR from 25.12 to 28.62."],
          ["High-resolution training · Figures 5–6", "RMS normalization of queries and keys in both streams kept attention scores stable in the authors’ mixed-precision runs. For 1024 × 1024, raters preferred shifts above 1.5 in the tested schedules. The authors chose 3.0 for training and sampling."],
          ["Model scaling · Figure 8 and Table 6", "The image scaling study extended to 8B generator parameters. Lower validation loss tracked better GenEval scores and human preferences over the tested runs. With 5 versus 50 sampling steps, the depth-38 model lost 2.71% of its CLIP score, versus 4.30% for depth 15."],
          ["Composition · Table 5", "Overall GenEval scores were 0.55 for SDXL, 0.67 for DALL·E 3, 0.68 for SD3 depth 38 at 512 × 512, 0.71 for that size with DPO, and 0.74 at 1024 × 1024 with DPO. DALL·E 3 scored higher on the position subtest (0.43 vs 0.33 for the 0.74 model)."],
          ["Human comparison · Figure 7 and Section 5.3.3", "On PartiPrompts, the 8B model won roughly 72% for aesthetics, 75% for prompt following and 93% for typography against SDXL (read from the figure). Against the full SD3 model, the version without T5 won 50%, 46% and 38% in those same categories."],
          ["Preference tuning · Appendix C", "The authors used Direct Preference Optimization (DPO) with rank-128 LoRA updates on the 2B and 8B base models. In a separate study on 128 PartiPrompts captions, raters preferred the tuned models for prompt following and general quality."],
        ]} />
        <p><a href="https://arxiv.org/pdf/2403.03206">Read the paper</a></p>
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
