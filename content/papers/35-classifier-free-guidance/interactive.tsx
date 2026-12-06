"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { Scene } from "@/components/study/BlockScene";
import { QuizSync } from "@/components/study/progress";
import { conditional, guidedPrediction, unconditional, VectorScene } from "./VectorScene";
import { sweeps } from "./results";

function DirectionPlayground() {
  const [weight, setWeight] = useState(0.5);
  const format = (values: readonly number[]) => "(" + values.map((value) => value.toFixed(2)).join(", ") + ")";
  return (
    <Section heading="Extrapolate the noise prediction" caption="Toy noise-prediction vectors at the same noisy input and timestep. Scores point in the opposite direction and are scaled by the inverse noise standard deviation.">
      <label>Guidance weight w = {weight.toFixed(1)}{" "}
        <input type="range" min="0" max="4" step="0.1" value={weight} onChange={(event) => setWeight(Number(event.target.value))} />
      </label>
      <VectorScene weight={weight} />
      <Text>Blue unconditional {format(unconditional)} · Purple conditional {format(conditional)} · Gold guided {format(guidedPrediction(weight))}</Text>
      <Text>Equation 6 · ε̃ = (1 + w)ε(z, c) − wε(z, ∅). At w = 0 the gold result coincides with purple. Raising w moves the endpoint past purple along the line from blue to purple. These arrows predict noise, which the sampler uses to compute its update.</Text>
    </Section>
  );
}

const variants = ["Front view", "Side view", "Snow", "Indoors", "Running"];

function VarietyPlayground() {
  const [strength, setStrength] = useState("Mild");
  const counts = strength === "Mild" ? [25, 20, 20, 18, 17] : [58, 25, 10, 5, 2];
  const distribution = variants.map((variant, i) => variant + " " + counts[i] + "%").join(" · ");
  return (
    <Section heading="Compare variety at two guidance levels" caption="Toy sample counts for a fixed class, invented for illustration. Bars show five mutually exclusive bins for this example.">
      <Segmented options={["Mild", "Strong"]} value={strength} onChange={setStrength} />
      <Scene blocks={counts.map((count, i) => ({ x: (i - 2) * 1.03, height: count / 27, color: i === 0 ? "#ffd178" : "#c4a0ff" }))}
        description={distribution} />
      <Text>Left to right, the bars follow the order above. In this example, strong guidance concentrates samples in the front-view bin. The paper’s image grids show less variety with stronger guidance, and Figure 3 shows saturated colours at w = 3.</Text>
    </Section>
  );
}

const settings = { 64: ["0.1", "0.2", "0.5"], 128: ["128", "256", "1024"] };

function BenchmarkPlayground() {
  const [resolution, setResolution] = useState<64 | 128>(64);
  const [setting, setSetting] = useState(0);
  const [index, setIndex] = useState(1);
  const sweep = sweeps[resolution];
  const current = sweep[index];
  return (
    <Section heading="Explore the reported ImageNet sweeps" caption="Tables 1 and 2, measured on 50,000 samples per weight. Lower FID and higher Inception Score (IS) are preferred under their respective metrics.">
      <Segmented options={["64 × 64", "128 × 128"]} value={resolution + " × " + resolution}
        onChange={(value) => { setResolution(value === "64 × 64" ? 64 : 128); setSetting(0); }} />
      <Text>{resolution === 64 ? "Unconditional training probability p_uncond" : "Sampling steps T"}</Text>
      <Segmented options={settings[resolution]} value={settings[resolution][setting]}
        onChange={(value) => setSetting(settings[resolution].indexOf(value))} />
      <label>Guidance weight w = {current.w.toFixed(1)}{" "}
        <input type="range" min="0" max={sweep.length - 1} step="1" value={index} aria-valuetext={current.w.toFixed(1)}
          onChange={(event) => setIndex(Number(event.target.value))} />
      </label>
      <p aria-live="polite">FID {current.fid[setting].toFixed(2)} · IS {current.inception[setting].toFixed(2)}</p>
      <details>
        <summary>Show all reported weights for this setting</summary>
        <Table columns={["w", "FID ↓", "IS ↑"]} rows={sweep.map((row) => [
          row.w.toFixed(1), row.fid[setting].toFixed(2), row.inception[setting].toFixed(2),
        ])} />
      </details>
    </Section>
  );
}

