import type { PaperMeta } from "@/content/types";

const video = "/videos/38-flow-matching";

export const meta: PaperMeta = {
  number: 38,
  slug: "38-flow-matching",
  shortName: "Flow Matching",
  beginnerQuestion: "Can AI learn a route from noise to a picture?",
  whyToday: "A generator can learn which way to move at each point between static and a picture. This gives designers a choice of routes that can affect how quickly images appear.",
  leadIn: "ControlNet guides the layout of a picture. Zooming out, we can also change the entire route the generator takes to reach it.",
  title: "Flow Matching for Generative Modeling",
  authors: "Yaron Lipman, Ricky T. Q. Chen, Heli Ben-Hamu, Maximilian Nickel, and Matt Le",
  year: 2023,
  sent: "2026-12-09",
  url: "https://arxiv.org/abs/2210.02747",
  hook: "Teach a model the local velocities along a path from noise to data, then follow its learned field to generate.",
  abstract: "This 2022 preprint, published at ICLR 2023, introduces a simulation-free way to train continuous normalizing flows. It proves that matching per-example velocity targets can learn a field for the whole data distribution, and compares diffusion and conditional optimal transport paths on image generation.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Imagine a cloud of dots spreading and gathering into the shape of the data. A neural network gives each dot a direction and speed based on where it is and what time it is. To generate an image, start at a random noise sample and let a numerical solver follow the network’s directions. Each dot stands for a whole sample, so its coordinates could be all the pixels of an image."],
    ["Training starts with a noise draw and a real example. Choose a route between them, pick a time, and calculate the speed and direction at that instant. The network gets the time and the intermediate position. When different examples suggest different directions at the same spot, squared-error training learns their local weighted average. Lipman and colleagues prove that this averaged field moves the combined cloud along the intended probability path."],
    [{ text: "DDPM (#32)", href: "/papers/32-ddpm" }, " supplies the Gaussian diffusion schedules that Flow Matching can use as one path family. ", { text: "DDIM (#36)", href: "/papers/36-ddim" }, " already showed how deterministic sampling can follow a continuous flow. Flow Matching changes what the network learns during training and lets the designer choose other paths, including conditional optimal transport."],
    [{ text: "Latent Diffusion (#33)", href: "/papers/33-latent-diffusion" }, " and ", { text: "DiT (#34)", href: "/papers/34-dit" }, " explain where an image model can operate and which architecture can predict an update. ", { text: "Classifier-Free Guidance (#35)", href: "/papers/35-classifier-free-guidance" }, " and ", { text: "ControlNet (#37)", href: "/papers/37-controlnet" }, " show how text and spatial signals can steer generation. The original paper tests unconditional generation and separately conditions on low-resolution images for super-resolution. Later, ", { text: "Stable Diffusion 3", href: "https://arxiv.org/abs/2403.03206" }, " combined straight-path rectified flow training with a multimodal transformer in latent space."],
  ],
  question: "If every per-example optimal transport path is straight, what could make a sample’s path through the learned field bend?",
  answer: "The learned field averages per-example velocities using weights that change with position and time. Following that changing average can bend a trajectory even when each conditional path is straight.",
};
