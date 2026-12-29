import { papers } from "@/content/catalog";

import type { Cluster } from "@/content/graph-clusters";

type Prerequisite = { slug: string; reason: string };
type Entry = { title: string; cluster: Cluster; buildsOn: Prerequisite[] };

export const paperGraph: Record<string, Entry> = {
  "01-word2vec": { title: "Word2Vec", cluster: "embeddings", buildsOn: [] },
  "02-glove": { title: "GloVe", cluster: "embeddings", buildsOn: [
    { slug: "01-word2vec", reason: "Uses the same word-vector analogy tests and learns from corpus-wide co-occurrence counts." },
  ] },
  "03-seq2seq": { title: "Seq2seq", cluster: "sequence", buildsOn: [] },
  "04-bahdanau-attention": { title: "Bahdanau attention", cluster: "sequence", buildsOn: [
    { slug: "03-seq2seq", reason: "Extends the recurrent encoder–decoder with a fresh source context at each target step." },
  ] },
  "05-transformer": { title: "Transformer", cluster: "language", buildsOn: [
    { slug: "04-bahdanau-attention", reason: "Keeps source-to-target attention, using scaled dot products and adding self-attention within each stack." },
  ] },
  "06-bert": { title: "BERT", cluster: "language", buildsOn: [
    { slug: "05-transformer", reason: "Pretrains the Transformer encoder with a bidirectional masked-token objective." },
  ] },
  "07-gpt2": { title: "GPT-2", cluster: "language", buildsOn: [
    { slug: "05-transformer", reason: "Uses a decoder-only Transformer with causal attention for next-token prediction." },
  ] },
  "08-gpt3": { title: "GPT-3", cluster: "language", buildsOn: [
    { slug: "07-gpt2", reason: "Scales up decoder language modeling and tests few-shot learning with examples in the prompt." },
  ] },
  "09-scaling-laws": { title: "Scaling laws", cluster: "scaling", buildsOn: [
    { slug: "07-gpt2", reason: "Measures how loss varies with model size, data, and compute in autoregressive Transformers." },
  ] },
  "10-instructgpt": { title: "InstructGPT", cluster: "alignment", buildsOn: [
    { slug: "08-gpt3", reason: "Fine-tunes pretrained GPT-3 models to follow instructions using human feedback." },
  ] },
  "11-chinchilla": { title: "Chinchilla", cluster: "scaling", buildsOn: [
    { slug: "09-scaling-laws", reason: "Revisits how to divide a fixed compute budget between parameters and training tokens." },
  ] },
  "12-lora": { title: "LoRA", cluster: "efficiency", buildsOn: [
    { slug: "08-gpt3", reason: "Demonstrates low-rank weight updates as an efficient way to adapt a frozen GPT-3." },
  ] },
  "13-dpo": { title: "DPO", cluster: "alignment", buildsOn: [
    { slug: "10-instructgpt", reason: "Rewrites the KL-regularized preference objective as a direct loss on ranked responses." },
  ] },
  "14-chain-of-thought": { title: "Chain-of-Thought", cluster: "reasoning", buildsOn: [
    { slug: "08-gpt3", reason: "Adds worked reasoning steps to few-shot in-context demonstrations." },
  ] },
  "15-self-consistency": { title: "Self-consistency", cluster: "reasoning", buildsOn: [
    { slug: "14-chain-of-thought", reason: "Samples multiple chains from the same prompt and votes on their final answers." },
  ] },
  "16-react": { title: "ReAct", cluster: "tools", buildsOn: [
    { slug: "14-chain-of-thought", reason: "Interleaves written reasoning with actions and observations." },
  ] },
  "17-tree-of-thoughts": { title: "Tree of Thoughts", cluster: "reasoning", buildsOn: [
    { slug: "14-chain-of-thought", reason: "Turns intermediate reasoning steps into states that can be evaluated and searched." },
    { slug: "15-self-consistency", reason: "Builds on sampling multiple reasoning paths by branching and evaluating partial solutions." },
  ] },
  "18-reflexion": { title: "Reflexion", cluster: "tools", buildsOn: [
    { slug: "16-react", reason: "Adds feedback and verbal memory across retries to a reasoning-and-acting agent." },
  ] },
  "19-toolformer": { title: "Toolformer", cluster: "tools", buildsOn: [
    { slug: "08-gpt3", reason: "Uses few-shot demonstrations to prompt a decoder language model to propose API calls." },
  ] },
  "20-rag": { title: "RAG", cluster: "tools", buildsOn: [
    { slug: "06-bert", reason: "Uses two BERT encoders to embed questions and passages for dense retrieval." },
    { slug: "05-transformer", reason: "Uses BART, an encoder–decoder Transformer, to generate from retrieved passages." },
  ] },
  "21-constitutional-ai": { title: "Constitutional AI", cluster: "alignment", buildsOn: [
    { slug: "10-instructgpt", reason: "Keeps preference modeling and reinforcement learning while using AI feedback for harmlessness." },
  ] },
  "22-mixtral": { title: "Mixtral", cluster: "architecture", buildsOn: [
    { slug: "05-transformer", reason: "Replaces each Transformer feed-forward block with sparsely routed experts." },
  ] },
  "23-deepseek-r1": { title: "DeepSeek-R1", cluster: "reasoning", buildsOn: [
    { slug: "10-instructgpt", reason: "Extends reinforcement learning for language models with group-relative updates and verifiable rewards." },
    { slug: "14-chain-of-thought", reason: "Trains models to generate reasoning traces before their final answers." },
  ] },
  "24-llama-2": { title: "Llama 2", cluster: "alignment", buildsOn: [
    { slug: "10-instructgpt", reason: "Adapts supervised instruction tuning and RLHF to chat with separate helpfulness and safety rewards." },
  ] },
  "25-flashattention": { title: "FlashAttention", cluster: "efficiency", buildsOn: [
    { slug: "05-transformer", reason: "Computes exact scaled dot-product attention in tiles to reduce GPU memory traffic." },
  ] },
  "26-mamba": { title: "Mamba", cluster: "architecture", buildsOn: [
    { slug: "05-transformer", reason: "Uses a selective recurrent state to provide an alternative to dense attention for sequence modeling." },
    { slug: "25-flashattention", reason: "Applies the on-chip storage and recomputation strategy to selective state-space updates." },
  ] },
  "27-zero-shot-cot": { title: "Zero-shot CoT", cluster: "reasoning", buildsOn: [
    { slug: "14-chain-of-thought", reason: "Elicits intermediate reasoning with a general instruction in place of worked examples." },
  ] },
  "28-qlora": { title: "QLoRA", cluster: "efficiency", buildsOn: [
    { slug: "12-lora", reason: "Trains low-rank adapters while storing the frozen base model in four bits per weight." },
  ] },
  "29-speculative-decoding": { title: "Speculative decoding", cluster: "efficiency", buildsOn: [
    { slug: "05-transformer", reason: "Uses parallel scoring of drafted prefixes to speed up autoregressive Transformer decoding." },
  ] },
  "30-vit": { title: "Vision Transformer", cluster: "vision", buildsOn: [
    { slug: "05-transformer", reason: "Applies the original Transformer encoder and its global self-attention to a sequence of image patches." },
    { slug: "06-bert", reason: "Adopts BERT’s learned classification token so the encoder can produce one representation for the entire input." },
  ] },
  "31-clip": { title: "CLIP", cluster: "vision", buildsOn: [
    { slug: "30-vit", reason: "Uses the Vision Transformer as one of its image encoder architectures." },
    { slug: "05-transformer", reason: "Uses a Transformer to encode the captions and class prompts into vectors." },
    { slug: "08-gpt3", reason: "Extends the zero-shot prompting idea to vision by using natural language to specify the classes." },
  ] },
  "32-ddpm": { title: "DDPM", cluster: "vision", buildsOn: [
    { slug: "05-transformer", reason: "Uses the Transformer’s sinusoidal position embeddings to tell the denoiser the time step and applies self-attention to image features." },
  ] },
  "33-latent-diffusion": { title: "Latent Diffusion", cluster: "vision", buildsOn: [
    { slug: "32-ddpm", reason: "Moves DDPM’s Gaussian noising and learned reverse process from pixels to an autoencoder’s latent grid." },
    { slug: "31-clip", reason: "Continues the vision–language thread with prompt-conditioned generation, and the later Stable Diffusion v1 release uses CLIP’s text encoder." },
    { slug: "05-transformer", reason: "Uses the Transformer’s cross-attention to let U-Net image features query encoded text tokens." },
  ] },
  "35-classifier-free-guidance": { title: "Classifier-Free Guidance", cluster: "vision", buildsOn: [
    { slug: "32-ddpm", reason: "Guidance combines the noise predictions used in DDPM’s reverse diffusion steps." },
  ] },
  "34-dit": { title: "Diffusion Transformer", cluster: "vision", buildsOn: [
    { slug: "30-vit", reason: "Uses ViT’s patch projection and self-attention to process a spatial grid as a token sequence." },
    { slug: "33-latent-diffusion", reason: "Performs denoising in the spatial latent grid of a pretrained autoencoder." },
    { slug: "32-ddpm", reason: "Learns to predict Gaussian noise at a given diffusion timestep for repeated reverse updates." },
  ] },
  "36-ddim": { title: "DDIM", cluster: "vision", buildsOn: [
    { slug: "32-ddpm", reason: "Reuses DDPM’s noise-prediction training objective while changing the sampling transitions." },
    { slug: "33-latent-diffusion", reason: "On the reading path, Latent Diffusion explains the compressed space in which a DDIM sampler can operate." },
    { slug: "34-dit", reason: "DiT illustrates how a Transformer can supply the noise prediction that a DDIM update consumes." },
    { slug: "35-classifier-free-guidance", reason: "Classifier-free guidance illustrates how a conditional prediction can be adjusted before a DDIM update." },
  ] },
  "37-controlnet": { title: "ControlNet", cluster: "vision", buildsOn: [
    { slug: "33-latent-diffusion", reason: "Stable Diffusion supplies the pretrained latent denoiser and the U-Net features that ControlNet corrects." },
    { slug: "35-classifier-free-guidance", reason: "Classifier-free guidance explains why placing the spatial condition in one or both noise predictions changes its influence." },
    { slug: "34-dit", reason: "DiT’s adaLN-Zero is a parallel example of initializing a residual path to zero so it preserves the starting computation." },
  ] },
  "38-flow-matching": { title: "Flow Matching", cluster: "vision", buildsOn: [
    { slug: "32-ddpm", reason: "DDPM’s variance-preserving Gaussian corruption illustrates a diffusion probability path that Flow Matching can learn." },
    { slug: "36-ddim", reason: "DDIM’s deterministic sampling gives context for using an ODE to turn noise into data." },
  ] },
  "39-rectified-flow": { title: "Rectified Flow", cluster: "vision", buildsOn: [
    { slug: "38-flow-matching", reason: "Flow Matching explains how regression on per-pair velocities learns a single field for the whole distribution." },
    { slug: "36-ddim", reason: "DDIM introduces deterministic sampling and the trade-off between solver steps and sample quality." },
  ] },
  "40-consistency-models": { title: "Consistency Models", cluster: "vision", buildsOn: [
    { slug: "36-ddim", reason: "DDIM introduces deterministic diffusion sampling, which gives context for tracing an ODE from noise to data." },
    { slug: "38-flow-matching", reason: "Flow Matching explains the velocity field and probability path behind ODE-based generation." },
    { slug: "39-rectified-flow", reason: "Rectified Flow introduces endpoint distillation as a way to turn an integrated flow into a direct prediction." },
  ] },
  "41-score-sde": { title: "Score SDEs", cluster: "vision", buildsOn: [
    { slug: "32-ddpm", reason: "DDPM provides the discrete Gaussian noising chain that the paper recovers from the variance-preserving SDE." },
  ] },
  "42-edm": { title: "EDM", cluster: "vision", buildsOn: [
    { slug: "41-score-sde", reason: "Score SDE derives the probability flow ODE that EDM rewrites in terms of a denoiser and separates into sampling choices." },
    { slug: "36-ddim", reason: "DDIM supplies a deterministic diffusion sampler with the same noise schedule and signal scaling as EDM in the common coordinates." },
  ] },
  "43-dpm-solver": { title: "DPM-Solver", cluster: "vision", buildsOn: [
    { slug: "41-score-sde", reason: "Score SDE gives the probability flow ODE whose semi-linear structure DPM-Solver exploits." },
    { slug: "36-ddim", reason: "DDIM’s deterministic update is the first-order member of the DPM-Solver family." },
  ] },
  "44-imagen": { title: "Imagen", cluster: "vision", buildsOn: [
    { slug: "32-ddpm", reason: "DDPM introduces iterative learned denoising, which Imagen applies at each image resolution." },
    { slug: "35-classifier-free-guidance", reason: "Imagen uses classifier-free guidance in each stage and stabilizes large weights with dynamic thresholding." },
    { slug: "31-clip", reason: "The paper compares the frozen T5 encoder against a CLIP text encoder pretrained on paired images and text." },
  ] },
  "45-dalle-2": { title: "DALL·E 2", cluster: "vision", buildsOn: [
    { slug: "31-clip", reason: "CLIP supplies the shared space and the image embeddings that the prior learns to sample." },
    { slug: "32-ddpm", reason: "Learned diffusion denoising underlies the continuous prior, decoder, and upsamplers." },
    { slug: "35-classifier-free-guidance", reason: "The priors and decoder train with dropped conditions to enable classifier-free guidance." },
    { slug: "36-ddim", reason: "DDIM inversion recovers a source noise state for image reconstructions and variations." },
  ] },
  "46-glide": { title: "GLIDE", cluster: "vision", buildsOn: [
    { slug: "32-ddpm", reason: "GLIDE extends iterative pixel denoising with a caption as an additional input." },
    { slug: "31-clip", reason: "CLIP supplies the image–caption similarity objective that GLIDE adapts to noisy images." },
    { slug: "35-classifier-free-guidance", reason: "GLIDE combines captioned and empty-caption predictions to guide sampling." },
  ] },
  "47-dreambooth": { title: "DreamBooth", cluster: "vision", buildsOn: [
    { slug: "44-imagen", reason: "DreamBooth personalizes Imagen’s pixel diffusion cascade and adapts its upsamplers to preserve subject details." },
    { slug: "33-latent-diffusion", reason: "The Stable Diffusion experiments apply subject fine-tuning to a denoiser operating in latent space." },
    { slug: "31-clip", reason: "CLIP image and text embeddings supply two distinct measures of subject and prompt fidelity." },
  ] },
  "48-textual-inversion": { title: "Textual Inversion", cluster: "vision", buildsOn: [
    { slug: "33-latent-diffusion", reason: "Textual Inversion reuses the latent denoising objective and freezes the pretrained generator." },
    { slug: "06-bert", reason: "The original LDM uses a BERT text encoder whose input embedding lookup supplies the learned vector." },
    { slug: "31-clip", reason: "The paper uses CLIP embeddings to measure concept likeness and editability." },
  ] },
  "49-ip-adapter": { title: "IP-Adapter", cluster: "vision", buildsOn: [
    { slug: "31-clip", reason: "A frozen CLIP encoder turns the reference image into an embedding." },
    { slug: "33-latent-diffusion", reason: "The adapter extends the frozen latent denoiser’s conditioning cross-attention." },
  ] },
  "58-distribution-matching-distillation": { title: "DMD", cluster: "vision", buildsOn: [
    { slug: "41-score-sde", reason: "Score SDE shows that diffusion denoisers estimate the scores of noised distributions, which DMD uses for its matching gradient." },
    { slug: "42-edm", reason: "Pretrained EDM models are the teachers for the CIFAR-10 and ImageNet experiments and supply the saved pairs." },
    { slug: "33-latent-diffusion", reason: "The text-to-image experiments distill Stable Diffusion v1.5, a latent diffusion model." },
    { slug: "35-classifier-free-guidance", reason: "For text-to-image distillation, the real score and the saved pairs come from the guided teacher." },
  ] },
  "57-adversarial-diffusion-distillation": { title: "SDXL-Turbo", cluster: "vision", buildsOn: [
    { slug: "54-sdxl", reason: "ADD-XL uses the pretrained SDXL architecture and weights as the basis for its student and teacher." },
    { slug: "33-latent-diffusion", reason: "The image generator denoises compressed image representations and decodes them to pixels." },
  ] },
  "56-latent-consistency-models": { title: "LCM", cluster: "vision", buildsOn: [
    { slug: "40-consistency-models", reason: "Consistency distillation teaches predictions from one trajectory to agree on its clean endpoint." },
    { slug: "33-latent-diffusion", reason: "Stable Diffusion supplies the teacher and the compressed image space." },
    { slug: "35-classifier-free-guidance", reason: "Guided teacher predictions define the trajectories the student learns." },
    { slug: "36-ddim", reason: "DDIM estimates the less noisy member of each training pair in the main experiments." },
  ] },
  "55-sd3": { title: "SD3", cluster: "vision", buildsOn: [
    { slug: "39-rectified-flow", reason: "Rectified Flow supplies the straight noise–data interpolation used in training." },
    { slug: "38-flow-matching", reason: "Flow Matching explains how to train a velocity field using regression on per-pair targets." },
    { slug: "34-dit", reason: "DiT supplies the transformer backbone and patch representation that SD3 extends to two streams." },
    { slug: "33-latent-diffusion", reason: "Latent Diffusion introduces generation in an autoencoder’s compressed image space." },
    { slug: "54-sdxl", reason: "SDXL provides precedents for pairing two CLIP encoders and grouping training images by canvas shape." },
    { slug: "31-clip", reason: "CLIP supplies pretrained text features used to condition generation." },
  ] },
  "54-sdxl": { title: "SDXL", cluster: "vision", buildsOn: [
    { slug: "33-latent-diffusion", reason: "SDXL performs text-conditioned denoising in the compressed space of an autoencoder." },
    { slug: "35-classifier-free-guidance", reason: "SDXL uses classifier-free guidance to strengthen the prompt’s influence during sampling." },
    { slug: "31-clip", reason: "CLIP ViT-L and OpenCLIP ViT-bigG supply SDXL’s text features." },
    { slug: "53-sdedit", reason: "The optional refiner adds noise to the base latent and denoises it using SDEdit’s approach." },
  ] },
  "53-sdedit": { title: "SDEdit", cluster: "vision", buildsOn: [
    { slug: "41-score-sde", reason: "SDEdit starts the score-based reverse diffusion process from a noised guide at an intermediate time." },
  ] },
  "52-null-text-inversion": { title: "Null-text Inversion", cluster: "vision", buildsOn: [
    { slug: "51-prompt-to-prompt", reason: "The reconstructed source run supplies the attention maps for prompt-based editing." },
    { slug: "36-ddim", reason: "DDIM inversion supplies the starting noise and intermediate pivot targets." },
    { slug: "35-classifier-free-guidance", reason: "Tuning the unconditional branch steers the guided reconstruction at each step." },
    { slug: "33-latent-diffusion", reason: "Stable Diffusion encodes the photo into the latent space used for the inversion and reconstruction." },
  ] },
  "51-prompt-to-prompt": { title: "Prompt-to-Prompt", cluster: "vision", buildsOn: [
    { slug: "44-imagen", reason: "Prompt-to-Prompt intervenes in the text attention of Imagen’s base denoiser." },
    { slug: "33-latent-diffusion", reason: "The public implementation edits text-conditioned spatial features in a latent denoiser." },
    { slug: "35-classifier-free-guidance", reason: "Guidance strength affects the trade-off between reconstruction and editability." },
    { slug: "36-ddim", reason: "Deterministic DDIM supplies the inversion procedure for real images." },
  ] },
  "50-instructpix2pix": { title: "InstructPix2Pix", cluster: "vision", buildsOn: [
    { slug: "51-prompt-to-prompt", reason: "InstructPix2Pix adapts shared attention to render before-and-after training pairs." },
    { slug: "08-gpt3", reason: "Fine-tuned GPT-3 writes instructions and revised captions for the synthetic dataset." },
    { slug: "31-clip", reason: "CLIP embeddings help filter generated image pairs and measure the direction of their edits." },
    { slug: "33-latent-diffusion", reason: "The editor adapts a pretrained latent denoiser by adding source channels to its first convolution." },
    { slug: "35-classifier-free-guidance", reason: "The sampler extends conditional prediction differences to separately scale the image and text contributions." },
  ] },
};

