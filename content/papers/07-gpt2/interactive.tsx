"use client";

import { Button, Callout, LinkCards, Page, Section, Segmented, Steps, Table, Text, useState } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TokenSampler } from "@/components/viz/TokenSampler";
import { meta } from "./content";

const PROMPTS = [
  { label: "Answer", input: "The library opens at nine. Q: When does it open? A:", output: "At nine.", cue: "The passage and question give the model the information it needs. A: marks where the answer starts." },
  { label: "Summarize", input: "The library will close on Monday for repairs. Borrowed books can be returned on Tuesday. TL;DR:", output: "The library closes Monday for repairs.", cue: "TL;DR: hints that a short summary should follow." },
  { label: "Translate", input: "Good evening = Bonsoir. Thank you = Merci. See you soon =", output: "À bientôt.", cue: "The example pairs establish the translation direction and the format." },
];

const MODELS = [
  { size: "117M", layers: "12", width: "768", accuracy: "45.99%" },
  { size: "345M", layers: "24", width: "1024", accuracy: "55.48%" },
  { size: "762M", layers: "36", width: "1280", accuracy: "60.12%" },
  { size: "1542M", layers: "48", width: "1600", accuracy: "63.24%" },
];

const QUIZ = [
  {
    question: "Where does GPT-2 get the target during pretraining?",
    options: ["From a task label", "From the next token in the document", "From a translation model"],
    answer: 1,
    why: "Each document already contains the target. GPT-2 learns to predict the following token from the text before it.",
  },
  {
    question: "What changes when the prompt switches from a question to a summary cue?",
    options: ["The input text", "The model weights", "The network architecture"],
    answer: 0,
    why: "The prompt changes the context. The same trained model generates both continuations.",
  },
  {
    question: "How did the authors cue translation?",
    options: ["They changed the output layer", "They masked the French words", "They supplied pairs in the prompt"],
    answer: 2,
    why: "The examples established the translation pattern while the model weights stayed fixed (§3.7).",
  },
  {
    question: "What helps a model succeed at LAMBADA?",
    options: ["Using clues from earlier in the passage", "Reading text after the blank", "Producing a summary of the passage"],
    answer: 0,
    why: "The task asks for the final word, and earlier text often provides the clue that makes it predictable (§3.3).",
  },
  {
    question: "How did the largest model reach 63.24% on LAMBADA?",
    options: ["It trained on LAMBADA", "It used a stop-word filter", "It picked only words from the passage"],
    answer: 1,
    why: "The filter approximated the requirement that the prediction be a valid final word. Raw accuracy was 52.66% (§3.3, Table 3).",
  },
  {
    question: "What did the comparison with random sentences show about summarization?",
    options: ["GPT-2 reached the best published score", "The cue hurt the score", "The cue helped, and GPT-2 barely beat random sentences on average ROUGE F1"],
    answer: 2,
    why: "The cue raised the score from 15.03 to 21.40. The random-sentence baseline scored 20.98 (Table 4).",
  },
];

