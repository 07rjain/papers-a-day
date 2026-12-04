"use client";

import { Button, Callout, LinkCards, Page, Section, Segmented, Steps, Table, Text, useState } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";

const DEMONSTRATIONS = [
  { prompt: "Name a mammal that can fly.", continuation: "Name a bird that cannot fly.", reply: "A bat." },
  { prompt: "Rewrite ‘the room is cold’ in the past tense.", continuation: "Rewrite ‘the door is open’ in the future tense.", reply: "The room was cold." },
];

const REPLIES = [
  { id: "A", text: "Air scatters blue light more strongly than red light." },
  { id: "B", text: "Blue wavelengths undergo stronger Rayleigh scattering." },
  { id: "C", text: "The sky reflects the ocean." },
];

const POLICIES = [
  { label: "Supervised starting point", value: "0", clear: 0.6 },
  { label: "Favor the clear answer", value: "1", clear: 0.85 },
  { label: "Favor the repetitive answer", value: "2", clear: 0.1 },
];

const QUIZ = [
  {
    question: "What does supervised fine-tuning learn from here?",
    options: ["Human-written demonstrations", "Reward-model scores", "Model-size comparisons"],
    answer: 0,
    why: "The writer learns to make demonstrated replies more likely for their prompts.",
  },
  {
    question: "What does a labeler’s ranking teach the reward model?",
    options: ["The exact score each answer deserves", "Which replies should score higher for the same prompt", "How long all replies should be"],
    answer: 1,
    why: "Each pair supplies a relative preference. The model learns score differences from those pairs.",
  },
  {
    question: "Who scores fresh replies during PPO training?",
    options: ["The supervised starting model", "The author of each prompt", "The learned reward model"],
    answer: 2,
    why: "The learned scorer can evaluate new replies during training. People provide the rankings used to train it.",
  },
  {
    question: "What does the KL penalty discourage?",
    options: ["Large changes in answer probabilities relative to the supervised model", "Any use of pretraining data", "Giving a high reward to a correct reply"],
    answer: 0,
    why: "The penalty makes it costlier for PPO to move far from the supervised writer while optimizing an imperfect score.",
  },
  {
    question: "What does PPO-ptx add during training?",
    options: ["An evaluation-only prompt", "Updates on pretraining text", "An extra round of human scoring for each sampled reply"],
    answer: 1,
    why: "PPO-ptx mixes in the original language-modeling task to reduce regressions on several public benchmarks.",
  },
  {
    question: "What did the comparison between 1.3B InstructGPT and 175B GPT-3 measure?",
    options: ["Factual accuracy on every task", "Agreement across all possible users", "Labeler preference on the study’s API prompts"],
    answer: 2,
    why: "The smaller tuned model’s replies were preferred in this evaluation. The result depends on the prompts and the people judging them.",
  },
];

