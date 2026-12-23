import type { PaperMeta } from "@/content/types";

const video = "/videos/02-glove";

export const meta = {
  number: 2,
  slug: "02-glove",
  shortName: "GloVe",
  beginnerQuestion: "Can counting words reveal their meaning?",
  whyToday: "A word like “water” tells you little about whether a passage describes ice or steam. Comparing how often other words appear nearby helps reveal which clues actually distinguish the two.",
  leadIn: "Word2Vec learns from one neighborhood at a time. What patterns appear if we count all those neighborhoods first?",
  title: "GloVe: Global Vectors for Word Representation",
  authors: "Jeffrey Pennington, Richard Socher, Christopher D. Manning",
  year: 2014,
  url: "https://aclanthology.org/D14-1162/",
  sent: "2026-10-31",
  hook: "Water goes with both ice and steam. What can the words “solid” and “gas” tell us that “water” can’t?",
  abstract: "GloVe learns word vectors by fitting the logarithms of observed word–word co-occurrence counts. The authors use ratios of context probabilities to motivate why differences between word vectors can encode relationships. Their weighted regression trains on nonzero entries of a global co-occurrence matrix and is evaluated on word analogies, word similarity, and named entity recognition.",
  video: { src: video + "/explainer.mp4", poster: video + "/poster.jpg", captions: video + "/captions.vtt" },
  explanation: [
    [
      { text: "Word2Vec (#01)", href: "/papers/01-word2vec" },
      " learns from individual windows by predicting words from their neighbors or neighbors from a word. GloVe scans local windows too, then pools the observations into a table. Each cell records how often a context word appeared near a target, with more weight for closer neighbors. Dividing each cell by its row total gives a context probability.",
    ],
    [
      "To compare ice and steam, divide the two probabilities for the same context word. The paper reports 8.9 for solid and 0.085 for gas. Water is relatively frequent around both, so its ratio, 1.36, is much closer to one. Taking logs turns a ratio into a difference. That motivates encoding contrasts as vector offsets. In training, GloVe fits a dot product plus two biases to the log of each observed count, giving rare pairs less weight.",
    ],
    [
      "GloVe represents each word type with a fixed vector. ",
      { text: "Seq2seq (#03)", href: "/papers/03-seq2seq" },
      " uses learned word representations in a different setting: a recurrent encoder reads tokens in order and builds a representation of the whole input sequence for a decoder.",
    ],
  ],
  question: "If you rebuilt Table 1 from a corpus about video games, which new context word might distinguish ice from steam, and why?",
  answer: "For example, “launcher” might appear disproportionately near “steam” because of the gaming platform. That would push its ice-to-steam ratio below one. The ratio reflects how the words are used in that corpus, so it can reveal a different contrast from the one about phases of water.",
} satisfies PaperMeta;
