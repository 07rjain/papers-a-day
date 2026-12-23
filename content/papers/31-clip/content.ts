import type { PaperMeta } from "@/content/types";

const video = "/videos/31-clip";

export const meta: PaperMeta = {
  number: 31,
  slug: "31-clip",
  shortName: "CLIP",
  beginnerQuestion: "How can AI match a picture to a description?",
  whyToday: "Searching a photo collection for “a dog in snow” can work even if nobody typed those tags. CLIP learns to place matching descriptions and pictures close together.",
  leadIn: "A picture classifier can choose from familiar labels. What if the user describes something the label list never included?",
  title: "Learning Transferable Visual Models From Natural Language Supervision",
  authors: "Alec Radford, Jong Wook Kim, Chris Hallacy, Aditya Ramesh, Gabriel Goh, Sandhini Agarwal, Girish Sastry, Amanda Askell, Pamela Mishkin, Jack Clark, Gretchen Krueger, Ilya Sutskever (OpenAI, ICML 2021)",
  year: 2021,
  sent: "2026-12-02",
  url: "https://arxiv.org/abs/2103.00020",
  hook: "Train pictures and captions to match in a shared space, then use written descriptions as image classes.",
  abstract: "CLIP learns from 400 million web image–text pairs by predicting which text goes with which image. The trained encoders can classify images from class descriptions, reaching 76.2% top-1 accuracy on ImageNet without training on its labeled examples.",
  video: { src: video + "/explainer.mp4", poster: video + "/poster.jpg", captions: video + "/captions.vtt" },
  explanation: [
    ["An image encoder and a text encoder each turn their input into an ", { text: "embedding", href: "/glossary#clip-embedding" }, ", a list of numbers. CLIP projects both kinds of embeddings into the same space and normalizes them, so the dot product measures how closely their directions agree. The image encoder can be a modified ResNet or a ", { text: "Vision Transformer", href: "/papers/30-vit" }, ". The text encoder uses a ", { text: "Transformer", href: "/papers/05-transformer" }, "."],
    ["Take a batch of pictures and the text they came with. Draw a table with one picture per row and one caption per column. The original pairs are on the diagonal. Training rewards the correct caption in each row and the correct picture in each column. Each off-diagonal entry is treated as a competing choice, even when two captions could reasonably describe the same picture."],
    ["To classify a new picture, make each possible label into a sentence, such as “a photo of a boxer, a type of pet.” Encode those sentences and pick the one whose vector best matches the picture. The encoders stay fixed. Like ", { text: "GPT-3’s zero-shot prompting", href: "/papers/08-gpt3" }, ", the wording helps specify the task."],
  ],
  question: "If the class name is “crane,” how could you use text to distinguish a bird from a construction machine, and why might that help?",
  answer: "Try prompts such as “a photo of a crane, a long-legged bird” and “a photo of a crane, a machine for lifting loads.” The extra words give the text encoder different contexts, so the resulting vectors can match different visual features.",
};
