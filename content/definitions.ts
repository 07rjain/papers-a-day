import { glossary } from "./study";

// Some glossary entries only apply in a particular paper (e.g. "consistency"
// in voting vs. image generation). Keep those out of automatic matching.
const localTerms = new Set([
  "consistency", "marginalization", "trajectory", "advantage", "critic", "policy",
  "trial", "fallback", "observation", "rank", "constitution",
  "grounding", "pruning", "backtracking", "rejection sampling", "distillation",
  "atlas", "fever", "realm", "lama", "react", "beta", "temperature", "thought",
]);

type Entry = typeof glossary[number];
const lookup = new Map<string, Entry>();
const variations: Record<string, string[]> = {
  "distribution matching distillation": ["DMD"],
  "probability flow ode": ["probability-flow ODE"],
  "augmented probability flow ode": ["augmented probability-flow ODE"],
  "image patch": ["image patches"],
  "aspect-ratio bucket": ["aspect-ratio buckets"],
  "reinforcement learning": ["RL"],
  "sequence-to-sequence": ["seq2seq"],
  "retrieval-augmented generation": ["RAG"],
  "continuous bag of words": ["CBOW"],
  "ordinary differential equation": ["ODE", "ODEs"],
  "stochastic differential equation": ["SDE", "SDEs"],
  "state space model": ["SSM", "SSMs"],
  "fréchet inception distance": ["FID"],
  corpus: ["corpora"], matrix: ["matrices"], probability: ["probabilities"],
  "large language model": ["LLM", "LLMs"], "fine-tuning": ["fine-tune", "fine-tuned"],
  pretraining: ["pre-training", "pretrained", "pre-trained"],
  "chain of thought": ["chain-of-thought"], "neural network": ["neural net", "neural nets"],
};

function normalize(text: string) {
  return text.toLowerCase().replace(/[‑‐]/g, "-");
}

const regularPlurals = new Set([
  "model", "language model", "large language model", "prediction", "classifier",
  "embedding", "encoder", "decoder", "token", "vector", "neural network", "weight",
  "parameter", "prompt", "transformer", "dataset", "benchmark", "gpu", "ratio",
  "co-occurrence", "gradient", "reward model", "pixel", "diffusion model",
  "denoiser", "latent", "rnn", "lstm", "logarithm", "agent", "expert",
  "word vector", "text encoder", "denoising step", "ode solver", "discriminator head",
]);

for (const entry of glossary) {
  const name = normalize(entry.term.split(" (")[0]);
  if (localTerms.has(name)) continue;
  const aliases = variations[name] ?? [];
  if (regularPlurals.has(name)) {
    lookup.set(name + "s", entry);
  }
  for (const phrase of [name, ...aliases]) lookup.set(normalize(phrase), entry);
}

// Longest first so "reward model" opens its own entry before "model".
const alternatives = Array.from(lookup.keys()).sort((a, b) => b.length - a.length)
  .map(word => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replaceAll("-", "[-‑‐]"));
const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${alternatives.join("|")})(?![\\p{L}\\p{N}_])`, "giu");

export function definitionsIn(text: string, used = new Set<string>()) {
  const found: { index: number; word: string; entry: Entry }[] = [];
  for (const match of text.matchAll(pattern)) {
    // Avoid turning ordinary verbs and names into unrelated technical terms.
    if (/^clip$/i.test(match[0]) && match[0] !== "CLIP") continue;
    const entry = lookup.get(normalize(match[0]));
    if (!entry || used.has(entry.id)) continue;
    used.add(entry.id);
    found.push({ index: match.index, word: match[0], entry });
  }
  return found;
}
