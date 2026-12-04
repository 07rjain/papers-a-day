"use client";

import { Button, Callout, LinkCards, Page, Section, Segmented, Table, Text, useState } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";

const SIZE_EXPONENT = 0.076; // §1.2, equation (1.1)
const JOINT_FIT = { modelExponent: 0.076, dataExponent: 0.103, modelScale: 6.4e13, dataScale: 1.8e13 }; // Table 2
const MODEL_SIZES = [1e6, 1e7, 1e8, 1e9];
const DATASET_SIZES = [4.3e7, 6.88e8, 22e9]; // Figure 9
const BUDGETS = [1, 10, 100, 1000];

const QUIZ = [
  {
    question: "What does a straight line on the paper’s log-log model-size plot mean?",
    options: ["The same size multiplier gives the same proportional loss change", "Each parameter takes a fixed amount off the loss", "Loss stays constant"],
    answer: 0,
    why: "A power law gives a constant loss ratio for a constant size multiplier. Equation (1.1) gives a loss ratio of 10⁻⁰·⁰⁷⁶ for a tenfold increase.",
  },
  {
    question: "Which parameters count toward N in the main fits?",
    options: ["Only the token embeddings", "Parameters outside the embeddings", "Every parameter, including the embeddings"],
    answer: 1,
    why: "The paper defines N as the non-embedding parameter count and uses it to compare Transformers of different shapes (§3.2 and Figure 6).",
  },
  {
    question: "What does the joint fit predict as a model keeps growing on a fixed dataset?",
    options: ["Loss immediately rises", "Loss falls at the same rate forever", "Loss improves by less and less"],
    answer: 2,
    why: "As the model grows, the model-size term shrinks and the fixed dataset term starts to dominate (equation (4.1)).",
  },
  {
    question: "What makes a larger model more sample-efficient in these experiments?",
    options: ["It can reach the same loss after processing fewer tokens", "Each forward pass costs less compute", "It automatically gets a larger dataset"],
    answer: 0,
    why: "Figure 2 compares learning curves and shows larger models reaching the same loss earlier on the tokens-processed axis.",
  },
  {
    question: "How did the paper’s fit allocate a tenfold compute increase?",
    options: ["Ten times as many updates to the same model", "About five times the parameters and twice the tokens processed", "About twice the parameters and five times the tokens processed"],
    answer: 1,
    why: "Figure 14 puts most of the growth into model size. The amount of text processed grows more slowly.",
  },
  {
    question: "Why did the authors expect their extrapolations to break down?",
    options: ["The training loss stopped improving in every measured run", "Model width always mattered more than compute", "The compute fit eventually predicted lower loss than the available data would allow"],
    answer: 2,
    why: "Far beyond the measurements, the compute-only fit crosses the floor implied by the data-size fit. Section 6.3 and Figure 15 flag that conflict.",
  },
];

