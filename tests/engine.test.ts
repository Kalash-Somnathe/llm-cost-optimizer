import { describe, it, expect } from "vitest";
import { evaluateLine, evaluateReport, COMMITTED_DISCOUNT } from "@/lib/engine/costEngine";
import { getModel } from "@/lib/pricing/catalog";
import { effectiveTier, type WorkloadLine } from "@/lib/types";

// A reusable base line; individual tests override only what they exercise.
function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    label: "support chat",
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 10_000,
    avgInputTokens: 1_000,
    avgOutputTokens: 500,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0.5,
    batchableShare: 0.2,
    ...overrides,
  };
}

describe("cost engine", () => {
  it("computes current monthly cost from published per-token prices", () => {
    // gpt-4o: $2.50 in / $10 out per 1M. 10k req * (1000*2.5 + 500*10)/1e6 = 10k * 0.0075 = $75.
    const r = evaluateLine(line({ cachedPrefixShare: 0, batchableShare: 0, quality: "frontier" }));
    expect(r.currentMonthly).toBeCloseTo(75, 2);
  });

  it("recommends the cheapest model that still meets the quality bar", () => {
    const r = evaluateLine(line({ quality: "good_enough" }));
    // Must not drop below the mid tier for a "good_enough" requirement.
    expect(["mid", "frontier"]).toContain(r.recommendedModel.tier);
    // And it must be no more expensive than the current model on a per-month basis.
    expect(r.recommendedModel.inputPerM).toBeLessThanOrEqual(r.currentModel.inputPerM + 1e-9);
  });

  it("never downgrades below frontier when quality must stay frontier, and does not route", () => {
    const r = evaluateLine(line({ quality: "frontier" }));
    expect(r.recommendedModel.tier).toBe("frontier");
    expect(r.routingTarget).toBeNull();
    expect(r.leverSavings.routing).toBe(0);
  });

  it("PROOF: per-lever savings sum exactly to total savings (no double counting)", () => {
    const r = evaluateLine(line());
    const summed =
      r.leverSavings.downgrade +
      r.leverSavings.routing +
      r.leverSavings.batch +
      r.leverSavings.caching +
      r.leverSavings.committed;
    // Levers partition the total drop; the only gap is cent rounding of five terms.
    expect(summed).toBeCloseTo(r.monthlySavings, 1);
    expect(r.currentMonthly - r.optimisedMonthly).toBeCloseTo(r.monthlySavings, 2);
  });

  it("gives no caching savings when there is no repeated prefix", () => {
    const r = evaluateLine(line({ cachedPrefixShare: 0 }));
    expect(r.leverSavings.caching).toBe(0);
  });

  it("gives no caching savings on a model with no cache tier (e.g. Ministral), even with a prefix", () => {
    // Already on the cheapest list-price model, which has no published cache price.
    const r = evaluateLine(
      line({ modelId: "ministral-3-3b", provider: "mistral", quality: "cheapest", avgInputTokens: 4_000, avgOutputTokens: 100, cachedPrefixShare: 0.8, batchableShare: 0 }),
    );
    expect(r.recommendedModel.id).toBe("ministral-3-3b");
    expect(r.recommendedModel.cachedInputPerM).toBeUndefined();
    expect(r.leverSavings.caching).toBe(0);
  });

  it("picks a model that is cheaper to run with caching over one with a lower list price", () => {
    // Ministral 3 (3B) has the lowest list price here but no cache price. With 90% of a long
    // input repeated, a cache-capable small model costs less to actually run, so it wins.
    const r = evaluateLine(
      line({ quality: "cheapest", avgInputTokens: 4_000, avgOutputTokens: 20, cachedPrefixShare: 0.9, batchableShare: 0 }),
    );
    expect(r.recommendedModel.id).not.toBe("ministral-3-3b");
    expect(r.recommendedModel.cachedInputPerM).toBeDefined();
    expect(r.leverSavings.caching).toBeGreaterThan(0);
  });

  it("never recommends a model whose list price is higher than today's", () => {
    // A cache-heavy line on the cheapest model must not be "downgraded" to a pricier one.
    const r = evaluateLine(
      line({ modelId: "ministral-3-3b", provider: "mistral", quality: "cheapest", avgInputTokens: 4_000, avgOutputTokens: 20, cachedPrefixShare: 0.9, batchableShare: 0 }),
    );
    expect(r.leverSavings.downgrade).toBeGreaterThanOrEqual(0);
  });

  it("gives no batch savings when nothing can wait", () => {
    const r = evaluateLine(line({ batchableShare: 0 }));
    expect(r.leverSavings.batch).toBe(0);
  });

  it("applies the committed-use discount last, as 20% of the post-lever cost", () => {
    const r = evaluateLine(line());
    // committed savings = optimised * (d / (1 - d)); with d = 0.2 that is optimised * 0.25.
    const expected = (r.optimisedMonthly * COMMITTED_DISCOUNT) / (1 - COMMITTED_DISCOUNT);
    expect(r.leverSavings.committed).toBeCloseTo(expected, 1);
  });

  it("flags an already-efficient setup honestly instead of inventing savings", () => {
    // Already on the cheapest small model, nothing cacheable or batchable.
    const r = evaluateLine(
      line({ modelId: "ministral-3-3b", provider: "mistral", quality: "cheapest", cachedPrefixShare: 0, batchableShare: 0, avgInputTokens: 4_000, avgOutputTokens: 100 }),
    );
    expect(r.leverSavings.downgrade).toBeGreaterThanOrEqual(0);
    expect(r.recommendedModel.id).toBe("ministral-3-3b");
  });

  it("aggregates a multi-line report and bands savings for the CTA", () => {
    const report = evaluateReport([
      line({ id: "a", requestsPerMonth: 40_000, avgInputTokens: 3_000, avgOutputTokens: 400, modelId: "gpt-4o" }),
      line({ id: "b", label: "nightly tagging", requestsPerMonth: 200_000, avgInputTokens: 800, avgOutputTokens: 40, modelId: "claude-opus-5-5", provider: "anthropic", taskType: "classification", quality: "cheapest", batchableShare: 1 }),
    ]);
    expect(report.lines).toHaveLength(2);
    expect(report.currentMonthly).toBeGreaterThan(report.optimisedMonthly);
    expect(["none", "small", "large"]).toContain(report.savingsBand);
    // Report totals reconcile with the sum of its lines.
    const lineSum = report.lines.reduce((a, r) => a + r.optimisedMonthly, 0);
    expect(report.optimisedMonthly).toBeCloseTo(lineSum, 1);
  });

  it("lets a small model satisfy 'good enough' only on the tasks its provider names it for", () => {
    const classification = evaluateLine(line({ taskType: "classification", quality: "good_enough", cachedPrefixShare: 0, batchableShare: 0 }));
    expect(classification.recommendedModel.tier).toBe("small");

    const code = evaluateLine(line({ taskType: "code", quality: "good_enough", cachedPrefixShare: 0, batchableShare: 0 }));
    expect(code.recommendedModel.tier).not.toBe("small");
  });

  it("moves a small model up to mid only on the task types its provider names it for", () => {
    const flashLite = getModel("gemini-3.5-flash-lite")!;
    const haiku = getModel("claude-haiku-5-5")!;
    const opus = getModel("claude-opus-5-5")!;
    expect(effectiveTier(flashLite, "summarisation")).toBe("mid");
    expect(effectiveTier(flashLite, "classification")).toBe("mid");
    expect(effectiveTier(flashLite, "code")).toBe("small");
    expect(effectiveTier(haiku, "classification")).toBe("mid");
    expect(effectiveTier(haiku, "summarisation")).toBe("small");
    expect(effectiveTier(opus, "classification")).toBe("frontier");
  });
});
