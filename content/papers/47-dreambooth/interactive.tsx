"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { glossary } from "@/content/study";

type Point = [number, number, number];
const subjectColor = "#64e6d0";
const priorColor = "#ffd078";
const violet = "#b6a1ff";

const modes = ["Personalized", "Class only"];
const contexts = ["on a beach", "in a snowy park", "in a watercolor painting"];
const poses: Point[] = [[1.8, 1, -0.8], [2, -0.4, 0.4], [1.4, 0.6, 1.4]];

function PromptComposer() {
  const [mode, setMode] = useState(modes[0]);
  const [context, setContext] = useState(contexts[0]);
  const personalized = mode === modes[0];
  const endpoint = poses[contexts.indexOf(context)];
  const classPoint: Point = [-1.4, 0, 0];
  const identityPoint: Point = [0, 0.8, -0.5];

  return (
    <Section heading="Compose a subject prompt"
      caption="Toy 3D diagram. Gold marks the class, teal marks the subject binding, and purple marks the scene or style. Positions illustrate prompt ingredients.">
      <Segmented options={modes} value={mode} onChange={setMode} />
      <Segmented options={contexts} value={context} onChange={setContext} />
      <p aria-live="polite"><code>a {personalized && "[V] "}dog {context}</code></p>
      <TrajectoryScene paths={[
        { color: priorColor, points: [classPoint] },
        ...(personalized ? [{ color: subjectColor, points: [classPoint, identityPoint] }] : []),
        { color: violet, points: [personalized ? identityPoint : classPoint, endpoint] },
      ]} description={personalized ? "The dog class connects through the subject identifier to the new context." : "The dog class connects directly to the new context."} />
      <Text>{personalized
        ? "The identifier recalls the particular dog learned from the reference photos. The rest of the prompt supplies the context."
        : "The generic class prompt can draw different dogs if the model retains its class prior."}</Text>
    </Section>
  );
}

function PriorPlayground() {
  const [weight, setWeight] = useState(0);
  const spread = 0.12 + 0.88 * weight;
  const classSamples = Array.from({ length: 10 }, (_, index): Point => {
    const angle = index * 2.4;
    return [-1 + spread * (1 + Math.cos(angle) * 1.65), spread * Math.sin(angle), spread * Math.cos(angle * 2)];
  });
  const subjectViews = Array.from({ length: 5 }, (_, index): Point =>
    [-1.3, 0.85 + spread * (index - 2) * 0.25, spread * (index - 2) * 0.48]);

  return (
    <Section heading="Give the class examples more weight"
      caption="Toy 3D samples. Gold marks generic outputs, teal marks personalized views, and purple marks the reference subject. This slider illustrates the ablation qualitatively with invented positions.">
      <label>Prior weight λ = {weight.toFixed(2)}{" "}
        <input type="range" min="0" max="1" step="0.05" value={weight} onChange={(event) => setWeight(Number(event.target.value))} />
      </label>
      <p><code>L = L_subject + λ × L_prior</code></p>
      <Text>Each branch contributes a noise-level-weighted squared error between the denoiser’s clean-image estimate and its clean target. The paper’s Equation 2 averages the sum over training examples and noise.</Text>
      <TrajectoryScene paths={[
        ...classSamples.map((point) => ({ color: priorColor, points: [point] })),
        ...subjectViews.map((point) => ({ color: subjectColor, points: [point] })),
        { color: violet, points: [[-1.3, 0, 0]] },
      ]} description={`Toy prior weight ${weight.toFixed(2)}. Both class outputs and personalized viewpoints spread out as weight increases.`} />
      <Text>{weight === 0
        ? "The subject photos supply all the supervision. Generic outputs cluster around the subject and personalized views repeat."
        : "The model also rehearses the plain class caption. Generic outputs spread out and the subject appears in more varied views."}</Text>
    </Section>
  );
}

const results = [
  { name: "DreamBooth (Imagen)", scores: [0.696, 0.812, 0.306] },
  { name: "DreamBooth (Stable Diffusion)", scores: [0.668, 0.803, 0.305] },
  { name: "Textual Inversion (Stable Diffusion)", scores: [0.569, 0.780, 0.255] },
];

const metrics = ["DINO", "CLIP-I", "CLIP-T"];
const definitions = [
  "Mean pairwise cosine similarity between generated and reference images using self-supervised ViT-S/16 DINO features.",
  "Mean pairwise cosine similarity between generated and reference images using CLIP image embeddings.",
  "Mean cosine similarity between the generated image and prompt in CLIP’s joint embedding space.",
];

