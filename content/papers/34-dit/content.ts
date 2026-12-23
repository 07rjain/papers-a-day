import type { PaperMeta } from "@/content/types";

const video = "/videos/34-dit";

export const meta: PaperMeta = {
  number: 34,
  slug: "34-dit",
  shortName: "Diffusion Transformer",
  beginnerQuestion: "Can the technology behind chatbots also draw pictures?",
  whyToday: "A generator can compare patches across a scene while removing noise. This lets researchers test how much image quality improves as they add computing power to a familiar design.",
  leadIn: "Once a picture is compressed into a grid, we can divide it into patches like the Vision Transformer did. Could it clean them up too?",
  title: "Scalable Diffusion Models with Transformers",
  authors: "William Peebles and Saining Xie (ICCV 2023)",
  year: 2022,
  sent: "2026-12-05",
  url: "https://arxiv.org/abs/2212.09748",
  hook: "A Vision Transformer can denoise patches of a compressed image, and smaller patches give it more tokens to work with.",
  abstract: "Peebles and Xie replace the latent diffusion U-Net with a transformer that operates on patches. Across their model and patch-size sweep, more floating-point operations per forward pass correlated with lower FID. Guided DiT-XL/2 reached 2.27 FID on class-conditional ImageNet at 256 × 256 and 3.04 at 512 × 512.",
  video: { src: video + "/explainer.mp4", poster: video + "/poster.jpg", captions: video + "/captions.vtt" },
  explanation: [
    ["In ", { text: "DDPM", href: "/papers/32-ddpm" }, ", a network learns to predict the noise added to an image at a known step. ", { text: "Latent Diffusion", href: "/papers/33-latent-diffusion" }, " runs those steps on a smaller grid from a pretrained autoencoder. DiT keeps the latent grid and the diffusion process, and gives the denoising job to a transformer. Once the sampler finishes, the autoencoder’s decoder turns the final grid back into pixels."],
    ["Like ", { text: "Vision Transformer", href: "/papers/30-vit" }, ", DiT cuts its input into square patches, projects each into a token and adds positional information. A 256 × 256 image becomes a 32 × 32 × 4 latent. With patches two cells wide, each token represents a 2 × 2 square across all four channels, and there are 256 tokens. Self-attention lets the tokens exchange information across the grid. A prediction head projects them back to patches and assembles the spatial predictions for noise and variance."],
    ["The timestep tells DiT how noisy the input is, and the class label tells it what to generate. The best block in the paper’s comparison, adaLN-Zero, uses the sum of those embeddings to set the scale and shift of normalized features and gate the outputs of attention and the feed-forward network. Those gates start at zero, so each block initially passes its input through unchanged."],
    [{ text: "Read the paper (PDF)", href: "https://arxiv.org/pdf/2212.09748" }, " · ", { text: "Original implementation", href: "https://github.com/facebookresearch/DiT" }],
  ],
  question: "If you had a fixed training budget, how would you test whether to spend it on smaller patches or a wider DiT?",
  answer: "Train both configurations with the same autoencoder and dataset, matching total training compute by adjusting the number of updates. Then compare FID with the same sampler, guidance setting and evaluation protocol. You could also record latency to see whether the better generator fits a sampling budget.",
};
