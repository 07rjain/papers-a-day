import type { PaperMeta } from "@/content/types";

const video = "/videos/55-sd3";

export const meta: PaperMeta = {
  number: 55,
  slug: "55-sd3",
  shortName: "SD3",
  beginnerQuestion: "How do you turn noise into a picture that follows the prompt?",
  whyToday: "An image generator can draw a convincing storefront while getting its lettering wrong. SD3 exposes a practical trade-off between the memory used to read a prompt and the quality of text drawn in the image.",
  leadIn: "SDXL uses a larger denoiser and can give an image a second pass for fine detail. What if we redesigned how the generator moves from noise to a picture and how it listens to the prompt along the way?",
  title: "Scaling Rectified Flow Transformers for High-Resolution Image Synthesis",
  authors: "Patrick Esser, Sumith Kulal, Andreas Blattmann, Rahim Entezari, Jonas Müller, Harry Saini, Yam Levi, Dominik Lorenz, Axel Sauer, Frederic Boesel, Dustin Podell, Tim Dockhorn, Zion English, Kyle Lacey, Alex Goodwin, Yannik Marek & Robin Rombach · Stability AI",
  year: 2024,
  sent: "2026-12-26",
  url: "https://arxiv.org/abs/2403.03206",
  hook: "Teach the model straight routes from noise to images, and let words and picture patches exchange information at every transformer block.",
  abstract: "The Stable Diffusion 3 paper compares flow and diffusion training formulations, finds a strong rectified flow variant that samples intermediate noise levels more often, and introduces MM-DiT for text and image tokens. The authors scale the generator to eight billion parameters and evaluate image composition, lettering and human preferences.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Ask for a robot holding a sign that says HELLO. The generator starts with a grid of random numbers. Like ", { text: "Latent Diffusion (#33)", href: "/papers/33-latent-diffusion" }, ", it works in a compressed image space. A 16-channel autoencoder stores 16 numbers at each location on a grid with one eighth the original width and height. Its decoder turns the finished grid into pixels."],
    ["During training, pick a picture latent and an independent noise sample. The paper writes the mix as z(t) = (1 − t) · image + t · noise. At t = 0 it is all image. At t = 1 it is all noise. Each pair supplies a straight training line and a constant velocity target, the noise minus the image latent. In generation the solver runs backward from t = 1 to t = 0 using the model’s predicted velocity. Many training lines can give competing targets at similar positions, so a learned path can bend. ", { text: "Flow Matching (#38)", href: "/papers/38-flow-matching" }, " introduces learning a velocity field. ", { text: "Rectified Flow (#39)", href: "/papers/39-rectified-flow" }, " supplies the straight training paths."],
    ["Logit-normal sampling draws a number from a bell curve and passes it through a sigmoid to get a timestep between zero and one. The selected setting emphasizes the middle, where image and noise are mixed. Separately, a resolution-dependent timestep shift moves intermediate times toward the noisier end for larger images. At 1024 × 1024 the authors used t′ = 3t / (1 + 2t) for training and sampling. An original midpoint of 0.5 becomes 0.75."],
    ["The generator builds on ", { text: "DiT (#34)", href: "/papers/34-dit" }, " by treating patches of a noisy latent as image tokens. MM-DiT has separate learned weights for the text and image streams. Each stream prepares its own queries, keys and values, then a single joint attention operation lets both streams read from both sets of tokens. QK-normalization rescales queries and keys in both streams before attention, helping keep high-resolution training with mixed precision stable."],
    ["As in ", { text: "SDXL (#54)", href: "/papers/54-sdxl" }, ", two ", { text: "CLIP (#31)", href: "/papers/31-clip" }, " encoders read the same prompt. SD3 uses CLIP-L/14 and OpenCLIP bigG/14 and adds T5-XXL. The authors trained with encoder outputs randomly dropped, so at inference they could replace T5 features with zeros and skip the encoder. That saves memory. In their human comparison, omitting T5 affected lettering more than overall aesthetics."],
  ],
  question: "How would you test whether dropping T5 hurts long signs more than short ones?",
  answer: "Make a set of prompts for short and long signs. Generate each prompt with the same starting noise, resolution and step count, once with T5 and once without it. Hide the settings from raters and compare how often the requested words are spelled exactly in each group.",
};
