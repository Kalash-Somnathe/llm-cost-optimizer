import { describe, expect, it } from "vitest";
import { validateIntakeOutput } from "@/lib/intake/schema";

describe("validateIntakeOutput", () => {
  it("accepts a valid extracted workload and preserves inferred flags", () => {
    const res = validateIntakeOutput({
      lines: [
        {
          label: "Support chat bot",
          provider: "openai",
          modelId: "gpt-4o",
          requestsPerMonth: 40000,
          avgInputTokens: 3500,
          avgOutputTokens: 300,
          taskType: "chat",
          quality: "good_enough",
          cachedPrefixShare: 0.7,
          batchableShare: 0,
          inferred: ["avgInputTokens", "quality"],
        },
      ],
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.items).toHaveLength(1);
    const first = res.items[0];
    expect(first).toBeDefined();
    expect(first?.line.modelId).toBe("gpt-4o");
    expect(first?.inferred.avgInputTokens).toBe(true);
    expect(first?.inferred.quality).toBe(true);
    expect(first?.inferred.requestsPerMonth).toBeUndefined();
  });

  it("rejects out-of-range share values", () => {
    const res = validateIntakeOutput({
      lines: [
        {
          label: "Ticket tagger",
          provider: "openai",
          modelId: "gpt-4o",
          requestsPerMonth: 10000,
          avgInputTokens: 500,
          avgOutputTokens: 50,
          taskType: "classification",
          quality: "cheapest",
          cachedPrefixShare: 1.5,
          batchableShare: 0.2,
          inferred: [],
        },
      ],
    });

    expect(res.ok).toBe(false);
  });

  it("rejects missing required fields and wrong types", () => {
    const res = validateIntakeOutput({
      lines: [
        {
          label: "Code helper",
          provider: "anthropic",
          modelId: "claude-sonnet-5-5",
          requestsPerMonth: "fifty thousand",
          taskType: "code",
        },
      ],
    });

    expect(res.ok).toBe(false);
  });

  it("rejects unknown model ids and provider mismatches", () => {
    const unknown = validateIntakeOutput({
      lines: [
        {
          label: "Bot",
          provider: "openai",
          modelId: "gpt-does-not-exist",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          quality: "good_enough",
          cachedPrefixShare: 0,
          batchableShare: 0,
          inferred: [],
        },
      ],
    });
    expect(unknown.ok).toBe(false);

    const mismatch = validateIntakeOutput({
      lines: [
        {
          label: "Bot",
          provider: "anthropic",
          modelId: "gpt-4o",
          requestsPerMonth: 1000,
          avgInputTokens: 500,
          avgOutputTokens: 100,
          taskType: "chat",
          quality: "good_enough",
          cachedPrefixShare: 0,
          batchableShare: 0,
          inferred: [],
        },
      ],
    });
    expect(mismatch.ok).toBe(false);
  });
});
