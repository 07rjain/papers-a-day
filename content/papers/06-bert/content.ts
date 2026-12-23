import type { PaperMeta } from "@/content/types";

const video = "/videos/06-bert";

export const meta = {
  number: 6,
  slug: "06-bert",
  shortName: "BERT",
  beginnerQuestion: "Can AI understand a missing word?",
  whyToday: "In “I deposited cash at the bank,” words on both sides help identify the kind of bank. That skill helps search systems distinguish similar queries with different meanings.",
  leadIn: "The Transformer connects distant words. Hiding a word gives us a simple way to test whether those connections carry meaning.",
  title: "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding",
  authors: "Jacob Devlin, Ming-Wei Chang, Kenton Lee, Kristina Toutanova",
  year: 2018,
  url: "https://arxiv.org/abs/1810.04805",
  sent: "2026-11-04",
  hook: "How can a model learn from both sides of a blank and use that skill on new tasks?",
  abstract: "BERT pre-trains a Transformer encoder on unlabeled text. The encoder learns to recover selected tokens using context on both sides and to tell whether two text spans appeared consecutively. A task-specific output layer and labeled examples then adapt the pre-trained model to tasks such as sentence classification and extractive question answering. The paper reports an official GLUE score of 80.5 (§4.1) and a SQuAD v2.0 test F1 of 83.1 for a single BERT-Large model (Table 3).",
  video: {
    src: video + "/explainer.mp4",
    poster: video + "/poster.jpg",
    captions: video + "/captions.vtt",
  },
  explanation: [
    [
      "Imagine reading “The hikers reached the ___.” Several words fit. Add “From the top, they could see the whole valley,” and “summit” becomes a better guess. BERT uses the ",
      { text: "Transformer encoder (#05)", href: "/papers/05-transformer" },
      " so that every layer can use clues on either side of each token. If the target token stayed visible all the time, the encoder could learn to copy it.",
    ],
    [
      "The first pre-training task is masked language modeling. BERT selects 15% of WordPiece positions for prediction. At those positions, the input shows [MASK] 80% of the time, a random token 10% of the time, and the original token 10% of the time. The target is always the original token at the selected position. Using a mix reduces the mismatch with fine-tuning, where [MASK] does not appear (§3.1).",
    ],
    [
      "The second pre-training task uses a pair of text spans. BERT packs them together with a separator and adds a learned segment embedding to each token to mark its span. The final vector at the special first token, [CLS], is used to predict whether the second span was the actual continuation of the first or a random span (§3 and §3.1).",
    ],
    [
      "Each new task starts from the same pre-trained weights and learns its own updated copy. A sentiment classifier reads the final [CLS] vector to label the whole input. A question-answering model reads token vectors from the question and passage to score the start and end of an answer (§3.2 and §4.2).",
    ],
  ],
  question: "How would you design a pre-training experiment to test whether recognizing adjacent text spans helps BERT answer questions?",
  answer: "Train two encoders with the same architecture, input pairs, masked token objective, training data and training budget. Give only one the adjacency loss. Fine-tune both the same way, repeat with multiple seeds and compare held-out question-answering scores. Section 5.1 reports a comparison on SQuAD v1.1. You could also vary how the random spans are chosen to see whether the gain depends on the kind of negative example.",
} satisfies PaperMeta;
