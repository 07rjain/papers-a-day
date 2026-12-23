import type { PaperMeta } from "@/content/types";

const video = "/videos/32-ddpm";

export const meta: PaperMeta = {
  number: 32,
  slug: "32-ddpm",
  shortName: "DDPM",
  beginnerQuestion: "How can a picture emerge from random noise?",
  whyToday: "An image generator can start with TV-like static and gradually remove noise. Seeing this process explains why the same request can produce different pictures from different starting points.",
  leadIn: "CLIP can recognize a picture that fits a description. Making a picture from scratch needs a way to create pixels.",
  title: "Denoising Diffusion Probabilistic Models",
  authors: "Jonathan Ho, Ajay Jain, Pieter Abbeel (UC Berkeley, NeurIPS 2020)",
  year: 2020,
  sent: "2026-12-03",
  url: "https://arxiv.org/abs/2006.11239",
  hook: "Teach a network to estimate noise at many levels, then use it to turn fresh noise into a new image.",
  abstract: "DDPM learns to reverse a fixed process that gradually corrupts images with Gaussian noise. A simplified noise-prediction objective produced an unconditional CIFAR-10 FID of 3.17 and Inception Score of 9.46. The authors also studied how the reverse chain reveals image structure through progressive decoding.",
  video: { src: video + "/explainer.mp4", poster: video + "/poster.jpg", captions: video + "/captions.vtt" },
  explanation: [
    ["A digital picture is a grid of numbers. Noise means randomly changing those numbers. Gaussian noise is drawn from a bell-shaped distribution, so small changes are more common than large ones. The fixed forward process starts with a clean image x₀. At each step t it shrinks the current image slightly and adds fresh noise with variance βₜ. Repeat this enough times and the original picture is almost entirely lost."],
    ["Write αₜ = 1 − βₜ and ᾱₜ = α₁ × … × αₜ. The forward shortcut is xₜ = √(ᾱₜ) x₀ + √(1 − ᾱₜ) ε, where ε is standard Gaussian noise. Equivalently, q(xₜ | x₀) is Gaussian with mean √(ᾱₜ) x₀ and covariance (1 − ᾱₜ)I (Equation 4). This samples a single selected noise level directly, so training can choose a fresh t without simulating the intermediate steps."],
    ["The denoiser is a U-Net, a network that shrinks the image into smaller feature grids to see broader patterns and expands them again to make a prediction at every pixel. Skip connections carry fine detail across the network. The same network gets both xₜ and t, and its output εθ(xₜ, t) estimates the noise draw. The simplified loss averages the squared error ‖ε − εθ(xₜ, t)‖² over training images, uniformly sampled time steps and Gaussian draws (Equation 14)."],
    ["For generation, start with a fresh standard Gaussian draw xₜ at t = T. The network’s noise estimate determines the mean of the next reverse step. Sample around that mean with the step’s prescribed variance, skipping the extra noise on the final step in Algorithm 2. Repeat down to x₀. Because the process starts with fresh noise, different runs can produce different pictures."],
    ["The previous Vision papers cover how ", { text: "ViT", href: "/papers/30-vit" }, " encodes images and how ", { text: "CLIP", href: "/papers/31-clip" }, " connects images to language. DDPM supplies an image generator. Later systems such as DALL·E 2 condition a diffusion decoder on CLIP image embeddings, while Stable Diffusion denoises compressed image representations using text conditioning. The original DDPM experiments generate without text prompts."],
    [{ text: "Original DDPM implementation", href: "https://github.com/hojonathanho/diffusion" }],
  ],
  question: "If you branched the reverse chain into two independent runs from the same partly denoised image, which features might the two outputs share? How might that change if you branched earlier?",
  answer: "Later branches often share broad structure already present in the intermediate image, while finer details can still vary. An earlier branch starts with less visible structure, so even high-level features may differ. Figure 7 and Appendix C illustrate this on CelebA-HQ.",
};