export default function GPT2Interactive() {
  const [task, setTask] = useState("0");
  const [size, setSize] = useState("0");
  const [picks, setPicks] = useState<(number | null)[]>(QUIZ.map(() => null));
  const prompt = PROMPTS[Number(task)];
  const model = MODELS[Number(size)];

  return (
    <Page title="How GPT-2 turns prompts into tasks">
      <Section heading="Change the prompt" caption="Toy examples with hand-written continuations.">
        <Segmented options={PROMPTS.map(({ label }, index) => ({ label, value: String(index) }))} value={task} onChange={setTask} />
        <Table columns={["Prompt", "Toy continuation"]} rows={[[prompt.input, prompt.output]]} />
        <Text>{prompt.cue}</Text>
      </Section>

      <Section heading="Explore next-token sampling" caption="Toy probabilities and tokens.">
        <Text>Adjust temperature to change how concentrated the probabilities are. Use top-k to limit how many tokens the sampler can pick from.</Text>
        <TokenSampler />
      </Section>

      <Section heading="Compare model sizes" caption="Architecture from Table 2 and LAMBADA accuracy from Table 3.">
        <Text>Select a model to see how often it predicts the final word correctly. The clue may be several sentences back.</Text>
        <Segmented options={MODELS.map(({ size }, index) => ({ label: size, value: String(index) }))} value={size} onChange={setSize} />
        <Table columns={["Parameters", "Layers", "Hidden width", "LAMBADA accuracy"]} rows={[[model.size, model.layers, model.width, model.accuracy]]} />
        <Text>Section 3.3 reports 52.66% before the stop-word filter for the largest model. The filter raises its score to the 63.24% shown in Table 3.</Text>
      </Section>

      <Section heading="What the paper actually claimed">
        <Table columns={["Experiment", "Reported result", "Source"]} rows={[
          ["WebText", "Slightly over 8 million documents and 40 GB after cleaning. The Reddit link threshold was at least 3 karma.", "§2.1"],
          ["Model", "1542M parameters in the largest model, with a 1024-token context and a vocabulary of 50,257 tokens.", "§2.3, Table 2"],
          ["Language modeling", "New best results on 7 of 8 datasets. The One Billion Word Benchmark was the exception.", "§3.1, Table 3"],
          ["LAMBADA", "45.99%, 55.48%, 60.12%, and 63.24% accuracy across the four sizes in Table 2 order.", "§3.3, Table 3"],
          ["Winograd Schema Challenge", "70.70% accuracy.", "§3.4"],
          ["CoQA reading comprehension", "55 F1 on development, matching or exceeding 3 of 4 baselines without training on CoQA’s 127,000+ question–answer pairs.", "Abstract, §3.5"],
          ["CNN/Daily Mail summarization", "21.40 average ROUGE F1 with TL;DR:, 15.03 without it, and 20.98 for random sentences.", "§3.6, Table 4"],
          ["WMT-14 translation", "5 BLEU from English to French and 11.5 BLEU from French to English. The prompts included example translations.", "§3.7"],
        ]} />
        <Callout lead="Note on the paper’s numbers">Section 3.2 describes performance as steadily improving with size, but Table 3 shows common-noun accuracy falling from 93.45% at 762M to 93.30% at 1542M. Section 4 summarizes WebText overlap as 1–6%, while Table 6 gives 0.88–6.31%. The ranges agree when rounded to whole percentages.</Callout>
      </Section>

      <QuizSync slug="07-gpt2" picks={picks} answers={QUIZ.map(({ answer }) => answer)} />
      <Section heading="Check your understanding">
        {QUIZ.map(({ question, options, answer, why }, index) => (
          <Section key={question} heading={question}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {options.map((option, choice) => (
                <Button key={option} label={option} variant={picks[index] === choice ? "primary" : "quiet"}
                  onClick={() => setPicks((previous) => previous.map((pick, position) => position === index ? choice : pick))} />
              ))}
            </div>
            {picks[index] !== null && <Callout tone={picks[index] === answer ? "success" : "warning"}>{why}</Callout>}
          </Section>
        ))}
      </Section>

      <Section heading="Key ideas to keep">
        <Steps steps={[
          { title: "Learn from text itself", detail: "The next token in each training document supplies the prediction target." },
          { title: "Put the task in the prefix", detail: "The format of the prompt can make an answer, translation, or summary a plausible continuation." },
          { title: "Check each task separately", detail: "GPT-2 compared well with several reading-comprehension baselines and produced much weaker summaries." },
        ]} />
      </Section>

      <Section heading="Glossary">
        <Table columns={["Term", "Meaning"]} rows={[
          ["Autoregressive", "Generating left to right, with each new token conditioned on the preceding tokens."],
          ["Prefix", "The text already available to the model when it predicts the next token."],
          ["Zero-shot transfer", "Using a pretrained model on a new task without updating its weights on that task. Some evaluations in this paper supplied examples in the prompt."],
          ["CoQA F1", "An answer score based on word overlap that balances how much of the prediction is correct with how much of the reference it covers."],
          ["Perplexity", "A measure of how surprising the actual text is under the model. Lower is better on the same benchmark."],
          ["ROUGE and BLEU", "Reference-overlap scores used here for summarization and translation, respectively."],
        ]} />
      </Section>

      <Section heading="Related papers">
        <LinkCards links={[
          { title: "#05 · Transformer", href: "/papers/05-transformer", site: "Architecture", date: "2017" },
          { title: "#06 · BERT", href: "/papers/06-bert", site: "Pretraining", date: "2018" },
          { title: "#08 · GPT-3", href: "/papers/08-gpt3", site: "In-context learning", date: "2020" },
          { title: "Original OpenAI paper", href: meta.url, site: "OpenAI", date: "2019" },
        ]} />
      </Section>
    </Page>
  );
}
