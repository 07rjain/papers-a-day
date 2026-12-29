"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Button, Callout, Equation, Metrics, Page, Section, Segmented, Table, Text } from "grok/canvas";
import { QuizSync } from "@/components/study/progress";
import { glossary } from "@/content/study";
import { SocraticTutor } from "./SocraticTutor";
import { Space3D, type Shape, type Vec } from "./Space3D";
import { AMBER, LILAC, TEAL, WHITE, add, anchors, coverage, gaussian, length, mixtureMean, modes, ring, seeded, simulate, sub, type Objective } from "./toy";

const slug = "58-distribution-matching-distillation";

function Slider({ label, value, min, max, step = 1, onChange, unit = "" }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; unit?: string }) {
  return <p><label>{label} · {value}{unit} <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} /></label></p>;
}

/** A prediction prompt that the learner answers before the playground opens. */
function Predict({ prompt, options, answer, nudge, reveal, children }: { prompt: string; options: string[]; answer: number; nudge: string; reveal: string; children: ReactNode }) {
  const [pick, setPick] = useState<number | null>(null);
  const [tries, setTries] = useState(0);
  const [open, setOpen] = useState(false);
  return <>
    <Callout lead="Predict first.">{prompt}</Callout>
    <Segmented options={options} value={pick === null ? "" : options[pick]} onChange={(v) => {
      const i = options.indexOf(v);
      setPick(i);
      setTries(tries + 1);
      if (i === answer || tries >= 1) setOpen(true);
    }} />
    <div aria-live="polite">
      {pick !== null && !open && <Text>{`Not quite. ${nudge}`}</Text>}
      {open && <Text>{reveal}</Text>}
    </div>
    {open ? children : <p><Button label="Skip to the playground" onClick={() => setOpen(true)} /></p>}
  </>;
}

const fakeCloud: Vec[] = (() => {
  const next = seeded(7);
  return Array.from({ length: 24 }, () => [-2.2 + 0.35 * gaussian(next), -0.6 + 0.15 * gaussian(next), -1.1 + 0.35 * gaussian(next)]);
})();

function ScorePlayground() {
  const [x, setX] = useState(-1.5);
  const [z, setZ] = useState(-1.5);
  const [noise, setNoise] = useState(0.8);
  const point: Vec = [x, -0.6, z];
  const real = sub(mixtureMean(point, modes, noise, 0.4), point);
  const fake = sub(mixtureMean(point, fakeCloud, noise, 0.3), point);
  const move = sub(real, fake);
  const shapes = useMemo<Shape[]>(() => {
    const p: Vec = [x, -0.6, z];
    const r = sub(mixtureMean(p, modes, noise, 0.4), p);
    const f = sub(mixtureMean(p, fakeCloud, noise, 0.3), p);
    const m = sub(r, f);
    const scale = 1.8 / Math.max(length(r), length(f), length(m), 0.05);
    const lift = (v: Vec): Vec => [v[0], 0, v[2]];
    return [
      ...modes.map((mode): Shape => ({ kind: "line", points: ring(mode, 0.7), color: TEAL })),
      { kind: "dots", points: fakeCloud, color: AMBER, size: 5 },
      { kind: "ball", at: p, color: WHITE },
      { kind: "arrow", from: p, to: add(p, lift(r), scale), color: TEAL },
      { kind: "arrow", from: p, to: add(p, lift(f), scale), color: AMBER },
      { kind: "arrow", from: p, to: add(p, lift(m), scale), color: WHITE },
    ];
  }, [x, z, noise]);
  return (
    <Section heading="Real score minus fake score" caption="Toy 3D image space. Teal rings are clusters of real images and amber dots are the generator’s current images. Arrows: teal real score, amber fake score, white update.">
      <Predict prompt="A generated image sits at the edge of the generator’s crowd. Which way should training push it?"
        options={["Toward real images and away from the crowd", "Into the middle of the crowd", "Away from real images"]} answer={0}
        nudge="Where would images end up if they kept moving into the crowd?"
        reveal="The update follows the real score and subtracts the fake score. Move the white point and watch the three arrows.">
        <Slider label="Point left–right" value={x} min={-3} max={3} step={0.1} onChange={setX} />
        <Slider label="Point front–back" value={z} min={-2.5} max={2.5} step={0.1} onChange={setZ} />
        <Slider label="Toy noise width" value={noise} min={0.3} max={1.5} step={0.1} onChange={setNoise} />
        <Space3D shapes={shapes} description="Toy 3D scene with real, fake and update arrows from one generated point." />
        <p><Button label="Take one update step" onClick={() => {
          const n = add(point, move, 0.4);
          setX(Math.max(-3, Math.min(3, Math.round(n[0] * 10) / 10)));
          setZ(Math.max(-2.5, Math.min(2.5, Math.round(n[2] * 10) / 10)));
        }} /></p>
        <p aria-live="polite">Toy arrow lengths · real {length(real).toFixed(2)} · fake {length(fake).toFixed(2)} · update {length(move).toFixed(2)}</p>
        <Equation label="Update direction for a generated image">real score − fake score</Equation>
        <Text>The paper writes the loss gradient as fake score minus real score. Gradient descent steps against the gradient, so the image itself moves along real minus fake.</Text>
      </Predict>
    </Section>
  );
}

