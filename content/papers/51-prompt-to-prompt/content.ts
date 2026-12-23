import type { PaperMeta } from "@/content/types";

const video = "/videos/51-prompt-to-prompt";

export const meta: PaperMeta = {
  number: 51,
  slug: "51-prompt-to-prompt",
  shortName: "Prompt-to-Prompt",
  beginnerQuestion: "How can changing one word leave the rest of a picture alone?",
  whyToday: "An artist can swap a bicycle for a scooter while trying to keep the street layout. Reusing the links between words and image regions helps preserve the composition across versions.",
  leadIn: "An editing instruction can accidentally rearrange the scene. When we generated the original, we can reuse records of where the model placed each word.",
  title: "Prompt-to-Prompt Image Editing with Cross Attention Control",
  authors: "Amir Hertz, Ron Mokady, Jay Tenenbaum, Kfir Aberman, Yael Pritch & Daniel Cohen-Or · Google Research / Tel Aviv University · ICLR 2023",
  year: 2022,
  sent: "2026-12-22",
  url: "https://arxiv.org/abs/2208.01626",
  hook: "Reuse the source prompt’s attention maps to place new content in the same scene.",
  abstract: "Changing a text prompt can rearrange a generated image even with the same seed. Prompt-to-Prompt controls the maps that link text tokens to spatial features during denoising. It uses those maps to swap objects, add descriptions, and change the effect of individual words with a pretrained model.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Change “a cat riding a bicycle” to “a cat riding a car” and the cat may move, even with the same seed. Each location in the denoiser’s image features asks which text tokens matter there. Reading the weights for one token across all locations gives a spatial map. Early cross-attention helps set the layout."],
    ["The source and edited runs start with the same noise. At each step, the edit rule selects which weights the edited run uses to mix its own text values. A word swap can give “car” the spatial weights from “bicycle.” Stop injecting after the early steps to give the car room to take shape. When inserting “rusty,” align and reuse shared token maps while letting the new token form its own map. To dial rust up or down, scale its map before mixing the text values."],
    ["The paper demonstrates the method on Imagen’s base model. The public implementation also supports ", { text: "Latent Diffusion (#33)", href: "/papers/33-latent-diffusion" }, " and Stable Diffusion. ", { text: "InstructPix2Pix (#50)", href: "/papers/50-instructpix2pix" }, " used a variant that shared early self-attention to generate paired training images."],
    ["A real photo has no known starting seed. The paper reverses deterministic ", { text: "DDIM (#36)", href: "/papers/36-ddim" }, " from the photo with a suitable caption to estimate starting noise. Reconstruction can drift. Lower ", { text: "classifier-free guidance (#35)", href: "/papers/35-classifier-free-guidance" }, " can improve reconstruction while weakening edits. An attention-derived mask can restore the original outside the edit region. Follow-up work on ", { text: "Null-text Inversion (#52)", href: "/papers/52-null-text-inversion" }, " starts from DDIM inversion and optimizes the unconditional text embedding at each step."],
  ],
  question: "How would you tell whether longer attention injection preserves the scene at the cost of making a bicycle-to-car swap less convincing?",
  answer: "Fix both prompts, sampling settings and seed. Sweep the fraction of early steps that borrow source maps. Evaluate background and subject placement separately from whether the vehicle has a plausible car shape, then repeat across seeds.",
};
