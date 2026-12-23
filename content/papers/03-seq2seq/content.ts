import type { PaperMeta } from "@/content/types";

const video = "/videos/03-seq2seq";

export const meta: PaperMeta = {
  number: 3,
  slug: "03-seq2seq",
  shortName: "Seq2Seq",
  beginnerQuestion: "How does a computer translate a sentence?",
  whyToday: "A three-word request in one language might need six words in another. Separating the job of reading from the job of writing lets a translator produce an answer of a different length.",
  leadIn: "A word map puts “dog” and “cat” in useful places, but “the dog chased the cat” changes meaning when they swap places. Translation needs word order too.",
  title: "Sequence to Sequence Learning with Neural Networks",
  authors: "Ilya Sutskever, Oriol Vinyals, Quoc V. Le",
  year: 2014,
  url: "https://arxiv.org/abs/1409.3215",
  sent: "2026-11-01",
  hook: "Can a single vector carry enough information to translate a whole sentence?",
  abstract: "Two deep LSTMs learn to translate sequences of different lengths. The encoder maps the source to a fixed-size state, and the decoder generates a target sequence from that state. Reversing the source improved training, and a five-model ensemble reached 34.81 BLEU on WMT’14 English to French, compared with 33.30 for a phrase-based baseline.",
  video: {
    src: video + "/explainer.mp4",
    poster: video + "/poster.jpg",
    captions: video + "/captions.vtt",
  },
  explanation: [
    [
      { text: "GloVe (#02)", href: "/papers/02-glove" },
      " learns vectors for individual words from corpus co-occurrences. Here, an encoder LSTM reads a sequence of word vectors and produces one state for the whole sentence. A separate decoder LSTM starts from that state and predicts each target token using the prefix it has already generated. It stops on an end-of-sentence token, so the target length can differ from the source length.",
    ],
    [
      "Reversing the source brought early source words closer to their counterparts at the start of decoding. The authors proposed that these shorter dependencies made training easier. Their reversed model held up well on long test sentences, but the decoder still had to recover every source detail from a fixed-size state. ",
      { text: "Bahdanau attention (#04)", href: "/papers/04-bahdanau-attention" },
      " gives the decoder a weighted mix of source states that can change with each target word.",
    ],
  ],
  question: "What would a decoder need to remember about an early name in a long sentence, and how could access to the source states change that?",
  answer: "A fixed-state decoder needs the encoder to preserve enough information about the name to recover it when it becomes relevant. With attention, that decoding step can put more weight on the source states near the name, giving the decoder a more direct path to that detail.",
};
