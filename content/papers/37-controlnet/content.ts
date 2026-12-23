import type { PaperMeta } from "@/content/types";

const video = "/videos/37-controlnet";

export const meta: PaperMeta = {
  number: 37,
  slug: "37-controlnet",
  shortName: "ControlNet",
  beginnerQuestion: "Can a sketch tell AI where to draw things?",
  whyToday: "An illustrator can keep a character’s pose or a room’s outline while trying different styles. A sketch supplies positions that would be tedious to describe in words.",
  leadIn: "Faster previews give us more attempts. But even a hundred attempts might miss the exact pose we have in mind.",
  title: "Adding Conditional Control to Text-to-Image Diffusion Models",
  authors: "Lvmin Zhang, Anyi Rao, and Maneesh Agrawala",
  year: 2023,
  sent: "2026-12-08",
  url: "https://arxiv.org/abs/2302.05543",
  hook: "Teach a frozen image denoiser where to draw by adding spatial corrections that start at zero.",
  abstract: "ControlNet adds spatial conditions to pretrained text-to-image diffusion models by connecting a trainable copy of their encoding layers through zero-initialized convolutions. The authors demonstrate control from edges, depth, human poses, sketches and other inputs, including combinations of conditions and generation with empty text prompts.",
  video: { src: video + "/explainer.mp4", poster: video + "/poster.jpg", captions: video + "/captions.vtt" },
  explanation: [
    ["A prompt can describe a dancer in a studio. A pose map can say where to put the dancer’s wrists and knees. ControlNet lets a pretrained image model use both kinds of instructions. During each denoising step, it reads a visual guide and adds corrections to the features the decoder receives."],
    ["The original Stable Diffusion weights are frozen. ControlNet starts from a copy of the encoder and middle block, then learns how to use the visual guide. The connector that sends corrections back starts with zero weights and bias, so the combined model behaves exactly like the original on its first forward pass. Training can change that connector, letting the copy gradually influence the denoiser."],
    [{ text: "#33 Latent Diffusion", href: "/papers/33-latent-diffusion" }, " explains the pretrained latent-space U-Net used here. ", { text: "#35 Classifier-Free Guidance", href: "/papers/35-classifier-free-guidance" }, " explains why adding the visual condition to only one guidance branch changes how strongly it is amplified. ", { text: "#34 DiT", href: "/papers/34-dit" }, " offers a parallel use of zero initialization: adaLN-Zero starts a Transformer block as the identity, while ControlNet’s added branch initially leaves the pretrained block’s output unchanged."],
    [{ text: "Read the paper (PDF)", href: "https://arxiv.org/pdf/2302.05543" }],
  ],
  question: "If a depth map and a pose map disagree about where a dancer’s arm should go, how could you test which condition drives the result?",
  answer: "Fix the prompt, starting noise and sampling settings. Generate with each condition alone and both together, then vary just one condition’s strength at a time. Compare joint placement and depth ordering over the same seeds.",
};
