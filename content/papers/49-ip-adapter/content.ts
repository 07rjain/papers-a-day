import type { PaperMeta } from "@/content/types";

const video = "/videos/49-ip-adapter";

export const meta: PaperMeta = {
  number: 49,
  slug: "49-ip-adapter",
  shortName: "IP-Adapter",
  beginnerQuestion: "Can you show AI a reference picture instead of describing it?",
  whyToday: "A designer can supply a reference for the look of a product and use words to describe a new scene. Adjusting the image influence helps balance resemblance against creative freedom.",
  leadIn: "Learning a new word for each subject takes time. A reference image already contains visual clues that a generator could read directly.",
  title: "IP-Adapter: Text Compatible Image Prompt Adapter for Text-to-Image Diffusion Models",
  authors: "Hu Ye, Jun Zhang, Sibo Liu, Xiao Han & Wei Yang · Tencent AI Lab",
  year: 2023,
  sent: "2026-12-20",
  url: "https://arxiv.org/abs/2308.06721",
  hook: "Give a frozen diffusion model a separate way to read a reference image while it still follows the words.",
  abstract: "IP-Adapter adds a second cross-attention path to a pretrained text-to-image model. The adapter turns a CLIP image embedding into four tokens and lets the denoiser attend to them alongside the text. Once trained, the same adapter can take new reference images at inference, with a weight that controls the image contribution.",
  video: { src: `${video}/explainer.mp4`, poster: `${video}/poster.jpg`, captions: `${video}/captions.vtt` },
  explanation: [
    ["Imagine starting with a photo of a ceramic fox and asking for a snowy forest scene. ", { text: "DreamBooth (#47)", href: "/papers/47-dreambooth" }, " learns a subject by tuning generator weights. ", { text: "Textual Inversion (#48)", href: "/papers/48-textual-inversion" }, " learns a new word embedding for a concept. IP-Adapter trains one reusable adapter on image–text pairs. A new reference photo can guide generation as soon as it is encoded, with no training step for that subject. The paper cautions that this captures content and style more readily than exact subject identity."],
    [{ text: "CLIP (#31)", href: "/papers/31-clip" }, " learns image features aligned with language. IP-Adapter uses the global embedding from a frozen OpenCLIP ViT-H/14 image encoder. A learned linear layer followed by layer normalization produces four image tokens, each as wide as the text features. Inside the ", { text: "Latent Diffusion (#33)", href: "/papers/33-latent-diffusion" }, " denoiser, the same query Q reads from two sets of keys and values. The original text projections stay frozen. Each image branch gets its own learned key and value projections, initialized from the corresponding text weights."],
    ["Equation 8 adds the separately normalized results. Z_new = Softmax(QKₜᵀ / √d)Vₜ + λ · Softmax(QKᵢᵀ / √d)Vᵢ. Here d is the key width, and λ scales the image output after its softmax while the text term keeps coefficient 1. At λ = 0 the original text-to-image model is recovered. Concatenating the tokens into one attention operation would make both modalities share a softmax denominator."],
    [{ text: "ControlNet (#37)", href: "/papers/37-controlnet" }, " adds structural guidance, such as a pose or depth map. IP-Adapter supplies reference content and style through attention. The paper shows the two used together and demonstrates reuse on community checkpoints fine-tuned from Stable Diffusion v1.5."],
  ],
  question: "If raising λ makes a reference’s pose harder to change, how could a separate ControlNet pose condition help, and what would you compare to find out?",
  answer: "Hold the reference, text, sampler and seed fixed. Compare several image weights with and without a target pose map, then judge pose match and reference resemblance separately. This isolates the contribution of the structural condition at each image weight.",
};
