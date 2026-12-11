import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/**
 * One client page per paper. Keys must match `PaperMeta.slug`.
 * `next/dynamic` keeps each demo in its own bundle.
 */
export const interactives: Record<string, ComponentType> = {
  "01-word2vec": dynamic(() => import("@/content/papers/01-word2vec/interactive")),
  "02-glove": dynamic(() => import("@/content/papers/02-glove/interactive")),
  "03-seq2seq": dynamic(() => import("@/content/papers/03-seq2seq/interactive")),
  "04-bahdanau-attention": dynamic(() => import("@/content/papers/04-bahdanau-attention/interactive")),
  "05-transformer": dynamic(() => import("@/content/papers/05-transformer/interactive")),
  "06-bert": dynamic(() => import("@/content/papers/06-bert/interactive")),
  "07-gpt2": dynamic(() => import("@/content/papers/07-gpt2/interactive")),
  "08-gpt3": dynamic(() => import("@/content/papers/08-gpt3/interactive")),
  "09-scaling-laws": dynamic(() => import("@/content/papers/09-scaling-laws/interactive")),
  "10-instructgpt": dynamic(() => import("@/content/papers/10-instructgpt/interactive")),
  "11-chinchilla": dynamic(() => import("@/content/papers/11-chinchilla/interactive")),
  "12-lora": dynamic(() => import("@/content/papers/12-lora/interactive")),
  "13-dpo": dynamic(() => import("@/content/papers/13-dpo/interactive")),
  "14-chain-of-thought": dynamic(() => import("@/content/papers/14-chain-of-thought/interactive")),
  "15-self-consistency": dynamic(() => import("@/content/papers/15-self-consistency/interactive")),
  "16-react": dynamic(() => import("@/content/papers/16-react/interactive")),
  "17-tree-of-thoughts": dynamic(() => import("@/content/papers/17-tree-of-thoughts/interactive")),
  "18-reflexion": dynamic(() => import("@/content/papers/18-reflexion/interactive")),
  "19-toolformer": dynamic(() => import("@/content/papers/19-toolformer/interactive")),
  "20-rag": dynamic(() => import("@/content/papers/20-rag/interactive")),
  "21-constitutional-ai": dynamic(() => import("@/content/papers/21-constitutional-ai/interactive")),
  "22-mixtral": dynamic(() => import("@/content/papers/22-mixtral/interactive")),
  "23-deepseek-r1": dynamic(() => import("@/content/papers/23-deepseek-r1/interactive")),
  "24-llama-2": dynamic(() => import("@/content/papers/24-llama-2/interactive")),
  "25-flashattention": dynamic(() => import("@/content/papers/25-flashattention/interactive")),
  "26-mamba": dynamic(() => import("@/content/papers/26-mamba/interactive")),
  "27-zero-shot-cot": dynamic(() => import("@/content/papers/27-zero-shot-cot/interactive")),
  "28-qlora": dynamic(() => import("@/content/papers/28-qlora/interactive")),
  "29-speculative-decoding": dynamic(() => import("@/content/papers/29-speculative-decoding/interactive")),
  "30-vit": dynamic(() => import("@/content/papers/30-vit/interactive")),
  "31-clip": dynamic(() => import("@/content/papers/31-clip/interactive")),
  "32-ddpm": dynamic(() => import("@/content/papers/32-ddpm/interactive")),
  "33-latent-diffusion": dynamic(() => import("@/content/papers/33-latent-diffusion/interactive")),
  "35-classifier-free-guidance": dynamic(() => import("@/content/papers/35-classifier-free-guidance/interactive")),
  "34-dit": dynamic(() => import("@/content/papers/34-dit/interactive")),
  "36-ddim": dynamic(() => import("@/content/papers/36-ddim/interactive")),
  "37-controlnet": dynamic(() => import("@/content/papers/37-controlnet/interactive")),
  "38-flow-matching": dynamic(() => import("@/content/papers/38-flow-matching/interactive")),
  "39-rectified-flow": dynamic(() => import("@/content/papers/39-rectified-flow/interactive")),
  "40-consistency-models": dynamic(() => import("@/content/papers/40-consistency-models/interactive")),
};
