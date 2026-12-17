import { QUALITY_TIER_RANK, effectiveTier, type Model, type WorkloadLine } from "@/lib/types";

const TIER_NAME = { small: "small", mid: "mid", frontier: "frontier" } as const;

export function tierName(model: Model): string {
  return TIER_NAME[model.tier];
}

/**
 * One plain sentence or two on what you give up by taking this option.
 * Deterministic: built only from the catalog and the line, never from an LLM.
 */
export function tradeOff(option: Model, current: Model, line: WorkloadLine): string {
  if (option.id === current.id) {
    return "Your current model. No migration needed.";
  }

  const notes: string[] = [];

  const o = QUALITY_TIER_RANK[effectiveTier(option, line.taskType)];
  const c = QUALITY_TIER_RANK[effectiveTier(current, line.taskType)];
  if (o < c) {
    notes.push("A tier below today's model: test it on your own examples first.");
  } else if (o === c) {
    notes.push("Same quality tier as today's model.");
  } else {
    notes.push("A higher tier than today's model, so quality should not drop.");
  }

  if (option.provider !== current.provider) {
    notes.push("Switches provider: new SDK, billing and rate limits.");
  }

  if (line.cachedPrefixShare > 0 && option.cachedInputPerM === undefined) {
    notes.push("No prompt-cache price, so caching saves nothing here.");
  }

  if (option.priceProvisional) {
    notes.push("Price is provisional.");
  }

  return notes.join(" ");
}
