import type { PaperMeta } from "@/content/types";

const video = "/videos/36-ddim";

export const meta: PaperMeta = {
  number: 36,
  slug: "36-ddim",
  shortName: "DDIM",
  beginnerQuestion: "Can AI draw a picture in fewer steps?",
  whyToday: "A preview can take larger jumps through the drawing process using the same trained model. Choosing a repeatable route also helps compare edits from the same starting noise.",
  leadIn: "Guidance changes where each step points. Another setting controls how many steps we take before showing a picture.",
  title: "Denoising Diffusion Implicit Models",
  authors: "Jiaming Song, Chenlin Meng, and Stefano Ermon",
  year: 2020,
  sent: "2026-12-07",
  url: "https://arxiv.org/abs/2010.02502",
  hook: "Use the same diffusion denoiser to make larger, optionally deterministic jumps from noise to an image.",
  abstract: "DDIM changes how noisy states are connected while preserving the per-timestep corruption distributions used in DDPM training. This lets a pretrained noise predictor sample along shorter trajectories, with a deterministic option that supports latent interpolation and approximate image reconstruction.",
  video: { src: video + "/explainer.mp4", poster: video + "/poster.jpg", captions: video + "/captions.vtt" },
  explanation: [
    ["A diffusion denoiser learns to estimate the noise in an image at a given noise level. DDIM keeps that prediction and uses it to estimate what the clean image would look like. The sampler then puts back the amount of noise appropriate for the next checkpoint. It can visit a subset of the original checkpoints, so it calls the network fewer times."],
    ["The sampler also controls how much fresh randomness to add at each jump. With that randomness set to zero, a fixed starting noise and schedule always give the same picture. Changing the schedule can still change the picture, although the authors often saw similar broad features. The deterministic route also lets the sampler approximate a trip in the other direction, from an image to a noise code."],
    ["The reuse of a trained noise predictor comes directly from ", { text: "#32 DDPM", href: "/papers/32-ddpm" }, ". In this learning path, ", { text: "#33 Latent Diffusion", href: "/papers/33-latent-diffusion" }, " supplies a compressed space for sampling, ", { text: "#34 DiT", href: "/papers/34-dit" }, " supplies a Transformer denoiser, and ", { text: "#35 Classifier-Free Guidance", href: "/papers/35-classifier-free-guidance" }, " changes the prediction fed into a sampler. Those later ideas can be combined with DDIM’s update rule."],
    [{ text: "Read the paper (PDF)", href: "https://arxiv.org/pdf/2010.02502" }],
  ],
  question: "If switching to fewer DDIM steps changes an image, how could you check whether the sampler lost fine detail or changed the overall scene?",
  answer: "Hold the initial noise, denoiser and η = 0 fixed. Compare the same set of seeds across schedules, looking at broad features such as layout and pose as well as textures and edges.",
};
