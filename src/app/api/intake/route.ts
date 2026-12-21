import { NextResponse } from "next/server";
import { z } from "zod";
import {
  buildIntakeSystemPrompt,
  GEMINI_RESPONSE_SCHEMA,
  INTAKE_MAX_CHARS,
} from "@/lib/intake/prompt";
import { validateIntakeOutput } from "@/lib/intake/schema";
import { checkDailyGeminiCap, checkRateLimit } from "@/lib/server/rateLimit";

const MAX_BODY_BYTES = 8_000;
const TIMEOUT_MS = 8_000;
const DAILY_GEMINI_CAP = Number(process.env.GEMINI_DAILY_CAP ?? "200");

const requestSchema = z.object({
  text: z.string().trim().min(10, "Write a short description of at least 10 characters.").max(INTAKE_MAX_CHARS),
});

export async function POST(req: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "Plain-English intake is unavailable right now. Please enter your workload manually below.",
        fallback: true,
      },
      { status: 503 },
    );
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Input is too large." }, { status: 413 });
  }

  const rl = await checkRateLimit(req, "intake", 15, 3600);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: "You have reached the hourly limit for plain-English parsing. Please use the manual form.",
        fallback: true,
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  const daily = await checkDailyGeminiCap(Number.isFinite(DAILY_GEMINI_CAP) && DAILY_GEMINI_CAP > 0 ? DAILY_GEMINI_CAP : 200);
  if (!daily.allowed) {
    return NextResponse.json(
      {
        error: "Daily plain-English intake limit reached. Please enter your workload manually below.",
        fallback: true,
      },
      { status: 429, headers: { "Retry-After": String(daily.retryAfterSeconds) } },
    );
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return NextResponse.json({ error: "Could not read request body." }, { status: 400 });
  }
  if (rawText.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Input is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsedBody = requestSchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: parsedBody.error.issues[0]?.message ?? `Keep your description under ${INTAKE_MAX_CHARS} characters.` },
      { status: 400 },
    );
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let apiRes: Response;
  try {
    apiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: controller.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildIntakeSystemPrompt() }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: parsedBody.data.text }],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: GEMINI_RESPONSE_SCHEMA,
        },
      }),
    });
  } catch (err) {
    clearTimeout(timer);
    const aborted = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: aborted
          ? "Parsing timed out after 8 seconds. Please enter your workload manually below."
          : "Could not reach the parsing service. Please enter your workload manually below.",
        fallback: true,
      },
      { status: aborted ? 504 : 502 },
    );
  } finally {
    clearTimeout(timer);
  }

  if (!apiRes.ok) {
    return NextResponse.json(
      {
        error: "Could not parse your description right now. Please enter your workload manually below.",
        fallback: true,
      },
      { status: 502 },
    );
  }

  let data: { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  try {
    data = (await apiRes.json()) as typeof data;
  } catch {
    return NextResponse.json(
      {
        error: "Received an unreadable response. Please enter your workload manually below.",
        fallback: true,
      },
      { status: 502 },
    );
  }

  const textOut = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!textOut) {
    return NextResponse.json(
      {
        error: "No structured workload was returned. Please enter your workload manually below.",
        fallback: true,
      },
      { status: 502 },
    );
  }

  let extractedJson: unknown;
  try {
    extractedJson = JSON.parse(textOut);
  } catch {
    return NextResponse.json(
      {
        error: "The parser returned invalid JSON. Please enter your workload manually below.",
        fallback: true,
      },
      { status: 502 },
    );
  }

  const validated = validateIntakeOutput(extractedJson);
  if (!validated.ok) {
    return NextResponse.json(
      {
        error: `${validated.error} Please enter your workload manually below.`,
        fallback: true,
      },
      { status: 502 },
    );
  }

  return NextResponse.json({
    items: validated.items,
  });
}
