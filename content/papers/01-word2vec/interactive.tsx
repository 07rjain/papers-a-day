"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { Scene } from "@/components/study/BlockScene";
import { QuizSync } from "@/components/study/progress";
import { WordMap3D } from "./WordMap3D";

const CONTEXT = "#62d7f3";
const CENTER = "#bca4ff";
const MUTED = "#526079";
const tokens = ["my", "small", "puppy", "loves", "to", "chase", "balls"];
const radii = ["1", "2", "3"] as const;
const models = ["CBOW", "Skip-gram"] as const;

function ContextWindow() {
  const [center, setCenter] = useState("puppy");
  const [radius, setRadius] = useState<(typeof radii)[number]>("2");
  const [model, setModel] = useState<(typeof models)[number]>("CBOW");
  const centerIndex = tokens.indexOf(center);
  const isContext = (index: number) => index !== centerIndex && Math.abs(index - centerIndex) <= Number(radius);
  const context = tokens.filter((_, index) => isContext(index));
  const cbow = model === "CBOW";
  const rows = cbow ? [[context.join(" + "), center]] : context.map((word) => [center, word]);

  return (
    <Section heading="Slide the context window" caption="Toy sentence. Choose the center word and the number of neighbors on each side.">
      <Segmented options={tokens} value={center} onChange={setCenter} />
      <Segmented options={radii.map((value) => ({ value, label: `Radius ${value}` }))} value={radius} onChange={setRadius} />
      <Segmented options={[...models]} value={model} onChange={setModel} />
      <Scene blocks={tokens.map((_, index) => ({
        x: (index - 3) * 0.85,
        z: index === centerIndex ? (cbow ? -0.7 : 0.7) : isContext(index) ? (cbow ? 0.7 : -0.7) : 0,
        height: index === centerIndex || isContext(index) ? 0.7 : 0.16,
        color: index === centerIndex ? CENTER : isContext(index) ? CONTEXT : MUTED,
      }))} description={`Purple is the center (${center}). Blue marks the context (${context.join(", ")}). The near row gives the input and the far row gives the target.`} />
      <Table columns={["Input", "Prediction target"]} rows={rows} />
      <Text>{cbow
        ? "CBOW averages the blue vectors and makes a single prediction. Their order does not affect the average."
        : `Skip-gram makes ${context.length} predictions from the purple vector, one for each blue word. At a sentence boundary, fewer words are available.`}</Text>
    </Section>
  );
}

const quiz = [
  { question: "What supplies the training targets?", options: ["Hand-labeled synonyms", "Words from the training text", "A dictionary of definitions"], answer: 1, explanation: "A window over the text supplies both the center and the context words." },
  { question: "What is CBOW trying to predict?", options: ["The center word", "Each neighbor separately", "The order of the neighbors"], answer: 0, explanation: "It averages neighboring vectors to predict the center." },
  { question: "What does Skip-gram use as input?", options: ["A sentence embedding", "An average of neighbors", "The center word"], answer: 2, explanation: "It uses the center to predict the surrounding words separately." },
  { question: "Which offset is added to king in the toy example?", options: ["king − queen", "woman − man", "man − woman"], answer: 1, explanation: "The vector from man to woman is applied at king. The resulting direction is close to queen in the toy space." },
  { question: "How did the paper rank analogy candidates?", options: ["By cosine similarity", "By corpus frequency", "By spelling overlap"], answer: 0, explanation: "It compares directions and excludes the input words from the search." },
  { question: "Which model led on semantic analogies in Table 3?", options: ["CBOW", "The recurrent language model", "Skip-gram"], answer: 2, explanation: "On the same training data and at the same vector size, Skip-gram scored 55% on semantic questions. CBOW led on syntactic questions at 64%." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="01-word2vec" picks={picks} answers={answers} />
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

export default function Word2VecInteractive() {
  return (
    <Page title="Explore Word2Vec">
      <ContextWindow />
      <Section heading="Explore word vectors and analogy offsets" caption="Drag to rotate. Try king − man + woman, then change one input and see which word wins.">
        <WordMap3D />
      </Section>
      <Section heading="What the paper actually claimed">
        <Text>Section 3 drops the nonlinear hidden layer of earlier neural language models. For the matched comparison in Table 3, all four models used 640-dimensional vectors and the same 320 million training words. The authors scored exact top answers on 8,869 semantic and 10,675 syntactic questions.</Text>
        <Table columns={["Model", "Semantic accuracy", "Syntactic accuracy"]} rows={[
          ["Recurrent NNLM", "9%", "36%"],
          ["Feedforward NNLM", "23%", "53%"],
          ["CBOW", "24%", "64%"],
          ["Skip-gram", "55%", "59%"],
        ]} />
        <Text>Tables 4 and 5 also report three-pass runs on 783 million words with 300-dimensional vectors.</Text>
        <Table columns={["Model", "Semantic accuracy", "Syntactic accuracy", "Overall accuracy", "Training days"]} rows={[
          ["CBOW", "15.5%", "53.1%", "36.1%", "1"],
          ["Skip-gram", "50.0%", "55.9%", "53.3%", "3"],
        ]} />
        <Text>Table 5 reports that one pass of 300-dimensional CBOW over 1.6 billion words took 0.6 days and scored 36.1% overall. Three passes over 783 million words took 1 day and reached the same score.</Text>
        <Text>On Google News, Table 6 compares distributed training on 6 billion words. The baseline used smaller vectors, and the reported CPU core counts are estimates.</Text>
        <Table columns={["Model", "Dimensions", "Days × CPU cores", "Overall accuracy"]} rows={[
          ["Feedforward NNLM", "100", "14 × 180", "50.8%"],
          ["CBOW", "1,000", "2 × 140", "63.7%"],
          ["Skip-gram", "1,000", "2.5 × 125", "65.6%"],
        ]} />
        <p><a href="https://arxiv.org/pdf/1301.3781">Read Sections 3–4 and Tables 3, 5 and 6 (PDF)</a></p>
      </Section>
      <Quiz />
    </Page>
  );
}
