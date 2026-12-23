import type { PaperMeta } from "@/content/types";

const video = "/videos/46-glide";

export const meta: PaperMeta = {
  number: 46,
  slug: "46-glide",
  shortName: "GLIDE",
  beginnerQuestion: "Can AI fill a missing part of a photo from a description?",
  whyToday: "An editor can select an area and describe a replacement, such as flowers in an empty vase. The rest of the picture provides clues about the lighting and surroundings.",
  leadIn: "Generating a variation can change the entire picture. Sometimes we want to replace just one part.",
  title: "GLIDE: Towards Photorealistic Image Generation and Editing with Text-Guided Diffusion Models",
  authors: "Alex Nichol, Prafulla Dhariwal, Aditya Ramesh, Pranav Shyam, Pamela Mishkin, Bob McGrew, Ilya Sutskever & Mark Chen · OpenAI",
  year: 2021,
  sent: "2026-12-17",
  url: "https://arxiv.org/abs/2112.10741",
  hook: "A caption can steer the same pixel denoiser to draw an image from noise or fill in a selected region.",
  abstract: "GLIDE explores text-guided diffusion for photorealistic generation and image editing. The authors compare two ways to steer sampling, measure image quality against the original DALL·E, and fine-tune the diffusion models to fill in masked regions using text and visible pixels.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Imagine starting with TV static and the caption “a red sailboat on a lake.” At each step, the model checks the current noisy pixels and the caption, then predicts how to remove a little noise. It applies the learned reverse process from ", { text: "DDPM (#32)", href: "/papers/32-ddpm" }, " with a Transformer that feeds caption features into the image denoiser. The 3.5B-parameter base model draws at 64 × 64 pixels and a 1.5B-parameter text-conditioned upsampler makes a 256 × 256 image."],
    ["The team compared two ways to strengthen the caption’s influence. ", { text: "CLIP (#31)", href: "/papers/31-clip" }, " guidance uses the gradient of an image–caption similarity score from a separate model trained to recognize noisy images. ", { text: "Classifier-free guidance (#35)", href: "/papers/35-classifier-free-guidance" }, " runs the same denoiser with and without the caption, then amplifies the difference. During base-model fine-tuning, 20% of captions were replaced with an empty sequence so both predictions would be available at sampling time."],
    ["To change the sail’s color, mark it as missing and ask for a yellow sail. During inpainting fine-tuning, GLIDE learns from random erased regions. It sees the clean pixels outside the hole and a mask telling it where the hole is. The high-resolution stage also sees the complete low-resolution image. This lets the model use surrounding pixels to make the edit fit the scene."],
    ["Earlier in the reading path, ", { text: "Imagen (#44)", href: "/papers/44-imagen" }, " also uses a text-conditioned pixel diffusion cascade, with a frozen language model supplying its text features. ", { text: "DALL·E 2 (#45)", href: "/papers/45-dalle-2" }, " uses a modified GLIDE decoder that can also take a CLIP image embedding. The DALL·E in GLIDE’s head-to-head evaluation is the original 2021 model."],
  ],
  question: "How would you test whether stronger guidance improves caption matching at the cost of making different seeds produce more similar images?",
  answer: "Generate multiple samples per caption at each guidance scale, using the same seeds across scales. Have blinded raters compare caption match and separately measure diversity within each set of samples for the same caption.",
};