const quiz = [
  { question: "How is the unconditional branch trained?", options: ["Drop the label on some examples", "Remove the noisy image", "Fit a second classifier"], answer: 0, explanation: "The null token replaces the label while the image and noise target stay the same." },
  { question: "When measuring the difference, which inputs stay fixed?", options: ["The label only", "The noisy image and timestep", "The weights only"], answer: 1, explanation: "The two evaluations share the network, noisy image and timestep. Only the conditioning changes." },
  { question: "What does w = 0 give in the paper’s notation?", options: ["An unconditional prediction", "An average", "The ordinary conditional prediction"], answer: 2, explanation: "The unconditional term is multiplied by zero and the conditional term has coefficient one." },
  { question: "What happens to the guided endpoint for w > 0?", options: ["It extends past the conditional endpoint", "It moves toward the unconditional endpoint", "It always stays at the midpoint"], answer: 0, explanation: "The guidance term adds a positive multiple of conditional minus unconditional." },
  { question: "Which label dropout rates broadly tied on the 64 × 64 trade-off?", options: ["20% and 50%", "10% and 20%", "10% and 50%"], answer: 1, explanation: "The authors report similar frontiers for 10% and 20%, with a worse frontier at 50%." },
  { question: "At 128 × 128 and 256 steps, what happened from w = 0.3 to w = 4?", options: ["FID fell and IS fell", "FID fell and IS rose", "FID rose and IS rose"], answer: 2, explanation: "FID worsened from 2.43 to 21.53 while IS rose from 158.47 to 421.03." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="35-classifier-free-guidance" picks={picks} answers={answers} />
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

export default function GuidanceInteractive() {
  return (
    <Page title="Explore classifier-free guidance">
      <DirectionPlayground />
      <VarietyPlayground />
      <BenchmarkPlayground />
      <Section heading="What the paper actually claimed">
        <Text>The authors reproduced the fidelity–diversity trade-off of classifier guidance using one denoiser and no auxiliary classifier. With exact scores, the conditional–unconditional score difference would be the gradient of the log class posterior. Learned scores from unconstrained networks need not have that property.</Text>
        <Text>At 64 × 64 with 10% label dropout, w = 0 gave FID 1.80 and IS 53.71. Mild guidance at w = 0.1 improved both to 1.55 and 66.11. At w = 4, FID worsened to 26.22 and IS rose to 260.20. Across the 64 × 64 frontier, 10% and 20% dropout gave similar trade-offs and 50% performed worse.</Text>
        <Text>At 128 × 128 with 256 sampling steps, FID was 7.27 at w = 0, reached 2.43 at w = 0.3, and rose to 21.53 at w = 4. IS moved from 82.45 to 158.47 to 421.03. Each guided step used two denoiser evaluations. At 128 steps, the authors’ compute-motivated comparison to classifier-guided ADM, their best FID was 3.02 versus ADM-G’s 2.97.</Text>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <dl>
          <dt><strong>Condition and null token</strong></dt><dd>A label or other input specifying what to generate, and the placeholder used when that input is absent.</dd>
          <dt><strong>Score</strong></dt><dd>The gradient of log density at a noisy input. At a fixed noise level, the predicted noise estimates the negative score multiplied by the noise standard deviation.</dd>
          <dt><strong>p_uncond</strong></dt><dd>The probability of dropping the condition during training.</dd>
          <dt><strong>Guidance weight w</strong></dt><dd>The multiplier on conditional minus unconditional in the paper. Libraries using ε_uncond + s(ε_cond − ε_uncond) use s = 1 + w.</dd>
          <dt><strong>Fréchet Inception Distance (FID)</strong></dt><dd>A distance between feature statistics of real and generated image sets. It can reflect both fidelity and coverage.</dd>
          <dt><strong>Inception Score (IS)</strong></dt><dd>A statistic that rewards confident predicted labels for individual images and a spread of predicted classes across the set. It can rise even as variety within a class falls.</dd>
        </dl>
      </Section>
    </Page>
  );
}