const objectives: { value: Objective; label: string }[] = [
  { value: "real", label: "Real score only" },
  { value: "both", label: "Real + fake scores" },
  { value: "full", label: "Both scores + regression" },
];
const runs: Record<Objective, Vec[][]> = { real: simulate("real", 100), both: simulate("both", 100), full: simulate("full", 100) };

function ModesPlayground() {
  const [objective, setObjective] = useState<Objective>("real");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const running = playing && step < 100;
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setStep((s) => Math.min(100, s + 2)), 50);
    return () => window.clearInterval(id);
  }, [running]);
  const points = runs[objective][step];
  const shapes = useMemo<Shape[]>(() => {
    const pts = runs[objective][step];
    const list: Shape[] = [
      ...modes.map((m): Shape => ({ kind: "line", points: ring(m, 0.9), color: TEAL })),
      { kind: "dots", points: pts, color: AMBER, size: 7 },
    ];
    if (objective === "full") pts.forEach((p, i) => { if (i % 3 === 0) list.push({ kind: "line", points: [p, anchors[i]], color: LILAC, opacity: 0.5 }); });
    return list;
  }, [objective, step]);
  const [near, far] = coverage(points);
  return (
    <Section heading="Watch a whole collection move" caption="Toy simulation inspired by Figure 3. Amber dots are generated samples, teal rings are two kinds of real images, and lilac lines are regression anchors.">
      <Predict prompt="If every generated sample follows only the real score, where will the collection end up?"
        options={["Spread across both clusters", "Piled onto the nearest real cluster", "Unchanged"]} answer={1}
        nudge="Is anything in that rule keeping the samples apart?"
        reveal="Real score alone collapses the samples. Adding the fake score spreads them over the nearest cluster. Adding regression brings back the second cluster.">
        <Segmented options={objectives} value={objective} onChange={(v) => { setObjective(v); setStep(0); setPlaying(false); }} />
        <Slider label="Toy training step" value={step} min={0} max={100} onChange={(v) => { setPlaying(false); setStep(v); }} />
        <p><Button variant="primary" label={running ? "Pause" : "Play"} onClick={() => {
          if (running) setPlaying(false);
          else { if (step >= 100) setStep(0); setPlaying(true); }
        }} /></p>
        <Space3D shapes={shapes} description={`Toy simulation at step ${step}: ${near} samples near the first cluster and ${far} near the second.`} />
        <p aria-live="polite">Toy samples near the first cluster · {near} of 36. Near the second cluster · {far} of 36.</p>
        <Text>This is a simplified particle model for illustration. The paper’s Figure 3 shows the same three outcomes on its own example.</Text>
      </Predict>
    </Section>
  );
}

function density(x: number, z: number, c: [number, number], s: number) {
  return Math.exp(-((x - c[0]) ** 2 + (z - c[1]) ** 2) / (2 * s * s));
}

