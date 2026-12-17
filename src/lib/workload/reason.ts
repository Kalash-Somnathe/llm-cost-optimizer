import type { LineResult } from "@/lib/engine/costEngine";
import { formatMoney } from "./format";
import { QUALITY_LABELS, TASK_LABELS } from "./labels";

/**
 * The one-sentence reason shown for a line. Built from the engine result, in plain words:
 * the engine's own note quotes internal codes such as "good_enough", which a reader should never see.
 */
export function lineReason(r: LineResult): string {
  const task = TASK_LABELS[r.line.taskType].toLowerCase();
  const bar = QUALITY_LABELS[r.line.quality].toLowerCase();
  const switched = r.recommendedModel.id !== r.currentModel.id;

  if (r.monthlySavings < 1) {
    return `${r.currentModel.label} is already priced fairly for ${task} at this volume, so there is almost nothing to take off.`;
  }

  if (switched) {
    const routed = r.routingTarget
      ? ` Easy requests can go to ${r.routingTarget.label} for less.`
      : "";
    return `Move to ${r.recommendedModel.label}: it meets "${bar}" for ${task} and saves ${formatMoney(r.leverSavings.downgrade)} a month on its own.${routed}`;
  }

  return `Keep ${r.currentModel.label}. The savings come from how you buy it: caching, batch pricing and the committed-use discount.`;
}