function FidelityExplorer() {
  const [metric, setMetric] = useState(metrics[0]);
  const index = metrics.indexOf(metric);
  return (
    <Section heading="Compare subject and prompt fidelity" caption="Measured scores from Table 1. Higher is better within each metric.">
      <Segmented options={metrics} value={metric} onChange={setMetric} />
      <Text>{definitions[index]}</Text>
      <div aria-live="polite">
        {results.map(({ name, scores }) => (
          <p key={name}>
            <label>{name}{" "}<meter min={0} max={1} value={scores[index]} />{" "}{scores[index].toFixed(3)}</label>
          </p>
        ))}
      </div>
    </Section>
  );
}

const quiz = [
  { question: "What does [V] represent in a personalized prompt?", options: ["The noise level", "A rare identifier for the reference subject", "A pose control"], answer: 1, explanation: "The short rare-token sequence is associated with that instance by fine-tuning." },
  { question: "What does the word “dog” contribute in “a [V] dog”?", options: ["The pretrained class knowledge", "The dog’s name", "A particular background"], answer: 0, explanation: "It lets the model use existing knowledge of dog shapes, poses, and appearances." },
  { question: "Where do the class targets come from?", options: ["Crops of the subject photos", "Human ratings", "The original frozen generator"], answer: 2, explanation: "The frozen model samples generic examples using the plain class prompt." },
  { question: "What would be a sign of language drift?", options: ["Generic dog prompts start showing the reference dog", "A personalized prompt draws the reference dog", "A new scene changes the lighting"], answer: 0, explanation: "The meaning of the plain class word has narrowed toward the personalized instance." },
  { question: "Which measure compares an image with its prompt?", options: ["DINO", "CLIP-T", "CLIP-I"], answer: 1, explanation: "CLIP-T compares text and image embeddings. DINO and CLIP-I compare images with references." },
  { question: "What happened with prior preservation in the Imagen ablation?", options: ["DINO, CLIP-I, and diversity all increased", "Generic outputs looked more like the reference", "Language drift fell and diversity increased"], answer: 2, explanation: "PRES fell from 0.664 to 0.493 and DIV rose from 0.371 to 0.391, while DINO fell slightly." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="47-dreambooth" picks={picks} answers={answers} />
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

const terms = glossary.filter(({ id }) => [
  "subject-driven-generation", "rare-token-identifier", "language-drift",
  "prior-preservation", "dreambooth-dino", "clip-i-clip-t",
].includes(id));

export default function DreamBoothInteractive() {
  return (
    <Page title="Explore DreamBooth">
      <PromptComposer />
      <PriorPlayground />
      <FidelityExplorer />
      <Section heading="What the paper actually claimed" caption="Main results and ablations from Tables 1–4.">
        <p>DreamBooth typically uses 3–5 training photos. The <a href="https://github.com/google/dreambooth#dataset">released dataset</a> has 30 subjects in 15 classes, with 21 objects and 9 pets. The paper evaluates 25 prompts per subject and four generations per prompt, or 3,000 outputs per method.</p>
        <Table columns={["Method", "DINO ↑", "CLIP-I ↑", "CLIP-T ↑"]} rows={[
          ...results.map(({ name, scores }) => [name, ...scores.map((score) => score.toFixed(3))]),
          ["Real images", "0.774", "0.885", "—"],
        ]} />
        <Text>On Stable Diffusion, DreamBooth updates generator weights. The Textual Inversion baseline learns an embedding while keeping the generator frozen. DreamBooth with Imagen scored highest among the generated results in Table 1. The comparison evaluates the two implementations with their respective backbones.</Text>
        <Table columns={["Stable Diffusion human comparisons", "Subject fidelity", "Prompt fidelity"]} rows={[
          ["DreamBooth", "68%", "81%"],
          ["Textual Inversion", "22%", "12%"],
          ["Undecided", "10%", "7%"],
        ]} />
        <Text>Each study used 72 raters and 1,800 answers across 600 image pairs. Raters chose which sample preserved identity or matched the supplied caption, depending on the study.</Text>
        <Table columns={["Imagen ablation", "PRES ↓", "DIV ↑", "DINO ↑", "CLIP-I ↑", "CLIP-T ↑"]} rows={[
          ["Without prior loss", "0.664", "0.371", "0.712", "0.828", "0.306"],
          ["With prior loss", "0.493", "0.391", "0.684", "0.815", "0.308"],
        ]} />
        <Text>The ablation uses 15 subjects. Lower PRES means outputs from the plain class prompt look less like the personalized subject in DINO space. Higher DIV indicates more perceptual variation among outputs for the same personalized prompt. In the separate five-subject class-noun ablation, a correct noun scored 0.744 DINO, versus 0.454 for an incorrect noun and 0.303 with no noun.</Text>
        <Text>The method can still lose fine subject details, inherit the pretrained model’s limitations, or fail to follow unusual edits. A small or repetitive reference set can make it hard to separate identity from context.</Text>
        <p><a href="https://arxiv.org/pdf/2208.12242">Read Sections 3–5 and the supplement for the objective, evaluation, and limitations</a></p>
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
