"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { colors, modes, pathsFor, predictorCorrector, score, type Mode } from "./toy";

const slug = "41-score-sde";

function DiffusionPlayground() {
  const [mode, setMode] = useState<Mode>("Forward SDE");
  const [draw, setDraw] = useState(41);
  const [step, setStep] = useState(80);
  const paths = pathsFor(mode, draw).map(({ color, points }) => ({ color, points: points.slice(0, step + 1) }));

  return (
    <Section heading="Follow data into noise and back" caption="Toy 3D scene. The horizontal axis is time, with data at the left and noise at the right. The other axes are sample coordinates.">
      <Segmented options={[...modes]} value={mode} onChange={(choice) => setMode(choice as Mode)} />
      <label>Steps shown {step} of 80{" "}
        <input type="range" min="0" max="80" value={step} onChange={(event) => setStep(Number(event.target.value))} />
      </label>
      <button type="button" onClick={() => setDraw((previous) => previous + 1)}>Draw another batch</button>
      <TrajectoryScene paths={paths} description={`${mode} paths through a toy Gaussian distribution, showing ${step} of 80 steps.`} />
      <Text>Forward paths spread the cloud. The reverse SDE and ODE start from the same batch of noisy points. Switch between them to compare jagged reverse paths with smooth ODE curves. In the ideal equations, both produce the same distribution at each time. This toy uses Euler–Maruyama for the SDEs and the exact Gaussian ODE solution.</Text>
    </Section>
  );
}

const grid = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];

function ScorePlayground() {
  const [time, setTime] = useState(0.35);
  return (
    <Section heading="Read the score field" caption="Toy 2D Gaussian. Each arrow shows the gradient of log density at a single position.">
      <label>Noise time {time.toFixed(2)}{" "}
        <input type="range" min="0" max="1" step="0.05" value={time} onChange={(event) => setTime(Number(event.target.value))} />
      </label>
      <svg viewBox="-2.4 -2.4 4.8 4.8" width="100%" height="290" role="img"
        aria-label="Score arrows point inward. As noise time rises, the arrows get shorter as the density flattens."
        style={{ background: "#101623", borderRadius: 12 }}>
        <defs>
          <marker id="score-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={colors.reverse} />
          </marker>
        </defs>
        {grid.flatMap((x) => grid.map((y) => {
          const [sx, sy] = score([x, y], time);
          const scale = 0.24 / (1 + Math.hypot(sx, sy) / 5);
          return x === 0 && y === 0 ? <circle key="center" r="0.025" fill={colors.reverse} /> :
            <line key={`${x},${y}`} x1={x} y1={-y} x2={x + sx * scale} y2={-y - sy * scale}
              stroke={colors.reverse} strokeWidth="0.022" markerEnd="url(#score-arrow)" />;
        }))}
      </svg>
      <Text>The center is the densest point and its score is zero. At higher noise levels the Gaussian widens, so log density falls more slowly away from the center. Arrow lengths are compressed to fit the grid.</Text>
    </Section>
  );
}

function CorrectorPlayground() {
  const [count, setCount] = useState(0);
  const [seed, setSeed] = useState(41);
  return (
    <Section heading="Predict, then correct" caption="Toy 3D scene. Pink crosses to an earlier time. Gold stays in the same time slice.">
      <Segmented options={["Predictor only", "1 correction", "3 corrections"]} value={count === 0 ? "Predictor only" : count === 1 ? "1 correction" : "3 corrections"}
        onChange={(choice) => setCount(choice === "Predictor only" ? 0 : Number(choice[0]))} />
      <button type="button" onClick={() => setSeed((previous) => previous + 1)}>Draw fresh noise</button>
      <TrajectoryScene paths={predictorCorrector(count, seed)}
        description={`One reverse-SDE predictor step crosses time slices, followed by ${count} Langevin steps in the earlier slice.`} />
      <Text>Hold the noise draw fixed and turn on the corrector. The predictor lands at the same point each time. Every gold step adds a score push and a fresh random kick, so even a useful corrector can move this particular particle away from the center.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What does the score point toward?", options: ["The original clean image for every input", "Locally increasing log probability density", "A direction sampled uniformly at random"], answer: 1, explanation: "The score is the gradient of log density for the whole population at the current noise level." },
  { question: "Which forward process does DDPM discretize?", options: ["VP", "VE", "The probability flow ODE"], answer: 0, explanation: "DDPM’s forward steps shrink the signal while adding noise, as VP does in continuous time." },
  { question: "What changes during a Langevin corrector step?", options: ["Only the time", "The learned weights", "The sample position at fixed time"], answer: 2, explanation: "The corrector uses the score and fresh noise within the current time slice." },
  { question: "What do the ideal reverse SDE and probability flow ODE share?", options: ["Every particle trajectory", "The distribution at each time", "The same amount of Brownian noise"], answer: 1, explanation: "Their time marginals agree, although only the SDE injects random kicks along the path." },
  { question: "Which model achieved 2.99 bits/dim on uniformly dequantized CIFAR-10?", options: ["Deep continuous DDPM++ with sub-VP", "Deep continuous DDPM++ with VP", "Deep continuous NCSN++ with VE"], answer: 0, explanation: "Table 2 reports 2.99 for deep continuous sub-VP, and 3.13 for the corresponding VP model." },
  { question: "How did the authors guide class-conditional generation?", options: ["By fixing a set of pixels", "By replacing the forward noise with class labels", "By adding the gradient of a noisy-image classifier’s log class probability"], answer: 2, explanation: "The class likelihood gradient adds to the unconditional score to yield a conditional score." },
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

export default function ScoreSDEInteractive() {
  return (
    <Page title="Explore Score SDEs">
      <DiffusionPlayground />
      <ScorePlayground />
      <CorrectorPlayground />
      <Section heading="What the paper actually claimed" caption="CIFAR-10 results from Table 2. Sample-quality and likelihood results come from different models.">
        <Table columns={["Model", "Evaluation", "Reported result"]} rows={[
          ["NCSN++ cont. (deep, VE)", "Unconditional sample quality", "FID 2.20 · Inception Score 9.89"],
          ["DDPM++ cont. (deep, sub-VP)", "Probability flow ODE, uniform dequantization", "2.99 bits/dim"],
        ]} />
        <Text>The authors reported the first high-fidelity 1024 × 1024 CelebA-HQ samples from a score-based generative model, using a modified NCSN++ with VE and a predictor–corrector sampler. They noted visible facial-symmetry flaws. Figure 4 also shows class-conditional CIFAR-10 and inpainting and colorization on LSUN.</Text>
        <p><a href="https://arxiv.org/pdf/2011.13456">Read the paper, especially Table 2, Figure 4 and Appendix H.3</a></p>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <p><a href="/glossary#score-function">Score function</a> · <a href="/glossary#stochastic-differential-equation">SDE</a> · <a href="/glossary#ve-vp">VE and VP</a> · <a href="/glossary#time-marginal">Time marginal</a> · <a href="/glossary#langevin-corrector">Langevin corrector</a> · <a href="/glossary#probability-flow-ode">Probability flow ODE</a></p>
      </Section>
    </Page>
  );
}
