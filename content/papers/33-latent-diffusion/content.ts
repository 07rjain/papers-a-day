import type { PaperMeta } from "@/content/types";

const video = "/videos/33-latent-diffusion";

export const meta: PaperMeta = {
  number: 33,
  slug: "33-latent-diffusion",
  shortName: "Latent Diffusion",
  beginnerQuestion: "Can AI draw faster by working on a smaller picture?",
  whyToday: "Image tools can do most of their work on a compact representation and expand it into pixels only at the end. That saves computation but can cost fine detail.",
  leadIn: "Removing noise from every pixel again and again gets expensive as the picture grows.",
  title: "High-Resolution Image Synthesis with Latent Diffusion Models",
  authors: "Robin Rombach, Andreas Blattmann, Dominik Lorenz, Patrick Esser, Björn Ommer (CVPR 2022)",
  year: 2022,
  sent: "2026-12-04",
  url: "https://arxiv.org/abs/2112.10752",
  hook: "Generate an image by denoising a small grid of learned features, then decode it to pixels once.",
  abstract: "Latent diffusion moves the repeated denoising steps into the spatial representation of a pretrained autoencoder. The paper studies how much to compress and uses cross-attention to condition generation on inputs such as text and layouts. Its guided text-to-image model achieved an FID of 12.63 on 256 × 256 MS-COCO images.",
  video: { src: video + "/explainer.mp4", poster: video + "/poster.jpg", captions: video + "/captions.vtt" },
  explanation: [
    ["Start by training an autoencoder to reconstruct images. Its encoder turns a picture into a smaller grid of learned features, and its decoder turns that grid back into pixels. If the downsampling factor f is 8, a 256 × 256 image becomes a 32 × 32 grid with 64 times fewer spatial positions. Each position can hold several feature channels. The reconstruction objective encourages the grid to preserve visual structure and enough texture for the decoder to work with."],
    ["Once the autoencoder is trained, keep it fixed. Following ", { text: "DDPM", href: "/papers/32-ddpm" }, ", choose a noise level t and add Gaussian noise ε, this time to the encoded image. The U-Net learns to predict ε from the noisy grid zₜ and the time step. At generation time, start with fresh Gaussian noise in latent space, use the learned model to update the grid repeatedly, and pass the final grid through the decoder once."],
    ["A prompt adds another input to the U-Net. In ", { text: "Transformer", href: "/papers/05-transformer" }, " cross-attention, intermediate image features supply queries and the text encoder supplies keys and values. Each image feature uses the query to weight the text values. ", { text: "CLIP", href: "/papers/31-clip" }, " is a useful precursor for connecting language to images. The CVPR paper’s text-to-image experiment used the BERT tokenizer and a Transformer text encoder. The later Stable Diffusion v1 release used a frozen CLIP text encoder."],
    ["A bigger f means fewer positions per denoising step, but a decoder can only reconstruct what its latent representation supports. Figures 6 and 7 show that moderate compression gave a good speed–quality balance on the tested datasets. A spatial reduction of 64× describes the grid alone. Runtime also depends on the network, channel widths, sampling steps and hardware."],
    [{ text: "Read the paper (PDF)", href: "https://arxiv.org/pdf/2112.10752" }, " · ", { text: "Original implementation", href: "https://github.com/CompVis/latent-diffusion" }, " · ", { text: "Stable Diffusion v1 release", href: "https://github.com/CompVis/stable-diffusion" }],
  ],
  question: "If fine print disappears when the autoencoder reconstructs an image, what experiment would tell you whether reducing the downsampling factor helps the final generator?",
  answer: "Compare autoencoder reconstructions at two factors first. Then train or evaluate a denoiser for each latent space with a matched compute budget and check whether generated lettering improves. Better reconstruction gives the denoiser a representation that can carry the detail, while accurate generation still depends on what the denoiser learns.",
};
