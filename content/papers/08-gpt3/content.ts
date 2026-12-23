import type { PaperMeta } from "@/content/types";

const video = "/videos/08-gpt3";

export const meta = {
  number: 8,
  slug: "08-gpt3",
  shortName: "GPT-3",
  beginnerQuestion: "Can AI learn from just a few examples?",
  whyToday: "To sort customer messages, you can show a few examples paired with labels such as “refund” or “delivery.” The model can follow the pattern for a new message without a training run.",
  leadIn: "GPT-2 continues text. If the text contains examples of a task, the natural continuation might be an answer to a new example.",
  title: "Language Models are Few-Shot Learners",
  authors: "Tom B. Brown et al., OpenAI",
  year: 2020,
  url: "https://arxiv.org/abs/2005.14165",
  sent: "2026-11-06",
  hook: "Can a language model learn what to do from a few examples in its prompt?",
  abstract: "GPT-3 is a language model trained to predict the next token, a piece of text. The largest version has 175 billion parameters (Table 2.1). The paper tests whether the same pretrained model can answer questions, translate text, and complete passages when instructions and examples are supplied as text. Its weights stay fixed throughout these tests. Few-shot prompting reaches or beats some fine-tuned results, with weaker scores on tasks such as judging whether a word has the same meaning in two sentences.",
  video: {
    src: video + "/explainer.mp4",
    poster: video + "/poster.jpg",
    captions: video + "/captions.vtt",
  },
  explanation: [
    [
      { text: "GPT-2 (#07)", href: "/papers/07-gpt2" },
      " showed that a model trained to continue text could handle tasks described in a prompt. GPT-3 uses the same basic decoder architecture, alternating attention over all earlier positions with attention over nearby positions. The study trains eight model sizes from 125 million to 175 billion parameters on 300 billion tokens each (Table 2.1). Each model can use up to 2,048 tokens of context (§2.1).",
    ],
    [
      "Imagine a prompt with “tea → hot” and “snow → cold” followed by “ice →”. A completion of “cold” would follow the pattern. Zero-shot gives the task without worked examples. One-shot gives one worked example. Few-shot gives several. The new input follows the examples so the model can use them as context when it predicts its answer.",
    ],
    [
      "In-context learning uses the prompt to change the prediction. Fine-tuning uses another training run to change the weights. The authors found that examples often helped, especially at larger scales across their benchmark suite. The effect also depended on the task and how the prompt was written. ",
      { text: "Chain-of-thought prompting (#14)", href: "/papers/14-chain-of-thought" },
      " later asks what happens when the examples include intermediate reasoning as well as answers.",
    ],
  ],
  question: "How would you test whether the examples taught a model a new rule or just showed it how to format an answer?",
  answer: "Keep the model, test inputs, and prompt format fixed. Compare prompts with correctly labeled demonstrations against prompts with the same inputs and shuffled labels. Use test inputs that require applying the rule to new cases, and score answer correctness and format separately. Repeat with several example sets and orders to see whether the difference holds.",
} satisfies PaperMeta;
