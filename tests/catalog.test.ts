import { describe, it, expect } from "vitest";
import { MODELS, getModel, modelsByProvider } from "@/lib/pricing/catalog";
import type { Provider } from "@/lib/types";

describe("pricing catalog", () => {
  it("has positive, well-formed prices for every model", () => {
    for (const m of MODELS) {
      expect(m.inputPerM).toBeGreaterThan(0);
      expect(m.outputPerM).toBeGreaterThan(0);
      if (m.cachedInputPerM !== undefined) {
        // A cache hit must be cheaper than a fresh input token, or it is not a discount.
        expect(m.cachedInputPerM).toBeLessThan(m.inputPerM);
      }
      expect(m.priceChecked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("covers flagship, mid, and smallest tiers for each full provider", () => {
    // Groq is included only as the required open-weight provider; DeepSeek ships a two-model
    // lineup (chat/reasoner). Both are documented exceptions in MODEL_TIERS.md.
    const fullProviders: Provider[] = ["openai", "anthropic", "google", "mistral"];
    for (const p of fullProviders) {
      const tiers = new Set(modelsByProvider(p).map((m) => m.tier));
      expect(tiers.has("frontier")).toBe(true);
      expect(tiers.has("mid")).toBe(true);
      expect(tiers.has("small")).toBe(true);
    }
  });

  it("includes all six required providers", () => {
    const providers = new Set(MODELS.map((m) => m.provider));
    for (const p of ["openai", "anthropic", "google", "mistral", "deepseek", "groq"]) {
      expect(providers.has(p as Provider)).toBe(true);
    }
  });

  it("resolves models by id", () => {
    expect(getModel("gpt-4o")?.label).toBe("GPT-4o");
    expect(getModel("does-not-exist")).toBeUndefined();
  });
});
