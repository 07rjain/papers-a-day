"use client";

import { useState } from "react";
import { Page, Section, Segmented, Table, Text } from "grok/canvas";
import { Scene } from "@/components/study/BlockScene";
import { QuizSync } from "@/components/study/progress";

const factors = [1, 2, 4, 8, 16, 32];
const reconstruction = new Map([
  [2, { channels: 2, fid: "0.086" }],
  [4, { channels: 3, fid: "0.27" }],
  [8, { channels: 4, fid: "0.90" }],
  [16, { channels: 8, fid: "2.63" }],
  [32, { channels: 16, fid: "7.30" }],
]);
const tokens = ["blue", "sky", "mountain"];
const colors = ["#75dcff", "#9ce88e", "#ffca72"];
const queries = {
  "Upper image feature": [2, 1.5, -0.5],
  "Lower image feature": [-0.5, 0.1, 2],
};
const toySignal = Array.from({ length: 36 }, (_, i) =>
  i >= 18 && Math.abs(i % 6 - 2.5) <= (i / 6 - 3) ? 0.85 : 0.22,
);
const toyNoise = toySignal.map((_, i) => 0.5 + 0.46 * Math.sin(i * 12.9898 + 1));

function CompressionPlayground() {
  const [factor, setFactor] = useState(8);
  const side = 256 / factor;
  const measured = reconstruction.get(factor);

  return (
    <Section heading="Resize the latent grid" caption="Example image dimensions at each downsampling factor.">
      <Segmented options={factors.map(String)} value={String(factor)} onChange={(value) => setFactor(Number(value))} />
      <p aria-live="polite">256 × 256 pixels → {side} × {side} latent sites. {side ** 2} positions, or {(100 / factor ** 2).toPrecision(3)}% of the original grid.</p>
      <svg viewBox="0 0 360 176" role="img" aria-label={`A pixel grid beside a latent grid whose side is divided by ${factor}`}
        style={{ display: "block", width: "100%", maxHeight: 220, background: "#101623", borderRadius: 12 }}>
        <defs>
          <pattern id="ldm-grid" width="8" height="8" patternUnits="userSpaceOnUse">
            <path d="M8 0H0V8" fill="none" stroke="#101623" strokeWidth="1.5" />
          </pattern>
        </defs>
        <rect x="22" y="12" width="128" height="128" fill="#75dcff" />
        <rect x="22" y="12" width="128" height="128" fill="url(#ldm-grid)" />
        <path d="M170 76h20m-6-6 6 6-6 6" fill="none" stroke="white" />
        <rect x={274 - 64 / factor} y={76 - 64 / factor} width={128 / factor} height={128 / factor} fill="#9ce88e" />
        <rect x={274 - 64 / factor} y={76 - 64 / factor} width={128 / factor} height={128 / factor} fill="url(#ldm-grid)" />
        <text x="86" y="161" fill="white" textAnchor="middle" fontSize="12">Pixel grid</text>
        <text x="274" y="161" fill="white" textAnchor="middle" fontSize="12">Latent grid</text>
      </svg>
      <p aria-live="polite">{measured
        ? `Table 8 · ${measured.channels} latent channels · reconstruction FID ${measured.fid}`
        : "Pixel-space baseline · no autoencoder reconstruction"}</p>
      <Text>The diagram scales both axes, with each drawn square representing a group of positions. The measured scores describe how closely selected KL-regularized autoencoders reconstructed ImageNet validation images. Lower reconstruction FID is better. Channel counts also vary across these models. Figures 6 and 7 measure generation quality and speed after training the denoisers.</Text>
    </Section>
  );
}

function DenoisingPlayground() {
  const [step, setStep] = useState(0);
  const fraction = step / 20;
  const features = toyNoise.map((noise, i) => (1 - fraction) * noise + fraction * toySignal[i]);

  return (
    <Section heading="Follow a toy latent through denoising" caption="This 3D grid blends fixed noise into a hand-drawn signal to illustrate what changes across sampling steps.">
      <p><label>Illustrated reverse step · {step} of 20{" "}
        <input type="range" min="0" max="20" value={step} onChange={(event) => setStep(event.currentTarget.valueAsNumber)} />
      </label></p>
      <Scene blocks={features.map((height, i) => ({
        x: i % 6 - 2.5, z: Math.floor(i / 6) - 2.5, height: 0.04 + height * 1.4,
        color: height > 0.56 ? colors[0] : colors[1],
      }))} description={`Toy step ${step} of 20. The taller bars gradually form a triangle as the signal emerges.`} />
      <Text>Each bar shows one illustrative feature value. In actual sampling the U-Net estimates noise at each step, the sampler updates the latent, and the decoder maps the final features to pixels.</Text>
    </Section>
  );
}

