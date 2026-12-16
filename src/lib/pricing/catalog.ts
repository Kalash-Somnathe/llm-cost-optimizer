import type { Model, Provider } from "@/lib/types";

// Published list prices, USD per 1M tokens, verified against official pricing pages.
// Full source list + check dates live in PRICING_SOURCES.md. Tier placements + their
// benchmark sources live in MODEL_TIERS.md. Entries marked priceProvisional need a
// re-check before launch (volatile pricing or a figure the official page did not render cleanly).

const CHECKED = "2026-12-17";

export const MODELS: Model[] = [
  // ---------- OpenAI ----------
  { id: "gpt-6.3-astra", label: "GPT-6.3 Astra", provider: "openai", tier: "frontier",
    inputPerM: 8, outputPerM: 40, cachedInputPerM: 0.4, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gpt-6.1-terra", label: "GPT-6.1 Terra", provider: "openai", tier: "mid",
    inputPerM: 1, outputPerM: 5, cachedInputPerM: 0.05, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gpt-6-luna", label: "GPT-6 Luna", provider: "openai", tier: "small",
    inputPerM: 0.1, outputPerM: 0.5, cachedInputPerM: 0.01, batchDiscount: 0.5, priceChecked: CHECKED },
  // Legacy GPT-4 family: still listed and still what many teams actually run today.
  { id: "gpt-4o", label: "GPT-4o", provider: "openai", tier: "frontier",
    inputPerM: 2.5, outputPerM: 10, cachedInputPerM: 1.25, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gpt-4o-mini", label: "GPT-4o mini", provider: "openai", tier: "mid",
    inputPerM: 0.15, outputPerM: 0.6, cachedInputPerM: 0.075, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "gpt-4.1", label: "GPT-4.1", provider: "openai", tier: "frontier",
    inputPerM: 2, outputPerM: 8, cachedInputPerM: 0.5, batchDiscount: 0.5, priceChecked: CHECKED },

  // ---------- Anthropic ----------
  { id: "claude-opus-5-5", label: "Claude Opus 5.5", provider: "anthropic", tier: "frontier",
    inputPerM: 4, outputPerM: 20, cachedInputPerM: 0.2, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5", provider: "anthropic", tier: "mid",
    inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.1, batchDiscount: 0.5, priceChecked: CHECKED },
  { id: "claude-haiku-4-5", label: "Claude Haiku 4.5", provider: "anthropic", tier: "small",
    inputPerM: 1, outputPerM: 5, cachedInputPerM: 0.1, batchDiscount: 0.5, priceChecked: CHECKED,
    priceProvisional: true }, // Haiku 5.5 exists; confirm its exact row before launch.

  // ---------- Google (Gemini) ----------
  // Using the 2.5 family: concrete, officially-sourced numbers. Newer 3.x/4 Carbon exist;
  // their flagship output rate did not render cleanly on the page and is deferred (see PRICING_SOURCES.md).
  { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro", provider: "google", tier: "frontier",
    inputPerM: 1.25, outputPerM: 10, cachedInputPerM: 0.31, batchDiscount: 0.5, priceChecked: CHECKED,
    priceProvisional: true },
  { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", provider: "google", tier: "mid",
    inputPerM: 0.3, outputPerM: 2.5, cachedInputPerM: 0.075, batchDiscount: 0.5, priceChecked: CHECKED,
    priceProvisional: true },
  { id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash-Lite", provider: "google", tier: "small",
    inputPerM: 0.1, outputPerM: 0.4, cachedInputPerM: 0.025, batchDiscount: 0.5, priceChecked: CHECKED,
    priceProvisional: true },

  // ---------- Mistral ----------
  { id: "mistral-large-latest", label: "Mistral Large", provider: "mistral", tier: "frontier",
    inputPerM: 2, outputPerM: 6, batchDiscount: 0.5, priceChecked: CHECKED, priceProvisional: true },
  { id: "mistral-medium-latest", label: "Mistral Medium", provider: "mistral", tier: "mid",
    inputPerM: 0.4, outputPerM: 2, batchDiscount: 0.5, priceChecked: CHECKED, priceProvisional: true },
  { id: "mistral-small-latest", label: "Mistral Small", provider: "mistral", tier: "small",
    inputPerM: 0.1, outputPerM: 0.3, batchDiscount: 0.5, priceChecked: CHECKED, priceProvisional: true },

  // ---------- DeepSeek ----------
  // Pricing moved several times in 2026 and has peak/off-peak tiers; list prices below are the
  // standard (off-peak) rate and are provisional. Cache-hit input is dramatically cheaper.
  { id: "deepseek-reasoner", label: "DeepSeek Reasoner", provider: "deepseek", tier: "frontier",
    inputPerM: 0.55, outputPerM: 2.19, cachedInputPerM: 0.14, priceChecked: CHECKED, priceProvisional: true },
  { id: "deepseek-chat", label: "DeepSeek Chat", provider: "deepseek", tier: "mid",
    inputPerM: 0.27, outputPerM: 0.42, cachedInputPerM: 0.028, priceChecked: CHECKED, priceProvisional: true },

  // ---------- Groq (open-weight, hosted) ----------
  // Groq bills flat per-token with no prompt-caching discount tier -> cachedInputPerM omitted.
  { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B (Groq)", provider: "groq", tier: "mid",
    inputPerM: 0.59, outputPerM: 0.79, priceChecked: CHECKED },
  { id: "llama-3.1-8b-instant", label: "Llama 3.1 8B (Groq)", provider: "groq", tier: "small",
    inputPerM: 0.05, outputPerM: 0.08, priceChecked: CHECKED },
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