function OverlapPlayground() {
  const [noise, setNoise] = useState(0);
  const sigma = 0.3 + noise / 60;
  const shapes = useMemo<Shape[]>(() => {
    const s = 0.3 + noise / 60;
    const list: Shape[] = [];
    for (const [c, color] of [[[-1.5, 0], AMBER], [[1.5, 0], TEAL]] as [[number, number], string][]) {
      const height = 2.4 * Math.sqrt(0.3 / s);
      const reach = Math.min(3.2, 2.6 * s);
      for (let j = -6; j <= 6; j++) {
        const z = (j / 6) * Math.min(2, reach);
        const lo = Math.max(-3.2, c[0] - reach);
        const hi = Math.min(3.2, c[0] + reach);
        const pts: Vec[] = Array.from({ length: 41 }, (_, i) => {
          const x = lo + ((hi - lo) * i) / 40;
          return [x, -1.6 + height * density(x, z, c, s), z];
        });
        list.push({ kind: "line", points: pts, color, opacity: 0.75 });
      }
    }
    return list;
  }, [noise]);
  let overlap = 0;
  let total = 0;
  for (let x = -6; x <= 6; x += 0.05) {
    const a = density(x, 0, [-1.5, 0], sigma);
    const b = density(x, 0, [1.5, 0], sigma);
    overlap += Math.min(a, b);
    total += a;
  }
  const share = Math.round((100 * overlap) / total);
  return (
    <Section heading="Blur two distributions until they overlap" caption="Toy 3D density hills. Amber is the generated distribution and teal is the real one.">
      <Predict prompt="The generated images and the real images sit in separate regions. What makes both scores usable at the same point?"
        options={["Removing all noise", "Moving the real images away", "Adding noise to blur both regions"]} answer={2}
        nudge="What would a generated image learn from a real density that is zero where it stands?"
        reveal="Noise widens both distributions so they overlap, which is the idea in Figure 4.">
        <Slider label="Toy noise level" value={noise} min={0} max={100} unit="%" onChange={setNoise} />
        <Space3D shapes={shapes} description={`Toy density hills with ${share}% overlap.`} />
        <p aria-live="polite">Toy overlap · {share}%</p>
        <Text>DMD samples a noise level between 2% and 98% of the diffusion schedule for each matching update. The overlap percentage here comes from the toy hills.</Text>
      </Predict>
    </Section>
  );
}

const pairs = (() => {
  const next = seeded(21);
  return Array.from({ length: 5 }, (_, i) => {
    const z = -1.6 + i * 0.8;
    const noise: Vec = [-2.8, -0.6 + 0.4 * gaussian(next), z];
    const teacher: Vec = [2.2 + 0.3 * gaussian(next), -0.6 + 0.5 * gaussian(next), z];
    const offset: Vec = [-0.8 - 0.4 * next(), 0.9 * gaussian(next), 0.5 * gaussian(next)];
    return { noise, teacher, offset };
  });
})();

function RegressionPlayground() {
  const [progress, setProgress] = useState(20);
  const [weight, setWeight] = useState(0.25);
  const gap = 1 - progress / 100;
  const shapes = useMemo<Shape[]>(() => {
    const g = 1 - progress / 100;
    return pairs.flatMap(({ noise, teacher, offset }): Shape[] => {
      const student = add(teacher, offset, g);
      const route: Vec[] = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        const p = add(noise, sub(teacher, noise), t);
        return [p[0], p[1] + 0.8 * Math.sin(Math.PI * t), p[2]];
      });
      return [
        { kind: "line", points: route, color: TEAL, opacity: 0.6 },
        { kind: "line", points: [noise, student], color: AMBER },
        { kind: "line", points: [student, teacher], color: LILAC },
        { kind: "ball", at: teacher, color: TEAL, radius: 0.1 },
        { kind: "ball", at: student, color: AMBER, radius: 0.1 },
      ];
    });
  }, [progress]);
  const loss = pairs.reduce((sum, { offset }) => sum + length(offset) * gap, 0) / pairs.length;
  return (
    <Section heading="Anchor outputs with saved pairs" caption="Toy 3D pairs. Teal curves are the teacher’s multi-step routes from a noise input. Amber lines are the generator’s single jump from the same noise. Lilac shows the gap the regression loss measures.">
      <Predict prompt="To check whether the generator kept the teacher’s layout, what should both models receive?"
        options={["Two unrelated noise inputs", "The same starting noise", "No input at all"]} answer={1}
        nudge="If the inputs differ, could you tell whether a difference came from the model or from the input?"
        reveal="Each saved pair ties one noise input to the teacher’s image, so the generator can be checked on that same input.">
        <Slider label="Toy training progress" value={progress} min={0} max={100} unit="%" onChange={setProgress} />
        <Slider label="Regression weight λ" value={weight} min={0} max={1} step={0.05} onChange={setWeight} />
        <Space3D shapes={shapes} description={`Five toy noise-to-image pairs at ${progress}% progress.`} />
        <p aria-live="polite">Toy average gap · {loss.toFixed(2)}. Weighted toy loss · {(loss * weight).toFixed(2)}.</p>
        <Equation label="Generator objective">D_KL + λ_reg · LPIPS(G(z), y)</Equation>
        <Text>The paper uses λ_reg = 0.25 unless noted. It saved 25,000 pairs for ImageNet and 500,000 for the guidance-3 text-to-image model.</Text>
      </Predict>
    </Section>
  );
}

