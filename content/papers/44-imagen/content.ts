import type { PaperMeta } from "@/content/types";

const video = "/videos/44-imagen";

export const meta: PaperMeta = {
  number: 44,
  slug: "44-imagen",
  shortName: "Imagen",
  beginnerQuestion: "Does better reading help AI draw what you meant?",
  whyToday: "In a request for a blue cube on a red chair, the words must attach the right color to each object. Imagen showed why improving the part that reads the prompt can improve the picture.",
  leadIn: "Faster drawing cannot rescue a misunderstood request. The next challenge starts before the first image step.",
  title: "Photorealistic Text-to-Image Diffusion Models with Deep Language Understanding",
  authors: "Chitwan Saharia, William Chan, Saurabh Saxena, et al. · Google Research",
  year: 2022,
  sent: "2026-12-15",
  url: "https://arxiv.org/abs/2205.11487",
  hook: "A large frozen language encoder gives three diffusion stages a better understanding of what to draw.",
  abstract: "Imagen combines a frozen text-only T5-XXL encoder with a pixel-space diffusion cascade. The paper studies where to scale model capacity, introduces dynamic thresholding for strongly guided sampling, and evaluates image fidelity and text alignment on COCO and DrawBench.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Consider the prompt ‘a small blue book on a large red book.’ The model has to connect each color and size to the right book and get the ordering right. Imagen uses T5-XXL, pretrained on text alone, to turn the prompt into a sequence of vectors. Its weights stay frozen while the image models learn from paired images and captions. In the paper’s ablations, increasing the encoder size improved fidelity and alignment more than increasing the image U-Net size."],
    [{ text: "CLIP (#31)", href: "/papers/31-clip" }, " learns from paired text and images. The authors compared a CLIP text encoder with T5-XXL inside Imagen. COCO scores were similar, while human raters favored T5-XXL on DrawBench’s harder prompts."],
    ["The base model follows the iterative denoising idea in ", { text: "DDPM (#32)", href: "/papers/32-ddpm" }, ". It starts from noise and draws a 64 × 64 image. Two more diffusion models use that image and the same prompt to build 256 × 256 and then 1024 × 1024 images. Compare this pixel-space cascade with ", { text: "latent diffusion (#33)", href: "/papers/33-latent-diffusion" }, ", which denoises a learned compressed representation."],
    ["Both upsamplers receive a deliberately noised version of the lower-resolution image and a signal saying how much noise was added. This helps them handle artifacts inherited from earlier stages. The first upsampler’s Efficient U-Net places more computation at lower spatial resolutions and is reported to run 2–3× as many steps per second as the authors’ baseline."],
    ["Using ", { text: "classifier-free guidance (#35)", href: "/papers/35-classifier-free-guidance" }, ", the model makes predictions with and without the prompt. With c and u as the respective clean-image estimates, Imagen uses u + w(c − u). At w = 1 this is c. Large weights can push the estimate beyond the training range [−1, 1]. Static clipping can turn several distinct shades into the same extreme. Dynamic thresholding computes s from a high percentile of absolute predicted values, floors s at 1, clips to [−s, s], and divides by s at each step. Like ", { text: "EDM (#42)", href: "/papers/42-edm" }, ", this shows how choices made during sampling can affect the output of a trained denoiser."],
  ],
  question: "How would you tell whether a stronger text encoder helps the model bind attributes to the right objects?",
  answer: "Freeze the image-model architecture and hold training data and sampling settings fixed across encoder variants. Use paired prompts that swap the colors or positions of two objects, then ask raters to check each object’s attributes and the relation separately.",
};
