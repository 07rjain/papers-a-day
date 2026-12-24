import type { PaperMeta } from "@/content/types";

const video = "/videos/53-sdedit";

export const meta: PaperMeta = {
  number: 53,
  slug: "53-sdedit",
  shortName: "SDEdit",
  beginnerQuestion: "How can adding noise turn a rough sketch into a photo?",
  whyToday: "Image-to-image editors often offer a strength slider. When refining a room mock-up, that setting can decide whether the model keeps the furniture in place or redraws the room.",
  leadIn: "Null-text Inversion builds a reconstruction path for a photo. When the input is a rough sketch and some details are meant to change, could deliberately adding noise give a model enough room to fill them in?",
  title: "SDEdit: Guided Image Synthesis and Editing with Stochastic Differential Equations",
  authors: "Chenlin Meng, Yutong He, Yang Song, Jiaming Song, Jiajun Wu, Jun-Yan Zhu & Stefano Ermon · ICLR 2022",
  year: 2022,
  sent: "2026-12-24",
  url: "https://arxiv.org/abs/2108.01073",
  hook: "Add noise to a guide image, then let a pretrained diffusion model denoise it into a plausible scene.",
  abstract: "SDEdit starts reverse diffusion partway through the noise schedule using a perturbed guide image. The starting noise controls how much of the guide survives, and the same pretrained model can handle stroke-based synthesis, photo edits and compositing without task-specific training or inversion.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Imagine sketching a bedroom with four blocks of color. The blocks say where the bed and window belong, but contain no fabric or lighting. That sketch is the guide image. SDEdit adds Gaussian noise at a chosen starting time called t₀. A little noise leaves rough edges visible. More noise makes the original layout harder to recover."],
    ["The model then runs the reverse SDE from t₀ down to zero. As in ", { text: "Score SDE (#41)", href: "/papers/41-score-sde" }, ", each step combines a learned direction toward realistic images at that noise level with a random update. The result can keep the layout while inventing plausible details. With more starting noise it usually gains realism at the expense of faithfulness, and a different random seed can change the result."],
    ["Compare the starting points. ", { text: "DDIM (#36)", href: "/papers/36-ddim" }, " describes a deterministic sampling option. ", { text: "Null-text Inversion (#52)", href: "/papers/52-null-text-inversion" }, " uses DDIM to estimate a reconstruction path that ", { text: "Prompt-to-Prompt (#51)", href: "/papers/51-prompt-to-prompt" }, " can use to guide attention during an edit. SDEdit simply samples noise around the guide at the chosen level. ", { text: "InstructPix2Pix (#50)", href: "/papers/50-instructpix2pix" }, " later compared its learned instruction editor with a text-guided adaptation of SDEdit."],
  ],
  question: "If raising the noise makes a room look more realistic but moves its window, how would you choose a noise level that keeps the window in place?",
  answer: "Try a sweep from low to moderate starting noise with several seeds per setting. Record whether the window stays in the desired position, then compare realism among the settings that preserve it reliably.",
};
