"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { TrajectoryScene } from "@/content/papers/36-ddim/TrajectoryScene";
import { glossary } from "@/content/study";

const modes = ["Swap bicycle → car", "Add rusty", "Reweight rusty"];
const teal = "#62e6c7";
const gold = "#ffd381";
const purple = "#c4adff";
type Point = [number, number, number];

const source = { cat: [0.85, 0.1, 0.2, 0.65, 0.1, 0.1], bicycle: [0.15, 0.9, 0.8, 0.35, 0.9, 0.9] };
const edited = { cat: [0.1, 0.3, 0.7, 0.1, 0.2, 0.6], car: [0.9, 0.7, 0.3, 0.9, 0.8, 0.4] };
const refined = {
  cat: [0.08, 0.25, 0.65, 0.06, 0.15, 0.5],
  car: [0.72, 0.4, 0.25, 0.54, 0.4, 0.35],
  rusty: [0.2, 0.35, 0.1, 0.4, 0.45, 0.15],
};

function WeightGrid({ columns }: { columns: { token: string; weights: number[]; origin: string; color: string }[] }) {
  return (
    <Table columns={["Feature location", ...columns.map(({ token, origin }) => `${token} · ${origin}`)]}
      rows={source.cat.map((_, index) => [
        `Row ${Math.floor(index / 3) + 1}, column ${index % 3 + 1}`,
        ...columns.map(({ token, weights, color }) => (
          <span key={token} style={{
            display: "inline-block", padding: "0.15em 0.45em", borderRadius: "0.25em",
            color: "#fff", background: `color-mix(in srgb, ${color} ${Math.round(Math.min(1, Math.abs(weights[index])) * 42)}%, #141821)`,
          }}>{weights[index].toFixed(2)}</span>
        )),
      ])} />
  );
}

function AttentionPlayground() {
  const [mode, setMode] = useState(modes[0]);
  const [fraction, setFraction] = useState(60);
  const [step, setStep] = useState(3);
  const [scale, setScale] = useState(1);
  const swap = mode === modes[0];
  const reweight = mode === modes[2];
  const injecting = !reweight && step <= fraction / 10;
  const target = swap ? edited : refined;
  const columns = [
    { token: "cat", weights: injecting ? (swap ? source.cat : edited.cat) : target.cat, origin: injecting ? "source" : "edited", color: injecting ? gold : purple },
    { token: "car", weights: injecting ? (swap ? source.bicycle : edited.car) : target.car, origin: injecting ? (swap ? "source bicycle" : "source car") : "edited", color: injecting ? gold : purple },
    ...(!swap ? [{ token: "rusty", weights: refined.rusty.map((weight) => weight * (reweight ? scale : 1)), origin: reweight ? "scaled" : "edited", color: purple }] : []),
  ];
  const paths = columns.flatMap(({ weights, color }, tokenIndex) =>
    weights.map((weight, index) => {
      const x = (index % 3 - 1) * 0.55 + (tokenIndex - (columns.length - 1) / 2) * 2;
      const z = (Math.floor(index / 3) - 0.5) * 0.58;
      const points: Point[] = [[x, 0, z], [x, weight, z]];
      return { points, color };
    }),
  );
  return (
    <Section heading="Edit a token × location grid" caption="Toy weights at one head and layer on a 2 × 3 feature grid. This demo shows routing and scaling, without generating images.">
      <Segmented options={modes} value={mode} onChange={setMode} />
      {reweight ? <p><label>Rusty map multiplier c · {scale.toFixed(1)}{" "}
        <input type="range" min={-2} max={2} step={0.1} value={scale} onChange={(event) => setScale(Number(event.target.value))} />
      </label></p> : <>
        <p><label>Early injection fraction · {fraction}%{" "}
          <input type="range" min={0} max={100} step={10} value={fraction} onChange={(event) => setFraction(Number(event.target.value))} />
        </label></p>
        <p><label>Step from noisy to clean · {step} of 10{" "}
          <input type="range" min={1} max={10} value={step} onChange={(event) => setStep(Number(event.target.value))} />
        </label></p>
      </>}
      <p aria-live="polite">{reweight ? "Only the rusty column is multiplied." : `Step ${step} uses ${injecting ? "source weights for matched columns" : "the edited run’s own weights"}.`}</p>
      <WeightGrid columns={columns} />
      <Text>{swap
        ? "During injection, the car column borrows the bicycle column. Its text value still comes from “car.”"
        : reweight
          ? "At zero, rusty contributes nothing directly in this head. Negative multipliers produce signed coefficients after softmax."
          : "The source prompt already contains “car.” The shared cat and car columns align with it, while rusty uses the edited run’s own column."}</Text>
      <TrajectoryScene paths={paths} description="Toy 3D attention weights. From left to right, each group is a token column in the table. Gold indicates injected weights and purple indicates edited weights. Signed heights encode the values." />
      <Text>Each group of six bars is one token’s map. Height is its weight at a feature location. Map overrides and scaling can change the sum of weights at a location.</Text>
    </Section>
  );
}

