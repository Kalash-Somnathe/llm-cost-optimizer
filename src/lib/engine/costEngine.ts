import {
  MODELS,
  getModel,
} from "@/lib/pricing/catalog";
import {
  QUALITY_TIER_RANK,
  REQUIREMENT_MIN_TIER,
  type Model,
  type WorkloadLine,
} from "@/lib/types";

// ---------------------------------------------------------------------------
// Assumptions (documented so recommendations are defensible — see ARCHITECTURE.md):
//  - Meterline committed-use discount: a flat 20% off list price, applied last.
//  - Routing: a share of "easy" requests is sent to the cheapest small-tier model.
//      share = 0 when quality is "frontier", 0.30 for "good_enough", 0.50 for "cheapest".
//  - Levers are applied as a sequential pipeline, each measured as the marginal
//    drop it adds AFTER the previous lever. The per-lever savings therefore sum
//    exactly to (current - optimised): no lever can be double-counted. This is the
//    property proven by the engine tests.
//  - Lever order: downgrade -> routing -> batch -> caching -> committed discount.
// ---------------------------------------------------------------------------

export const COMMITTED_DISCOUNT = 0.2;

export const ROUTING_SHARE: Record<WorkloadLine["quality"], number> = {
  frontier: 0,
  good_enough: 0.3,
  cheapest: 0.5,
};

export type LeverKey =
  | "downgrade"
  | "routing"
  | "caching"
  | "batch"
  | "committed";

export interface ModelOption {
  model: Model;
  monthlyCost: number; // base cost for this line on this model, no other levers
}

export interface LineResult {
  line: WorkloadLine;
  currentModel: Model;
  recommendedModel: Model; // after downgrade
  routingTarget: Model | null;
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  leverSavings: Record<LeverKey, number>;
  topOptions: ModelOption[]; // top 3 eligible models by cost, for the comparison table
  note: string; // one-sentence plain-English reason
}

export interface ReportResult {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  leverSavings: Record<LeverKey, number>; // summed across lines, for the chart
  savingsBand: "none" | "small" | "large"; // drives the results-page CTA
}

const PER_M = 1_000_000;

/** Cost of one request on a model, no caching. USD. */
function perRequest(model: Model, inTok: number, outTok: number): number {
  return (inTok * model.inputPerM + outTok * model.outputPerM) / PER_M;
}

/** Cost of one request when a prefix share of the input is served from cache. USD. */
function perRequestCached(
  model: Model,
  inTok: number,
  outTok: number,
  cachedPrefixShare: number,
): number {
  // No caching tier on this model => the prefix is billed at the normal input rate.
  const cacheRate = model.cachedInputPerM ?? model.inputPerM;
  const cachedTok = inTok * cachedPrefixShare;
  const freshTok = inTok - cachedTok;
  return (
    (freshTok * model.inputPerM + cachedTok * cacheRate + outTok * model.outputPerM) /
    PER_M
  );
}

/** Base monthly cost for a whole line on a given model, no levers. USD. */
function monthlyBase(line: WorkloadLine, model: Model): number {
  return line.requestsPerMonth * perRequest(model, line.avgInputTokens, line.avgOutputTokens);
}

/** Models whose quality tier meets the line's requirement for its task type. */
function eligibleModels(line: WorkloadLine): Model[] {
  const minRank = QUALITY_TIER_RANK[REQUIREMENT_MIN_TIER[line.quality]];
  return MODELS.filter((m) => QUALITY_TIER_RANK[m.tier] >= minRank);
}

/** Cheapest eligible model for this line (the downgrade recommendation). */
function chooseRecommended(line: WorkloadLine, current: Model): Model {
  const eligible = eligibleModels(line);
  let best = current;
  let bestCost = monthlyBase(line, current);
  for (const m of eligible) {
    const cost = monthlyBase(line, m);
    if (cost < bestCost) {
      best = m;
      bestCost = cost;
    }
  }
  return best;
}

/** Cheapest small-tier model, used as the routing target for easy requests. */
function chooseRoutingTarget(line: WorkloadLine): Model | null {
  const small = MODELS.filter((m) => m.tier === "small");
  let best: Model | null = null;
  let bestCost = Infinity;
  for (const m of small) {
    const cost = monthlyBase(line, m);
    if (cost < bestCost) {
      best = m;
      bestCost = cost;
    }
  }
  return best;
}

function roundCents(n: number): number {
  return Math.round(n * 100) / 100;
}