function Evidence() {
  const options = ["ImageNet 64×64", "COCO · guidance 3", "COCO · guidance 8", "Ablations"];
  const [choice, setChoice] = useState(options[0]);
  return (
    <Section heading="What the paper actually claimed" caption="All numbers in this section are from the paper. Lower FID is better within the same setup.">
      <Metrics metrics={[
        { value: "2.62", label: "ImageNet 64×64 FID", detail: "One pass. Teacher 2.32 with 512 passes." },
        { value: "11.49", label: "Zero-shot COCO-30k FID", detail: "SD 1.5 teacher 8.78." },
        { value: "0.09 s", label: "Latency per image", detail: "SD 1.5 took 2.59 s." },
        { value: "20 FPS", label: "FP16 inference", detail: "512 × 512 images." },
      ]} />
      <Segmented options={options} value={choice} onChange={setChoice} />
      {choice === options[0] && <>
        <Table columns={["Method", "Forward passes", "FID ↓"]} emphasis={7} rows={[
          ["BigGAN-deep", "1", "4.06"], ["ADM", "250", "2.07"], ["Progressive Distillation", "1", "15.39"],
          ["DFNO", "1", "7.83"], ["TRACT", "1", "7.43"], ["Diff-Instruct", "1", "5.57"],
          ["Consistency Model", "1", "6.20"], ["DMD", "1", "2.62"], ["EDM teacher", "512", "2.32"],
        ]} />
        <Text>Selected rows from Table 1. DMD is within 0.3 FID of its teacher with 512 times fewer passes.</Text>
      </>}
      {choice === options[1] && <>
        <Table columns={["Method", "Resolution", "Latency", "FID ↓"]} emphasis={5} rows={[
          ["DPM++ (4 steps)", "512", "0.26 s", "22.36"], ["UniPC (4 steps)", "512", "0.26 s", "19.57"],
          ["LCM-LoRA (4 steps)", "512", "0.19 s", "23.62"], ["InstaFlow-0.9B", "512", "0.09 s", "13.10"],
          ["UFOGen", "512", "0.09 s", "12.78"], ["DMD", "512", "0.09 s", "11.49"],
          ["GigaGAN", "512", "0.13 s", "9.09"], ["SD 1.5 teacher", "512", "2.59 s", "8.78"],
        ]} />
        <Text>Selected rows from Table 3 on zero-shot MS COCO-30k. DMD was trained for about 36 hours on 72 A100 GPUs. LCM-LoRA uses guidance 7.5 and the others use 3. GigaGAN is a GAN with a lower FID.</Text>
      </>}
      {choice === options[2] && <>
        <Table columns={["Method", "Latency", "FID ↓", "CLIP score ↑"]} emphasis={5} rows={[
          ["DPM++ (4 steps)", "0.26 s", "22.44", "0.309"], ["UniPC (4 steps)", "0.26 s", "23.30", "0.308"],
          ["LCM-LoRA (1 step)", "0.09 s", "77.90", "0.238"], ["LCM-LoRA (2 steps)", "0.12 s", "24.28", "0.294"],
          ["LCM-LoRA (4 steps)", "0.19 s", "23.62", "0.297"], ["DMD", "0.09 s", "14.93", "0.320"],
          ["SD 1.5 teacher", "2.59 s", "13.45", "0.322"],
        ]} />
        <Text>Table 4 uses a separate DMD model trained at guidance 8 for visual quality. That run took two weeks on about 80 A100 GPUs and used 12 million saved pairs.</Text>
      </>}
      {choice === options[3] && <>
        <Table columns={["Training loss", "CIFAR-10 FID ↓", "ImageNet FID ↓"]} emphasis={2} rows={[
          ["Without distribution matching", "3.82", "9.21"], ["Without regression loss", "5.58", "5.61"], ["DMD", "2.66", "2.62"],
        ]} />
        <Text>Table 2. Without matching, images lose realism. Without regression, training is unstable and variety drops. On CIFAR-10, DMD’s gradient weighting scored 2.66 against 3.60 and 3.71 for two earlier weightings.</Text>
      </>}
      <Text>The introduction describes a 100× reduction in network evaluations, and Section 4.3 reports about 30× faster generation than Stable Diffusion. The authors note a remaining quality gap to diffusion runs with 100 or 1000 evaluations and high training memory from updating two networks.</Text>
      <p><a href="https://arxiv.org/pdf/2311.18828">Read the paper</a></p>
    </Section>
  );
}

