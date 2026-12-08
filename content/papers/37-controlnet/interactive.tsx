"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { Scene } from "@/components/study/BlockScene";
import { ArchitectureScene, frozen, trainable } from "./ArchitectureScene";
import { ConditionExample, conditionTypes, cues, type Condition } from "./ConditionExample";

function Architecture() {
  const [stage, setStage] = useState("At initialization");
  const active = stage === "After learning";
  return (
    <Section heading="Follow the two paths" caption="Schematic 3D view. Each of the four encoder groups represents three blocks. The last group represents the middle block.">
      <Segmented options={["At initialization", "After learning"]} value={stage} onChange={setStage} />
      <ArchitectureScene active={active} />
      <Text>The blue encoder and middle block sit above their purple copies. Gold marks the visual input at lower left and the output connectors. Each correction joins a frozen feature at a pale square. The sum goes to the decoder at far right.</Text>
      <p aria-live="polite">{active
        ? "The gold connections now carry learned corrections to the features used by the decoder."
        : "Every added correction is zero, so the decoder receives its original features."}</p>
    </Section>
  );
}

function ZeroConvolution() {
  const [stage, setStage] = useState("Zero initialization");
  const [condition, setCondition] = useState(0.75);
  const zero = stage === "Zero initialization";
  const x = 0.8;
  const inputWeight = zero ? 0 : 0.4;
  const outputWeight = zero ? 0 : 0.3;
  const original = Math.tanh(x);
  const copied = Math.tanh(x + inputWeight * condition);
  const correction = outputWeight * copied;
  const total = original + correction;
  return (
    <Section heading="Why zero still learns" caption="Toy scalar block with F(x) = tanh(x), x = 0.8, and zero connector biases. The example weights illustrate a later forward pass.">
      <Segmented options={["Zero initialization", "Example learned weights"]} value={stage} onChange={setStage} />
      <label>Condition c = {condition.toFixed(2)}{" "}
        <input type="range" min="0" max="1" step="0.05" value={condition} onChange={(event) => setCondition(Number(event.target.value))} />
      </label>
      <p><code>y<sub>c</sub> = F(x; Θ) + Z₂(F(x + Z₁(c); Θ<sub>c</sub>))</code></p>
      <p aria-live="polite">Original {original.toFixed(3)} + correction {correction.toFixed(3)} = output {total.toFixed(3)}.</p>
      <Text>With the outer weight at zero, changing the condition cannot change the output. The derivative of the output with respect to the outer weight is the copied feature ({copied.toFixed(3)} here), so a training error can update that weight. A nonzero outer weight then lets gradients reach the copy through the connector.</Text>
    </Section>
  );
}

function Conditions() {
  const [condition, setCondition] = useState<Condition>("Canny edges");
  return (
    <Section heading="Read a visual condition" caption="Four toy inputs drawn from the same dancer and stage. These are schematic guides.">
      <Segmented options={[...conditionTypes]} value={condition} onChange={setCondition} />
      <ConditionExample condition={condition} />
      <p aria-live="polite">{cues[condition]}</p>
    </Section>
  );
}

function ControlStrength() {
  const [depth, setDepth] = useState(1);
  const [pose, setPose] = useState(0);
  const base = [0.8, 1.1, 0.6];
  const depthResidual = [0.3, -0.2, 0.5];
  const poseResidual = [-0.25, 0.6, 0.25];
  const output = base.map((value, i) => value + depth * depthResidual[i] + pose * poseResidual[i]);
  return (
    <Section heading="Mix two controls" caption="Toy 3D feature bars. Three anonymous channels run left to right. Blue is the original feature in each pair and purple is the combined feature.">
      <label>Depth multiplier {depth.toFixed(1)}{" "}
        <input type="range" min="0" max="1.5" step="0.1" value={depth} onChange={(event) => setDepth(Number(event.target.value))} />
      </label>
      <label>Pose multiplier {pose.toFixed(1)}{" "}
        <input type="range" min="0" max="1.5" step="0.1" value={pose} onChange={(event) => setPose(Number(event.target.value))} />
      </label>
      <Scene blocks={base.flatMap((height, i) => [
        { x: i * 2 - 2.4, height, color: frozen },
        { x: i * 2 - 1.6, height: output[i], color: trainable },
      ])} description={`Combined features, left to right: ${output.map((value) => value.toFixed(2)).join(", ")}.`} />
      <Text>Both corrections are added before the decoder uses the feature. Set both multipliers to zero to recover the base features. The paper demonstrates adding learned outputs directly. These sliders illustrate optional feature scaling, which is separate from changing the classifier-free guidance scale.</Text>
    </Section>
  );
}

