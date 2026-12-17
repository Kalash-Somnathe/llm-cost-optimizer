import type { ReportResult } from "@/lib/engine/costEngine";
import { LEVERS, type LeverMeta } from "./labels";

export interface LadderRow extends LeverMeta {
  order: number; // 1-based position in the applied sequence
  saving: number; // credit for this lever, USD per month
  before: number; // running monthly bill before this credit
  after: number; // running monthly bill after it
}

export interface Ladder {
  start: number; // today's monthly bill
  end: number; // re-issued monthly bill
  rows: LadderRow[];
}

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * Turn the engine's per-lever totals into the rows of the credit ladder.
 * The engine rounds each line to cents before summing, so the lever totals can drift
 * from (today - re-issued) by a cent or two. The last credit absorbs that drift, which
 * makes the printed arithmetic exact: today - every credit = re-issued.
 */
export function buildLadder(report: ReportResult): Ladder {
  const start = report.currentMonthly;
  const end = report.optimisedMonthly;

  const rows: LadderRow[] = [];
  let running = start;
  let creditedSoFar = 0;

  LEVERS.forEach((meta, i) => {
    const isLast = i === LEVERS.length - 1;
    const saving = isLast
      ? Math.max(0, cents(start - end - creditedSoFar))
      : report.leverSavings[meta.key];
    const before = running;
    const after = cents(before - saving);
    rows.push({ ...meta, order: i + 1, saving, before, after });
    running = after;
    creditedSoFar = cents(creditedSoFar + saving);
  });

  return { start, end, rows };
}
