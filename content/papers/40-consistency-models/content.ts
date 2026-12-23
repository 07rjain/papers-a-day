import type { PaperMeta } from "@/content/types";

const video = "/videos/40-consistency-models";

export const meta: PaperMeta = {
  number: 40,
  slug: "40-consistency-models",
  shortName: "Consistency Models",
  beginnerQuestion: "Can AI make a picture in one step?",
  whyToday: "A one-step preview lets an artist try ideas quickly and spend extra steps only on the promising ones. The trade-off is how much detail survives the shortcut.",
  leadIn: "Even a straighter route may need several steps. Could the model learn to point straight to the destination from anywhere along it?",
  title: "Consistency Models",
  authors: "Yang Song, Prafulla Dhariwal, Mark Chen, and Ilya Sutskever",
  year: 2023,
  sent: "2026-12-11",
  url: "https://arxiv.org/abs/2303.01469v2",
  hook: "Learn to jump from any point on a noise-to-data trajectory straight to its nearly clean endpoint.",
  abstract: "Consistency models learn a direct noise-to-data map that generates samples in one network evaluation. They can learn from a pretrained diffusion model or train directly on data. Optional rounds of re-noising and prediction can improve sample quality and also support zero-shot image editing.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Imagine a path between a nearly clean image and a cloud of noise. A probability flow ODE gives each point and noise level a direction to move. A diffusion sampler can follow that field backward in many small steps. A consistency model learns the destination instead. Any two points on one path should give the same prediction, f(xₜ, t) = f(xₜ′, t′). At the nearly clean end ε, the map returns its input unchanged, f(xε, ε) = xε. This anchors the answer and prevents a model that always outputs the same image from satisfying the full requirement."],
    ["In consistency distillation, first add noise to a real training image. A pretrained diffusion score model and one ODE solver step estimate its slightly less noisy neighbor on the same path. The student predicts the endpoint from the noisier point. A target network predicts from the neighbor. The loss encourages the two predictions to match, and the target weights are updated as an exponential moving average of the student."],
    ["In consistency training, draw one clean example x and one Gaussian noise vector z and create both inputs by scaling the same noise, x + t′z and x + tz. In expectation the resulting loss approximates the distillation objective for small time gaps, under the paper’s assumptions. Each shared-noise pair is a training proxy. The original discrete-time method increases the number of grid points as training progresses, shrinking adjacent gaps and updating the EMA schedule too."],
    ["One-step sampling draws Gaussian noise and calls the model once. Multistep sampling adds fresh noise to the last prediction at a lower noise level and calls the same model again. This lets extra model calls improve image quality in the reported experiments."],
    [{ text: "DDIM (#36)", href: "/papers/36-ddim" }, " introduces deterministic diffusion sampling. ", { text: "Flow Matching (#38)", href: "/papers/38-flow-matching" }, " explains how a velocity field transports a distribution along an ODE. ", { text: "Rectified Flow (#39)", href: "/papers/39-rectified-flow" }, " makes trajectories easier to integrate and also distills endpoint predictions. Consistency models learn endpoint agreement along a trajectory."],
  ],
  question: "Why is agreement between neighboring predictions alone insufficient to learn where a trajectory ends?",
  answer: "A constant prediction would agree everywhere. The boundary condition forces each nearly clean input to map to itself, anchoring agreement along each trajectory to its own endpoint.",
};
