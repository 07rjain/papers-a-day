import type { PaperMeta } from "@/content/types";

const video = "/videos/57-adversarial-diffusion-distillation";

export const meta: PaperMeta = {
  number: 57,
  slug: "57-adversarial-diffusion-distillation",
  shortName: "SDXL-Turbo",
  beginnerQuestion: "How do two coaches teach an image generator to work in one step?",
  whyToday: "An image editor can show a one-step preview while someone adjusts a prompt, then spend more passes on the version they choose to keep.",
  leadIn: "Latent Consistency Models learn where a denoising route ends. Could a fast generator also learn from a critic that compares its output with real images?",
  title: "Adversarial Diffusion Distillation",
  authors: "Axel Sauer, Dominik Lorenz, Andreas Blattmann & Robin Rombach · Stability AI",
  year: 2023,
  sent: "2026-12-28",
  url: "https://arxiv.org/abs/2311.17042",
  hook: "Train a fast image generator with guidance from a frozen diffusion teacher and feedback from a critic trained on real images.",
  abstract: "Adversarial Diffusion Distillation (ADD) turns a pretrained diffusion model into a student that generates an image in one to four evaluations. Score distillation uses a diffusion teacher to supply clean targets, while adversarial training encourages realistic images. The larger SDXL-based model is the basis of SDXL-Turbo.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Imagine requesting a picture of a bicycle in the rain. A diffusion model like ", { text: "SDXL (#54)", href: "/papers/54-sdxl" }, " normally makes repeated corrections to a noisy starting point. ADD initializes a student with pretrained diffusion weights and teaches it to produce a clean prediction in one pass. During training it sees examples at four chosen noise levels, including pure noise so it can start from scratch at generation time."],
    ["The first coach is a frozen teacher. Add fresh noise to the student's clean prediction so the teacher sees an input it knows how to handle. The teacher estimates a clean version. Score distillation penalizes the weighted squared distance between the student's prediction and that fixed clean target. The paper computes this loss in pixel space for stability."],
    ["The second coach learns to tell student images from real training images. A frozen feature network describes visual patterns in both sets of images. Small trainable discriminator heads examine features from different layers and score how real each image looks. The adversarial loss rewards the student for producing images the heads score as real. The authors weight the teacher penalty by 2.5 before adding it to the student's adversarial penalty."],
    ["During generation, only the student denoises. To refine the first prediction, add noise at a lower level and run the student again. This differs from ", { text: "Latent Consistency Models (#56)", href: "/papers/56-latent-consistency-models" }, " and ", { text: "Consistency Models (#40)", href: "/papers/40-consistency-models" }, ", which train endpoint predictions to agree across points on a denoising route. The paper notes that the student can generate without ", { text: "classifier-free guidance (#35)", href: "/papers/35-classifier-free-guidance" }, "."],
  ],
  question: "How would you decide when a one-step preview is good enough and when to spend four steps?",
  answer: "Compare matched prompts and seeds at both step counts. Measure preview latency and ask readers to judge prompt details and visual artifacts without knowing which version used more steps.",
};
