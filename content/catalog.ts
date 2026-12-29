import type { PaperMeta } from "@/content/types";
import { meta as word2vec } from "@/content/papers/01-word2vec/content";
import { meta as glove } from "@/content/papers/02-glove/content";
import { meta as seq2seq } from "@/content/papers/03-seq2seq/content";
import { meta as attention } from "@/content/papers/04-bahdanau-attention/content";
import { meta as transformer } from "@/content/papers/05-transformer/content";
import { meta as bert } from "@/content/papers/06-bert/content";
import { meta as gpt2 } from "@/content/papers/07-gpt2/content";
import { meta as gpt3 } from "@/content/papers/08-gpt3/content";
import { meta as scaling } from "@/content/papers/09-scaling-laws/content";
import { meta as instruct } from "@/content/papers/10-instructgpt/content";
import { meta as chinchilla } from "@/content/papers/11-chinchilla/content";
import { meta as lora } from "@/content/papers/12-lora/content";
import { meta as dpo } from "@/content/papers/13-dpo/content";
import { meta as cot } from "@/content/papers/14-chain-of-thought/content";
import { meta as selfConsistency } from "@/content/papers/15-self-consistency/content";
import { meta as react } from "@/content/papers/16-react/content";
import { meta as tot } from "@/content/papers/17-tree-of-thoughts/content";
import { meta as reflexion } from "@/content/papers/18-reflexion/content";
import { meta as toolformer } from "@/content/papers/19-toolformer/content";
import { meta as rag } from "@/content/papers/20-rag/content";
import { meta as cai } from "@/content/papers/21-constitutional-ai/content";
import { meta as mixtral } from "@/content/papers/22-mixtral/content";
import { meta as deepseekR1 } from "@/content/papers/23-deepseek-r1/content";
import { meta as llama2 } from "@/content/papers/24-llama-2/content";
import { meta as flashAttention } from "@/content/papers/25-flashattention/content";
import { meta as mamba } from "@/content/papers/26-mamba/content";
import { meta as zeroShotCoT } from "@/content/papers/27-zero-shot-cot/content";
import { meta as qlora } from "@/content/papers/28-qlora/content";
import { meta as speculativeDecoding } from "@/content/papers/29-speculative-decoding/content";
import { meta as vit } from "@/content/papers/30-vit/content";
import { meta as clip } from "@/content/papers/31-clip/content";
import { meta as ddpm } from "@/content/papers/32-ddpm/content";
import { meta as latentDiffusion } from "@/content/papers/33-latent-diffusion/content";
import { meta as dit } from "@/content/papers/34-dit/content";
import { meta as cfg } from "@/content/papers/35-classifier-free-guidance/content";
import { meta as ddim } from "@/content/papers/36-ddim/content";
import { meta as controlnet } from "@/content/papers/37-controlnet/content";
import { meta as flowMatching } from "@/content/papers/38-flow-matching/content";
import { meta as rectifiedFlow } from "@/content/papers/39-rectified-flow/content";
import { meta as consistencyModels } from "@/content/papers/40-consistency-models/content";
import { meta as scoreSDE } from "@/content/papers/41-score-sde/content";
import { meta as edm } from "@/content/papers/42-edm/content";
import { meta as dpmSolver } from "@/content/papers/43-dpm-solver/content";
import { meta as imagen } from "@/content/papers/44-imagen/content";
import { meta as glide } from "@/content/papers/46-glide/content";
import { meta as dalle2 } from "@/content/papers/45-dalle-2/content";
import { meta as textualInversion } from "@/content/papers/48-textual-inversion/content";
import { meta as instructPix2Pix } from "@/content/papers/50-instructpix2pix/content";
import { meta as ipAdapter } from "@/content/papers/49-ip-adapter/content";
import { meta as dreambooth } from "@/content/papers/47-dreambooth/content";

import { meta as lcm } from "@/content/papers/56-latent-consistency-models/content";
import { meta as sd3 } from "@/content/papers/55-sd3/content";
import { meta as sdxl } from "@/content/papers/54-sdxl/content";
import { meta as sdedit } from "@/content/papers/53-sdedit/content";
import { meta as nullTextInversion } from "@/content/papers/52-null-text-inversion/content";
import { meta as promptToPrompt } from "@/content/papers/51-prompt-to-prompt/content";

/**
 * Every paper's metadata. Interactive demos are registered separately in
 * `content/interactives.tsx` so the homepage does not load them.
 * Adding a paper: see README, "Adding a new paper".
 */
import { meta as add } from "@/content/papers/57-adversarial-diffusion-distillation/content";
import { meta as dmd } from "@/content/papers/58-distribution-matching-distillation/content";

export const papers: PaperMeta[] = [word2vec, glove, seq2seq, attention, transformer, bert, gpt2, gpt3, scaling, instruct, chinchilla, lora, dpo, cot, selfConsistency, react, tot, reflexion, toolformer, rag, cai, mixtral, deepseekR1, llama2, flashAttention, mamba, zeroShotCoT, qlora, speculativeDecoding, vit, clip, ddpm, latentDiffusion, dit, cfg, ddim, controlnet, flowMatching, rectifiedFlow, consistencyModels, scoreSDE, edm, dpmSolver, imagen, dalle2, glide, dreambooth, textualInversion, ipAdapter, instructPix2Pix, promptToPrompt, nullTextInversion, sdedit, sdxl, sd3, lcm, add, dmd];

export function learningOrder(): PaperMeta[] {
  return [...papers].sort((a, b) => a.sent.localeCompare(b.sent) || a.number - b.number);
}

export function papersNewestFirst(): PaperMeta[] {
  return [...learningOrder()].reverse();
}

export function getPaper(slug: string): PaperMeta | undefined {
  return papers.find((paper) => paper.slug === slug);
}

export function paperNeighbors(slug: string): { prev: PaperMeta | null; next: PaperMeta | null } {
  const order = learningOrder();
  const index = order.findIndex((paper) => paper.slug === slug);
  if (index < 0) return { prev: null, next: null };
  return {
    prev: index > 0 ? order[index - 1] : null,
    next: index < order.length - 1 ? order[index + 1] : null,
  };
}