const quiz = [
  { question: "What is the main goal of DMD?", options: ["Match the teacher’s distribution of images in one step", "Add more denoising steps", "Train a separate image critic"], answer: 0, explanation: "DMD distills a diffusion model into a one-step generator whose outputs follow the same distribution." },
  { question: "Which network stays frozen during training?", options: ["The one-step generator", "The real-score denoiser", "The fake-score denoiser"], answer: 1, explanation: "The real distribution is fixed, so a frozen copy of the teacher supplies the real score." },
  { question: "How does the matching update move a generated image?", options: ["Along the fake score", "Away from both scores", "Along real score minus fake score"], answer: 2, explanation: "The real score pulls toward realistic images and subtracting the fake score spreads samples apart." },
  { question: "Why add noise before computing the scores?", options: ["To make the two distributions overlap", "To increase resolution", "To create the saved pairs"], answer: 0, explanation: "Noise blurs both distributions so both scores are defined at the same point." },
  { question: "What does the regression loss mainly protect?", options: ["Generation speed", "Variety and broad structure", "The frozen teacher’s weights"], answer: 1, explanation: "Without it, training is unstable and prone to mode collapse." },
  { question: "What FID did one-step DMD reach on ImageNet 64×64?", options: ["6.20", "9.21", "2.62"], answer: 2, explanation: "Table 1 reports 2.62, close to the teacher’s 2.32." },
  { question: "How long did DMD take per image in Table 3?", options: ["0.09 seconds", "0.26 seconds", "2.59 seconds"], answer: 0, explanation: "DMD took 0.09 seconds with FID 11.49, and SD 1.5 took 2.59 seconds with FID 8.78." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug={slug} picks={picks} answers={answers} />
      {quiz.map((item, index) => {
        const options = item.options.map((option, i) => `${"ABC"[i]}. ${option}`);
        return (
          <Section key={item.question} heading={`${index + 1}. ${item.question}`}>
            <Segmented options={options} value={options[picks[index] ?? -1] ?? ""}
              onChange={(choice) => setPicks((previous) => previous.map((pick, i) => i === index ? options.indexOf(choice) : pick))} />
            <div aria-live="polite">
              {picks[index] !== null && <Text>{`${picks[index] === item.answer ? "Correct. " : `Answer · ${options[item.answer]}. `}${item.explanation}`}</Text>}
            </div>
          </Section>
        );
      })}
    </Section>
  );
}

const terms = glossary.filter(({ id }) =>
  ["distribution-matching-distillation", "real-score", "fake-score", "regression-loss", "mode-collapse", "lpips", "one-step-generator", "score-function", "kl-divergence", "fid"].includes(id));

export default function DmdInteractive() {
  return (
    <Page title="Explore Distribution Matching Distillation" summary="Each playground opens with a prediction. Commit to an answer, then test it.">
      <ScorePlayground />
      <ModesPlayground />
      <OverlapPlayground />
      <RegressionPlayground />
      <Evidence />
      <SocraticTutor />
      <Quiz />
      <Section heading="Glossary">
        <dl>{terms.map(({ id, term, definition }) => (
          <div key={id}><dt>{term}</dt><dd>{definition}</dd></div>
        ))}</dl>
      </Section>
    </Page>
  );
}
