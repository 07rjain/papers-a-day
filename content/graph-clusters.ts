export const clusters = {
  embeddings: { label: "Word embeddings", color: "var(--dv-0)" },
  sequence: { label: "Sequence models", color: "var(--dv-1)" },
  language: { label: "Transformers & language models", color: "var(--dv-2)" },
  scaling: { label: "Scaling", color: "var(--dv-3)" },
  alignment: { label: "Alignment & RLHF", color: "var(--dv-4)" },
  reasoning: { label: "Reasoning & prompting", color: "var(--dv-5)" },
  tools: { label: "Tools & retrieval", color: "var(--dv-negative)" },
  efficiency: { label: "Model efficiency", color: "var(--map-efficiency)" },
  architecture: { label: "Alternative architectures", color: "var(--map-architecture)" },
  vision: { label: "Vision", color: "var(--map-vision)" },
};

export type Cluster = keyof typeof clusters;
