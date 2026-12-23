import type { PaperMeta } from "@/content/types";

const video = "/videos/41-score-sde";

export const meta: PaperMeta = {
  number: 41,
  slug: "41-score-sde",
  shortName: "Score SDEs",
  beginnerQuestion: "How does AI know which way to move through noise?",
  whyToday: "Learning which changes make a noisy image more likely helps explain how several image generators work. The same information can also help restore missing parts of a photograph.",
  leadIn: "A shortcut needs a destination. To understand how the longer route gets there, look at the clues available at each noise level.",
  title: "Score-Based Generative Modeling through Stochastic Differential Equations",
  authors: "Yang Song, Jascha Sohl-Dickstein, Diederik P. Kingma, Abhishek Kumar, Stefano Ermon, and Ben Poole",
  year: 2021,
  sent: "2026-12-12",
  url: "https://arxiv.org/abs/2011.13456",
  hook: "Learn which way probability rises at each noise level, then use that field to turn noise into data.",
  abstract: "This ICLR 2021 paper unifies discrete diffusion and score-based models in continuous time. A learned score drives both a random reverse-time diffusion and a deterministic flow with the same time marginals. The framework supports sample generation, likelihood evaluation, and generation guided by observations.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Imagine gradually adding static to an entire collection of photos. At first the photos are recognizable. Eventually the collection looks like a cloud of random noise. The forward stochastic differential equation (SDE), dx = f(x,t) dt + g(t) dw, describes that process in continuous time. The drift f is a systematic push, while g scales Brownian noise. A well-chosen schedule gives a final distribution that is easy to approximate with a Gaussian."],
    ["The score sₜ(x) = ∇ₓ log pₜ(x) points toward increasing density at the current noise level. To learn it, pick a clean image and a time, add noise using the known corruption rule, and train a network to predict the score of that Gaussian corruption around the chosen image. Averaged over the clean images that could explain the noisy input, these targets give the score of the whole noisy population."],
    ["The reverse SDE is dx = [f(x,t) − g(t)² sₜ(x)] dt + g(t) dw̄, with dt negative. For pure additive diffusion, the negative timestep turns the score term into a push toward higher density. Brownian kicks still occur. A predictor numerically steps this equation toward cleaner time. A Langevin corrector uses the score and fresh noise to refine the sample at a fixed time."],
    ["Variance exploding (VE) diffusion adds noise while leaving the underlying signal unscaled. The noising ladder of score matching with Langevin dynamics (SMLD) is its discrete counterpart. Variance preserving (VP) diffusion shrinks the signal as it adds noise, preserving unit variance when the data start with unit variance. The forward chain of ", { text: "DDPM (#32)", href: "/papers/32-ddpm" }, " discretizes VP. The paper also introduces sub-VP, which shares VP’s drift and injects less noise."],
    ["The probability flow ODE, dx = [f(x,t) − ½g(t)² sₜ(x)] dt, uses no Brownian kicks. With the true score, the ODE and SDE give the same distribution at each time. An individual ODE path is deterministic in either direction. Integrating forward gives an encoding. Tracking the divergence of its velocity gives an exact likelihood formula for the continuous model, evaluated numerically in practice."],
    [{ text: "DDIM (#36)", href: "/papers/36-ddim" }, " connects its deterministic sampler to an equivalent ODE in continuous time for the corresponding diffusion path. ", { text: "Flow Matching (#38)", href: "/papers/38-flow-matching" }, " learns a velocity field directly and allows other probability paths. ", { text: "Rectified Flow (#39)", href: "/papers/39-rectified-flow" }, " trains on straight interpolations and can straighten the learned transport by reflow. ", { text: "Consistency Models (#40)", href: "/papers/40-consistency-models" }, " learn to jump to the clean end of a probability flow ODE trajectory."],
    ["To steer generation, the conditional score adds ∇ₓ log pₜ(y | x) to the unconditional score. The authors train a classifier on noisy images to guide by class. For inpainting they use the known pixels to constrain samples. Colorization uses the same idea in a transformed color space where grayscale fixes one coordinate."],
  ],
  question: "If two samplers produce the same distribution at each noise level, what would you measure to tell their trajectories apart?",
  answer: "Start repeated runs from the same noisy input and track each sample. A fixed probability flow ODE produces the same path each time, while fresh Brownian kicks give the reverse SDE a distribution of paths.",
};
