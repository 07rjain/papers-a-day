import type { PaperMeta } from "@/content/types";

const video = "/videos/56-latent-consistency-models";

export const meta: PaperMeta = {
  number: 56,
  slug: "56-latent-consistency-models",
  shortName: "Latent Consistency Models",
  beginnerQuestion: "Can an image generator jump straight from noise to a picture?",
  whyToday: "An image editor that redraws a preview as you change the prompt needs quick feedback. A few denoising passes can shorten that wait, with a quality trade-off at one step.",
  leadIn: "SD3 changes how a generator travels from noise to a prompt-following picture. What if we kept a pretrained generator as a teacher and trained a student to predict where its route ends?",
  title: "Latent Consistency Models: Synthesizing High-Resolution Images with Few-Step Inference",
  authors: "Simian Luo, Yiqin Tan, Longbo Huang, Jian Li & Hang Zhao · Tsinghua University",
  year: 2023,
  sent: "2026-12-27",
  url: "https://arxiv.org/abs/2310.04378",
  hook: "Teach Stable Diffusion’s student to predict the clean endpoint of a guided latent route in one to four denoising passes.",
  abstract: "Latent Consistency Models distill a pretrained Stable Diffusion model into a generator that predicts the endpoint of a guided diffusion trajectory in compressed image space. The paper introduces one-stage guided distillation, skips across training timesteps to speed convergence and adapts the resulting model to custom datasets.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Ask for a lighthouse under a violet sky. ", { text: "DDPM (#32)", href: "/papers/32-ddpm" }, " introduces the idea of making a picture by removing noise repeatedly. ", { text: "Latent Diffusion (#33)", href: "/papers/33-latent-diffusion" }, " moves that work to a compressed image representation called a latent. A decoder turns the finished latent into pixels. That is also the space in which LCM learns its shortcut."],
    ["Think of a winding route with many stops. ", { text: "Score SDE (#41)", href: "/papers/41-score-sde" }, " explains how a probability flow ODE prescribes a direction from each position. ", { text: "Consistency Models (#40)", href: "/papers/40-consistency-models" }, " teach a student to predict the same destination from any stop on one route. LCM applies that idea to Stable Diffusion: given the noisy latent z, its noise level t, the prompt and guidance scale w, the student predicts the clean latent at t = 0. The paper calls this the route’s origin because that is where the forward noising process begins."],
    [{ text: "Classifier-free guidance (#35)", href: "/papers/35-classifier-free-guidance" }, " combines the teacher’s noise predictions with and without the prompt. In the paper’s notation, guided noise = (1 + w) × prompted noise − w × unprompted noise. Put that prediction into the direction equation and you get the augmented probability flow ODE. During guided distillation the authors sample w from 2 to 14. The student learns w as an input and uses one forward pass per inference step."],
    ["The skipping-step technique pairs a noisier latent at tₙ₊ₖ with a less noisy point estimated at tₙ. The student predicts the clean endpoint from the first point and a slowly updated copy predicts it from the second. Training pulls the two predictions together. A gap of one on a 1,000-position schedule gave a weak signal. The main experiments used k = 20 with ", { text: "DDIM (#36)", href: "/papers/36-ddim" }, ". The authors also tested ", { text: "DPM-Solver (#43)", href: "/papers/43-dpm-solver" }, " and DPM-Solver++. Wide gaps can make the teacher’s estimate less accurate."],
    ["One-step generation decodes the first clean prediction. In two to four steps, the sampler adds fresh noise to the last prediction at successively lower noise levels and predicts the clean latent again. The training gap k and the number of predictions during inference are separate controls."],
    ["Latent Consistency Fine-tuning starts from an already trained LCM. It makes two noisy versions of a custom training image latent at different noise levels using the same noise draw, then encourages their endpoint predictions to agree. This adapts the student without training a separate teacher on that dataset. ", { text: "SDXL (#54)", href: "/papers/54-sdxl" }, " and ", { text: "SD3 (#55)", href: "/papers/55-sd3" }, " offer other approaches to high-resolution generation and prompt following. This paper’s benchmark teachers are Stable Diffusion 2.1 models."],
  ],
  question: "How would you test whether two denoising passes are enough for a live image editor?",
  answer: "Generate the same prompts with the same initial noise at one, two and four passes. Measure time to preview and have raters compare prompt alignment and visible artifacts without seeing the step counts.",
};
