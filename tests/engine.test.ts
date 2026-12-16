import { describe, it, expect } from "vitest";
import { evaluateLine, evaluateReport, COMMITTED_DISCOUNT } from "@/lib/engine/costEngine";
import type { WorkloadLine } from "@/lib/types";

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

  it("gives no caching savings on a model with no cache tier (e.g. Groq), even with a prefix", () => {
    // quality "cheapest" lets the engine pick the cheapest small model; for an input-heavy
    // mix that is the Groq Llama 8B model, which has no prompt-caching tier.
    const r = evaluateLine(
      line({ quality: "cheapest", avgInputTokens: 4_000, avgOutputTokens: 100, cachedPrefixShare: 0.8, batchableShare: 0 }),
    );
    expect(r.recommendedModel.cachedInputPerM).toBeUndefined();
    expect(r.leverSavings.caching).toBe(0);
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
      line({ modelId: "llama-3.1-8b-instant", provider: "groq", quality: "cheapest", cachedPrefixShare: 0, batchableShare: 0, avgInputTokens: 4_000, avgOutputTokens: 100 }),
    );
    expect(r.leverSavings.downgrade).toBeGreaterThanOrEqual(0);
    expect(r.recommendedModel.id).toBe("llama-3.1-8b-instant");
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
});
