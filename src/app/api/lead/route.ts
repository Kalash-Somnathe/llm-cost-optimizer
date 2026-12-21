import { randomBytes } from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { evaluateReport } from "@/lib/engine/costEngine";
import { checkRateLimit } from "@/lib/server/rateLimit";
import { sendReportEmail } from "@/lib/server/resend";
import { getSiteUrl } from "@/lib/server/siteUrl";
import { insertLead, insertReport, isSupabaseConfigured } from "@/lib/server/supabase";
import { parseStored } from "@/lib/workload/schema";

const MAX_BODY_BYTES = 16_000;

const leadSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(160),
  company: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(120).optional().default(""),
  kind: z.enum(["report", "price_alert", "meterline"]).default("report"),
  reportId: z.string().trim().min(4).max(32).optional(),
  lines: z.array(z.unknown()).min(1).max(8).optional(),
  website: z.string().optional().default(""), // honeypot
});

function spendBandFor(monthly: number): string {
  if (monthly < 100) return "under_100";
  if (monthly < 500) return "100_500";
  if (monthly < 2000) return "500_2000";
  if (monthly < 10000) return "2000_10000";
  return "over_10000";
}

export async function POST(req: Request) {
  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Request body too large." }, { status: 413 });
  }

  const rl = await checkRateLimit(req, "lead", 10, 3600);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please try again later." },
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

  const parsed = leadSchema.safeParse(json);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json({ error: first?.message ?? "Invalid form input." }, { status: 400 });
  }

  // Silently accept honeypot hits without storing or mailing.
  if (parsed.data.website.trim().length > 0) {
    return NextResponse.json({ ok: true, emailSent: false });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Lead storage is temporarily unavailable." },
      { status: 503 },
    );
  }

  let reportId = parsed.data.reportId ?? null;
  let currentMonthly = 0;
  let optimisedMonthly = 0;
  let annualSavings = 0;

  if (parsed.data.lines) {
    const stored = parseStored({ version: 1, isExample: false, lines: parsed.data.lines });
    if (!stored || stored.lines.length !== parsed.data.lines.length) {
      return NextResponse.json({ error: "Invalid workload lines." }, { status: 400 });
    }
    const cleanLines = stored.lines.map((l) => ({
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
    currentMonthly = report.currentMonthly;
    optimisedMonthly = report.optimisedMonthly;
    annualSavings = report.annualSavings;

    if (!reportId) {
      reportId = randomBytes(6).toString("base64url");
      try {
        await insertReport({
          id: reportId,
          lines: cleanLines,
          totals: {
            currentMonthly,
            optimisedMonthly,
            monthlySavings: report.monthlySavings,
            annualSavings,
            savingsBand: report.savingsBand,
          },
        });
      } catch {
        return NextResponse.json({ error: "Could not save report snapshot." }, { status: 502 });
      }
    }
  }

  try {
    await insertLead({
      report_id: reportId,
      email: parsed.data.email,
      company: parsed.data.company || null,
      role: parsed.data.role || null,
      spend_band: currentMonthly > 0 ? spendBandFor(currentMonthly) : null,
      kind: parsed.data.kind,
    });
  } catch {
    return NextResponse.json({ error: "Could not save your request. Please try again." }, { status: 502 });
  }

  const reportUrl = reportId ? `${getSiteUrl()}/r/${reportId}` : getSiteUrl();
  const mail = await sendReportEmail({
    to: parsed.data.email,
    reportUrl,
    currentMonthly,
    optimisedMonthly,
    annualSavings,
    kind: parsed.data.kind,
  });

  return NextResponse.json({
    ok: true,
    reportId,
    reportUrl,
    emailSent: mail.sent,
    emailNote: mail.sent
      ? undefined
      : mail.reason === "sandbox_domain_restriction"
        ? "Saved your request and share link. Email delivery requires a verified sending domain on Resend."
        : "Saved your request and share link, though the email could not be sent just now.",
  });
}
