import type { PaperMeta } from "@/content/types";

const video = "/videos/50-instructpix2pix";

export const meta: PaperMeta = {
  number: 50,
  slug: "50-instructpix2pix",
  shortName: "InstructPix2Pix",
  beginnerQuestion: "Can AI edit a photo just by following a request?",
  whyToday: "A request like “make it winter” can change an existing street scene without requiring you to outline every tree. Training on examples of edits teaches the model how an instruction changes a picture.",
  leadIn: "A reference can guide a new picture. Editing asks for something more specific. Change this picture while keeping the rest recognizable.",
  title: "InstructPix2Pix: Learning to Follow Image Editing Instructions",
  authors: "Tim Brooks, Aleksander Holynski & Alexei A. Efros · UC Berkeley · CVPR",
  year: 2023,
  sent: "2026-12-21",
  url: "https://arxiv.org/abs/2211.09800",
  hook: "Train on synthetic before-and-after pairs so a diffusion model can edit a real image from a short instruction.",
  abstract: "GPT-3 writes edits and revised captions. Stable Diffusion and a variant of Prompt-to-Prompt turn the captions into paired images. A diffusion model fine-tuned on these examples takes a source image and a written instruction, with separate guidance scales for retaining the image and applying the edit.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["“Paint the cabin blue” leaves a lot unsaid. The lake, trees and camera angle are already in the source image. The training challenge is finding examples of the same scene on both sides of a particular change. The authors fine-tuned GPT-3 to turn a caption into an instruction and a revised caption, then generated two images using shared noise and early attention. Filtering removed pairs where the scene drifted too far or the image change disagreed with the caption change."],
    [{ text: "Latent Diffusion (#33)", href: "/papers/33-latent-diffusion" }, " does its denoising in a compressed image representation. InstructPix2Pix puts the source image’s encoded latent beside the evolving output latent along the channel axis at every step. The instruction goes through the existing text-conditioning path. ", { text: "IP-Adapter (#49)", href: "/papers/49-ip-adapter" }, " also gives a denoiser an image to read, through separate image cross-attention. Here the source enters at the first convolution and gives the editor a spatially aligned reference."],
    [{ text: "Classifier-Free Guidance (#35)", href: "/papers/35-classifier-free-guidance" }, " subtracts two noise predictions to isolate the effect of a condition. Here there are three predictions at the same step: neither condition, image only, and image plus instruction. Subtract the first from the second to get the image contribution, then subtract the second from the third to get what the instruction adds on top of the image. Separate scales let the sampler push each contribution by a different amount."],
    ["Training corrupts the edited target x in latent space to obtain zₜ and minimizes the expected squared error ‖ε − εθ(zₜ, t, E(cᵢ), cₜ)‖²₂ (Equation 1), with ε sampled from standard Gaussian noise. Editing starts from sampled noise and uses the encoded source as a condition throughout. The pretrained editor needs no per-image inversion or fine-tuning."],
  ],
  question: "How would you test whether increasing image guidance preserves the lake and framing without making the cabin harder to recolor?",
  answer: "Keep the source, instruction, initial noise and sampler fixed. Sweep image guidance while holding text guidance fixed. Score the cabin color and the unchanged surroundings separately, then repeat across seeds and scenes to see when the trade-off holds.",
};
