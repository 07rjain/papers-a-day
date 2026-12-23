import type { PaperMeta } from "@/content/types";

const video = "/videos/04-bahdanau-attention";

export const meta: PaperMeta = {
  number: 4,
  slug: "04-bahdanau-attention",
  shortName: "Attention",
  beginnerQuestion: "How does AI know what to focus on?",
  whyToday: "When translating a long recipe, a system can look back at the ingredient that goes with a quantity. Attention gives it a fresh view of the relevant words at each step.",
  leadIn: "Seq2Seq squeezed a whole sentence into one summary. A translator working on the last word might need a detail that got lost at the start.",
  title: "Neural Machine Translation by Jointly Learning to Align and Translate",
  authors: "Dzmitry Bahdanau, Kyunghyun Cho, Yoshua Bengio",
  year: 2014,
  url: "https://arxiv.org/abs/1409.0473",
  sent: "2026-11-02",
  hook: "What if a translator could look back at the source before writing each word?",
  abstract: "A bidirectional recurrent encoder keeps an annotation for each source word. At each target step, a learned alignment model scores those annotations and a softmax turns the scores into weights for a fresh context vector. On WMT’14 English-to-French translation, RNNsearch-50 scored 26.75 BLEU against 17.82 for the fixed-vector RNNencdec-50 baseline and held up better as sentences grew longer.",
  video: {
    src: video + "/explainer.mp4",
    poster: video + "/poster.jpg",
    captions: video + "/captions.vtt",
  },
  explanation: [
    [
      "In ",
      { text: "sequence-to-sequence learning (#03)", href: "/papers/03-seq2seq" },
      ", the decoder starts from a single summary of the source sentence. Bahdanau, Cho, and Bengio instead retain an annotation at each source position by concatenating the states of an encoder that reads forward and one that reads backward. The decoder can retrieve information near any source word throughout translation.",
    ],
    [
      "At each step a small network compares the previous decoder state with every annotation. Softmax makes the scores into positive weights that sum to one, and their weighted sum gives the decoder its context. The paper’s attention models held up better on long sentences than its fixed-vector baseline. ",
      { text: "The Transformer (#05)", href: "/papers/05-transformer" },
      " later uses attention to connect source and target positions in an architecture built without recurrence.",
    ],
  ],
  question: "When translating “the man” as “l’homme,” why might the decoder give weight to both source words while choosing the article?",
  answer: "“The” identifies the article, and “man” provides information about which noun follows. A soft alignment lets a single context vector draw on both annotations, helping the decoder choose the elided French article in “l’homme.”",
};
