"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { Scene } from "@/components/study/BlockScene";
import { QuizSync } from "@/components/study/progress";

const imageColor = "#6edcff";
const textColor = "#c5a5ff";
const matchColor = "#a9e77a";

const batch = ["Dog", "Kite", "Train"];
const toyCosines = [[0.88, 0.21, 0.38], [0.15, 0.91, 0.25], [0.28, 0.36, 0.82]];
const directions = ["Image → text", "Text → image"];

function probabilities(scores: number[], temperature: number) {
  const weights = scores.map((score) => Math.exp(score / temperature));
  const sum = weights.reduce((total, weight) => total + weight, 0);
  return weights.map((weight) => weight / sum);
}

function MatrixPlayground() {
  const [temperature, setTemperature] = useState(0.25);
  const [direction, setDirection] = useState(directions[0]);
  const [example, setExample] = useState(batch[0]);
  const selected = batch.indexOf(example);
  const rowProbabilities = toyCosines.map((row) => probabilities(row, temperature));
  const columnProbabilities = batch.map((_, j) => probabilities(toyCosines.map((row) => row[j]), temperature));
  const active = direction === directions[0] ? rowProbabilities[selected] : columnProbabilities[selected];
  const loss = [...rowProbabilities, ...columnProbabilities]
    .reduce((total, choices, i) => total - Math.log(choices[i % batch.length]), 0) / (2 * batch.length);

  return (
    <Section heading="Read the similarity matrix" caption="Toy batch. Each cell is an invented cosine similarity between an image and a caption.">
      <Table columns={["Image / caption", ...batch]} rows={toyCosines.map((row, i) => [
        batch[i], ...row.map((score, j) => `${score.toFixed(2)}${i === j ? " (pair)" : ""}`),
      ])} />
      <Segmented options={directions} value={direction} onChange={setDirection} />
      <Segmented options={batch} value={example} onChange={setExample} />
      <p><label>Temperature τ · {temperature.toFixed(2)}{" "}
        <input type="range" min="0.05" max="1" step="0.05" value={temperature}
          onChange={(event) => setTemperature(event.currentTarget.valueAsNumber)} />
      </label></p>
      <Scene blocks={active.map((probability, index) => ({
        x: (index - 1) * 1.65,
        height: 0.05 + probability * 2,
        color: index === selected ? matchColor : direction === directions[0] ? textColor : imageColor,
      }))} description={`${direction} for ${example}. Bars from left to right: ${batch.map((name, i) =>
        `${name} ${(active[i] * 100).toFixed(1)}%`).join(", ")}. Symmetric loss: ${loss.toFixed(3)}.`} />
      <Text>Divide the cosine scores by τ and apply softmax to the selected row or column. The loss is the average of −log(probability of the original pair) across all rows and columns. Lowering τ sharpens the probabilities while leaving the cosine scores intact.</Text>
    </Section>
  );
}

const stages = ["Before alignment", "After alignment"];

function EmbeddingPlayground() {
  const [stage, setStage] = useState(stages[0]);
  const aligned = stage === stages[1];
  return (
    <Section heading="Bring images and captions into alignment"
      caption="Toy view from above a shared space. Blue marks images, purple marks captions. The pairs are dog, kite and train from left to right.">
      <Segmented options={stages} value={stage} onChange={setStage} />
      <Scene blocks={batch.flatMap((_, i) => {
        const x = (i - 1) * 2;
        return [
          { x, z: 0.7, height: 0.65, color: imageColor },
          { x: aligned ? x : -(x * 0.8), z: aligned ? -0.15 : -1.7, height: 0.65, color: textColor },
        ];
      })} description={aligned
        ? "Each caption now sits behind its paired image. The alignment shown is illustrative."
        : "Captions are farther away and their left-to-right order is reversed."} />
      <Text>This sketch uses distance to show alignment. CLIP compares the directions of normalized vectors using cosine similarity.</Text>
    </Section>
  );
}

const promptStyles = ["Bare labels", "Photo template", "Pet context"];
const classNames = ["Boxer", "Pug", "Runner"];
const promptScores = [[0.52, 0.57, 0.38], [0.59, 0.56, 0.34], [0.82, 0.63, 0.32]];