export default function InstructGPTInteractive() {
  const [example, setExample] = useState("0");
  const [mode, setMode] = useState("continue");
  const [ranking, setRanking] = useState<string[]>([]);
  const [policyIndex, setPolicyIndex] = useState("0");
  const [beta, setBeta] = useState(0);
  const [picks, setPicks] = useState<(number | null)[]>(QUIZ.map(() => null));

  const demonstration = DEMONSTRATIONS[Number(example)];
  const comparisons = ranking.flatMap((winner, index) =>
    ranking.slice(index + 1).map((loser) => `${winner} over ${loser}`),
  );

  const policyRows = POLICIES.map(({ label, clear }) => {
    const repetitive = 1 - clear;
    const reward = clear + 2 * repetitive;
    const kl = clear * Math.log(clear / 0.6) + repetitive * Math.log(repetitive / 0.4);
    return [label, `${Math.round(clear * 100)}%`, reward.toFixed(2), kl.toFixed(2), (reward - beta * kl).toFixed(2)];
  });

  return (
    <Page title="Inside InstructGPT">
      <Section heading="Try a demonstration" caption="Toy prompts, replies, and probabilities for a writer with two possible replies.">
        <Segmented options={[{ label: "Animal question", value: "0" }, { label: "Rewrite request", value: "1" }]} value={example} onChange={setExample} />
        <Text>{demonstration.prompt}</Text>
        <Segmented options={[{ label: "Before fine-tuning", value: "continue" }, { label: "After fine-tuning", value: "follow" }]} value={mode} onChange={setMode} />
        <Table columns={["Possible reply", "Chance in the toy writer"]} rows={[
          [demonstration.continuation, mode === "continue" ? "70%" : "20%"],
          [demonstration.reply, mode === "continue" ? "30%" : "80%"],
        ]} />
        <Text>A labeler supplies the instruction-following reply as a training target. Fine-tuning raises the probability of that reply given the prompt.</Text>
      </Section>

      <Section heading="Turn a ranking into training pairs" caption="Toy replies. Rank them for the prompt “Explain why the sky is blue in plain language.”">
        <div style={{ display: "grid", gap: 8 }}>
          {REPLIES.map(({ id, text }) => (
            <Button key={id} label={`${id}. ${text}`} disabled={ranking.includes(id)}
              onClick={() => setRanking([...ranking, id])} />
          ))}
        </div>
        <p aria-live="polite">
          {ranking.length ? `Ranking so far: ${ranking.join(" → ")}.` : "Select your favorite reply first."}
          {comparisons.length > 0 && ` Training pairs: ${comparisons.join(", ")}.`}
        </p>
        <Button label="Start over" onClick={() => setRanking([])} />
        <Text>Each pair teaches the scorer which reply should rank higher. The paper puts the score gap through a sigmoid, a function that converts it to a probability between zero and one (§3.5, Equation 1).</Text>
      </Section>

      <Section heading="Trade reward against drift" caption="Toy writer with two possible replies. The scorer mistakenly gives the repetitive reply 2 points and the clear reply 1.">
        <Segmented options={POLICIES} value={policyIndex} onChange={setPolicyIndex} />
        <label>
          KL penalty strength β = {beta.toFixed(1)}
          <input type="range" min={0} max={4} step={0.1} value={beta}
            onChange={(event) => setBeta(Number(event.target.value))} style={{ width: "100%", display: "block" }} />
        </label>
        <Table columns={["Selected writer", "Clear reply chance", "Average reward", "KL drift", "Reward − β × drift"]}
          rows={[policyRows[Number(policyIndex)]]} />
        <Text>Compare the writers with the penalty off, then turn it up. The KL drift measures how much the writer’s reply probabilities differ from the supervised starting point. This example evaluates the reward and penalty terms from §3.5, Equation 2 on two replies.</Text>
      </Section>

      <Section heading="What the paper found">
        <Table columns={["Test", "Result", "Source"]} rows={[
          ["Labeler preference on API prompts", "1.3B InstructGPT replies rated above 175B base GPT-3 replies.", "Figure 1, §4.1"],
          ["Direct comparisons at 175B", "InstructGPT preferred 85 ± 3% of the time against base GPT-3 and 71 ± 4% against few-shot GPT-3. Error margins are 95% confidence intervals.", "§4.1; Figure 1 caption"],
          ["Made-up details on closed-domain tasks", "The introduction reports 21% versus 41%. In Figure 4, both PPO variants have lower rates than base GPT-3, with model sizes pooled.", "§1, Figure 4"],
          ["Truthful and informative answers", "Results varied by model size and prompt. The 1.3B PPO-ptx model did slightly worse than GPT-3 of the same size.", "§1, §4.2, Figure 6"],
          ["Toxicity and bias", "With a respectful instruction, 175B PPO-ptx averaged 0.196 on the automatic toxicity score versus 0.233 for 175B GPT-3. The bias tests showed no improvement.", "§4.2, Figure 7, Table 14"],
          ["Reward model on new labelers", "69.6 ± 0.9% accuracy for held-out labelers versus 72.4 ± 0.4% for training labelers, following §4.1’s explicit labels.", "§4.1, Appendix E.2"],
          ["Training prompts", "12,725 for supervised examples, 33,207 for the reward model, and 31,144 for PPO.", "Table 6; training split only"],
        ]} />
        <Text>Note on the paper’s numbers. The abstract says “100x fewer parameters” and §1 says “over 100x.” The reported sizes give roughly a 135× ratio. On TruthfulQA, §1 says “about twice as often” without qualifying which models or prompts. §4.2 reports that 1.3B PPO-ptx slightly underperformed its GPT-3 counterpart. For hallucinations, §1 gives “21% vs. 41%” for InstructGPT and GPT-3. Figure 4 plots roughly 21% for PPO, 15% for PPO-ptx, and 45% for base GPT-3.</Text>
        <Text>For toxicity, §1 says “about 25% fewer toxic outputs.” Figure 7 and Table 14 report average toxicity scores. The table’s 175B comparison shows about a 16% drop in the mean score with the respectful prompt.</Text>
        <Text>Appendix E.2 reverses the order of the held-out and training accuracy figures when it labels them “inter- and intra-group.” §4.1 explicitly assigns each figure to its group. The Figure 4 caption also points to E.2 for the model-size breakdown, which is in E.3.</Text>
        <Text>§3.5 describes starting the reward model from SFT. Appendix C.2 specifies that the final scorer started from GPT-3 fine-tuned on public NLP datasets.</Text>
        <Text>Mixing in pretraining updates reduced benchmark regressions. PPO-ptx still trailed GPT-3 on DROP, SQuADv2 and translation in Figure 29 (§4.2).</Text>
      </Section>

      <QuizSync slug="10-instructgpt" picks={picks} answers={QUIZ.map((item) => item.answer)} />
      <Section heading="Check your understanding">
        {QUIZ.map((item, index) => (
          <Section key={item.question} heading={item.question}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {item.options.map((option, choice) => (
                <Button key={option} label={option} variant={picks[index] === choice ? "primary" : "quiet"}
                  onClick={() => setPicks(picks.map((pick, question) => question === index ? choice : pick))} />
              ))}
            </div>
            {picks[index] !== null && (
              <Callout tone={picks[index] === item.answer ? "success" : "warning"}>{item.why}</Callout>
            )}
          </Section>
        ))}
      </Section>

      <Section heading="Recap">
        <Steps steps={[
          { title: "Demonstrate", detail: "Human-written replies show the writer what following a prompt looks like." },
          { title: "Compare", detail: "Ranked replies teach a separate model what labelers tend to prefer." },
          { title: "Practice", detail: "PPO uses learned scores to update the writer, with a penalty for drifting too far." },
        ]} />
      </Section>

      <Section heading="Glossary">
        <Table columns={["Term", "Meaning"]} rows={[
          ["SFT", "Supervised fine-tuning on example prompts and replies."],
          ["Reward model", "A model that estimates how much labelers would prefer a reply."],
          ["Policy", "The writer’s probability distribution over possible replies."],
          ["PPO", "Proximal policy optimization, the reinforcement-learning algorithm used to update the writer."],
          ["KL divergence", "A measure of how one probability distribution differs from another. Here, it compares the updated writer with its supervised reference."],
          ["RLHF", "Reinforcement learning from human feedback. Here, human rankings reach the writer through the learned reward model."],
        ]} />
      </Section>

      <Section heading="Related reading">
        <LinkCards links={[
          { title: "Direct Preference Optimization (#13)", href: "/papers/13-dpo", site: "Papers a Day" },
          { title: "Constitutional AI (#21)", href: "/papers/21-constitutional-ai", site: "Papers a Day" },
          { title: "InstructGPT paper (PDF)", href: "https://arxiv.org/pdf/2203.02155", site: "arXiv" },
        ]} />
      </Section>
    </Page>
  );
}
