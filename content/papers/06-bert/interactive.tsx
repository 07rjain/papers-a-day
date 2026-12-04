"use client";

import { Button, Callout, LinkCards, Page, Section, Segmented, Steps, Table, Text, useState } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";

const CORRUPTIONS = [
  { value: "mask", label: "[MASK]", input: "[MASK]", frequency: "80%" },
  { value: "random", label: "Random token", input: "piano", frequency: "10%" },
  { value: "same", label: "Unchanged", input: "summit", frequency: "10%" },
];

const PAIRS = [
  { value: "follows", label: "Actual next span", input: "From the top, they could see the whole valley.", target: "IsNext" },
  { value: "random", label: "Random span", input: "The bakery sells rye bread.", target: "NotNext" },
];

const TASKS = [
  {
    value: "sentiment",
    label: "Sentiment",
    input: "[CLS] the view was wonderful [SEP]",
    readout: "The final [CLS] vector feeds a classifier.",
    output: "Positive",
  },
  {
    value: "qa",
    label: "Question answering",
    input: "[CLS] where did the hikers go ? [SEP] the hikers reached the summit . [SEP]",
    readout: "The passage token vectors feed start and end scorers.",
    output: "the summit",
  },
];

const QUIZ = [
  {
    question: "Where can BERT use both left and right context?",
    options: ["Only when choosing the final label", "In every encoder layer", "Only at [SEP]"],
    answer: 1,
    why: "Each encoder layer can mix information from tokens on either side of a position.",
  },
  {
    question: "Why replace a target token with [MASK]?",
    options: ["To hide the answer and make context useful", "To remove that position from the sequence", "To block all tokens to its right"],
    answer: 0,
    why: "The placeholder keeps the position visible while hiding the original token the model should recover.",
  },
  {
    question: "When a selected token is replaced with a random one, what is the target?",
    options: ["The random token", "A separator token", "The original token"],
    answer: 2,
    why: "The original token supplies the label for every selected position, including positions where the input was changed or kept as is.",
  },
  {
    question: "What does next sentence prediction ask BERT to predict?",
    options: ["The next word", "Whether the second span actually followed the first", "How long the second span is"],
    answer: 1,
    why: "The task is a binary classification problem. The training data supplies an actual next span or a randomly sampled span.",
  },
  {
    question: "Which output does BERT use for extractive question answering?",
    options: ["A label from [SEP]", "A generated sentence", "Scores for the start and end of a passage span"],
    answer: 2,
    why: "BERT packs the question and passage into one input and scores answer boundaries using the final token vectors.",
  },
  {
    question: "What changes during BERT fine-tuning?",
    options: ["The pre-trained encoder and the new output layer", "Only the new output layer", "Only the input text"],
    answer: 0,
    why: "Each task starts from the same pre-trained checkpoint and updates the encoder together with its own output layer.",
  },
];

