import type { PaperMeta } from "@/content/types";

const video = "/videos/30-vit";

export const meta: PaperMeta = {
  number: 30,
  slug: "30-vit",
  shortName: "Vision Transformer",
  beginnerQuestion: "Can AI read a picture like a sentence?",
  whyToday: "An image classifier can break a photograph into small tiles and compare distant parts, such as a bird’s beak and tail. This lets a design built for text recognize objects too.",
  leadIn: "A text model works with a sequence of small pieces. A picture has no words, but cutting it into patches gives us a sequence to work with.",
  title: "An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale",
  authors: "Alexey Dosovitskiy, Lucas Beyer, Alexander Kolesnikov, Dirk Weissenborn, Xiaohua Zhai, Thomas Unterthiner, Mostafa Dehghani, Matthias Minderer, Georg Heigold, Sylvain Gelly, Jakob Uszkoreit, Neil Houlsby (Google Research, ICLR 2021)",
  year: 2020,
  sent: "2026-12-01",
  url: "https://arxiv.org/abs/2010.11929",
  hook: "Treat an image as a sequence of patches, then use a Transformer encoder to classify it.",
  abstract: "The authors apply a standard Transformer encoder to a sequence of linearly projected image patches. The Vision Transformer becomes competitive with leading convolutional networks when pre-trained on large image collections and fine-tuned on recognition benchmarks.",
  video: { src: video + "/explainer.mp4", poster: video + "/poster.jpg", captions: video + "/captions.vtt" },
  explanation: [
    ["Cut a picture into non-overlapping squares. Flatten each square’s RGB pixel values and use the same learned linear projection to turn each patch into a vector. Add a learned position embedding to each token so the encoder can use its location. A 224 × 224 image with 16 × 16 patches gives 196 patch tokens, plus one learned ", { text: "class token", href: "/glossary#vit-class-token" }, "."],
    ["The ", { text: "Transformer encoder (#05)", href: "/papers/05-transformer" }, " lets each token use information from any patch through self-attention. After the last layer, a classification head reads the updated class token to predict a label. The paper also cites ", { text: "BERT (#06)", href: "/papers/06-bert" }, " as precedent for this classification token."],
    ["A convolutional network builds in locality and reuses the same filters at different positions. ViT imposes fewer of these assumptions within its encoder, so it has more spatial structure to learn from data. Large ViTs trailed the BiT ResNets on ImageNet alone, improved with ImageNet-21k, and pulled ahead with JFT-300M in the paper’s experiments."],
  ],
  question: "In your own words, how does ViT turn an image into something a Transformer can read, and why does it need so much more pre-training data than a CNN?",
  answer: "ViT cuts an image into patches and projects each patch into a token. It adds position information and a class token, then uses self-attention to combine information across patches. CNNs already encode useful assumptions about nearby pixels and shared patterns across positions. ViT has fewer of those assumptions, so more examples can help it learn spatial patterns from scratch.",
};