const quiz = [
  { question: "Which weights stay frozen?", options: ["The copied encoder", "The original Stable Diffusion model", "Both new connectors"], answer: 1, explanation: "The copy and connectors learn while the pretrained denoiser’s weights stay fixed." },
  { question: "What does the decoder receive at initialization?", options: ["The original features", "Only the visual condition", "An all-zero tensor"], answer: 0, explanation: "The outer connector outputs zero, so adding it preserves the original features." },
  { question: "Which new component can learn on the first update despite starting at zero?", options: ["The frozen encoder", "The inner connector through the zero output weights", "The output connector"], answer: 2, explanation: "Changing an output weight can change the correction when its input feature is nonzero." },
  { question: "Which guide specifies joint locations most directly?", options: ["Depth", "Pose", "Canny edges"], answer: 1, explanation: "A pose map represents joints and connections between them." },
  { question: "How did the authors combine two conditions?", options: ["They added matching feature corrections", "They replaced the decoder", "They sampled from one condition at a time"], answer: 0, explanation: "Figure 6 combines depth and pose by adding the corresponding ControlNet outputs." },
  { question: "What was ControlNet’s average sketch-fidelity rank in Table 1?", options: ["3.28 out of 5", "4.09 out of 5", "4.28 out of 5"], answer: 2, explanation: "ControlNet averaged 4.28 and ControlNet-lite averaged 4.09 in this sketch study." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="37-controlnet" picks={picks} answers={answers} />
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

export default function ControlNetInteractive() {
  return (
    <Page title="Explore ControlNet">
      <Architecture />
      <ZeroConvolution />
      <Conditions />
      <ControlStrength />
      <Section heading="What the paper actually claimed">
        <Table columns={["Experiment", "Reported result"]} rows={[
          ["Architecture and training · §§3.2–3.3", "12 encoder blocks and 1 middle block copied. On one A100 PCIe 40 GB, training used about 23% more memory and 34% more time per iteration than optimizing Stable Diffusion alone."],
          ["Condition learning · §3.3, Fig. 4", "50% of text prompts were replaced with empty strings. The authors report abrupt condition following, usually before 10,000 optimization steps, with 6,133 shown in Figure 4."],
          ["Sketch study · §4.3, Table 1", "12 users ranked outputs for 20 unseen sketches. ControlNet averaged 4.22 for quality and 4.28 for fidelity, versus 3.93 and 4.09 for ControlNet-lite, on a 1–5 rank scale."],
          ["Segmentation · §4.3, Table 2", "Mean reconstructed ADE20K IoU was 0.35 ± 0.14 for ControlNet and 0.32 ± 0.12 for ControlNet-lite, using OneFormer to recover segmentation labels from generated images."],
        ]} />
        <Text>Figure 8 tests four prompt settings. With missing or insufficient text, the sketch examples show why the copied backbone and zero initialization both matter. The user ranks measure preferences in the sketch study, while the segmentation numbers measure recovered label overlap.</Text>
      </Section>
      <Quiz />
      <Section heading="Glossary">
        <dl>
          <dt><strong>Spatial condition</strong></dt><dd>A visual signal whose position carries information, such as a joint or an edge at a particular location.</dd>
          <dt><strong>Feature map</strong></dt><dd>A grid of learned values inside the model, with multiple channels at each location.</dd>
          <dt><strong>Frozen weights</strong></dt><dd>Parameters held fixed during training.</dd>
          <dt><strong>Zero convolution</strong></dt><dd>A 1 × 1 convolution with initially zero weights and bias. It mixes channels at each spatial location once trained.</dd>
          <dt><strong>Residual correction</strong></dt><dd>An update added to a feature the original model already computed.</dd>
          <dt><strong>Intersection over union (IoU)</strong></dt><dd>Overlap between label regions divided by the area covered by either region.</dd>
        </dl>
      </Section>
    </Page>
  );
}
