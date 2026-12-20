"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { glossary } from "@/content/study";

type Point = [number, number, number];
const textColor = "#b8b4ff";
const imageColor = "#68ebcc";
const sumColor = "#ffd381";
const origin: Point = [0, 0, 0];

function AttentionPlayground() {
  const [query, setQuery] = useState(1);
  const [weight, setWeight] = useState(0.6);
  // Scalar keys, d = 1. Each pair is [q × 1, q × (−1)], normalized separately.
  const positive = 1 / (1 + Math.exp(-2 * query));
  const negative = 1 - positive;
  const text: Point = [2 * positive, 0, negative];
  const image: Point = [0, 2 * negative, -positive];
  const scaled: Point = [0, weight * image[1], weight * image[2]];
  const sum: Point = [text[0], scaled[1], text[2] + scaled[2]];
  const format = (point: Point) => point.map((coordinate) => coordinate.toFixed(2)).join(", ");

  return (
    <Section heading="Add two attention outputs"
      caption="Toy 3D vectors. Purple is the text output, teal is the scaled image output, and gold is their sum. Drag the sliders to change the calculation.">
      <p><label>Shared scalar query · {query.toFixed(1)}{" "}
        <input type="range" min={-2} max={2} step={0.1} value={query} onChange={(event) => setQuery(Number(event.target.value))} />
      </label></p>
      <p><label>Image weight λ · {weight.toFixed(1)}{" "}
        <input type="range" min={0} max={2} step={0.1} value={weight} onChange={(event) => setWeight(Number(event.target.value))} />
      </label></p>
      <TrajectoryScene paths={[
        { color: sumColor, points: [origin, sum] },
        { color: textColor, points: [origin, text] },
        { color: imageColor, points: [text, sum] },
      ]} description={`Toy vector sum (${format(sum)}), shown by adding the teal vector at the tip of the purple vector.`} />
      <p aria-live="polite">Text ({format(text)}) + scaled image ({format(scaled)}) = ({format(sum)})</p>
      <Text>Each branch has two scalar keys, +1 and −1, with its own toy 3D values. Each pair of attention probabilities sums to 1. Set λ to zero to see the gold and purple endpoints coincide.</Text>
    </Section>
  );
}

const projectionSteps = ["Global embedding", "Linear + reshape", "Layer normalization"];
const global: Point = [-2.4, 0, 0];
const tokens: Point[] = [[1.1, 1.25, -0.8], [1.5, 0.4, 0.7], [1.65, -0.32, -0.75], [1.15, -1.05, 0.7]];

function ProjectionPlayground() {
  const [step, setStep] = useState(projectionSteps[0]);
  const index = projectionSteps.indexOf(step);
  return (
    <Section heading="Turn one CLIP embedding into four tokens"
      caption="Toy 3D diagram. Points represent whole vectors. Their coordinates illustrate the data flow.">
      <Segmented options={projectionSteps} value={step} onChange={setStep} />
      <TrajectoryScene paths={[
        { color: textColor, points: [global] },
        ...(index >= 1 ? tokens.map((point) => ({ color: imageColor, points: [global, point] })) : []),
        ...(index === 2 ? tokens.map((point): { color: string; points: Point[] } => ({
          color: sumColor, points: [point, [point[0] + 0.7, point[1], point[2]]],
        })) : []),
      ]} description={step} />
      <Text>{[
        "The frozen image encoder produces a single global vector for the whole reference.",
        "A learned linear layer outputs enough coordinates to reshape into four vectors, each with the text feature width.",
        "Layer normalization acts on each token’s features. The four resulting vectors feed the learned image key and value projections.",
      ][index]}</Text>
    </Section>
  );
}

const prompts = ["In a snowy forest", "As a pencil sketch", "On a sunny beach"];
const references = ["Ceramic fox", "Glass whale"];
const weights = ["0", "0.5", "1.0"];

function PromptPlayground() {
  const [reference, setReference] = useState(references[0]);
  const [prompt, setPrompt] = useState(prompts[0]);
  const [weight, setWeight] = useState(weights[1]);
  return (
    <Section heading="Compose an image and text prompt"
      caption="Illustrative prompt recipe. The controls describe conditioning choices and generate no images or similarity scores.">
      <p>Reference image</p>
      <Segmented options={references} value={reference} onChange={setReference} />
      <p>Written prompt</p>
      <Segmented options={prompts} value={prompt} onChange={setPrompt} />
      <p>Image weight λ</p>
      <Segmented options={weights} value={weight} onChange={setWeight} />
      <div aria-live="polite">
        <p><strong>{reference}</strong> · <code>{prompt}</code> · λ = {weight}</p>
        <Text>{weight === "0"
          ? "Only the written prompt contributes to attention."
          : "The reference contributes visual cues and the text requests a change. At the higher weight, the reference contributes a larger attention term. The resulting resemblance depends on the prompt, reference and model."}</Text>
      </div>
    </Section>
  );
}

