"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { Scene } from "@/components/study/BlockScene";
import { QuizSync } from "@/components/study/progress";

const DRAFT = "#62d7f3";
const TARGET = "#bca4ff";
const OUTPUT = "#a9e77a";
const REJECTED = "#ff9696";
const MUTED = "#526079";

const stages = ["Draft", "Score", "Commit"] as const;
const guesses = ["is", "very", "blue"];
const colors = [DRAFT, TARGET, OUTPUT];

function Round() {
  const [stage, setStage] = useState<(typeof stages)[number]>("Draft");
  const [reject, setReject] = useState(true);
  const scored = stage !== "Draft";
  const committed = stage === "Commit";
  const emitted = reject ? ["is", "blue"] : [...guesses, "."];
  const blocks = [guesses, ["p₁", "p₂", "p₃", "p₄"], ["1", "2", "3", "4"]].flatMap((row, lane) =>
    row.map((_, i) => {
      const visible = lane === 0 || (lane === 1 ? scored : committed && i < emitted.length);
      const discarded = committed && reject && lane === 0 && i >= 1;
      return { x: (i - 1.5) * 1.03, z: (lane - 1) * 1.25, height: visible ? 0.85 : 0.08,
        color: discarded ? REJECTED : visible ? colors[lane] : MUTED };
    }),
  );
  return (
    <Section heading="Step through one decoding round" caption="Toy continuation of “The sky”. Here γ = 3. The draft tokens are generated one at a time.">
      <Segmented options={[...stages]} value={stage} onChange={setStage} />
      <p><label><input type="checkbox" checked={reject} onChange={(event) => setReject(event.target.checked)} /> Reject “very” in this example</label></p>
      <Scene blocks={blocks} description={
        stage === "Draft" ? "Blue row · The draft proposes “is”, “very”, then “blue”."
          : stage === "Score" ? "Purple row · The target scores four prefixes in parallel, from “The sky” through “The sky is very blue”."
            : "Green row · The round emits “" + emitted.join(" ").replace(" .", ".") + "”."
      } />
      {committed && <Text>{reject
        ? "The red blocks represent the rejected “very” and its discarded successor. The emitted “blue” is a new residual draw at position 2."
        : "All three guesses pass. The period is a new draw from p₄, conditioned on the entire draft."}</Text>}
    </Section>
  );
}

const tokens = ["clear", "cloudy", "blue"];
const target = [0.2, 0.3, 0.5];
const percent = (value: number) => (100 * value).toFixed(1) + "%";

