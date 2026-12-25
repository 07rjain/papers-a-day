import type { PaperMeta } from "@/content/types";

const video = "/videos/54-sdxl";

export const meta: PaperMeta = {
  number: 54,
  slug: "54-sdxl",
  shortName: "SDXL",
  beginnerQuestion: "How do you make a bigger AI image hold together?",
  whyToday: "A landscape website banner and a vertical phone wallpaper need different compositions. Training on several shapes lets an image generator work with the intended canvas from the start.",
  leadIn: "SDEdit adds noise to a sketch before filling in plausible details. What if the guide were already a generated picture, and a second model could use the same trick to polish it?",
  title: "SDXL: Improving Latent Diffusion Models for High-Resolution Image Synthesis",
  authors: "Dustin Podell, Zion English, Kyle Lacey, Andreas Blattmann, Tim Dockhorn, Jonas Müller, Joe Penna & Robin Rombach · Stability AI",
  year: 2023,
  sent: "2026-12-25",
  url: "https://arxiv.org/abs/2307.01952",
  hook: "A larger latent denoiser builds the scene with explicit framing cues, and an optional second pass improves fine details.",
  abstract: "SDXL expands Stable Diffusion’s U-Net and combines two text encoders. It learns from original image sizes and crop offsets and trains on multiple canvas shapes. An optional refiner revisits the base output in the same latent space.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Imagine asking for a wide photograph of a lighthouse. The model needs to place the tower, make room for the sea and draw convincing windows. Like ", { text: "Latent Diffusion (#33)", href: "/papers/33-latent-diffusion" }, ", SDXL starts from noise in a compressed image representation called a latent. A larger U-Net gradually removes the noise. Two text encoders, CLIP ViT-L and OpenCLIP ViT-bigG, turn the same prompt into complementary inputs for the denoiser. ", { text: "CLIP (#31)", href: "/papers/31-clip" }, " introduces the idea of learning aligned features from images and captions. ", { text: "Classifier-free guidance (#35)", href: "/papers/35-classifier-free-guidance" }, " explains how the sampler strengthens the prompt’s influence."],
    ["A training photo may show half a tower because the preprocessing cropped it. Crop conditioning gives SDXL the top and left offsets of that training crop. Size conditioning tells it how big the original image was, giving it a clue about how much a small picture had to be enlarged. Later, an aspect-ratio bucket groups examples with the same target height and width. A wide banner and a tall wallpaper can use different buckets. These controls supply a few numbers. For comparison, ", { text: "ControlNet (#37)", href: "/papers/37-controlnet" }, " provides spatial guidance from inputs such as a drawing of the tower’s edges."],
    ["For finer windows and textures, SDXL can take an extra pass. The refiner uses the base latent as a guide, adds noise and removes it again with the same prompt, applying the idea from ", { text: "SDEdit (#53)", href: "/papers/53-sdedit" }, ". A shared autoencoder converts between latents and pixels. The paper retrains it to reconstruct fine details more accurately. The optional refiner adds model memory and sampling time."],
  ],
  question: "How would you test whether the refiner improves a lighthouse’s windows while keeping the tower in the same place?",
  answer: "Keep prompts, seeds and canvas shapes fixed. Save the base image and its refined counterpart for each run. Ask people to judge window detail and tower placement separately, with the two versions shown in random order.",
};
