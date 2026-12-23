import type { PaperMeta } from "@/content/types";

const video = "/videos/52-null-text-inversion";

export const meta: PaperMeta = {
  number: 52,
  slug: "52-null-text-inversion",
  shortName: "Null-text Inversion",
  beginnerQuestion: "How can AI edit a real photo as if it had drawn it?",
  whyToday: "A camera photo has no record of how a generator might have made it. Reconstructing that record lets an editor try several caption changes while keeping the original scene recognizable.",
  leadIn: "Prompt-to-Prompt reuses information from the original drawing process. A photograph from your phone never went through that process.",
  title: "Null-text Inversion for Editing Real Images using Guided Diffusion Models",
  authors: "Ron Mokady, Amir Hertz, Kfir Aberman, Yael Pritch & Daniel Cohen-Or · Google Research / Tel Aviv University · CVPR 2023",
  year: 2022,
  sent: "2026-12-23",
  url: "https://arxiv.org/abs/2211.09794",
  hook: "Fit the empty-prompt embedding at each denoising step so a real photo can be reconstructed and then edited by changing its caption.",
  abstract: "Prompt-to-Prompt needs a source generation whose attention maps can steer the edit. For real photos, Null-text Inversion builds that source run by approximating a DDIM trajectory and optimizing the unconditional text embedding at each timestep under strong classifier-free guidance.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Diffusion models learn to remove noise, as in ", { text: "DDPM (#32)", href: "/papers/32-ddpm" }, ". Stable Diffusion works in the compressed image space introduced in ", { text: "Latent Diffusion (#33)", href: "/papers/33-latent-diffusion" }, ". Given a real photo and its caption, the method encodes the photo and runs ", { text: "DDIM inversion (#36)", href: "/papers/36-ddim" }, " toward noise at guidance 1. It saves each intermediate latent as a target for reconstruction."],
    ["At generation time, ", { text: "classifier-free guidance (#35)", href: "/papers/35-classifier-free-guidance" }, " strengthens the caption signal using the difference between the caption and empty-prompt predictions. Reconstructing from the estimated noise at guidance 7.5 can drift away from the saved targets. The method adjusts the empty-prompt embedding to make each guided step land closer to its next target. It carries the actual result into the following step and keeps both the caption embedding and model weights fixed."],
    ["For an edit, reuse the noisy starting point and the fitted embeddings, then change the caption. ", { text: "Prompt-to-Prompt (#51)", href: "/papers/51-prompt-to-prompt" }, " can use the reconstruction’s attention maps to guide the edited run. ", { text: "InstructPix2Pix (#50)", href: "/papers/50-instructpix2pix" }, " learns instruction-based edits from paired examples, while this paper fits a reconstruction to each photo and reuses it across edits."],
  ],
  question: "If two source captions reconstruct the same photo equally well, how would you test which caption gives better control over a change to the shirt’s design?",
  answer: "Invert the same photo using each caption, with only one caption naming the shirt’s design. Apply matched edits with the same attention schedule and compare how well each changes the design while preserving the shirt, wearer and background.",
};
