import type { PaperMeta } from "@/content/types";

const video = "/videos/05-transformer";

export const meta = {
  number: 5,
  slug: "05-transformer",
  shortName: "Transformer",
  beginnerQuestion: "What made modern ChatGPT possible?",
  whyToday: "When you ask a chatbot to rewrite a paragraph, words far apart can affect one another. The Transformer made these connections practical to learn by processing many positions at once during training.",
  leadIn: "Attention let a translator look back at the source. Could the words in the source also look at each other without waiting in line?",
  title: "Attention Is All You Need",
  authors:
    "Ashish Vaswani, Noam Shazeer, Niki Parmar, Jakob Uszkoreit, Llion Jones, Aidan N. Gomez, Łukasz Kaiser, Illia Polosukhin",
  year: 2017,
  url: "https://arxiv.org/abs/1706.03762",
  sent: "2026-11-03",
  hook: "How can a translator connect distant words without reading them one at a time?",
  abstract: "Vaswani and colleagues introduce the Transformer, an encoder–decoder that uses attention to exchange information across positions without recurrence or convolution. Multi-head attention learns several projections in parallel, and sinusoidal positional encodings supply token order. On WMT 2014 translation, Transformer (big) scored 28.4 BLEU for English to German. The abstract and Table 2 report 41.8 for English to French, while §6.1 gives 41.0.",
  video: {
    src: video + "/explainer.mp4",
    poster: video + "/poster.jpg",
    captions: video + "/captions.vtt",
  },
  explanation: [
    [
      "In ",
      { text: "Bahdanau attention (#04)", href: "/papers/04-bahdanau-attention" },
      ", a recurrent decoder looks back at annotations from a recurrent encoder. The Transformer uses attention to connect positions inside each stack as well. Each token projects its representation into a query, a key, and a value. A query compares with the keys by scaled dot product, and softmax gives the weights for mixing the values. Each head learns its own projections. The model concatenates the head outputs and projects them back to the model width.",
    ],
    [
      "The original model stacks six encoder layers and six decoder layers, each with a position-wise feed-forward network. Sinusoidal positional encodings are added to the input embeddings in both stacks. The encoder can attend across the full source. The decoder masks future target positions in self-attention and reads the encoder output through cross-attention. ",
      { text: "BERT (#06)", href: "/papers/06-bert" },
      " later uses the Transformer encoder as the basis for bidirectional language representations.",
    ],
  ],
  question: "If you remove positional encodings and swap two source tokens, how would the unmasked encoder’s outputs change? What would you expect to lose on a translation task?",
  answer: "Swapping the input positions swaps their output vectors in the unmasked encoder. The query–key scores and the value vectors undergo the same permutation, so their weighted sums follow the tokens. Without a source position signal, the decoder’s cross-attention cannot distinguish the reordering, even when it reverses who did what to whom.",
} satisfies PaperMeta;
