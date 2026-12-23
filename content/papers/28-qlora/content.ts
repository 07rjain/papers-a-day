import type { PaperMeta } from "@/content/types";

export const meta: PaperMeta = {
  number: 28,
  slug: "28-qlora",
  shortName: "QLoRA",
  beginnerQuestion: "Can a large AI learn new skills on one graphics card?",
  whyToday: "Storing the base model with fewer bits leaves room to train small additions. This puts some customization projects within reach of teams with limited hardware.",
  leadIn: "A prompt can steer one reply. For a recurring task, you might want a lasting change that fits on the hardware you have.",
  title: "QLoRA: Efficient Finetuning of Quantized LLMs",
  authors: "Tim Dettmers, Artidoro Pagnoni, Ari Holtzman, and Luke Zettlemoyer",
  year: 2023,
  url: "https://arxiv.org/abs/2305.14314",
  sent: "2026-11-29",
  hook: "Store the pretrained model in four bits per weight and fine-tune it by training small, higher-precision adapters.",
  abstract: "QLoRA combines a frozen 4-bit NormalFloat base, low-rank adapters, compressed block scales, and paged optimizer state. The authors used it to fine-tune a 65B LLaMA model on one 48 GB GPU and found that it matched 16-bit methods on the academic comparisons they ran.",
  video: {
    src: "/videos/28-qlora/explainer.mp4",
    poster: "/videos/28-qlora/poster.jpg",
    captions: "/videos/28-qlora/captions.vtt",
  },
  explanation: [
    ["Imagine taking a model that already knows how to write and teaching it to follow instructions. ", { text: "LoRA (paper 12)", href: "/papers/12-lora" }, " keeps the original weights fixed and learns a small correction alongside each adapted layer. QLoRA also compresses those fixed weights. Each weight gets one of 16 codes, with more choices near zero, where pretrained weights tend to cluster. The layer reconstructs approximate values in BF16 when it uses them. Gradients travel through the frozen computation to reach the adapters, and only the adapters receive weight updates."],
    ["Each small block of weights has a scale that tells the layer how to reconstruct the values. QLoRA compresses those scales too. During a temporary memory spike, its optimizer state can move to system RAM and return when needed. The study used the original LLaMA family, the predecessor to ", { text: "Llama 2 (paper 24)", href: "/papers/24-llama-2" }, ". It approaches memory from a different angle than ", { text: "FlashAttention (paper 25)", href: "/papers/25-flashattention" }, ", which reduces attention intermediates and memory traffic."],
  ],
  question: "How would you test whether a quality drop after switching to QLoRA came from quantizing the weights or from putting adapters on too few layers?",
  answer: "Run four versions of the same base model on the same training and evaluation data. Cross BF16 and NF4 base storage with attention-only and all-linear adapters. Keep the training recipe fixed and compare results across several seeds.",
};
