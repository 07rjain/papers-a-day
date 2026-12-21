"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { glossary } from "@/content/study";

type Point = [number, number, number];
const teal = "#62e6c7";
const purple = "#c4adff";
const gold = "#ffd381";

const examples = [
  { before: "A red cabin by a lake", instruction: "Paint the cabin blue", after: "A blue cabin by a lake" },
  { before: "A bicycle beside a brick wall", instruction: "Make the wall covered in ivy", after: "A bicycle beside an ivy-covered wall" },
  { before: "A market street in daylight", instruction: "Make it nighttime", after: "A market street at night" },
];
const stages = ["Write the edit", "Render the pair", "Filter the candidates"];

function DatasetPlayground() {
  const [instruction, setInstruction] = useState(examples[0].instruction);
  const [stage, setStage] = useState(stages[0]);
  const [fraction, setFraction] = useState(0.5);
  const example = examples.find((item) => item.instruction === instruction) ?? examples[0];
  return (
    <Section heading="Build a synthetic edit pair" caption="Example captions and instructions. The controls illustrate the training-data recipe.">
      <Segmented options={examples.map((item) => item.instruction)} value={instruction} onChange={setInstruction} />
      <Segmented options={stages} value={stage} onChange={setStage} />
      <dl>
        <dt>Before caption</dt><dd>{example.before}</dd>
        <dt>GPT-3’s edit instruction</dt><dd>{example.instruction}</dd>
        <dt>GPT-3’s after caption</dt><dd>{example.after}</dd>
      </dl>
      {stage === stages[0] && <Text>The edited caption describes the result. The instruction is the text the editor later receives during training.</Text>}
      {stage === stages[1] && <>
        <p><label>Shared-step fraction p · {fraction.toFixed(2)}{" "}
          <input type="range" min={0.1} max={0.9} step={0.01} value={fraction}
            onChange={(event) => setFraction(Number(event.target.value))} />
        </label></p>
        <p aria-live="polite">Example candidate. Share self-attention for the first {Math.round(100 * fraction)} of 100 steps. Both images use the same initial and sampling noise.</p>
        <Text>Higher p shares more of the sampling process. Larger scene changes may benefit from less sharing.</Text>
      </>}
      {stage === stages[2] && <Text>CLIP checks image–image similarity, image–caption similarity and whether the images changed in the direction described by the captions. Up to four passing pairs are kept, ranked by directional similarity.</Text>}
    </Section>
  );
}

const views = ["Noisy output", "Encoded source", "Concatenated input"];
const planes = (first: number, color: string) => Array.from({ length: 4 }, (_, index) => {
  const z = first + index * 0.48;
  const points: Point[] = [[-1.6, -1.05, z], [1.6, -1.05, z], [1.6, 1.05, z], [-1.6, 1.05, z], [-1.6, -1.05, z]];
  return { color, points };
});

function LatentPlayground() {
  const [view, setView] = useState(views[2]);
  const output = views.indexOf(view) !== 1;
  const source = views.indexOf(view) !== 0;
  return (
    <Section heading="Stack the source beside the noisy output"
      caption="Toy 3D diagram. Each rectangle is one channel. Gold represents the noisy output and teal represents the encoded source.">
      <Segmented options={views} value={view} onChange={setView} />
      <TrajectoryScene paths={[
        ...(output ? planes(-1.68, gold) : []),
        ...(source ? planes(0.24, teal) : []),
      ]} description={view} />
      <p aria-live="polite">{view} · {output && source ? 8 : 4} channels at the same latent height and width.</p>
      <Text>The first convolution reads [zₜ, E(cᵢ)]. Weights for the four new source channels start at zero. The four-channel noise prediction still refers to the output latent. The instruction enters through text cross-attention.</Text>
    </Section>
  );
}

const base: Point = [-1.4, -0.8, -0.6];
const withImage: Point = [-0.5, -0.45, -0.2];
const withBoth: Point = [-0.45, -0.22, 0.12];
const extend = (start: Point, from: Point, to: Point, scale: number): Point => [
  start[0] + scale * (to[0] - from[0]),
  start[1] + scale * (to[1] - from[1]),
  start[2] + scale * (to[2] - from[2]),
];
const vector = (point: Point) => `(${point.map((coordinate) => coordinate.toFixed(2)).join(", ")})`;

