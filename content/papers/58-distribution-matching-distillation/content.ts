import type { PaperMeta } from "@/content/types";

const video = "/videos/58-distribution-matching-distillation";

export const meta: PaperMeta = {
  number: 58,
  slug: "58-distribution-matching-distillation",
  shortName: "DMD",
  beginnerQuestion: "Can a one-step generator learn to match a whole collection of images?",
  whyToday: "A drawing app could refresh a picture as fast as someone types a prompt. The paper reports 20 images per second at 512 × 512 with half-precision inference, though its one-step images still trail the slowest, most careful diffusion runs.",
  leadIn: "SDXL-Turbo adds a separate critic that judges whether images look real. What if the diffusion model itself could tell a student how to move toward real images and away from its own mistakes?",
  title: "One-step Diffusion with Distribution Matching Distillation",
  authors: "Tianwei Yin, Michaël Gharbi, Richard Zhang, Eli Shechtman, Frédo Durand, William T. Freeman & Taesung Park · MIT and Adobe Research",
  year: 2024,
  sent: "2026-12-29",
  url: "https://arxiv.org/abs/2311.18828",
  hook: "Train a one-step generator to match the teacher’s whole collection of images by following the difference between a real score and a fake score.",
  abstract: "Distribution Matching Distillation (DMD) turns a pretrained diffusion model into a one-step image generator. It minimizes an approximate KL divergence between generated and real images, using the difference between two score functions. A regression loss on saved noise-to-image pairs keeps the broad structure of the teacher’s outputs.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Picture a bakery that wants a new apprentice to produce the same variety of breads as the master baker. Copying each loaf exactly is hard. An alternative is to check whether the apprentice’s whole display looks like the master’s. DMD takes that second approach. A diffusion model usually needs dozens of denoising steps. DMD trains a one-step generator that turns random noise into an image in a single pass."],
    ["Training begins with three copies of the same pretrained diffusion model. One copy becomes the generator. A second copy stays frozen and supplies the real score, the direction that makes an image look more like real data. A third copy keeps learning on the generator’s latest outputs and supplies the fake score, the direction that makes an image look more like what the generator already produces. Each score is a score function, the idea behind ", { text: "Score SDEs (#41)", href: "/papers/41-score-sde" }, "."],
    ["The generator is nudged toward the real score and away from the fake score. The real score pulls images toward realistic ones, and subtracting the fake score spreads them apart so they do not pile onto one spot. This difference is the gradient of an approximate KL divergence between the generated and real distributions. Before either denoiser looks, DMD adds noise to the generated image so the two distributions overlap and both scores are defined."],
    ["Distribution matching alone can still lose some kinds of images, a problem called mode collapse. So the authors first run the teacher with a deterministic ODE solver and save pairs of starting noise and the finished image. The generator receives that same noise, and a regression loss penalizes visible differences from the teacher’s image. The paper measures that difference with LPIPS and usually weights this loss by 0.25."],
    ["For text-to-image work, the real score and the saved pairs come from the teacher with ", { text: "classifier-free guidance (#35)", href: "/papers/35-classifier-free-guidance" }, " at one fixed guidance scale. The fake score is left unguided. The experiments distill ", { text: "EDM (#42)", href: "/papers/42-edm" }, " and Stable Diffusion, a ", { text: "latent diffusion (#33)", href: "/papers/33-latent-diffusion" }, " model. Unlike ", { text: "Latent Consistency Models (#56)", href: "/papers/56-latent-consistency-models" }, ", DMD does not ask the student to follow the teacher’s denoising route. Unlike ", { text: "SDXL-Turbo (#57)", href: "/papers/57-adversarial-diffusion-distillation" }, ", it uses no separate critic. At generation time only the one-step generator runs."],
  ],
  question: "If the fake score stopped updating partway through training, what would you expect to happen to the generator’s images?",
  answer: "The update would keep pushing away from an outdated picture of the generator’s habits. The difference between the two scores would no longer describe the current gap between generated and real images, so the generator could drift or lose variety. This is why DMD retrains the fake denoiser on fresh outputs after every generator update.",
};