function quantity(value: number) {
  return Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export default function ScalingLawsInteractive() {
  const [sizeMultiplier, setSizeMultiplier] = useState("10");
  const [modelSize, setModelSize] = useState("100000000");
  const [datasetSize, setDatasetSize] = useState("688000000");
  const [budget, setBudget] = useState("10");
  const [picks, setPicks] = useState<(number | null)[]>(QUIZ.map(() => null));

  const lossRatio = Number(sizeMultiplier) ** -SIZE_EXPONENT;
  const { modelExponent, dataExponent, modelScale, dataScale } = JOINT_FIT;
  const modelTerm = (modelScale / Number(modelSize)) ** (modelExponent / dataExponent);
  const datasetTerm = dataScale / Number(datasetSize);
  const jointLoss = (modelTerm + datasetTerm) ** dataExponent;
  const unlimitedDataLoss = modelTerm ** dataExponent;
  const compute = Number(budget);

  return (
    <Page title="Explore the scaling laws">
      <Section heading="Grow the model" caption="Example multipliers applied to the paper’s model-size fit (§1.2, equation (1.1)).">
        <Text>Choose how much to multiply the parameter count. Assume enough data and training for model size to be the limiting factor.</Text>
        <Segmented options={[2, 10, 100].map((factor) => ({ label: `${factor}× parameters`, value: String(factor) }))} value={sizeMultiplier} onChange={setSizeMultiplier} />
        <Callout>{`The fit predicts ${(lossRatio * 100).toFixed(1)}% of the starting loss, a drop of ${((1 - lossRatio) * 100).toFixed(1)}%. The starting model size cancels out in the ratio.`}</Callout>
      </Section>

      <Section heading="Find the data bottleneck" caption="Example inputs evaluated with the joint fit (equation (4.1), Table 2). Dataset choices come from Figure 9.">
        <Text>Hold the text fixed and grow the model. Then increase the amount of text and watch the gap to the unlimited-data prediction shrink.</Text>
        <Segmented options={MODEL_SIZES.map((size) => ({ label: `${quantity(size)} parameters`, value: String(size) }))} value={modelSize} onChange={setModelSize} />
        <Segmented options={DATASET_SIZES.map((size) => ({ label: `${quantity(size)} tokens`, value: String(size) }))} value={datasetSize} onChange={setDatasetSize} />
        <Table columns={["Prediction", "Value"]} rows={[
          ["Loss with selected dataset", `${jointLoss.toFixed(3)} nats/token`],
          ["Loss for this model with unlimited data", `${unlimitedDataLoss.toFixed(3)} nats/token`],
          ["Relative penalty (equation (4.2))", `${((jointLoss / unlimitedDataLoss - 1) * 100).toFixed(1)}%`],
        ]} />
      </Section>

      <Section heading="Allocate extra compute" caption="Example budgets evaluated with the fitted exponents from Table 6.">
        <Text>Choose a compute multiplier and compare the changes in the model and training run. Tokens processed count every token the model sees, including repeats.</Text>
        <Segmented options={BUDGETS.map((factor) => ({ label: `${factor}× compute`, value: String(factor) }))} value={budget} onChange={setBudget} />
        <Table columns={["Training choice", "Growth factor"]} rows={[
          ["Model parameters (exponent 0.73)", `${(compute ** 0.73).toFixed(2)}×`],
          ["Batch size (exponent 0.24)", `${(compute ** 0.24).toFixed(2)}×`],
          ["Sequential updates (exponent 0.03)", `${(compute ** 0.03).toFixed(2)}×`],
          ["Tokens processed (batch size × updates)", `${(compute ** 0.27).toFixed(2)}×`],
        ]} />
      </Section>

      <Section heading="What the paper found">
        <Table columns={["Finding", "Reported result", "Source"]} rows={[
          ["Experimental range", "768 to 1.5 billion non-embedding parameters. The full training split is about 22 billion tokens.", "§3, §4.2"],
          ["Model-size fit", "L ∝ N⁻⁰·⁰⁷⁶ with sufficient data and training", "§1.2, equation (1.1)"],
          ["Dataset-size fit", "L ∝ D⁻⁰·⁰⁹⁵ for large models with early stopping", "§1.2, equation (1.2)"],
          ["Compute fit", "L ∝ Cₘᵢₙ⁻⁰·⁰⁵⁰ across eight orders of magnitude of batch-adjusted compute", "§1.2, equation (1.3), Figure 13"],
          ["Shape at similar size", "A 6-layer model of width 4,288 had loss within 3% of the 48-layer model of width 1,600", "Figure 5"],
          ["Finite-data penalty", "The penalty tracks N⁰·⁷⁴/D. An 8× larger model needs roughly 5× the data to keep the penalty comparable", "§1.1, §4.2"],
          ["Compute allocation", "10× the compute corresponds to about 5× the parameters and 2× the tokens processed", "§6.1, Figure 14"],
        ]} />
        <Callout lead="Note on the paper’s numbers.">Figure 13 labels the adjusted and fixed-batch compute scales as 2.3 × 10⁸ and 2.0 × 10⁷ PF-days. Equation (1.3) and Table 5 give 3.1 × 10⁸ for the adjusted fit, and Table 5 gives 1.6 × 10⁷ for fixed batches. Equation (6.7) prints 0.26 for the data-use exponent where Table 6 gives 0.27, consistent with the displayed model-size exponent. Section 6.2 and Appendix B.2 evaluate the same theoretical exponent as 0.054 and 0.052. Section 3 also describes the largest dataset as 23 billion tokens. Section 2.3 reports about 23 billion before reserving test tokens and §4.2 gives about 22 billion for training.</Callout>
        <Text>Far beyond the measurements, the compute-only fit predicts lower loss than the available data would allow. The authors identify this crossing as a limit of their extrapolation (§6.3, Figure 15).</Text>
      </Section>

      <QuizSync slug="09-scaling-laws" picks={picks} answers={QUIZ.map((item) => item.answer)} />
      <Section heading="Check your understanding">
        {QUIZ.map((item, index) => (
          <Section key={item.question} heading={`${index + 1}. ${item.question}`}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {item.options.map((option, choice) => (
                <Button key={option} label={option} variant={picks[index] === choice ? "primary" : "quiet"} onClick={() => setPicks(picks.map((pick, question) => question === index ? choice : pick))} />
              ))}
            </div>
            {picks[index] !== null && (
              <Callout tone={picks[index] === item.answer ? "success" : "warning"}>{item.why}</Callout>
            )}
          </Section>
        ))}
      </Section>

      <Section heading="Glossary">
        <Table columns={["Term", "Meaning"]} rows={[
          ["Cross-entropy loss", "The average negative log probability assigned to the actual next token. Lower is better."],
          ["Non-embedding parameters", "Learned weights outside the token embedding matrices."],
          ["Power law", "A relationship whose output is proportional to the input raised to a fixed power."],
          ["Overfitting", "Learning patterns specific to the training set that fail to help on held-out text."],
          ["Convergence", "The stage where continued training adds little improvement."],
          ["Compute-efficient frontier", "The best predicted loss at each compute budget across the training choices studied."],
        ]} />
      </Section>

      <Section heading="Read next">
        <LinkCards links={[
          { title: "GPT-2 (#07)", href: "/papers/07-gpt2", site: "Papers a Day" },
          { title: "GPT-3 (#08)", href: "/papers/08-gpt3", site: "Papers a Day" },
          { title: "Chinchilla (#11)", href: "/papers/11-chinchilla", site: "Papers a Day" },
          { title: "Scaling Laws for Neural Language Models (PDF)", href: "https://arxiv.org/pdf/2001.08361", site: "arXiv" },
        ]} />
      </Section>
    </Page>
  );
}