function GuidancePlayground() {
  const [image, setImage] = useState(1.2);
  const [text, setText] = useState(7.5);
  const afterImage = extend(base, base, withImage, image);
  const result = extend(afterImage, withImage, withBoth, text);
  return (
    <Section heading="Tune the two guidance increments"
      caption="Toy 3D noise predictions at one step. The gold segment points from U to the result. The teal and purple segments show the two scaled increments.">
      <p><code>ε̃ = U + sᵢ(I − U) + sₜ(B − I)</code> · Equation 3</p>
      <Text>U predicts noise with neither condition, I with the image alone, and B with both. Each prediction uses the same zₜ and t.</Text>
      <p><label>Image guidance sᵢ · {image.toFixed(1)}{" "}
        <input type="range" min={0} max={2.2} step={0.1} value={image} onChange={(event) => setImage(Number(event.target.value))} />
      </label></p>
      <p><label>Text guidance sₜ · {text.toFixed(1)}{" "}
        <input type="range" min={0} max={10} step={0.5} value={text} onChange={(event) => setText(Number(event.target.value))} />
      </label></p>
      <TrajectoryScene paths={[
        { color: gold, points: [base, result] },
        { color: teal, points: [base, afterImage] },
        { color: purple, points: [afterImage, result] },
      ]} description={`Toy vector sum ending at ${vector(result)}`} />
      <p>U {vector(base)} · I {vector(withImage)} · B {vector(withBoth)}</p>
      <p aria-live="polite">Guided prediction {vector(result)}</p>
      <Text>At (sᵢ, sₜ) = (1, 1), the differences telescope to B. At (1, 0), the result is I. The axes are toy noise coordinates, so moving a slider illustrates the equation rather than predicting how pixels will change.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What did the 700 examples contain?", options: ["Human-written text triplets", "Real before-and-after photos", "Noise prediction vectors"], answer: 0, explanation: "The authors took source captions from LAION and wrote an instruction and edited caption for each." },
  { question: "Why share noise and early attention when generating a pair?", options: ["To learn the text encoder", "To keep the scenes related across the edit", "To eliminate the need for filtering"], answer: 1, explanation: "Two independent generations can diverge even when their captions are similar." },
  { question: "What are the eight U-Net input channels?", options: ["Two text embeddings", "Eight copies of the input image", "Four noisy output channels plus four source latent channels"], answer: 2, explanation: "The two latents have the same spatial dimensions and are joined along channels." },
  { question: "Which subtraction isolates the instruction’s contribution given the image?", options: ["B − I", "I − U", "B − U"], answer: 0, explanation: "Both predictions see the source. Only B also sees the instruction." },
  { question: "What is the guided prediction when both scales equal one?", options: ["The unconditional prediction", "The image-plus-instruction prediction", "The image-only prediction"], answer: 1, explanation: "U + (I − U) + (B − I) simplifies to B." },
  { question: "What did Figure 8 show relative to SDEdit?", options: ["Perfect preservation at every scale", "A measured gain on object counting", "Higher CLIP image consistency at comparable directional similarity"], answer: 2, explanation: "The plot compares the preservation/edit trade-off using two CLIP metrics." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="50-instructpix2pix" picks={picks} answers={answers} />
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
  ["paired-edit-supervision", "source-latent-concatenation", "dual-cfg", "clip-edit-direction"].includes(id));

export default function InstructPix2PixInteractive() {
  return (
    <Page title="Explore InstructPix2Pix">
      <DatasetPlayground />
      <LatentPlayground />
      <GuidancePlayground />
      <Section heading="What the paper actually claimed" caption="Sections 3–5, Figures 4 and 8–10, and Appendices A–B.">
        <Table columns={["Stage", "Reported details"]} rows={[
          ["Text generation", "700 human-written examples to fine-tune GPT-3 Davinci for one epoch. The generated instruction-and-caption corpus contained 454,445 text triplets."],
          ["Image pairs", "100 candidates per caption pair with p sampled uniformly from 0.1 to 0.9. Appendix A.2 shares self-attention early in the second generation, using the same strategy for all edits."],
          ["CLIP filters", "Thresholds of 0.75 for image–image, 0.2 for image–caption, and 0.2 for directional similarity. Keep up to four pairs per caption pair. Figure 2 reports over 450,000 training examples."],
          ["Editor training", "Stable Diffusion v1.5 EMA initialization, 10,000 steps at 256 × 256, total batch size 1,024, and 25.5 hours on eight 40 GB A100s."],
          ["Inference", "100 Euler ancestral denoising steps at 512 × 512 in the reported setup. Roughly 9 seconds per edit on an A100."],
        ]} />
        <Text>During training, the image alone, text alone, and both conditions are dropped in three distinct cases of 5% each. The authors report typical guidance ranges of 1–1.5 for the image and 5–10 for text, often adjusted per example.</Text>
        <Text>Figure 8 fixes text guidance at 7.5 and sweeps image guidance from 1.0 to 2.2, comparing with SDEdit strengths from 0.3 to 0.9. At comparable CLIP directional similarity, InstructPix2Pix retains higher CLIP image similarity. Figure 10 compares the full dataset with 10% and 1% subsets and with training without the CLIP filters. Smaller datasets struggled with larger edits, and removing filtering reduced source consistency.</Text>
        <Text>The authors demonstrate edits to real photos and artwork from human-written instructions. Reported failures include counting, viewpoint changes, isolating the requested object, and rearranging objects. The paper also shows examples of inherited biases.</Text>
        <p><a href="https://arxiv.org/pdf/2211.09800#page=14">Read the implementation details and guidance derivation</a></p>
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
