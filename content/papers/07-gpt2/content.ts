import type { PaperMeta } from "@/content/types";

export const meta = {
  number: 7,
  slug: "07-gpt2",
  shortName: "GPT-2",
  beginnerQuestion: "How does AI write the next word?",
  whyToday: "Autocomplete can extend a few words into a paragraph by repeatedly guessing what comes next. Each choice changes the context for the next guess, which helps explain how a small error can grow.",
  leadIn: "BERT can use clues on both sides of a blank. When writing from scratch, the words on the right do not exist yet.",
  title: "Language Models are Unsupervised Multitask Learners",
  authors: "Alec Radford, Jeffrey Wu, Rewon Child, David Luan, Dario Amodei, Ilya Sutskever, OpenAI",
  year: 2019,
  url: "https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf",
  sent: "2026-11-05",
  hook: "Can a model learn to answer questions just by learning to finish text?",
  abstract: "GPT-2 is a Transformer trained to predict the next token in WebText, a collection of web documents. A prompt makes different tasks look like text completion. Given a passage, conversation history, and an answer cue, the largest model scored 55 F1 on CoQA development without training on the benchmark’s question–answer pairs (§3.5). The same approach elicited translation and summarization, with much weaker results on those tasks (§§3.6–3.7).",
  video: {
    src: "/videos/07-gpt2/explainer.mp4",
    poster: "/videos/07-gpt2/poster.jpg",
    captions: "/videos/07-gpt2/captions.vtt",
  },
  explanation: [
    [
      "A token is a piece of text, such as a word or part of a word. GPT-2 uses a decoder-only version of the ",
      { text: "Transformer (#05)", href: "/papers/05-transformer" },
      ". At each step it reads the prefix and assigns probabilities to possible next tokens. During training, the next token already in the document supplies the target. During generation, the model appends a token and then uses the longer prefix to predict again.",
    ],
    [
      "WebText contains text from pages linked on Reddit. Some pages demonstrate tasks in ordinary prose. Table 1, for example, shows passages where a phrase in one language is followed by its translation. To predict such text well, the model can learn to continue the pattern.",
    ],
    [
      "At evaluation time, the prompt can cue a pattern. A document, conversation history, and the marker A: cue an answer. An article followed by TL;DR: cues a summary. The model weights stay fixed. The translation experiment also supplies example pairs in the prompt, a technique explored systematically in ",
      { text: "GPT-3 (#08)", href: "/papers/08-gpt3" },
      ".",
    ],
  ],
  question: "How would you test whether GPT-2 learned to answer questions from a passage or simply learned the wording of examples it saw on the web?",
  answer: "Create fresh passages with answers that only appear in the passage, and check for overlap with training text. Try rewording the question and swapping the answer in the passage. A model that uses the passage should adapt its answer to the new information.",
} satisfies PaperMeta;
