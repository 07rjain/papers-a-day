import type { PaperMeta } from "@/content/types";

const video = "/videos/45-dalle-2";

export const meta: PaperMeta = {
  number: 45,
  slug: "45-dalle-2",
  shortName: "DALL·E 2",
  beginnerQuestion: "Can AI plan a picture before drawing the details?",
  whyToday: "One caption can describe many plausible scenes. Choosing a rough visual representation first helps explain how image tools can produce variations that share the same idea.",
  leadIn: "Imagen feeds a description to a generator. What if we first turn that description into a plan in the same space as pictures?",
  title: "Hierarchical Text-Conditional Image Generation with CLIP Latents",
  authors: "Aditya Ramesh, Prafulla Dhariwal, Alex Nichol, Casey Chu & Mark Chen · OpenAI",
  year: 2022,
  sent: "2026-12-16",
  url: "https://arxiv.org/abs/2204.06125",
  hook: "DALL·E 2 samples a CLIP representation of a plausible image before drawing its pixels.",
  abstract: "DALL·E 2, called unCLIP in the paper, learns a prior over CLIP image embeddings and a diffusion decoder that turns them into images. The authors compare autoregressive and diffusion priors, measure diversity and fidelity against GLIDE, and use the learned image space for variations and edits.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Imagine asking for a red sailboat on a quiet lake. The caption leaves the angle, lighting, and layout open. ", { text: "CLIP (#31)", href: "/papers/31-clip" }, " learns a shared space where matching descriptions and pictures have similar vectors. The prior learns to sample a plausible image vector from the caption and its CLIP text embedding."],
    ["The authors tried two priors. The autoregressive prior compresses and quantizes the image vector and predicts a sequence of codes. The diffusion prior works with the continuous vector and predicts the clean image embedding from a noisy one, using a variant of the denoising approach in ", { text: "DDPM (#32)", href: "/papers/32-ddpm" }, ". At inference it samples two image vectors and keeps the one with the higher dot product with the text vector."],
    ["The modified GLIDE decoder uses the CLIP image vector in its timestep conditioning and as extra context tokens. It retains a separate text pathway and draws a 64 × 64 image from noise. Two diffusion upsamplers use the preceding image to produce 256 × 256 and then 1024 × 1024 pixels. The priors and decoder support ", { text: "classifier-free guidance (#35)", href: "/papers/35-classifier-free-guidance" }, ". The upsamplers run without guidance or captions."],
    [{ text: "Imagen (#44)", href: "/papers/44-imagen" }, " uses frozen T5 text features to condition its pixel diffusion cascade. unCLIP learns an intermediate image representation before pixel generation. In ", { text: "latent diffusion (#33)", href: "/papers/33-latent-diffusion" }, ", the main denoising process runs in an autoencoder’s spatial latent grid. Here, the prior denoises a CLIP semantic vector and GLIDE denoises pixels."],
    ["Encode an existing image to skip the text prior. With ", { text: "DDIM (#36)", href: "/papers/36-ddim" }, " inversion, the decoder also recovers a starting noise state that preserves residual detail. Stochastic decoding around that state produces variations. Spherical interpolation moves between image embeddings. A normalized difference between two text embeddings can supply a direction for an edit while the decoder’s starting noise stays fixed."],
  ],
  question: "How would you isolate whether swapped cube colors came from the prior, the CLIP representation, or the decoder?",
  answer: "Compare prompt-based generations with reconstructions conditioned on the CLIP embedding of a real image with known colors. Repeated swaps after bypassing the prior implicate the image representation or decoder. Test whether a probe can recover the bindings from the real image embedding, and compare the same decoder with and without additional binding information.",
};
