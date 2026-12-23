import type { PaperMeta } from "@/content/types";

const video = "/videos/29-speculative-decoding";

export const meta: PaperMeta = {
  number: 29,
  slug: "29-speculative-decoding",
  shortName: "Speculative Decoding",
  beginnerQuestion: "Can a small AI help a bigger one write faster?",
  whyToday: "A small model can draft several words while a larger one checks them together. When enough guesses are accepted, readers wait less without changing the larger model’s output probabilities.",
  leadIn: "QLoRA saves memory while teaching a model. Once people start using it, the next cost is waiting for each new word.",
  title: "Fast Inference from Transformers via Speculative Decoding",
  authors: "Yaniv Leviathan, Matan Kalman, Yossi Matias (Google Research, ICML)",
  year: 2023,
  url: "https://arxiv.org/abs/2211.17192",
  sent: "2026-11-30",
  hook: "A cheap model drafts several tokens, and the target checks them in parallel while preserving its original sampling distribution.",
  abstract: "The paper introduces a decoding algorithm that reduces serial calls to large autoregressive models without retraining or architectural changes. A smaller model proposes tokens, and the target model uses parallel verification and a correction draw to preserve its output distribution. The authors benchmark the method on T5-XXL translation and summarization.",
  video: { src: video + "/explainer.mp4", poster: video + "/poster.jpg", captions: video + "/captions.vtt" },
  explanation: [
    ["A ", { text: "Transformer decoder (#05)", href: "/papers/05-transformer" }, " ordinarily waits for each sampled token before scoring the next. A faster model can supply those missing inputs by drafting a short continuation. Given that draft, the target scores the original prefix and every extended prefix together. The sampler keeps as many consecutive guesses as it can, starting from the left."],
    ["A draft can guess some tokens too often. If it proposes a token with draft probability q and target probability p, the sampler keeps it with probability min(1, p/q). At the first rejection, later guesses lose their conditioning prefix. The sampler drops them and draws a correction from the positive part of p − q. If the whole draft passes, it draws a bonus token using the target’s probabilities after the draft."],
    ["This technique changes the decoding schedule. ", { text: "FlashAttention (#25)", href: "/papers/25-flashattention" }, " accelerates the attention calculation within a run, and ", { text: "Mixtral (#22)", href: "/papers/22-mixtral" }, " uses expert routing to change which parameters are active within each layer. Each addresses a different source of inference cost."],
  ],
  question: "Two drafts have the same acceptance rate, but one takes twice as long per token. How might that affect the best draft length?",
  answer: "A slower draft raises the cost of every guess. The expected token count is unchanged for a fixed draft length under the paper’s model, so speedup falls. Re-evaluating the speedup formula may favor a shorter draft or ordinary decoding.",
};
