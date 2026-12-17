import { describe, expect, it } from "vitest";
import { evaluateReport } from "@/lib/engine/costEngine";
import { getModel } from "@/lib/pricing/catalog";
import { buildLadder } from "@/lib/workload/ladder";
import { EXAMPLE_LINES, newLine, parseStored } from "@/lib/workload/schema";
import { lineReason } from "@/lib/workload/reason";
import { tradeOff } from "@/lib/workload/tradeoff";
import { countErrors, validateLine } from "@/lib/workload/validate";
import { formatChange, formatCredit, formatMoney } from "@/lib/workload/format";
import type { WorkloadLine } from "@/lib/types";

const stored = (lines: WorkloadLine[]) => ({ version: 1, isExample: false, lines });

describe("parseStored", () => {
  it("accepts a well-formed workload", () => {
    const parsed = parseStored(stored(EXAMPLE_LINES));
    expect(parsed?.lines).toHaveLength(2);
  });

  it("rejects the wrong version, garbage, and an empty line list", () => {
    expect(parseStored({ ...stored(EXAMPLE_LINES), version: 2 })).toBeNull();
    expect(parseStored("nonsense")).toBeNull();
    expect(parseStored(null)).toBeNull();
    expect(parseStored(stored([]))).toBeNull();
  });

  it("drops a line whose model is no longer in the catalog, and keeps the rest", () => {
    const stale: WorkloadLine = { ...EXAMPLE_LINES[0]!, id: "stale", modelId: "gpt-3-davinci" };
    const parsed = parseStored(stored([stale, EXAMPLE_LINES[1]!]));
    expect(parsed?.lines.map((l) => l.id)).toEqual(["example-tagging"]);
  });

  it("drops a line whose provider does not match its model", () => {
    const wrong: WorkloadLine = { ...EXAMPLE_LINES[0]!, provider: "anthropic" };
    expect(parseStored(stored([wrong]))).toBeNull();
  });

  it("rejects shares outside 0 to 1", () => {
    const bad: WorkloadLine = { ...EXAMPLE_LINES[0]!, cachedPrefixShare: 1.4 };
    expect(parseStored(stored([bad]))).toBeNull();
  });
});

describe("validateLine", () => {
  it("passes the example lines and a fresh line", () => {
    expect(countErrors(EXAMPLE_LINES)).toBe(0);
    expect(countErrors([newLine()])).toBe(0);
  });

  it("flags zero, fractional and oversized numbers with a fix in the message", () => {
    const line: WorkloadLine = {
      ...newLine(),
      requestsPerMonth: 0,
      avgInputTokens: 12.5,
      avgOutputTokens: 5_000_000,
    };
    const errors = validateLine(line);
    expect(errors.requestsPerMonth).toMatch(/1 or more/);
    expect(errors.avgInputTokens).toMatch(/whole number/);
    expect(errors.avgOutputTokens).toMatch(/2 million/);
  });
});

describe("formatting", () => {
  it("shows cents under $100 and whole dollars above", () => {
    expect(formatMoney(42.5)).toBe("$42.50");
    expect(formatMoney(1234.56)).toBe("$1,235");
  });

  it("prints credits with a true minus sign", () => {
    expect(formatCredit(120)).toBe("−$120");
  });

  it("prints percent change with sign, and n/a when there is no baseline", () => {
    expect(formatChange(100, 38)).toBe("−62%");
    expect(formatChange(100, 108)).toBe("+8%");
    expect(formatChange(100, 100)).toBe("0%");
    expect(formatChange(0, 5)).toBe("n/a");
  });
});

describe("tradeOff", () => {
  const line = EXAMPLE_LINES[0]!;
  const current = getModel("gpt-4o")!;

  it("says so when the option is the current model", () => {
    expect(tradeOff(current, current, line)).toMatch(/No migration/);
  });

  it("warns about a tier drop and a provider switch together", () => {
    const small = getModel("llama-3.1-8b-instant")!;
    const text = tradeOff(small, current, line);
    expect(text).toMatch(/tier below/);
    expect(text).toMatch(/Switches provider/);
  });

  it("flags a missing cache price only when the line actually has a cached prefix", () => {
    const groq = getModel("llama-3.3-70b-versatile")!;
    expect(tradeOff(groq, current, line)).toMatch(/No prompt-cache price/);
    expect(tradeOff(groq, current, { ...line, cachedPrefixShare: 0 })).not.toMatch(/No prompt-cache/);
  });
});

describe("buildLadder: the printed arithmetic is exact", () => {
  it("today minus every credit equals the re-issued bill, to the cent", () => {
    const report = evaluateReport(EXAMPLE_LINES);
    const ladder = buildLadder(report);
    const credits = ladder.rows.reduce((n, r) => n + r.saving, 0);
    expect(Math.round((ladder.start - credits) * 100)).toBe(Math.round(ladder.end * 100));
  });

  it("applies the levers in the documented order and chains before/after", () => {
    const ladder = buildLadder(evaluateReport(EXAMPLE_LINES));
    expect(ladder.rows.map((r) => r.key)).toEqual([
      "downgrade",
      "routing",
      "batch",
      "caching",
      "committed",
    ]);
    expect(ladder.rows[0]!.before).toBe(ladder.start);
    for (let i = 1; i < ladder.rows.length; i++) {
      expect(ladder.rows[i]!.before).toBe(ladder.rows[i - 1]!.after);
    }
    expect(ladder.rows.at(-1)!.after).toBeCloseTo(ladder.end, 2);
  });

  it("reports a $0 batch credit when nothing can wait", () => {
    const noBatch = EXAMPLE_LINES.map((l) => ({ ...l, batchableShare: 0 }));
    const ladder = buildLadder(evaluateReport(noBatch));
    expect(ladder.rows.find((r) => r.key === "batch")!.saving).toBe(0);
  });
});

describe("lineReason", () => {
  it("never shows an internal code such as good_enough to the reader", () => {
    const report = evaluateReport(EXAMPLE_LINES);
    for (const r of report.lines) {
      expect(lineReason(r)).not.toMatch(/[a-z]+_[a-z]+/);
    }
  });

  it("says there is almost nothing to take off when the saving is under a dollar", () => {
    const tiny = { ...EXAMPLE_LINES[0]!, requestsPerMonth: 1, avgInputTokens: 10, avgOutputTokens: 10 };
    const r = evaluateReport([tiny]).lines[0]!;
    expect(lineReason(r)).toMatch(/almost nothing/);
  });
});
