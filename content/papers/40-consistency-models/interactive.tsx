"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { curves, epsilon, gold, horizon, onFlow, pink, sample, starts, toPoint } from "./toy";

const slug = "40-consistency-models";

function EndpointPlayground() {
  const [selected, setSelected] = useState(0);
  const [time, setTime] = useState(1.3);
  const endpoint = toPoint(epsilon, starts[selected]);
  const input = toPoint(time, onFlow(starts[selected], time));

  return (
    <Section heading="Jump to the endpoint" caption="Toy 3D scene. The horizontal axis is noise level, increasing to the right. The other axes are sample coordinates.">
      <Segmented options={["Path A", "Path B", "Path C"]} value={["Path A", "Path B", "Path C"][selected]}
        onChange={(choice) => setSelected(["Path A", "Path B", "Path C"].indexOf(choice))} />
      <label>Noise level {time.toFixed(2)}{" "}
        <input type="range" min={epsilon} max={horizon} step="0.05" value={time} onChange={(event) => setTime(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={[...curves, { color: gold, points: [input, endpoint] }, { color: pink, points: [input] }]}
        description="A pink point moves along the selected blue Gaussian ODE trajectory. Its gold prediction lands at the same endpoint for every noise level." />
      <p aria-live="polite">Predicted endpoint ({starts[selected].join(", ")})</p>
      <Text>Slide the pink input along the blue curve. The ideal gold prediction always lands at the same point. Switch curves to see a different destination. At ε the input is already at its endpoint.</Text>
    </Section>
  );
}

function PairPlayground() {
  const [mode, setMode] = useState("Distillation");
  const [gap, setGap] = useState(0.45);
  const time = 1.65;
  const earlier = time - gap;
  const end = starts[0];
  const noisy = onFlow(end, time);
  const neighbor = mode === "Distillation"
    ? onFlow(end, earlier)
    : [noisy[0] + (earlier - time) * 0.84, noisy[1] + (earlier - time) * 0.28] as const;
  const pair = { color: pink, points: [toPoint(time, noisy), toPoint(earlier, neighbor)] };
  return (
    <Section heading="Construct a training pair" caption="Toy 3D scene. Pink links the two inputs whose endpoint predictions are compared. Blue shows the reference ODE paths.">
      <Segmented options={["Distillation", "Training from data"]} value={mode} onChange={setMode} />
      <label>Time gap {gap.toFixed(2)}{" "}
        <input type="range" min="0.05" max="0.75" step="0.05" value={gap} onChange={(event) => setGap(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={[...curves, pair]} description="Two pink inputs span adjacent noise levels. The target lies on the reference curve for the ideal solver, and can move off the curve for the shared-noise pair." />
      <Text>{mode === "Distillation"
        ? "This toy uses the exact Gaussian flow for the teacher step. The paper estimates the neighbor with a pretrained score and an ODE solver. The less noisy input goes to the EMA target."
        : "This toy holds one data point and noise direction fixed. The two inputs move on a shared-noise line. Their gap shrinks as the grid gets finer during training. The less noisy input goes to the EMA target."}</Text>
    </Section>
  );
}

function SamplingPlayground() {
  const [calls, setCalls] = useState(1);
  const [seed, setSeed] = useState(40);
  const { paths, endpoint } = sample(calls, seed);

  return (
    <Section heading="Compare one call and multiple calls" caption="Toy 3D scene with an intentionally imperfect Gaussian endpoint predictor. Gold is prediction and pink is fresh noise.">
      <Segmented options={["1 call", "2 calls", "3 calls"]} value={`${calls} ${calls === 1 ? "call" : "calls"}`}
        onChange={(choice) => setCalls(Number(choice[0]))} />
      <button type="button" onClick={() => setSeed((previous) => previous + 1)}>Draw another sample</button>
      <TrajectoryScene paths={paths} description="Gold lines jump to the nearly clean plane. Pink lines add fresh noise at progressively lower noise levels before the next prediction." />
      <p aria-live="polite">Final toy sample ({endpoint.map((coordinate) => coordinate.toFixed(2)).join(", ")})</p>
      <Text>Keep the seed fixed and increase the call count. Each additional call starts by adding fresh noise around the previous prediction. FID measures quality across many samples. The movement of one dot here illustrates the algorithm.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What should two points on one trajectory predict?", options: ["The same nearly clean endpoint", "The next solver step", "The same added noise"], answer: 0, explanation: "The consistency function takes a position and time and returns the endpoint at ε." },
  { question: "What anchors the endpoint prediction?", options: ["All trajectories meet", "The input is returned at ε", "The model predicts zero at T"], answer: 1, explanation: "The boundary condition makes the map the identity at ε and rules out the constant solution." },
  { question: "How is the distillation neighbor obtained?", options: ["Draw a separate clean image", "Run the EMA network as a velocity field", "Use a pretrained score and an ODE solver step"], answer: 2, explanation: "The teacher score drives the solver. The EMA consistency network supplies the target endpoint prediction." },
  { question: "How does the original discrete-time training method make pairs?", options: ["Scale one Gaussian draw at two nearby noise levels", "Use independent noise vectors", "Find two nearby generated images"], answer: 0, explanation: "The two inputs share the clean image and noise vector. The schedule refines the grid during training." },
  { question: "What happens between calls in multistep sampling?", options: ["The model’s weights are updated", "Fresh noise is added at a lower noise level", "A full diffusion solver takes over"], answer: 1, explanation: "The previous prediction is re-noised and passed to the same consistency model." },
  { question: "What was CIFAR-10 FID for one and two distilled calls?", options: ["8.70 and 5.83", "6.20 and 4.70", "3.55 and 2.93"], answer: 2, explanation: "Table 1 reports 3.55 and 2.93. The 8.70 and 5.83 pair comes from training from scratch on CIFAR-10." },
  { question: "What was one-call FID for training from scratch on ImageNet 64 × 64?", options: ["13.0", "6.20", "11.1"], answer: 0, explanation: "Table 2 reports 13.0 for one call and 11.1 for two. The distilled one-call result was 6.20." },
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

export default function ConsistencyModelsInteractive() {
  return (
    <Page title="Explore Consistency Models">
      <EndpointPlayground />
      <PairPlayground />
      <SamplingPlayground />
      <Section heading="What the paper actually claimed" caption="FID from Tables 1 and 2 of arXiv:2303.01469v2, revised 31 May 2023. Lower FID is better within the same evaluation protocol. Each call is one network evaluation.">
        <Table columns={["Dataset", "Distilled · 1 call", "Distilled · 2 calls", "From scratch · 1 call", "From scratch · 2 calls"]} rows={[
          ["CIFAR-10", "3.55", "2.93", "8.70", "5.83"],
          ["ImageNet 64 × 64", "6.20", "4.70", "13.0", "11.1"],
          ["LSUN Bedroom 256 × 256", "7.80", "5.22", "16.0", "7.85"],
          ["LSUN Cat 256 × 256", "11.0", "8.84", "20.7", "11.7"],
        ]} />
        <Text>Both training modes improved with a second evaluation on all four datasets in these tables. The authors also demonstrated zero-shot inpainting, colorization and super-resolution by imposing the known image information between predictions.</Text>
        <p><a href="https://arxiv.org/pdf/2303.01469v2">Read the revised PDF, especially Sections 3–6 and Tables 1–2</a></p>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <p><a href="/glossary#probability-flow-ode">Probability flow ODE</a> · <a href="/glossary#consistency-function">Consistency function</a> · <a href="/glossary#ema-target-network">EMA target network</a> · <a href="/glossary#consistency-distillation">Consistency distillation</a> · <a href="/glossary#consistency-training">Consistency training</a></p>
      </Section>
    </Page>
  );
}