export default function App() {
  const [context, setContext] = useState("left");
  const [corruptionMode, setCorruption] = useState("mask");
  const [pairMode, setPair] = useState("follows");
  const [taskMode, setTask] = useState("sentiment");
  const [picks, setPicks] = useState<(number | null)[]>(QUIZ.map(() => null));
  const corruption = CORRUPTIONS.find(({ value }) => value === corruptionMode) ?? CORRUPTIONS[0];
  const pair = PAIRS.find(({ value }) => value === pairMode) ?? PAIRS[0];
  const task = TASKS.find(({ value }) => value === taskMode) ?? TASKS[0];
  const bothSides = context === "both";

  return (
    <Page title="Explore BERT" summary="Try the pre-training tasks, then see how the encoder is adapted to answer a different question.">
      <Section heading="Reveal the right-hand clue" caption="Toy example with suggested answers. No model is running.">
        <Segmented options={[{ value: "left", label: "Left context" }, { value: "both", label: "Both sides" }]} value={context} onChange={setContext} />
        <Callout>{bothSides ? "The hikers reached the ___ by sunrise. From the top, they could see the whole valley." : "The hikers reached the ___"}</Callout>
        <Text>{bothSides ? "“From the top” makes “summit” a better guess." : "A cabin, a bridge, or a summit could fit."}</Text>
      </Section>

      <Section heading="Change what the encoder sees" caption="Toy input with one target already selected. Probabilities are conditional on selection (§3.1).">
        <Segmented options={CORRUPTIONS} value={corruptionMode} onChange={setCorruption} />
        <Callout>{`The hikers reached the ${corruption.input} by sunrise.`}</Callout>
        <Table columns={["Input token", "Prediction target", "Chance at a selected position"]} rows={[[corruption.input, "summit", corruption.frequency]]} />
        <Text>Switch the input token and watch what happens to the target. BERT learns to recover “summit” in each case.</Text>
      </Section>

      <Section heading="Swap the second span" caption="Toy text pairs. Labels come from how the spans were sampled (§3.1).">
        <Segmented options={PAIRS} value={pairMode} onChange={setPair} />
        <Callout>{`[CLS] The hikers reached the summit. [SEP] ${pair.input} [SEP]`}</Callout>
        <Text>{`Training label: ${pair.target}. In the paper, the second span was the actual continuation 50% of the time and a random corpus span 50% of the time.`}</Text>
      </Section>

      <Section heading="Choose a task for the encoder" caption="Toy inputs and expected outputs, illustrated from §3.2 and Figure 4.">
        <Segmented options={TASKS} value={taskMode} onChange={setTask} />
        <Table columns={["Input", "How the output layer uses the encoder", "Example output"]} rows={[[task.input, task.readout, task.output]]} />
      </Section>

      <Section heading="What the paper actually claimed" caption="Test results. Gains are absolute points against the listed comparison. F1 measures answer word overlap, balancing precision and recall.">
        <Table columns={["Benchmark", "BERT-Large setup", "Score", "Comparison and gain", "Source"]} rows={[
          ["Official GLUE", "Fine-tuned per task", "80.5", "72.8 OpenAI GPT, +7.7", "§4.1"],
          ["MultiNLI matched accuracy", "Single model", "86.7%", "82.1% OpenAI GPT, +4.6", "Table 1"],
          ["SQuAD v1.1 F1", "Ensemble with TriviaQA", "93.2", "91.7 previous leaderboard best, +1.5", "Table 2"],
          ["SQuAD v2.0 F1", "Single model", "83.1", "78.0 previous leaderboard best, +5.1", "Table 3"],
        ]} />
        <Text>The paper reports pre-training on BooksCorpus (800 million words) and English Wikipedia (2.5 billion words), about 3.3 billion words in total (§3.1 and Appendix A.2).</Text>
        <Table columns={["Encoder (§3)", "Layers", "Hidden size", "Heads per layer", "Parameters"]} rows={[
          ["BERT-Base", "12", "768", "12", "110M"],
          ["BERT-Large", "24", "1,024", "16", "340M"],
        ]} />
        <Text>In Table 5, BERT-Base scored 88.5 F1 on the SQuAD v1.1 development set. Removing next sentence prediction reduced it to 87.9. With that task still removed, switching to left-to-right training and attention reduced it to 77.8. The comparison tests the paper’s particular training setup.</Text>
        <Callout lead="Note on the paper’s numbers.">
          The official GLUE score of 80.5 includes WNLI. Table 1’s 82.1 excludes it. The paper’s claimed gain for a single SQuAD v1.1 model also differs from the gain against the top leaderboard entry in Table 2.
        </Callout>
        <details>
          <summary>Compare the paper’s reporting details</summary>
          <ul>
            <li>In §4.1, the reported gains of 4.5 and 7.0 match the OpenAI GPT average. The phrase “average accuracy” covers a mix of metrics in Table 1, which counts both MultiNLI splits.</li>
            <li>Section 4.2 reports a single-model gain of 1.3 F1, while Table 2 shows 91.8 versus the top ensemble’s 91.7, a gain of 0.1. The 1.3-point gain matches the comparison with the second-ranked ensemble at 90.5.</li>
            <li>Section 5.1 says adding the BiLSTM hurts performance on the GLUE tasks. In Table 5, MNLI-m stays at 82.1 while the other listed GLUE scores fall.</li>
            <li>Section 5.2 refers to four datasets, but Table 6 lists three. Section 5.2 also gives roughly 3,600 MRPC training examples, while Table 1 lists 3.5k. Tables 5 and 6 give BERT-Base SST-2 development accuracy as 92.7 and 92.9 respectively. Table 6 explicitly averages across fine-tuning restarts.</li>
            <li>Appendix A.2 equates 256 × 512 with 128,000 tokens, although the exact product is 131,072 and most steps used shorter sequences. Appendices A.4 and C.1 call the nominal batch size 128,000 words, while A.2 counts tokens.</li>
            <li>Appendix A.3 lists batch sizes of 16 and 32 and learning rates of 5e-5, 3e-5 and 2e-5 as the generally useful range. The SQuAD v2.0 run uses a batch size of 48 (§4.3), and the GLUE search includes 4e-5 (§4.1).</li>
          </ul>
        </details>
      </Section>

      <QuizSync slug="06-bert" picks={picks} answers={QUIZ.map((item) => item.answer)} />
      <Section heading="Check your understanding">
        {QUIZ.map((item, index) => (
          <Section key={item.question} heading={item.question}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {item.options.map((option, choice) => (
                <Button key={option} label={option} variant={picks[index] === choice ? "primary" : "quiet"}
                  onClick={() => setPicks((previous) => previous.map((pick, question) => question === index ? choice : pick))} />
              ))}
            </div>
            {picks[index] !== null && <Callout tone={picks[index] === item.answer ? "success" : "warning"}>{item.why}</Callout>}
          </Section>
        ))}
      </Section>

      <Section heading="Key ideas">
        <Steps steps={[
          { title: "Read both sides", detail: "Self-attention lets every layer use clues from either side of a token." },
          { title: "Create training targets from text", detail: "The original tokens and the order of text spans supply labels during pre-training." },
          { title: "Fine-tune a copy for each task", detail: "Start with the pre-trained encoder and update it alongside a task-specific output layer." },
        ]} />
      </Section>

      <Section heading="Glossary">
        <Table columns={["Term", "Meaning"]} rows={[
          ["WordPiece", "A vocabulary unit that can be a whole word or part of one."],
          ["Bidirectional self-attention", "Each token can gather information from tokens before and after it."],
          ["Masked language modeling (MLM)", "Select token positions, sometimes change their inputs, and train the model to recover the originals."],
          ["Next sentence prediction (NSP)", "Predict whether a second span followed the first in the source text."],
          ["[CLS] and [SEP]", "Special tokens for the sequence-level readout and for marking span boundaries."],
          ["Fine-tuning", "Continue training the pre-trained model on labeled examples for a specific task."],
        ]} />
      </Section>

      <Section heading="Related reading">
        <LinkCards links={[
          { title: "The Transformer (#05)", site: "Papers a Day", href: "/papers/05-transformer" },
          { title: "GPT-2 (#07)", site: "Papers a Day", href: "/papers/07-gpt2" },
          { title: "Vision Transformer (#30)", site: "Papers a Day", href: "/papers/30-vit" },
          { title: "BERT (PDF)", site: "arXiv", date: "2018", href: "https://arxiv.org/pdf/1810.04805" },
        ]} />
      </Section>
    </Page>
  );
}
