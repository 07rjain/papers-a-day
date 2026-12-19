"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { glossary } from "@/content/study";

type Point = [number, number, number];
const learned = "#64e6d0";
const frozen = "#a9b5ff";
const reference = "#ffd078";
const target: Point = [1.5, 0.6, -0.5];
const start: Point = [-1.7, -0.6, 0.8];
const iterations = Array.from({ length: 13 }, (_, step): Point =>
  target.map((coordinate, axis) => coordinate + (start[axis] - coordinate) * 0.76 ** step) as Point);
const concept: Point[] = [[1.6, 0.73, -0.32], [1.7, 0.36, -0.62], [1.3, 0.68, -0.74], [1.4, 0.44, -0.4]];

function EmbeddingPlayground() {
  const [step, setStep] = useState(0);
  return (
    <Section heading="Move one embedding"
      caption="Toy 3D embedding space. Gold points mark example concept targets. Teal tracks the learned vector and purple marks fixed vocabulary examples. Real training uses a denoising loss, and the coordinates and update counts here are invented.">
      <label>Toy gradient steps · {step}{" "}
        <input type="range" min={0} max={12} value={step} onChange={(event) => setStep(Number(event.target.value))} />
      </label>
      <TrajectoryScene paths={[
        ...concept.map((point) => ({ color: reference, points: [point] })),
        { color: frozen, points: [[-1.6, 1, -0.4]] },
        { color: frozen, points: [[-0.8, -0.9, -1.1]] },
        { color: learned, points: iterations.slice(0, step + 1) },
      ]} description={`Toy step ${step} of 12. The input embedding moves toward the concept cluster while other embeddings stay fixed.`} />
      <Text>The toy update takes a step toward the gold cluster. In the paper, the vector moves in the direction that reduces noise prediction error. The U-Net and text encoder still compute the gradient while their weights stay fixed.</Text>
    </Section>
  );
}

const wordChoices = ["One word", "Two words", "Three words"];
const figureScores = [[0.79, 0.27], [0.80, 0.24], [0.80, 0.24]];

function TradeOff() {
  const [choice, setChoice] = useState(wordChoices[0]);
  const [likeness, editability] = figureScores[wordChoices.indexOf(choice)];
  return (
    <Section heading="Compare likeness and editability"
      caption="Approximate CLIP scores read from Figure 10(a), rounded to two decimals. Higher is better within each measure.">
      <Segmented options={wordChoices} value={choice} onChange={setChoice} />
      <div aria-live="polite">
        <p><label>Image similarity{" "}<meter min={0} max={1} value={likeness} />{" "}≈{likeness.toFixed(2)}</label></p>
        <p><label>Text similarity{" "}<meter min={0} max={1} value={editability} />{" "}≈{editability.toFixed(2)}</label></p>
        <Text>{choice === wordChoices[0]
          ? "The single-word setup kept concept similarity close to the multi-word results and followed the requested edits more closely."
          : "The extra vector capacity gave a small gain in concept similarity in this experiment, alongside a larger drop in editability."}</Text>
      </div>
    </Section>
  );
}

const concepts = ["Object", "Style"];
const settings = ["Moon", "Beach", "Forest"];
const contextPoints: Point[] = [[1.6, 0.8, -0.9], [1.7, -0.6, 0.2], [1.1, 0.4, 1.4]];

