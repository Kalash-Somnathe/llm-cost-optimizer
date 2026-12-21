import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { evaluateReport } from "@/lib/engine/costEngine";
import { checkRateLimit } from "@/lib/server/rateLimit";
import { getSiteUrl } from "@/lib/server/siteUrl";
import { insertReport, isSupabaseConfigured } from "@/lib/server/supabase";
import { parseStored } from "@/lib/workload/schema";

const MAX_BODY_BYTES = 16_000;

const reportPayloadSchema = z.object({
  lines: z.array(z.unknown()).min(1).max(8),
});

export async function POST(req: Request) {
  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request body too large." }, { status: 413 });
  }

  const rl = await checkRateLimit(req, "report", 20, 3600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many reports created. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json({ error: "Could not read request body." }, { status: 400 });
  }

  if (rawText.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request body too large." }, { status: 413 });
  }

  let json: unknown;
  try {
    json = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const envelope = reportPayloadSchema.safeParse(json);
  if (!envelope.success) {
    return NextResponse.json({ error: "Please provide between 1 and 8 workload lines." }, { status: 400 });
  }

  const parsed = parseStored({ version: 1, isExample: false, lines: envelope.data.lines });
  if (!parsed || parsed.lines.length !== envelope.data.lines.length) {
    return NextResponse.json({ error: "One or more workload lines are invalid." }, { status: 400 });
  }

  // Strip to canonical WorkloadLine fields and always recompute totals server-side.
  const cleanLines = parsed.lines.map((l) => ({
    id: l.id,
    label: l.label.trim().slice(0, 80),
    provider: l.provider,
    modelId: l.modelId,
    requestsPerMonth: l.requestsPerMonth,
    avgInputTokens: l.avgInputTokens,
    avgOutputTokens: l.avgOutputTokens,
    taskType: l.taskType,
    quality: l.quality,
    cachedPrefixShare: l.cachedPrefixShare,
    batchableShare: l.batchableShare,
  }));

  const report = evaluateReport(cleanLines);
  const totals = {
    currentMonthly: report.currentMonthly,
    optimisedMonthly: report.optimisedMonthly,
    monthlySavings: report.monthlySavings,
    annualSavings: report.annualSavings,
    savingsBand: report.savingsBand,
  };

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Share links are temporarily unavailable (storage not configured)." },
      { status: 503 },
    );
  }

  const id = randomBytes(6).toString("base64url");
  try {
    await insertReport({ id, lines: cleanLines, totals });
  } catch {
    return NextResponse.json({ error: "Could not save report. Please try again." }, { status: 502 });
  }

  return NextResponse.json({
    id,
    url: `${getSiteUrl()}/r/${id}`,
    totals,
  });
}