function PromptPlayground() {
  const [style, setStyle] = useState(promptStyles[1]);
  const index = promptStyles.indexOf(style);
  const scores = promptScores[index];
  const winner = scores.indexOf(Math.max(...scores));
  return (
    <Section heading="Build a classifier from prompts"
      caption="Toy example. The input is a boxer dog photo. Similarities are illustrative and do not come from a CLIP run.">
      <Segmented options={promptStyles} value={style} onChange={setStyle} />
      <Table columns={["Text sent to the encoder", "Cosine similarity"]} rows={classNames.map((name, i) => [
        [name.toLowerCase(), `a photo of a ${name.toLowerCase()}`,
          `a photo of a ${name.toLowerCase()}${i < 2 ? ", a type of pet" : ", a type of athlete"}`][index],
        scores[i].toFixed(2),
      ])} />
      <p aria-live="polite"><strong>Predicted class.</strong> {classNames[winner]}</p>
      <Text>Changing the wording changes the class vectors. The image vector stays fixed. With an ensemble, encode multiple phrasings for each class and average their embeddings before scoring.</Text>
    </Section>
  );
}

const quiz = [
  { question: "Where are the original image–caption pairs in the batch matrix?", options: ["On the diagonal", "In the first row", "In the last column"], answer: 0, explanation: "Images and captions use the same pair order, so their indices agree along the diagonal." },
  { question: "Which directions contribute to CLIP’s training loss?", options: ["Image to text only", "Both image to text and text to image", "Text to image only"], answer: 1, explanation: "The row loss picks a caption for each image, and the column loss picks an image for each caption." },
  { question: "What happens when the temperature decreases?", options: ["The cosine scores change", "The softmax gets flatter", "The softmax gets sharper"], answer: 2, explanation: "Dividing by a smaller temperature magnifies gaps between logits before softmax." },
  { question: "How do you add a zero-shot class?", options: ["Encode a description for the new class", "Train a new image encoder", "Label a fixed number of photos"], answer: 0, explanation: "The text encoder supplies the class vector. Both encoders stay fixed." },
  { question: "What does CLIP average when ensembling prompts?", options: ["Input pixels", "Text embeddings for each class", "Predicted class IDs"], answer: 1, explanation: "The average embedding represents the class, so the classifier can reuse one vector per class." },
  { question: "Which model matched CLIP’s 76.2% ImageNet result in the headline comparison?", options: ["ViT-H/14", "Visual N-Grams", "The original supervised ResNet-50"], answer: 2, explanation: "Section 3.1.3 cites the original ResNet-50. Figure 13 separately uses ResNet-101 to compare robustness under distribution shift." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="31-clip" picks={picks} answers={answers} />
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

export default function ClipInteractive() {
  return (
    <Page title="Explore CLIP">
      <MatrixPlayground />
      <EmbeddingPlayground />
      <PromptPlayground />
      <Section heading="What the paper actually claimed">
        <Text>The training set contained 400 million web image–text pairs (§2.2). In the Figure 2 comparison, matching pairs was 4× as efficient as predicting a bag of words, measured by how quickly ImageNet zero-shot accuracy improved with images processed.</Text>
        <Text>The best zero-shot CLIP reached 76.2% ImageNet top-1 accuracy, matching the original supervised ResNet-50 (§3.1.3). The default photo template improved ImageNet accuracy by 1.3 percentage points over bare labels. Ensembling 80 prompts added another 3.5 points over the single template (§3.1.4).</Text>
        <Table columns={["Benchmark (Figure 13)", "Supervised ResNet-101", "Zero-shot CLIP"]} rows={[
          ["ImageNet", "76.2%", "76.2%"],
          ["ImageNetV2", "64.3%", "70.1%"],
          ["ImageNet-R", "37.7%", "88.9%"],
          ["ObjectNet", "32.6%", "72.3%"],
          ["ImageNet Sketch", "25.2%", "60.2%"],
          ["ImageNet-A", "2.7%", "77.1%"],
        ]} />
        <Text>Figure 13 compares models that start at the same ImageNet accuracy. CLIP performed better on the natural shifts shown here, but the paper also reports weaknesses on specialized tasks such as counting and recognizing satellite imagery (Figure 5).</Text>
        <p><a href="https://arxiv.org/pdf/2103.00020">Read Figures 2, 3, 5 and 13 and Sections 2.2 and 3.1 (PDF)</a></p>
      </Section>
      <Quiz />
    </Page>
  );
}