function Sampling() {
  const [draftClear, setDraftClear] = useState(0.6);
  const [token, setToken] = useState(tokens[0]);
  const [draw, setDraw] = useState(0.8);
  const [correctionDraw, setCorrectionDraw] = useState(0.5);
  const q = [draftClear, (1 - draftClear) / 2, (1 - draftClear) / 2];
  const index = tokens.indexOf(token);
  const acceptance = Math.min(1, target[index] / q[index]);
  const overlap = target.map((p, i) => Math.min(p, q[i]));
  const missing = target.map((p, i) => Math.max(0, p - q[i]));
  const totalMissing = missing.reduce((sum, value) => sum + value, 0);
  const residual = missing.map((value) => value / totalMissing);
  const accepted = draw <= acceptance;
  // For this vocabulary, “blue” always has positive residual mass.
  const replacement = tokens[residual.findIndex((_, i) =>
    correctionDraw < residual.slice(0, i + 1).reduce((sum, value) => sum + value, 0),
  )];
  const blocks = [q, target, residual].flatMap((row, lane) =>
    row.map((value, i) => ({ x: (i - 1) * 1.1, z: (lane - 1) * 1.25, height: Math.max(0.025, value * 1.55), color: colors[lane] })),
  );
  return (
    <Section heading="Accept a guess or restore the missing probability" caption="Toy three-token vocabulary at a single prefix. The target p stays fixed while the draft q changes.">
      <p><label>Draft probability for “clear” {percent(draftClear)}{" "}
        <input type="range" min={0.05} max={0.95} step={0.01} value={draftClear} onChange={(event) => setDraftClear(event.target.valueAsNumber)} />
      </label></p>
      <Segmented options={tokens} value={token} onChange={setToken} />
      <p><label>Uniform draw u = {draw.toFixed(2)}{" "}
        <input type="range" min={0} max={1} step={0.01} value={draw} onChange={(event) => setDraw(event.target.valueAsNumber)} />
      </label></p>
      <p aria-live="polite">For “{token}”, min(1, p/q) = <strong>{percent(acceptance)}</strong>. {accepted
        ? "Accept the guess since u is at or below the threshold."
        : "Reject the guess and sample from the green correction distribution."}</p>
      {!accepted && <p>
        <label>Correction draw v = {correctionDraw.toFixed(2)}{" "}
          <input type="range" min={0} max={0.99} step={0.01} value={correctionDraw} onChange={(event) => setCorrectionDraw(event.target.valueAsNumber)} />
        </label>{" "}
        <span aria-live="polite">Emit <strong>“{replacement}”</strong>.</span>
      </p>}
      <Scene blocks={blocks} description="Three bars per row, from left to right: clear, cloudy, blue. Blue is draft q, purple is target p, and green is the conditional correction distribution." />
      <Table columns={["Token", "Draft q", "Target p", "Accepted mass", "Correction draw"]} rows={tokens.map((name, i) =>
        [name, percent(q[i]), percent(target[i]), percent(overlap[i]), percent(residual[i])],
      )} />
      <Text>Accepted proposals give each token min(p, q) probability mass. Rejection occurs with probability {percent(totalMissing)}, and the correction allocates that mass according to norm(max(0, p − q)). Each token ends up with exactly p.</Text>
    </Section>
  );
}

