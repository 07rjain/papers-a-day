import type { PaperMeta } from "@/content/types";

const video = "/videos/39-rectified-flow";

export const meta: PaperMeta = {
  number: 39,
  slug: "39-rectified-flow",
  shortName: "Rectified Flow",
  beginnerQuestion: "Would a straighter route make image generation faster?",
  whyToday: "A curved route needs frequent steering corrections. Teaching a generator straighter routes can let it take larger steps, useful when a user is waiting for a preview.",
  leadIn: "Flow matching teaches a direction at each point. Following those directions can still produce a winding path.",
  title: "Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow",
  authors: "Xingchao Liu, Chengyue Gong, and Qiang Liu",
  year: 2022,
  sent: "2026-12-10",
  url: "https://arxiv.org/abs/2209.03003",
  hook: "Train on straight lines between paired samples, then use the flow’s own endpoints to learn routes that take fewer steps to follow.",
  abstract: "This 2022 preprint learns a continuous velocity field for transporting samples between two distributions. Rectification changes the pairing between start and end samples while preserving their distributions in the idealized setting. Repeating the procedure yields straighter trajectories that are easier to simulate or distill into a single prediction.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Pair a random noise sample with a real image and draw a straight line between them. At a random time t, the training input is the point Xₜ = (1 − t)X₀ + tX₁ and the target velocity is the displacement X₁ − X₀. The network gets the position and time. Squared-error regression learns the average of the velocities that could have produced that input."],
    ["At sampling time, start at a noise draw and follow the learned field. It supplies one velocity at each position and time, so trajectories of a uniquely solvable ODE cannot meet there. The routes can bend, and which noise draw reaches which image can change. In the idealized setting, the distribution at each time still matches that of the training interpolations. The new start–end pairing is the rectified coupling."],
    ["Reflow takes each noise draw and the image its own trajectory produced, then uses those pairs to train another velocity field. When the resulting velocity changes little along a path, even a long Euler step can land close to the endpoint. Distillation trains a single prediction to match the endpoint of a carefully solved teacher trajectory."],
    [{ text: "Flow Matching (#38)", href: "/papers/38-flow-matching" }, " introduces the same idea of regressing on per-pair velocities to learn a distribution-level field. Rectified Flow specifies straight interpolation and uses its own outputs to update the pairing. ", { text: "DDPM (#32)", href: "/papers/32-ddpm" }, " gives context for starting from noise and repeatedly updating an image. ", { text: "DDIM (#36)", href: "/papers/36-ddim" }, " explores trading solver steps for sample quality with a deterministic sampler."],
  ],
  question: "Why might reusing the model’s own endpoints make generation cheaper while also making the fully solved samples worse?",
  answer: "Reflow can simplify the routes and reduce numerical error at low step counts, while the errors of successive learned fields can shift the endpoint distribution away from the real data.",
};
