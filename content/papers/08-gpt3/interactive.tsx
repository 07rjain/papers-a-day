"use client";

import { Button, Callout, LinkCards, Page, Section, Segmented, Table, Text, useState } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";

const SHOTS = [
  { label: "Zero-shot", value: "0" },
  { label: "One-shot", value: "1" },
  { label: "Few-shot", value: "3" },
];

const EXAMPLES = ["Tea → hot", "Snow → cold", "Steam → hot"];

const TRIVIA = [
  { size: "125M", scores: ["4.15", "4.19", "6.96"] },
  { size: "350M", scores: ["7.61", "12.9", "16.3"] },
  { size: "760M", scores: ["14.0", "20.5", "26.5"] },
  { size: "1.3B", scores: ["19.7", "26.5", "32.1"] },
  { size: "2.7B", scores: ["31.3", "35.9", "42.3"] },
  { size: "6.7B", scores: ["38.7", "44.4", "51.6"] },
  { size: "13B", scores: ["41.8", "51.3", "57.5"] },
  { size: "175B", scores: ["64.3", "68.0", "71.2"] },
];

const LAMBADA = ["76.2", "72.5", "86.4"];
const SHOT_COLUMNS = ["Zero-shot", "One-shot", "Few-shot"];
const QUIZ = [
  {
    question: "What changes when the same model goes from zero-shot to few-shot?",
    options: ["The weights", "The examples in the prompt", "The pretraining dataset"],
    answer: 1,
    why: "Few-shot adds worked examples to the prompt. The model uses the same weights to predict new text.",
  },
  {
    question: "Where do the worked examples go?",
    options: ["Before the new query in the same prompt", "After the model’s answer", "In a separate training run"],
    answer: 0,
    why: "The query follows the worked examples. The model can use the earlier text when predicting the answer.",
  },
  {
    question: "What does closed-book question answering mean here?",
    options: ["Questions are hidden from the model", "Every prompt includes a reference article", "The model answers without retrieving a reference document"],
    answer: 2,
    why: "GPT-3 answers from its pretrained knowledge and the text in the prompt. The TriviaQA experiment supplies no retrieved reference passages.",
  },
  {
    question: "What happens to 175B GPT-3 on LAMBADA from zero-shot to one-shot?",
    options: ["Accuracy falls", "Accuracy rises", "Accuracy stays the same"],
    answer: 0,
    why: "Table 3.2 shows a drop from 76.2% to 72.5%. The one-shot condition also switches to a fill-in-the-blank format.",
  },
  {
    question: "Which model gains more percentage points from zero-shot to few-shot on TriviaQA?",
    options: ["The 175B model", "The 13B model", "They gain the same number"],
    answer: 1,
    why: "Appendix H shows 41.8% to 57.5% for 13B, and 64.3% to 71.2% for 175B. The larger model finishes with higher accuracy and the smaller of these two gains.",
  },
  {
    question: "What does the SuperGLUE comparison show?",
    options: ["GPT-3 beats every fine-tuned baseline", "GPT-3 needs weight updates to use examples", "GPT-3 beats fine-tuned BERT-Large on average and trails the best reported fine-tuned score"],
    answer: 2,
    why: "Table 3.8 reports 71.8 for few-shot GPT-3, 69.0 for BERT-Large, and 89.0 for the best fine-tuned baseline.",
  },
];

