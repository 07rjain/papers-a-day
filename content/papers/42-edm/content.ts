import type { PaperMeta } from "@/content/types";

const video = "/videos/42-edm";

export const meta: PaperMeta = {
  number: 42,
  slug: "42-edm",
  shortName: "EDM",
  beginnerQuestion: "Which choices make a noisy picture clearer?",
  whyToday: "A team can test how it removes noise separately from how it chooses each step. That makes it easier to find a quality improvement without rebuilding every part of the generator.",
  leadIn: "Knowing which way to move leaves design choices open, including which noise levels deserve the most practice.",
  title: "Elucidating the Design Space of Diffusion-Based Generative Models",
  authors: "Tero Karras, Miika Aittala, Timo Aila, and Samuli Laine",
  year: 2022,
  sent: "2026-12-13",
  url: "https://arxiv.org/abs/2206.00364",
  hook: "Separate how you train the denoiser from how you step through noise, and you can improve either piece on its own.",
  abstract: "This NeurIPS 2022 paper from NVIDIA puts several diffusion models into a common framework. It compares choices for noise schedules, numerical solvers, and denoiser training, then shows how those choices improve both pretrained and newly trained models.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Start with an image made of static. At each noise level, a denoiser estimates a clean image from the current state. The sampler uses that estimate to take a step toward less noise. You can change how it takes that step while keeping the trained denoiser fixed."],
    [{ text: "DDPM (#32)", href: "/papers/32-ddpm" }, " introduces a discrete noising chain and learns to reverse it. ", { text: "Score SDE (#41)", href: "/papers/41-score-sde" }, " gives a continuous probability flow ODE, and ", { text: "DDIM (#36)", href: "/papers/36-ddim" }, " shows how diffusion sampling can run deterministically. EDM writes the ODE in terms of a denoiser D and separates the noise level σ(t) from the signal scaling s(t). With σ(t) = t and s(t) = 1, the velocity is dx/dt = (x − D(x, t))/t. Sampling runs from high t down to zero."],
    ["Euler follows the slope at the beginning of each step. Heun uses an Euler prediction to get a second slope, then averages the two to make the actual update. That extra look costs an evaluation and can improve accuracy on a curved path. EDM uses Euler for the final step to zero because the slope formula divides by σ. The paper spaces its positive noise levels uniformly in σ raised to the power 1/ρ, with ρ = 7 giving smaller intervals near the clean end."],
    ["The denoiser combines a direct copy of the input and a prediction from the neural network. In D(x, σ) = c_skip x + c_out F(c_in x, c_noise), the skip coefficient approaches one near zero noise, while the output coefficient approaches zero. The input coefficient normalizes the network’s input, and c_noise = log(σ)/4 tells it the noise level. The coefficients depend on σ, with σ_data = 0.5 in the paper’s recipe."],
    ["During training, EDM weights the squared denoising error by λ(σ) = 1/c_out². This cancels the c_out² factor when the error is expressed in the network’s own output units. Separately, drawing log(σ) from a normal distribution with mean −1.2 and standard deviation 1.2 concentrates training on useful intermediate noise levels. The sampling grid determines where inference steps land, while the training distribution determines which denoising examples the network sees."],
    [{ text: "Classifier-free guidance (#35)", href: "/papers/35-classifier-free-guidance" }, " combines conditional and unconditional predictions to steer the direction used by a sampler. EDM’s class-conditional benchmark numbers describe models given class labels. ", { text: "Consistency Models (#40)", href: "/papers/40-consistency-models" }, " use the probability flow trajectory to learn a direct prediction of its clean endpoint."],
  ],
  question: "If you had a fixed budget of model calls, how would you test whether smaller steps near the clean end mattered more than a more accurate solver?",
  answer: "Freeze the model and compare sampling grids with one solver, then compare solvers with a fixed evaluation budget. Reuse starting noise and the same evaluation protocol so changes in quality can be attributed to the sampling choices.",
};