function PromptComposer() {
  const [kind, setKind] = useState(concepts[0]);
  const [setting, setSetting] = useState(settings[0]);
  const location = setting.toLowerCase();
  const isObject = kind === concepts[0];
  const prompt = isObject ? `a photo of S* on the ${location}` : `a landscape of the ${location} in the style of S*`;
  const embedding: Point = isObject ? [-0.5, 0.75, -0.3] : [-0.5, -0.6, 0.65];
  return (
    <Section heading="Put the pseudo-word in a new sentence"
      caption="Toy 3D prompt diagram. Teal shows the chosen learned embedding and purple shows the requested setting. Lines show the ingredients of the prompt.">
      <Segmented options={concepts} value={kind} onChange={setKind} />
      <Segmented options={settings} value={setting} onChange={setSetting} />
      <p aria-live="polite"><code>{prompt}</code></p>
      <TrajectoryScene paths={[
        { color: learned, points: [embedding] },
        { color: frozen, points: [embedding, contextPoints[settings.indexOf(setting)]] },
      ]} description={`A learned ${kind.toLowerCase()} embedding paired with the ${location} setting.`} />
      <Text>{isObject
        ? "Here S* could name a specific teapot. Changing the setting words keeps the same learned teapot vector."
        : "Here S* refers to a different embedding learned from examples of a visual style. The rest of the prompt supplies the scene."}</Text>
    </Section>
  );
}

const quiz = [
  { question: "What does the optimizer change?", options: ["The U-Net weights", "The new token’s input embedding", "Every word vector"], answer: 1, explanation: "The optimizer updates v*, the vector looked up for S*." },
  { question: "Where does v* usually start?", options: ["At the embedding of a coarse descriptor", "At the decoded image", "At the CLIP image score"], answer: 0, explanation: "A familiar word such as sculpture gives optimization a starting point." },
  { question: "What supplies the training signal?", options: ["A human ranking", "A caption classification error", "Squared noise prediction error"], answer: 2, explanation: "Compare the noise sampled for the reference latent with the frozen U-Net’s prediction." },
  { question: "How do you request a different setting after training?", options: ["Reuse S* and change the surrounding prompt", "Retrain the U-Net", "Replace S* with random noise"], answer: 0, explanation: "The learned embedding carries the concept while other words describe its context." },
  { question: "How did one word compare with the multi-word variants?", options: ["Likeness collapsed", "Likeness was comparable and editability was higher", "Both scores were identical"], answer: 1, explanation: "Figure 10 shows one word at a better point for following edits with similar concept likeness." },
  { question: "What can a strong CLIP reconstruction score miss?", options: ["The number of text tokens", "The size of the training set", "Mistakes in exact shape"], answer: 2, explanation: "CLIP measures semantic similarity and can overlook shape differences." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="48-textual-inversion" picks={picks} answers={answers} />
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
  ["pseudo-word", "embedding-lookup", "reconstruction-editability"].includes(id));

export default function TextualInversionInteractive() {
  return (
    <Page title="Explore Textual Inversion">
      <EmbeddingPlayground />
      <TradeOff />
      <PromptComposer />
      <Section heading="What the paper actually claimed" caption="Sections 3–6 and Figure 10.">
        <Text>Reference sets typically contained 3–5 images. The authors report 5,000 optimization steps and roughly two hours per concept in their setup. They tested two- and three-word embeddings, as well as a progressive variant that added vectors after 2,000 and 4,000 steps.</Text>
        <Text>For reconstruction, the authors averaged pairwise CLIP image cosine similarities between 64 generated variations per concept and the training images. For editability, they generated 64 samples per prompt with 50 DDIM steps and compared the average CLIP image embedding to the CLIP embedding of the prompt with S* omitted.</Text>
        <Table columns={["Figure 10(a) setup", "Image similarity ≈", "Text similarity ≈"]} rows={[
          ["One word (default)", "0.79", "0.27"],
          ["Three words", "0.80", "0.24"],
          ["One word (low learning rate)", "0.77", "0.27"],
          ["One word (high learning rate)", "0.80", "0.26"],
          ["Image-only reference", "0.78", "0.18"],
          ["Prompt-only reference", "0.45", "0.29"],
        ]} />
        <Text>The plotted similarities above are estimates from the axes. Two questionnaires asked respondents to rank five methods by likeness to four reference images or by match to a scene description. The study collected 600 responses per questionnaire, or 1,200 total. Human rankings showed a similar trade-off. Exact shape remains hard to capture, and CLIP similarity can miss shape errors.</Text>
        <p><a href="https://arxiv.org/pdf/2208.01618#page=13">Read Figure 10 and the evaluation in the paper</a></p>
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