const quiz = [
  { question: "What happens when a new reference arrives?", options: ["Fine-tune the U-Net", "Encode it using the existing adapter pipeline", "Learn a new text embedding"], answer: 1, explanation: "The image encoder and trained adapter can process a new reference at inference." },
  { question: "How many image tokens does the base adapter use?", options: ["Four", "Sixteen", "One per pixel"], answer: 0, explanation: "A trainable linear layer and layer normalization produce four text-width tokens." },
  { question: "What do the attention branches share?", options: ["The key projection", "One softmax", "The query"], answer: 2, explanation: "Both use the same frozen query projection, with separate keys, values and normalizations." },
  { question: "What does λ = 0 recover?", options: ["Original text-to-image attention", "Image-only attention", "An empty prompt"], answer: 0, explanation: "The sum loses its image term and keeps the original text term." },
  { question: "What does the reported CLIP-I measure compare?", options: ["Generated images and reference captions", "Generated images and reference images", "Human ratings of generated images"], answer: 1, explanation: "CLIP-I compares image embeddings. CLIP-T uses the reference captions." },
  { question: "What trade-off did the fine-grained variant show?", options: ["The text encoder needed fine-tuning", "The reference layout always disappeared", "Better reference consistency could reduce diversity"], answer: 2, explanation: "Grid features can retain spatial structure and constrain the variety of results." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="49-ip-adapter" picks={picks} answers={answers} />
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
  ["decoupled-cross-attention", "image-prompt-weight", "global-image-embedding"].includes(id));

export default function IPAdapterInteractive() {
  return (
    <Page title="Explore IP-Adapter">
      <AttentionPlayground />
      <ProjectionPlayground />
      <PromptPlayground />
      <Section heading="What the paper actually claimed" caption="Sections 3–5, Table 1, and Figures 3 and 8–11.">
        <Text>The Stable Diffusion v1.5 U-Net and text encoder stay frozen, along with the OpenCLIP ViT-H/14 image encoder. The projection network and image key/value projections across 16 attention layers add about 22M trainable parameters. The authors report training on about 10M image–text pairs for 1M steps on eight V100 GPUs, with a batch size of eight per GPU and the usual squared noise prediction loss.</Text>
        <Text>Table 1 uses the 5,000-image COCO 2017 validation set and four image-conditioned generations per reference, for 20,000 per method. CLIP-I measures resemblance to the reference image. CLIP-T is CLIPScore against the reference captions, which were used for scoring. Both metrics use CLIP ViT-L/14.</Text>
        <Table columns={["Method", "Trainable parameters", "CLIP-T ↑", "CLIP-I ↑"]} rows={[
          ["IP-Adapter", "22M", "0.588", "0.828"],
          ["SD Image Variations", "860M", "0.548", "0.760"],
          ["SD unCLIP", "870M", "0.584", "0.810"],
          ["Versatile Diffusion", "860M", "0.587", "0.830"],
          ["Uni-ControlNet (Global Control)", "47M", "0.506", "0.736"],
          ["Open unCLIP", "893M", "0.608", "0.858"],
          ["Kandinsky-2-1", "1229M", "0.599", "0.855"],
        ]} />
        <Text>The image-only results use an empty text prompt and λ = 1 for IP-Adapter. In Figure 3 the authors present a selected example from four samples per method and reference. Figures 8–9 show multimodal examples. The paper reports no formal human preference evaluation. Figure 10 compares the decoupled model with a concatenation baseline after 200,000 steps each and presents qualitative improvements in quality and reference consistency.</Text>
        <Text>Section 4.4.2 also tests a fine-grained variant. A lightweight transformer uses 16 learnable tokens to read the penultimate CLIP grid features. Figure 11 shows stronger reference consistency alongside a tendency to inherit spatial layout, which can reduce diversity. The paper concludes that exact subject fidelity remains difficult.</Text>
        <p><a href="https://arxiv.org/pdf/2308.06721#page=8">Read Table 1 and the experiments</a></p>
        <p><a href="https://github.com/tencent-ailab/IP-Adapter/blob/main/ip_adapter-plus_demo.ipynb">See the authors’ IP-Adapter-Plus demo for fine-grained features</a></p>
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
