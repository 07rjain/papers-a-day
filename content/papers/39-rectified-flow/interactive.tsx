"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { colors, euler, position, starts, trajectory } from "./toy";

const slug = "39-rectified-flow";

function Pairing() {
  const [choice, setChoice] = useState("Training pairs");
  const [time, setTime] = useState(0.5);
  const mode = choice === "Training pairs" ? "pairs" : "first";
  const paths = starts.flatMap((start) => [
    trajectory(start, mode),
    { color: colors.marker, points: [position(start, mode, time)] },
  ]);

  return (
    <Section heading="Crossing training lines and unique ODE paths" caption="Toy 3D scene. Time runs left to right and the other axes are sample coordinates. Pink marks training lines, blue marks ODE paths, and white marks the current time.">
      <Segmented options={["Training pairs", "Solved flow"]} value={choice} onChange={setChoice} />
      <label>Time {time.toFixed(2)}{" "}
        <input type="range" min="0" max="1" step="0.01" value={time} onChange={(event) => setTime(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={paths} description={mode === "pairs" ? "The selected training lines meet at the midpoint and swap sides." : "The flow trajectories contract and expand while each stays on its side of the moving mean."} />
      <Text>The training lines show selected opposite pairs in a toy example with two shifted Gaussian clouds. At the midpoint their lines coincide. The exact conditional-mean field for independent Gaussian pairs smoothly contracts and expands the full cloud around its moving mean. Its trajectories stay distinct at each time.</Text>
    </Section>
  );
}

function Reflow() {
  const [round, setRound] = useState(1);
  const mode = round === 1 ? "first" : "reflow";
  return (
    <Section heading="Re-pair the starts with their own outputs" caption="Toy 3D scene. Blue shows the first trained flow. Gold shows the flow after re-pairing.">
      <label>Rectified flow {round}{" "}
        <input type="range" min="1" max="3" step="1" value={round} onChange={(event) => setRound(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={starts.map((start) => trajectory(start, mode))} description={mode === "first" ? "Bent paths assigned by the first flow." : "Parallel straight routes connect the same starting points and generated endpoints."} />
      <Text>The two Gaussian clouds differ only by a translation. The first solved flow pairs each start with its translated endpoint. Retraining on those pairs learns exactly that translation, so the third flow repeats the second in this special case. On real data the best-iterate bound in Theorem 3.7 concerns an average over trajectories and time under the paper’s assumptions.</Text>
    </Section>
  );
}

function EulerPlayground() {
  const [steps, setSteps] = useState(1);
  const [choice, setChoice] = useState("1-rectified");
  const mode = choice === "1-rectified" ? "first" : "reflow";
  const start = starts[0];
  const { path, error } = euler(start, mode, steps);
  return (
    <Section heading="Change the Euler step count" caption="Toy 3D scene. White shows the Euler updates. Blue or gold shows the exact reference trajectory. Error is measured in toy sample units.">
      <Segmented options={["1-rectified", "2-rectified"]} value={choice} onChange={setChoice} />
      <label>Euler steps {steps}{" "}
        <input type="range" min="1" max="32" step="1" value={steps} onChange={(event) => setSteps(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={[trajectory(start, mode), path]} description="Euler update locations plotted along the exact trajectory’s time axis." />
      <p aria-live="polite">Distance from the exact endpoint: {error.toFixed(4)}</p>
      <Text>Each update freezes the velocity for 1 / N time units. The first flow’s velocity changes as the cloud contracts and expands. The second flow uses the same displacement throughout, so one step reaches the exact endpoint.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What velocity does each straight training line supply?", options: ["Xₜ", "X₁ − X₀", "X₁ + X₀"], answer: 1, explanation: "Differentiating the linear interpolation with respect to time gives its constant displacement." },
  { question: "What does squared-error training learn where targets disagree?", options: ["Their conditional mean", "Their largest magnitude", "The earliest sampled target"], answer: 0, explanation: "The conditional mean averages target velocities given position and time." },
  { question: "What can rectification change while preserving ideal endpoint distributions?", options: ["The data distribution", "The noise distribution", "Which start and end are paired"], answer: 2, explanation: "A coupling is a joint distribution. The individual start and end distributions are its marginals." },
  { question: "What pairs are used for reflow?", options: ["Fresh random noise and unrelated images", "Noise and its own solved flow outputs", "Each image paired with itself"], answer: 1, explanation: "The previous flow supplies the endpoint for each starting sample, then the next flow trains on those new pairs." },
  { question: "When is one Euler step exact along a trajectory?", options: ["When the velocity stays constant along it", "When its geometric shape is straight at any speed", "When the field changes direction halfway"], answer: 0, explanation: "Euler applies the initial velocity for the whole interval. Even on a line, changing speed can make that approximation inaccurate." },
  { question: "Which Table 1 result has a one-call FID of 4.85?", options: ["Raw 3-rectified flow", "Fully solved 1-rectified flow", "Distilled 2-rectified flow"], answer: 2, explanation: "The undistilled second flow scored 12.21 at the same one-call budget." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug={slug} picks={picks} answers={answers} />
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

export default function RectifiedFlowInteractive() {
  return (
    <Page title="Explore Rectified Flow">
      <Pairing />
      <Reflow />
      <EulerPlayground />
      <Section heading="What the paper actually claimed" caption="Table 1(a), unconditional CIFAR-10 generation with the DDPM++ architecture. NFE counts network evaluations. FID and IS compare image quality, and recall measures coverage.">
        <Table columns={["Flow", "Sampling", "NFE ↓", "FID ↓", "IS ↑", "Recall ↑"]} rows={[
          ["1-rectified", "Adaptive RK45", "127", "2.58", "9.60", "0.57"],
          ["2-rectified", "Adaptive RK45", "110", "3.36", "9.24", "0.54"],
          ["3-rectified", "Adaptive RK45", "104", "3.96", "9.01", "0.53"],
          ["1-rectified", "One Euler step", "1", "378", "1.13", "0.00"],
          ["2-rectified", "One Euler step", "1", "12.21", "8.08", "0.34"],
          ["3-rectified", "One Euler step", "1", "8.15", "8.47", "0.41"],
          ["1-rectified", "Distilled", "1", "6.18", "9.08", "0.45"],
          ["2-rectified", "Distilled", "1", "4.85", "9.01", "0.50"],
          ["3-rectified", "Distilled", "1", "5.21", "8.79", "0.51"],
        ]} />
        <Text>Reflow improved one-step FID before distillation, while fully solved FID worsened across the three learned flows. The authors attribute the fully solved trend to accumulated velocity estimation error. Distillation gave the second flow the lowest one-call FID among these three, and the third flow the highest one-call recall.</Text>
        <Text>The paper proves that ideal rectification preserves time marginals and lowers or preserves convex costs of the start-to-end displacement under its assumptions. The straightness measure compares velocity along the trajectory with its overall displacement. Theorem 3.7 bounds the best straightness error across iterations. The CIFAR-10 scores are measurements of trained models. In a separate domain-adaptation experiment, 1-rectified flow transferred feature representations and reached 69.2 ± 0.5% accuracy on OfficeHome and 41.4 ± 0.1% on DomainNet. The Deep CORAL baseline scored 68.7 ± 0.3% and 41.5 ± 0.2%, respectively (Table 2).</Text>
        <p><a href="https://arxiv.org/pdf/2209.03003">Read the paper PDF, especially Sections 3 and 5 and Table 1</a></p>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <dl>
          <dt><strong>Coupling</strong></dt><dd>A joint distribution that specifies how samples from two distributions are paired.</dd>
          <dt><strong>Marginal distribution</strong></dt><dd>The distribution of one part of a pair after ignoring the other part.</dd>
          <dt><strong>Rectification</strong></dt><dd>Replacing a pairing with the endpoints obtained by following the learned velocity field.</dd>
          <dt><strong>Reflow</strong></dt><dd>Training another rectified flow on start–end pairs generated by the previous flow.</dd>
          <dt><strong>Euler step</strong></dt><dd>An update that adds the current velocity multiplied by a time interval.</dd>
          <dt><strong>Distillation</strong></dt><dd>Training a direct prediction to reproduce the endpoint of a numerically solved teacher flow.</dd>
        </dl>
      </Section>
    </Page>
  );
}