function AttentionPlayground() {
  const [query, setQuery] = useState<keyof typeof queries>("Upper image feature");
  const scores = queries[query].map((score) => Math.exp(score));
  const total = scores.reduce((sum, score) => sum + score, 0);
  const weights = scores.map((score) => score / total);

  return (
    <Section heading="Choose which image feature queries the prompt" caption="Toy example with fixed scaled query–key scores for the prompt “blue sky mountain.”">
      <Segmented options={Object.keys(queries)} value={query} onChange={(value) => setQuery(value as keyof typeof queries)} />
      <Scene blocks={weights.map((weight, i) => ({ x: (i - 1) * 1.3, height: 0.025 + weight * 2.5, color: colors[i] }))}
        description={tokens.map((token, i) => `${token} ${(weights[i] * 100).toFixed(1)}%`).join(" · ")} />
      <Text>Left to right, each bar shows the softmax weight for one text token. In the U-Net, those weights determine how much of each token’s value vector goes into the selected image feature. Other locations can learn different weights for the same prompt.</Text>
    </Section>
  );
}

const quiz = [
  { question: "Where do the repeated denoising steps run?", options: ["On the latent grid", "On RGB pixels", "On the prompt tokens"], answer: 0, explanation: "The U-Net runs repeatedly on the small feature grid. The decoder runs once at the end." },
  { question: "What grid does f = 8 give for a 256 × 256 image?", options: ["128 × 128", "32 × 32", "8 × 8"], answer: 1, explanation: "Divide each side by eight, which gives 64 times fewer spatial positions." },
  { question: "What is the target in the conditional diffusion loss?", options: ["The original caption", "The decoder’s pixel output", "The sampled noise"], answer: 2, explanation: "The model predicts the Gaussian noise used to make the training example at time t." },
  { question: "What supplies the queries in text cross-attention?", options: ["Intermediate U-Net image features", "The text token vectors", "The decoder’s pixels"], answer: 0, explanation: "U-Net features query keys and mix values, both projected from encoded text." },
  { question: "Which factors gave a strong speed–quality balance in Figure 7?", options: ["1 and 2", "4 and 8", "16 and 32"], answer: 1, explanation: "Moderate compression reduces the work of denoising while retaining useful image detail." },
  { question: "What MS-COCO FID did Table 2 report with guidance?", options: ["23.31", "3.60", "12.63"], answer: 2, explanation: "The guided text model gave 12.63, compared with 23.31 for its unguided counterpart. Both used 250 DDIM steps." },
];
const answers = quiz.map(({ answer }) => answer);

function Quiz() {
  const [picks, setPicks] = useState<(number | null)[]>(() => quiz.map(() => null));
  return (
    <Section heading="Quick quiz">
      <QuizSync slug="33-latent-diffusion" picks={picks} answers={answers} />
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

export default function LatentDiffusionInteractive() {
  return (
    <Page title="Explore latent diffusion">
      <CompressionPlayground />
      <DenoisingPlayground />
      <AttentionPlayground />
      <Section heading="What the paper actually claimed">
        <Text>The conditional loss in Equation 3 is the average squared difference ‖ε − εθ(zₜ, t, τθ(y))‖². Here ε is sampled Gaussian noise, zₜ is the corrupted latent, t is the noise level, and τθ(y) is the encoded condition.</Text>
        <Table columns={["Experiment", "Measured result", "Paper location"]} rows={[
          ["Compression sweep", "LDM-8 beat pixel-space LDM-1 by 38 FID points on class-conditional ImageNet after 2 million training steps. Factors 4 and 8 gave a strong speed–quality balance in the sampling comparison.", "§4.1, Figures 6–7"],
          ["Text-to-image on 256 × 256 MS-COCO", "1.45B parameters, 250 DDIM steps. FID 23.31 unguided and 12.63 with classifier-free guidance at scale 1.5.", "§4.3.1, Table 2"],
          ["Class-conditional ImageNet", "400M-parameter LDM-4 scored 10.56 FID without guidance and 3.60 with guidance at scale 1.5. Both used 250 sampling steps.", "Table 3"],
          ["256 × 256 inpainting", "KL-regularized LDM-4 with attention sampled at 0.97 images/sec and reached FID 15.21 at epoch 6. Pixel-space LDM-1 sampled at 0.26 images/sec and reached FID 24.74.", "§4.5, Table 6"],
        ]} />
        <Text>Fréchet Inception Distance (FID) compares feature distributions for generated and reference images. Lower is better on the same evaluation protocol. Classifier-free guidance strengthens the condition’s influence by combining predictions made with and without the condition.</Text>
      </Section>
      <Quiz />
    </Page>
  );
}