function Speedup() {
  const [alpha, setAlpha] = useState(0.75);
  const [gamma, setGamma] = useState(5);
  const [cost, setCost] = useState(0.05);
  const lengths = Array.from({ length: 21 }, (_, length) => length);
  const expected = (length: number) => lengths.slice(0, length + 1).reduce((sum, exponent) => sum + alpha ** exponent, 0);
  const speed = (length: number) => expected(length) / (1 + length * cost);
  const peak = Math.max(2, ...lengths.map(speed));
  const x = (length: number) => 30 + length * 16;
  const y = (value: number) => 132 - value * 112 / peak;
  return (
    <Section heading="Estimate the speedup" caption="Example inputs for Theorem 3.8. The model assumes independent acceptance rates, long generations, and γ + 1 target evaluations that finish in the time of one.">
      <p><label>Mean acceptance α = {percent(alpha)}{" "}
        <input type="range" min={0} max={1} step={0.01} value={alpha} onChange={(event) => setAlpha(event.target.valueAsNumber)} />
      </label></p>
      <p><label>Draft length γ = {gamma}{" "}
        <input type="range" min={0} max={20} value={gamma} onChange={(event) => setGamma(event.target.valueAsNumber)} />
      </label></p>
      <p><label>Draft-to-target step time c = {cost.toFixed(2)}{" "}
        <input type="range" min={0} max={1} step={0.01} value={cost} onChange={(event) => setCost(event.target.valueAsNumber)} />
      </label></p>
      <svg viewBox="0 0 370 160" width="100%" role="img" aria-label={`Estimated speedup across draft lengths 0 through 20. At γ = ${gamma}, speedup is ${speed(gamma).toFixed(2)}×.`}>
        <path d={`M30 132H350 M30 132V20 M30 ${y(1)}H350`} stroke={MUTED} fill="none" />
        <text x="26" y={y(1) + 4} textAnchor="end" fill="currentColor" fontSize="11">1×</text>
        <polyline points={lengths.map((length) => `${x(length)},${y(speed(length))}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx={x(gamma)} cy={y(speed(gamma))} r="5" fill="#ed8143" />
        {[0, 5, 10, 15, 20].map((length) => <text key={length} x={x(length)} y="148" textAnchor="middle" fill="currentColor" fontSize="11">{length}</text>)}
        <text x="365" y="148" textAnchor="end" fill="currentColor" fontSize="12">γ</text>
      </svg>
      <p aria-live="polite">Expected tokens per round, 1 + α + ⋯ + α<sup>γ</sup> = <strong>{expected(gamma).toFixed(2)}</strong>. Divide by 1 + γc for an estimated <strong>{speed(gamma).toFixed(2)}×</strong> speedup over ordinary decoding.</p>
    </Section>
  );
}

const quiz = [
  { question: "Which work runs in parallel?", options: ["The draft’s successive guesses", "The target’s scores for the proposed prefixes", "Every round of generation"], answer: 1, explanation: "The draft supplies known prefixes, so the target can score them together." },
  { question: "If p(x) = 0.2 and q(x) = 0.5 in a toy example, how often is x accepted when proposed?", options: ["20%", "100%", "40%"], answer: 2, explanation: "The conditional acceptance probability is min(1, 0.2 / 0.5) = 0.4." },
  { question: "Where does the replacement come from after a rejection?", options: ["norm(max(0, p − q))", "The original target distribution p", "The draft distribution q"], answer: 0, explanation: "The positive residual fills the target mass that accepted proposals have yet to supply." },
  { question: "What happens if all γ guesses are accepted?", options: ["The last guess is resampled", "A bonus token is sampled from the target", "The draft must repeat its guesses"], answer: 1, explanation: "The last target score conditions on the whole draft and supplies the bonus, for γ + 1 emitted tokens." },
  { question: "What was the T5-small translation speedup at temperature 1?", options: ["2.3×", "3.4×", "2.6×"], answer: 2, explanation: "Table 2 reports 2.6× for translation at temperature 1. The 3.4× translation result used greedy decoding." },
  { question: "What does the algorithm preserve?", options: ["The target’s output distribution", "The total arithmetic cost", "The number of serial target calls"], answer: 0, explanation: "The acceptance and correction draws reproduce each target conditional distribution. Hardware work and the number of sequential calls can change." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="29-speculative-decoding" picks={picks} answers={answers} />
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

export default function SpeculativeDecodingInteractive() {
  return (
    <Page title="Explore speculative decoding">
      <Round />
      <Sampling />
      <Speedup />
      <Section heading="What the paper actually claimed">
        <Text>Algorithm 1 preserves the target’s sampling distribution and uses existing checkpoints. The proof in Appendix A.1 applies for any draft distribution. Better agreement increases acceptance, while scoring unused prefixes can increase arithmetic work.</Text>
        <Text>In Table 2, the authors benchmarked an 11B T5-XXL target against standard T5X on one TPU v4 at batch size 1. The 77M T5-small draft yielded the fastest configuration for each task and temperature tested.</Text>
        <Table columns={["Task", "Temperature", "Draft γ", "Acceptance α", "Measured speedup"]} rows={[
          ["WMT English → German", "1", "7", "0.62", "2.6×"],
          ["WMT English → German", "0 (greedy)", "7", "0.75", "3.4×"],
          ["CNN/DailyMail summarization", "1", "5", "0.53", "2.3×"],
          ["CNN/DailyMail summarization", "0 (greedy)", "5", "0.65", "3.1×"],
        ]} />
        <Text>Figure 1 illustrates a separate 38-token example generated with 9 serial target runs, using a 6M-parameter draft and a 97M-parameter GPT-like target.</Text>
        <p><a href="https://arxiv.org/pdf/2211.17192">Read Algorithm 1, Table 2, and the proof (PDF)</a></p>
      </Section>
      <Quiz />
    </Page>
  );
}