export function evaluateLine(line: WorkloadLine): LineResult {
  const current = getModel(line.modelId);
  if (!current) {
    throw new Error(`Unknown model id: ${line.modelId}`);
  }

  const { avgInputTokens: inTok, avgOutputTokens: outTok, requestsPerMonth: reqs } = line;

  // Lever 1 — downgrade. All later levers price against the recommended model.
  const recommended = chooseRecommended(line, current);

  // Request buckets (disjoint fractions of total requests):
  //   batch   A = batchableShare
  //   routed  R = (1 - batchableShare) * routingShare   -> easy interactive requests
  //   cached  C = (1 - batchableShare) * (1 - routingShare) -> interactive on recommended
  const routeShare = recommended.tier === "small" ? 0 : ROUTING_SHARE[line.quality];
  const routingTarget = routeShare > 0 ? chooseRoutingTarget(line) : null;
  const fBatch = line.batchableShare;
  const fRouted = routingTarget ? (1 - fBatch) * routeShare : 0;
  const fCached = 1 - fBatch - fRouted;

  const perReqRec = perRequest(recommended, inTok, outTok);
  const perReqRecCached = perRequestCached(recommended, inTok, outTok, line.cachedPrefixShare);
  const perReqRoute = routingTarget ? perRequest(routingTarget, inTok, outTok) : perReqRec;
  const batchMult = recommended.batchDiscount ?? 1;

  // Sequential pipeline — each stage is the whole line's cost once that lever is on.
  const current$ = monthlyBase(line, current);
  const afterDowngrade = reqs * perReqRec;
  const afterRouting =
    reqs * (fRouted * perReqRoute + (1 - fRouted) * perReqRec);
  const afterBatch =
    reqs * (fRouted * perReqRoute + fBatch * perReqRec * batchMult + fCached * perReqRec);
  const afterCaching =
    reqs * (fRouted * perReqRoute + fBatch * perReqRec * batchMult + fCached * perReqRecCached);
  const afterCommitted = afterCaching * (1 - COMMITTED_DISCOUNT);

  const leverSavings: Record<LeverKey, number> = {
    downgrade: current$ - afterDowngrade,
    routing: afterDowngrade - afterRouting,
    batch: afterRouting - afterBatch,
    caching: afterBatch - afterCaching,
    committed: afterCaching - afterCommitted,
  };

  const optimised = afterCommitted;
  const monthlySavings = current$ - optimised;

  // Top 3 eligible options by base cost, for the per-line comparison table.
  const topOptions: ModelOption[] = eligibleModels(line)
    .map((m) => ({ model: m, monthlyCost: roundCents(monthlyBase(line, m)) }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);

  return {
    line,
    currentModel: current,
    recommendedModel: recommended,
    routingTarget,
    currentMonthly: roundCents(current$),
    optimisedMonthly: roundCents(optimised),
    monthlySavings: roundCents(monthlySavings),
    annualSavings: roundCents(monthlySavings * 12),
    leverSavings: {
      downgrade: roundCents(leverSavings.downgrade),
      routing: roundCents(leverSavings.routing),
      batch: roundCents(leverSavings.batch),
      caching: roundCents(leverSavings.caching),
      committed: roundCents(leverSavings.committed),
    },
    topOptions,
    note: buildNote(line, current, recommended, monthlySavings),
  };
}

function buildNote(
  line: WorkloadLine,
  current: Model,
  recommended: Model,
  monthlySavings: number,
): string {
  if (recommended.id === current.id && monthlySavings < 1) {
    return `${current.label} is already a sensible fit for this workload; the gains here come from caching and batch, not a model switch.`;
  }
  if (recommended.id !== current.id) {
    return `Move ${line.label} from ${current.label} to ${recommended.label}: it meets your "${line.quality}" quality bar for ${line.taskType} at a fraction of the price.`;
  }
  return `Keep ${current.label} and capture savings through caching, batch pricing, and committed-use discount.`;
}

export function evaluateReport(lines: WorkloadLine[]): ReportResult {
  const results = lines.map(evaluateLine);

  const sum = (pick: (r: LineResult) => number) =>
    roundCents(results.reduce((acc, r) => acc + pick(r), 0));

  const currentMonthly = sum((r) => r.currentMonthly);
  const optimisedMonthly = sum((r) => r.optimisedMonthly);
  const monthlySavings = roundCents(currentMonthly - optimisedMonthly);

  const leverKeys: LeverKey[] = ["downgrade", "routing", "caching", "batch", "committed"];
  const leverSavings = Object.fromEntries(
    leverKeys.map((k) => [k, sum((r) => r.leverSavings[k])]),
  ) as Record<LeverKey, number>;

  let savingsBand: ReportResult["savingsBand"] = "small";
  if (monthlySavings >= 1000) savingsBand = "large";
  else if (monthlySavings < 50) savingsBand = "none";

  return {
    lines: results,
    currentMonthly,
    optimisedMonthly,
    monthlySavings,
    annualSavings: roundCents(monthlySavings * 12),
    leverSavings,
    savingsBand,
  };
}
