import type { PaperMeta } from "@/content/types";

const video = "/videos/43-dpm-solver";

export const meta: PaperMeta = {
  number: 43,
  slug: "43-dpm-solver",
  shortName: "DPM-Solver",
  beginnerQuestion: "Can better math speed up an existing image generator?",
  whyToday: "Changing the calculation that moves between noise levels can cut the number of expensive model calls. Users can get quicker results from a model they already have.",
  leadIn: "EDM separates the model from the stepping method. How much work can the stepping method do on its own?",
  title: "DPM-Solver: A Fast ODE Solver for Diffusion Probabilistic Model Sampling in Around 10 Steps",
  authors: "Cheng Lu, Yuhao Zhou, Fan Bao, Jianfei Chen, Chongxuan Li, and Jun Zhu",
  year: 2022,
  sent: "2026-12-14",
  url: "https://arxiv.org/abs/2206.00927",
  hook: "Solve the known part of each diffusion step exactly and spend network calls estimating how the noise prediction changes.",
  abstract: "This NeurIPS 2022 paper derives fast numerical solvers for the diffusion probability flow ODE. It integrates the known linear dynamics exactly, then approximates a weighted integral of a pretrained noise predictor. The same approach works with continuous-time models and adapted discrete-time models without retraining.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["A diffusion sampler starts with random noise and repeatedly asks a trained network which noise is present. Those calls cost most of the time. DPM-Solver speeds up sampling by using what is already known about the diffusion process to make each call go further."],
    [{ text: "Score SDE (#41)", href: "/papers/41-score-sde" }, " gives a deterministic probability flow ODE that traces a path from noise to data. In the noise-prediction form, dx/dt = f(t)x + [g(t)²/(2σ(t))] εθ(x,t). The first term is a known scaling of the current state. The second uses a network whose output depends on the state and time, so the equation is semi-linear."],
    ["The known scaling is f(t) = d log α(t)/dt, where α is the signal scale and σ is the noise scale. Variation of constants divides the state by α to cancel the linear term in the derivative. Changing variables to λ = log(α/σ), half the log signal-to-noise ratio, then gives the exact update: xₜ = (αₜ/αₛ)xₛ − αₜ ∫ e⁻λ εθ(x(λ), t(λ)) dλ, integrated from λₛ to λₜ. Sampling moves backward in t and forward in λ. The integral is still unknown because the intermediate states depend on the solution."],
    ["DPM-Solver expands the network prediction along this path in λ. Order 1 keeps it constant and recovers deterministic ", { text: "DDIM (#36)", href: "/papers/36-ddim" }, " exactly on the same grid. Orders 2 and 3 include slope and curvature terms, estimated from two and three network calls per interval respectively. The exponential weight times each Taylor term can be integrated analytically. ", { text: "EDM (#42)", href: "/papers/42-edm" }, " also looks inside each step with Heun’s method, which averages two estimates of the full ODE slope."],
    ["For fixed budgets up to 20 network evaluations, the paper uses uniformly spaced λ steps and mixes orders to use the available calls. The adaptive algorithms compare two orders’ predictions for the same endpoint. If their discrepancy exceeds the tolerance, the sampler rejects the step and tries a smaller one. When the estimates are close it can take a larger next step."],
  ],
  question: "With a budget of twelve network calls, how would you test whether step spacing or solver order matters more?",
  answer: "Freeze the model and reuse starting noise. Compare different grids with the same solver, then compare orders at the same network-call budget. Record numerical error against a fine-grid reference and measure sample quality separately.",
};