function MaskPlayground() {
  const [threshold, setThreshold] = useState(0.5);
  const [mask, setMask] = useState("Use mask");
  const scores = [0.12, 0.3, 0.18, 0.28, 0.84, 0.62, 0.16, 0.75, 0.45];
  const paths = scores.map((score, index) => {
    const x = (index % 3 - 1) * 0.93;
    const z = (Math.floor(index / 3) - 1) * 0.93;
    const y = mask === "Use mask" && score < threshold ? 0 : 0.56;
    const color = y ? purple : teal;
    const points: Point[] = [[x - 0.4, y, z - 0.4], [x + 0.4, y, z - 0.4],
      [x + 0.4, y, z + 0.4], [x - 0.4, y, z + 0.4], [x - 0.4, y, z - 0.4]];
    return { points, color };
  });
  const retained = mask === "Use mask" ? scores.filter((score) => score < threshold).length : 0;
  return (
    <Section heading="Protect regions outside the edit" caption="Toy 3D mask on nine locations. Raised purple squares take the edited image. Lower teal squares take the original.">
      <Segmented options={["Use mask", "Show edit everywhere"]} value={mask} onChange={setMask} />
      <p><label>Toy attention threshold · {threshold.toFixed(2)}{" "}
        <input type="range" min={0} max={1} step={0.01} value={threshold}
          onChange={(event) => setThreshold(Number(event.target.value))} />
      </label></p>
      <TrajectoryScene paths={paths} description={`Toy compositing mask with ${retained} original regions and ${9 - retained} edited regions.`} />
      <p aria-live="polite">{retained} original regions · {9 - retained} edited regions</p>
      <Text>A higher threshold in this example protects more of the source. It can also hide parts of the intended edit. The paper derives masks from attention to edited words.</Text>
    </Section>
  );
}

const quiz = [
  { question: "What does one cross-attention column represent?", options: ["One token’s weights across feature locations", "One pixel’s RGB values", "The model’s noise schedule"], answer: 0, explanation: "Each row is a spatial query. Reading down a token column reveals where it contributes." },
  { question: "When the car borrows the bicycle map, which values does it use?", options: ["The bicycle token’s", "The edited prompt’s", "The starting noise’s"], answer: 1, explanation: "The replacement happens to M. The edited branch uses its own V." },
  { question: "What can happen with full-duration injection?", options: ["The two runs stop sharing their seed", "The source geometry disappears immediately", "The new object can be constrained by the old shape"], answer: 2, explanation: "Figure 6 illustrates the trade-off as the injection fraction grows." },
  { question: "Where does an added token get its map?", options: ["From the edited run", "From the nearest source token", "From a user-drawn mask"], answer: 0, explanation: "Token alignment copies maps only for shared tokens." },
  { question: "What does the reweighting operation change?", options: ["The number of denoising steps", "A selected token’s attention coefficients", "The starting noise for both runs"], answer: 1, explanation: "It multiplies one column after softmax, before the value mixture." },
  { question: "Why invert a real image?", options: ["To train a new denoiser", "To extract a prompt automatically", "To estimate starting noise that reconstructs the photo"], answer: 2, explanation: "DDIM inversion approximates the input’s forward trajectory to noise. The resulting reconstruction can still differ." },
];

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="51-prompt-to-prompt" picks={picks} answers={quiz.map(({ answer }) => answer)} />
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
  ["spatial-attention-map", "attention-injection", "token-alignment", "ddim-inversion"].includes(id));

export default function PromptToPromptInteractive() {
  return (
    <Page title="Explore Prompt-to-Prompt">
      <Section heading="Read the attention calculation">
        <p><code>M = Softmax(QKᵀ / √d)</code> · Equation 1</p>
        <Text>Q comes from image features. K and V come from the prompt. Softmax runs across the keys for each query. The attention output is MV. In the edited branch, Edit(Mₜ, M*ₜ, t) supplies the matrix used with the edited values.</Text>
        <Text>The paper counts t down from T to 1. Its word-swap rule chooses source weights when t ≥ τ and edited weights afterward. The playground counts steps forward from the noisiest state.</Text>
      </Section>
      <AttentionPlayground />
      <MaskPlayground />
      <Section heading="What the paper actually claimed" caption="Sections 3–5, Figures 6–12, and Appendix A.2.">
        <Table columns={["Setting", "Reported details"]} rows={[
          ["Imagen backbone", "Edits intervene in the 64 × 64 base model, with the 64 → 256 → 1024 super-resolution stages used as is. The base U-Net has cross-attention at spatial resolutions 16 and 8, and hybrid attention at 32, 16 and 8."],
          ["Injection duration", "Figure 6 sweeps 0% to 100% of denoising steps. Early injection preserves composition. Full injection can impose the source shape too strongly. The rule allows different cutoffs by token."],
          ["Reweighting", "The reported scale range is c ∈ [−2, 2]. The multiplier applies to the selected token’s map. Figure 9 shows visual examples."],
          ["Real photos", "Figures 10 and 11 show DDIM inversion reconstructions, edits, and failures. Figure 12 uses a mask from text attention to preserve unedited regions."],
        ]} />
        <Text>The paper presents visual comparisons and parameter sweeps, with little quantitative evaluation. The figures illustrate controllable edits and failure modes without reporting an aggregate editing success rate.</Text>
        <p><a href="https://arxiv.org/pdf/2208.01626">Read the paper</a> · <a href="https://github.com/google/prompt-to-prompt">See the public Latent Diffusion and Stable Diffusion v1.4 implementations</a></p>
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
