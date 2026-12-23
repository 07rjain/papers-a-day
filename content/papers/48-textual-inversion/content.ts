import type { PaperMeta } from "@/content/types";

const video = "/videos/48-textual-inversion";

export const meta: PaperMeta = {
  number: 48,
  slug: "48-textual-inversion",
  shortName: "Textual Inversion",
  beginnerQuestion: "Can a new word teach AI what an object looks like?",
  whyToday: "A creator can save a small learned word representation for a recurring style and reuse it in prompts with a compatible model. The generator itself stays unchanged.",
  leadIn: "DreamBooth changes the generator to remember a subject. Could we store the new idea in a single word instead?",
  title: "An Image is Worth One Word: Personalizing Text-to-Image Generation using Textual Inversion",
  authors: "Rinon Gal, Yuval Alaluf, Yuval Atzmon, Or Patashnik, Amit H. Bermano, Gal Chechik & Daniel Cohen-Or · Tel Aviv University / NVIDIA · ICLR 2023",
  year: 2022,
  sent: "2026-12-19",
  url: "https://arxiv.org/abs/2208.01618",
  hook: "Teach a frozen image generator a new word for an object or style by learning one embedding from a few pictures.",
  abstract: "Textual Inversion learns a pseudo-word from 3–5 images by optimizing its input embedding in a frozen text-to-image model. The learned word can be used in new sentences to place a concept in new scenes, change how it is depicted, or combine it with other concepts.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["An image generator already knows what a teapot is, but it may have never seen a particular painted teapot. Show it a few photos and call the teapot S*. Textual Inversion starts the new word with the embedding of a rough description such as “teapot.” Every time the text encoder reads S*, its lookup supplies the new vector v*. “An oil painting of S*” can then call up the same teapot in a different medium."],
    [{ text: "DreamBooth (#47)", href: "/papers/47-dreambooth" }, " adapts the generator’s weights and uses a class-specific prior preservation loss. Textual Inversion freezes the pretrained image encoder, text network, and denoiser and optimizes only v*. A reference image is encoded into a latent and noised at a random step. A prompt such as “a photo of S*” conditions the U-Net as it predicts the noise. Backpropagation passes through the frozen denoiser and text encoder to tell the optimizer how to change the new vector."],
    ["Equation 2 chooses v* = argminᵥ E[‖ε − εθ(zₜ, t, cθ(y; v))‖²]. Here zₜ is the noisy image latent, ε is the sampled noise, and cθ(y; v) encodes the prompt using candidate embedding v. The expectation averages over reference images, prompt templates, noise, and timesteps. At generation time the learned word conditions denoising from random noise, and the frozen decoder turns the final latent into an image."],
    ["The experiments use the public 1.4B-parameter ", { text: "Latent Diffusion Model (#33)", href: "/papers/33-latent-diffusion" }, " trained on LAION-400M with BERT conditioning. The ", { text: "authors’ LDM configuration", href: "https://github.com/rinongal/textual_inversion/blob/main/configs/latent-diffusion/txt2img-1p4B-finetune.yaml" }, " uses 1,280 coordinates per embedding. The width depends on the backbone. For example, ", { text: "Stable Diffusion v1.4’s text encoder config", href: "https://huggingface.co/CompVis/stable-diffusion-v1-4/blob/main/text_encoder/config.json" }, " has width 768. Section 3 reports 5,000 steps, two V100 GPUs, batch size 4, and a base learning rate of 0.005 scaled to 0.04."],
  ],
  question: "In your own words, how can the denoiser teach a new word even though its weights stay frozen?",
  answer: "The denoiser’s prediction depends on the prompt, so changing the new vector can change the prediction. Backpropagation tracks how the noise error depends on that vector. The optimizer then changes just the vector and leaves the denoiser’s weights fixed.",
};