export const graphEdges = Object.entries(paperGraph).flatMap(([to, entry]) =>
  entry.buildsOn.map(({ slug, reason }) => ({ from: slug, to, reason })),
);

function graphDepths() {
  const slugs = new Set(papers.map((paper) => paper.slug));
  const depths = new Map<string, number>();
  const visiting = new Set<string>();

  function visit(slug: string): number {
    if (!slugs.has(slug)) throw new Error(`Unknown paper in graph: ${slug}`);
    if (!Object.hasOwn(paperGraph, slug)) throw new Error(`Missing graph entry: ${slug}`);
    if (visiting.has(slug)) throw new Error(`Cycle in paper graph at ${slug}`);
    const knownDepth = depths.get(slug);
    if (knownDepth !== undefined) return knownDepth;
    visiting.add(slug);
    const depth = Math.max(0, ...paperGraph[slug].buildsOn.map((edge) => 1 + visit(edge.slug)));
    visiting.delete(slug);
    depths.set(slug, depth);
    return depth;
  }

  for (const slug of [...slugs, ...Object.keys(paperGraph)]) visit(slug);
  return depths;
}

const depths = graphDepths();

export const graphNodes = papers.map(({ slug, number, hook }) => ({
  slug, number, hook, title: paperGraph[slug].title, cluster: paperGraph[slug].cluster,
  depth: depths.get(slug)!,
})).sort((a, b) => a.depth - b.depth || a.number - b.number);

export type GraphNode = (typeof graphNodes)[number];
export type GraphEdge = (typeof graphEdges)[number];
