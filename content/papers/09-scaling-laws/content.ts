import type { PaperMeta } from "@/content/types";

const video = "/videos/09-scaling-laws";

export const meta = {
  number: 9,
  slug: "09-scaling-laws",
  shortName: "Scaling Laws",
  beginnerQuestion: "Does making AI bigger make it smarter?",
  whyToday: "Teams run small training experiments to estimate what a larger run might achieve before spending the money. Better next-word predictions are measurable, though they do not guarantee better judgment.",
  leadIn: "GPT-3 gained new abilities as it grew. Before building something even bigger, how much improvement can we reasonably expect?",
  title: "Scaling Laws for Neural Language Models",
  authors:
    "Jared Kaplan, Sam McCandlish, Tom Henighan, Tom B. Brown, Benjamin Chess, Rewon Child, Scott Gray, Alec Radford, Jeffrey Wu, Dario Amodei",
  year: 2020,
  url: "https://arxiv.org/abs/2001.08361",
  sent: "2026-11-07",
  hook: "With more compute, should you train a bigger language model, use more text, or train for longer?",
  abstract: "Kaplan and colleagues measured how well Transformer language models predict the next token as model size, dataset size, and training compute grow. When a single factor limits performance, test loss follows an empirical power law. The study also measures where a fixed dataset limits gains and finds that larger models can reach the same loss with fewer tokens. In the paper’s compute-efficient fit, ten times the compute goes with about five times the parameters and twice the tokens processed (Figure 14).",
  video: {
    src: video + "/explainer.mp4",
    poster: video + "/poster.jpg",
    captions: video + "/captions.vtt",
  },
  explanation: [
    [
      { text: "GPT-2 (#07)", href: "/papers/07-gpt2" },
      " uses a Transformer to predict the next token, a chunk of text. Kaplan and colleagues trained this kind of model at many sizes, then scored its next-token predictions on held-out text. Test loss is lower when the model gives more probability to the tokens that actually come next.",
    ],
    [
      "With enough text and training, multiplying the parameter count by the same factor reduced loss by about the same percentage each time. That is a power law. On a chart with logarithmic axes, equal distances represent equal multipliers, and the power law looks like a straight line. With a fixed dataset, the line bends and flattens as the model gets bigger.",
    ],
    [
      "A bigger model costs more per token, but it can reach a target loss with fewer tokens. The paper’s fitted trade-off favored training a larger model and stopping while its loss could still improve. ",
      { text: "Chinchilla (#11)", href: "/papers/11-chinchilla" },
      " later revisited how to divide that budget.",
    ],
  ],
  question: "If you can buy more compute but cannot get more training text, which prediction would you trust first, and what small experiment would you run before committing to a much larger model?",
  answer: "Start with the joint model-and-data fit. It predicts that the gains shrink as the fixed dataset becomes the bottleneck. Train a few model sizes on the same text and track loss on held-out text. Check whether the loss stops improving with model size or stops improving earlier in training.",
} satisfies PaperMeta;