export default function GPT3Interactive() {
  const [shots, setShots] = useState("0");
  const [format, setFormat] = useState("completion");
  const [size, setSize] = useState("175B");
  const [picks, setPicks] = useState<(number | null)[]>(QUIZ.map(() => null));
  const [guess, setGuess] = useState(false);
  const model = TRIVIA.find((row) => row.size === size) ?? TRIVIA[7];
  const blank = format === "blank";

  return (
    <Page title="Inside few-shot prompting">
      <Section heading="Build a prompt" caption="Toy examples and an illustrative completion.">
        <Text>Change how many worked examples precede the same query. What do the examples tell the model about the answer format?</Text>
        <Segmented options={SHOTS} value={shots} onChange={(value) => { setShots(value); setGuess(false); }} />
        <pre style={{ whiteSpace: "pre-wrap", lineHeight: 1.65 }}>
          {"Label each word by temperature.\n"}
          {EXAMPLES.slice(0, Number(shots)).map((example) => <span key={example}><strong>{example}</strong>{"\n"}</span>)}
          {"Ice → "}{guess && <strong>cold</strong>}
        </pre>
        <Button label={guess ? "Hide toy completion" : "Reveal toy completion"} onClick={() => setGuess(!guess)} />
        <Callout>The instruction and query stay in place as examples are added. The model’s weights stay fixed.</Callout>
      </Section>

      <Section heading="Try two ways to ask for the last word" caption="Toy passages illustrating the prompt formats in §3.1.2.">
        <Segmented options={[{ label: "Continue the passage", value: "completion" }, { label: "Fill in the blank", value: "blank" }]} value={format} onChange={setFormat} />
        <pre style={{ whiteSpace: "pre-wrap", lineHeight: 1.65 }}>
          {blank
            ? "The baker put the dough in the oven.\nThe kitchen smelled of ___ → bread\n\nThe temperature fell overnight.\nThe pond froze into ___ →"
            : "The temperature fell overnight.\nThe pond froze into"}
        </pre>
        <Text>{blank
          ? "The worked example shows how to fill the gap with a single word. LAMBADA one-shot and few-shot use this format."
          : "The model sees the unfinished text and predicts the next word. LAMBADA zero-shot uses ordinary completion."}</Text>
        <Text>Both toy prompts aim for “ice”. In Table 3.2, one-shot accuracy fell even though the few-shot accuracy rose.</Text>
      </Section>

      <Section heading="Compare TriviaQA scores by model size" caption="Development-set accuracy from Appendix H. Model sizes are from Table 2.1.">
        <label>
          Model size{" "}
          <select value={size} onChange={(event) => setSize(event.target.value)}>
            {TRIVIA.map((row) => <option key={row.size}>{row.size}</option>)}
          </select>
        </label>
        <div aria-live="polite">
          {model.scores.map((score, index) => (
            <div key={SHOT_COLUMNS[index]} style={{ display: "grid", gridTemplateColumns: "minmax(5.5rem, auto) 1fr 4rem", gap: 8, alignItems: "center", marginBlock: 8 }}>
              <span>{SHOT_COLUMNS[index]}</span>
              <meter aria-label={SHOT_COLUMNS[index]} min={0} max={100} value={Number(score)} style={{ width: "100%" }} />
              <span>{score}%</span>
            </div>
          ))}
        </div>
        <Text>Try 13B and 175B. The larger model has the higher few-shot score. The 13B model gains more points when examples are added.</Text>
      </Section>

      <Section heading="What the paper found" caption="Results for the largest GPT-3 model.">
        <Table columns={["Benchmark", ...SHOT_COLUMNS, "Source"]} rows={[
          ["TriviaQA accuracy", ...TRIVIA[7].scores.map((score) => score + "%"), "Table 3.3 (few-shot on test server)"],
          ["CoQA answer overlap (F1)", "81.5", "84.0", "85.0", "Table 3.7"],
          ["LAMBADA last-word accuracy", ...LAMBADA.map((score) => score + "%"), "Table 3.2"],
        ]} />
        <Text>On SuperGLUE, GPT-3 averaged 71.8 on the test set with 32 examples per task. Fine-tuned BERT-Large scored 69.0 and the best fine-tuned baseline scored 89.0 (Table 3.8). GPT-3 scored below BERT-Large on WiC, a task about whether a word has the same meaning in two sentences.</Text>
        <Text>In the paper’s short-news experiment, readers were 52% accurate when judging articles in the GPT-3 175B condition, counting only non-neutral responses (Table 3.11).</Text>
        <Text><strong>Note on the paper’s numbers.</strong> §3.9.4 describes four model sizes plus a control, and Table 3.11’s caption says five models. The table and Appendix E list eight sizes plus a control. Appendix E’s prose calls the largest model 200B, while Tables 2.1, 3.11, and E.1 say 175B. Appendix E also reports 718 recruits across six short-news experiments, while Table E.1 lists nine groups totaling 713 recruits. The news-study text describes a 160M control, while Table 3.11 calls it GPT-3 Small, which Table 2.1 lists at 125M. In §3.1.2 and §3.2, the paper uses percent signs for differences between accuracy percentages. For example, Table 3.2’s LAMBADA scores of 68.0% and 86.4% differ by 18.4 percentage points.</Text>
      </Section>

      <QuizSync slug="08-gpt3" picks={picks} answers={QUIZ.map((item) => item.answer)} />
      <Section heading="Check your understanding">
        {QUIZ.map((item, index) => (
          <Section key={item.question} heading={item.question}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {item.options.map((option, choice) => (
                <Button key={option} label={option} variant={picks[index] === choice ? "primary" : "quiet"}
                  onClick={() => setPicks(picks.map((pick, question) => question === index ? choice : pick))} />
              ))}
            </div>
            <div aria-live="polite">
              {picks[index] !== null && (
                <Callout tone={picks[index] === item.answer ? "success" : "warning"}
                  lead={picks[index] === item.answer ? "Correct" : "Try again"}>{item.why}</Callout>
              )}
            </div>
          </Section>
        ))}
      </Section>

      <Section heading="Glossary">
        <Table columns={["Term", "Meaning"]} rows={[
          ["Token", "A piece of text, such as a word or part of a word."],
          ["Context window", "The span of tokens the model can use as input."],
          ["Weights", "Numbers adjusted during training that shape the model’s predictions."],
          ["In-context learning", "Using instructions and examples in the prompt to guide a pretrained model’s answer."],
          ["Fine-tuning", "Additional training that updates a pretrained model’s weights."],
          ["Exact-match accuracy", "The share of answers that match an accepted answer."],
          ["Answer F1", "A score that balances how much of the predicted answer overlaps with the reference and how much of the reference it covers."],
        ]} />
        <LinkCards links={[
          { title: "Language Models are Few-Shot Learners (PDF)", site: "arXiv", date: "2020", href: "https://arxiv.org/pdf/2005.14165" },
        ]} />
      </Section>
    </Page>
  );
}
