import type { Model, Provider } from "@/lib/types";

// Published list prices, USD per 1M tokens, verified against official pricing pages.
// Full source list + check dates live in PRICING_SOURCES.md. Tier placements + their
// benchmark sources live in MODEL_TIERS.md. Every price below was read from the
// official page on the date in CHECKED; none is provisional.

const CHECKED = "2026-12-17";

export const MODELS: Model[] = [
  // ---------- OpenAI ----------
  { id: "gpt-6.3-astra", label: "GPT-6.3 Astra", provider: "openai", tier: "frontier",
    inputPerM: 8, outputPerM: 40, cachedInputPerM: 0.4, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gpt-6.2-sol", label: "GPT-6.2 Sol", provider: "openai", tier: "mid",
    inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.1, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gpt-6.1-terra", label: "GPT-6.1 Terra", provider: "openai", tier: "mid",
    inputPerM: 1, outputPerM: 5, cachedInputPerM: 0.05, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gpt-6-luna", label: "GPT-6 Luna", provider: "openai", tier: "small",
    inputPerM: 0.1, outputPerM: 0.5, cachedInputPerM: 0.01, batchDiscount: 0.5, priceChecked: CHECKED,
    strongFor: ["classification"] }, // OpenAI: "focused, high-volume tasks"
  // Previous generation: still listed and still what many teams actually run today, but OpenAI's
  // current guidance points to GPT-6.x, so these are placed a tier below the current flagship.
  { id: "gpt-4o", label: "GPT-4o", provider: "openai", tier: "mid",
    inputPerM: 2.5, outputPerM: 10, cachedInputPerM: 1.25, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gpt-4o-mini", label: "GPT-4o mini", provider: "openai", tier: "small",
    inputPerM: 0.15, outputPerM: 0.6, cachedInputPerM: 0.075, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gpt-4.1", label: "GPT-4.1", provider: "openai", tier: "mid",
    inputPerM: 2, outputPerM: 8, cachedInputPerM: 0.5, batchDiscount: 0.5, priceChecked: CHECKED },

  // ---------- Anthropic ----------
  { id: "claude-fable-5-2", label: "Claude Fable 5.2", provider: "anthropic", tier: "frontier",
    inputPerM: 8, outputPerM: 40, cachedInputPerM: 0.2, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "claude-opus-5-5", label: "Claude Opus 5.5", provider: "anthropic", tier: "frontier",
    inputPerM: 4, outputPerM: 20, cachedInputPerM: 0.2, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5", provider: "anthropic", tier: "mid",
    inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.1, batchDiscount: 0.5, priceChecked: CHECKED },
  // Prompts over 100k tokens are billed at higher rates; this row is the up-to-100k price.
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5", provider: "anthropic", tier: "small",
    inputPerM: 0.1, outputPerM: 0.5, cachedInputPerM: 0.01, batchDiscount: 0.5, priceChecked: CHECKED,
    strongFor: ["classification"] }, // Anthropic: "classification, extraction, and routing"

  // ---------- Google (Gemini) ----------
  // Gemini 4 caching is implicit only (no guaranteed hit), and cache writes start costing
  // 1.25x input from 12 Jan 2027; the read price below is what a hit costs.
  { id: "gemini-4-carbon", label: "Gemini 4 Carbon", provider: "google", tier: "frontier",
    inputPerM: 4, outputPerM: 20, cachedInputPerM: 0.2, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gemini-4-neon", label: "Gemini 4 Neon", provider: "google", tier: "frontier",
    inputPerM: 3, outputPerM: 15, cachedInputPerM: 0.15, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen", provider: "google", tier: "mid",
    inputPerM: 1.5, outputPerM: 7.5, cachedInputPerM: 0.075, batchDiscount: 0.5, priceChecked: CHECKED },
  // 3.8 Flash is on an introductory rate until 31 Dec 2026, then $1.50 / $7.50 (cache $0.15).
  { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash", provider: "google", tier: "mid",
    inputPerM: 0.75, outputPerM: 3.75, cachedInputPerM: 0.075, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite", provider: "google", tier: "small",
    inputPerM: 0.3, outputPerM: 2.5, cachedInputPerM: 0.03, batchDiscount: 0.5, priceChecked: CHECKED,
    strongFor: ["classification", "summarisation"] }, // Google: summarization and structured JSON extraction
  { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite", provider: "google", tier: "small",
    inputPerM: 0.1, outputPerM: 0.4, cachedInputPerM: 0.01, batchDiscount: 0.5, priceChecked: CHECKED },

  // ---------- Mistral ----------
  { id: "mistral-large-4", label: "Mistral Large 4", provider: "mistral", tier: "frontier",
    inputPerM: 0.7, outputPerM: 2.1, cachedInputPerM: 0.07, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "mistral-small-4", label: "Mistral Small 4", provider: "mistral", tier: "mid",
    inputPerM: 0.15, outputPerM: 0.6, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "ministral-3-3b", label: "Ministral 3 (3B)", provider: "mistral", tier: "small",
    inputPerM: 0.1, outputPerM: 0.1, batchDiscount: 0.5, priceChecked: CHECKED },

  // ---------- DeepSeek ----------
  // DeepSeek publishes peak and off-peak rates (off-peak is half). We use the PEAK rate so a
  // recommendation to move to DeepSeek never overstates the saving. Two-model lineup, no mid tier.
  // No batch tier is published.
  { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro", provider: "deepseek", tier: "frontier",
    inputPerM: 1.32, outputPerM: 3.96, cachedInputPerM: 0.044, priceChecked: CHECKED },
  { id: "deepseek-flash", label: "DeepSeek V4.1 Flash", provider: "deepseek", tier: "small",
    inputPerM: 0.3, outputPerM: 1.2, cachedInputPerM: 0.006, priceChecked: CHECKED },

  // ---------- Groq (open-weight, hosted) ----------
  // Groq's Llama 3.x models are "contact sales" only, so the self-serve open-weight models are used.
  // Prompt caching (50% off cached input) and batch (50% off) are published for the GPT-OSS models.
  { id: "openai/gpt-oss-120b", label: "GPT-OSS 120B (Groq)", provider: "groq", tier: "mid",
    inputPerM: 0.33, outputPerM: 0.71, cachedInputPerM: 0.165, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "openai/gpt-oss-20b", label: "GPT-OSS 20B (Groq)", provider: "groq", tier: "small",
    inputPerM: 0.17, outputPerM: 0.36, cachedInputPerM: 0.085, batchDiscount: 0.5, priceChecked: CHECKED },
];

const BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): Model | undefined {
  return BY_ID.get(id);
}

export function modelsByProvider(provider: Provider): Model[] {
  return MODELS.filter((m) => m.provider === provider);
}

export const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (Llama)",
};
