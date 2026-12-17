// Domain types shared by the pricing catalog, the cost engine, and the API layer.

export type Provider =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type TaskType =
  | "chat"
  | "classification" // classification / extraction
  | "summarisation"
  | "code"
  | "rag" // RAG / Q&A
  | "agentic"; // agentic / multi-step

// Quality requirement a user sets per workload line.
export type QualityRequirement = "frontier" | "good_enough" | "cheapest";

// Quality tier a model occupies for a given task type. Ordered worst -> best.
export type QualityTier = "small" | "mid" | "frontier";

export const QUALITY_TIER_RANK: Record<QualityTier, number> = {
  small: 0,
  mid: 1,
  frontier: 2,
};

// Minimum tier that satisfies each quality requirement.
export const REQUIREMENT_MIN_TIER: Record<QualityRequirement, QualityTier> = {
  frontier: "frontier",
  good_enough: "mid",
  cheapest: "small",
};

// A model and its published per-token prices. All prices are USD per 1M tokens.
export interface Model {
  id: string; // provider API id, e.g. "gpt-4o-mini"
  label: string; // human name, e.g. "GPT-4o mini"
  provider: Provider;
  tier: QualityTier;
  inputPerM: number;
  outputPerM: number;
  // Price to READ a cached prefix (cache hit). undefined => provider/model has no caching.
  cachedInputPerM?: number;
  // Discount multiplier on the whole request for 24h batch jobs (e.g. 0.5 = 50% off).
  // undefined => no batch tier.
  batchDiscount?: number;
  // Source + date the price was verified, for PRICING_SOURCES.md traceability.
  priceChecked: string; // ISO date
  // true when the figure needs re-verification before launch (volatile / incomplete source).
  priceProvisional?: boolean;
  // Task types the provider's own documentation names this small model for (see MODEL_TIERS.md).
  // On those tasks a small model counts as mid tier; on every other task it stays small.
  strongFor?: TaskType[];
}

/** The tier a model holds for one task type. Only a small model can move, and only up to mid. */
export function effectiveTier(model: Pick<Model, "tier" | "strongFor">, task: TaskType): QualityTier {
  if (model.tier === "small" && model.strongFor?.includes(task)) return "mid";
  return model.tier;
}

// One line of a user's workload.
export interface WorkloadLine {
  id: string;
  label: string; // e.g. "support chat bot"
  provider: Provider;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  // Fraction (0..1) of input tokens that are a repeated prefix (system prompt / shared context).
  cachedPrefixShare: number;
  // Fraction (0..1) of requests that can wait up to 24h (eligible for batch pricing).
  batchableShare: number;
}

// Which fields on an intake-extracted line were inferred by the LLM vs. given.
export type InferredFlags = Partial<Record<keyof WorkloadLine, boolean>>;
