import { createHash } from "crypto";
import { consumeQuota } from "./supabase";

export function clientIpFromRequest(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  const netlify = req.headers.get("x-nf-client-connection-ip");
  if (netlify) return netlify.trim();
  const real = req.headers.get("x-real-ip");
  if (real) return real.trim();
  return "unknown";
}

function hashKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex").slice(0, 16);
}

export interface RateCheck {
  allowed: boolean;
  retryAfterSeconds: number;
}

/**
 * Checks a per-IP rate limit in Supabase so counts survive serverless cold starts.
 * Fails open only if Supabase quota storage is unreachable, so a transient DB hiccup
 * does not take down the main form.
 */
export async function checkRateLimit(
  req: Request,
  scope: string,
  limit: number,
  windowSeconds: number,
): Promise<RateCheck> {
  const ipHash = hashKey(clientIpFromRequest(req));
  const result = await consumeQuota(`rl:${scope}:${ipHash}`, limit, windowSeconds);
  if (!result) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (result.allowed) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  const ms = Math.max(1000, new Date(result.resetAt).getTime() - Date.now());
  return { allowed: false, retryAfterSeconds: Math.ceil(ms / 1000) };
}

/**
 * Global daily cap for Gemini calls (UTC day bucket).
 * Returns allowed=false once the cap is hit; callers return 429 and point users to the manual form.
 */
export async function checkDailyGeminiCap(limit: number): Promise<RateCheck> {
  const day = new Date().toISOString().slice(0, 10);
  const result = await consumeQuota(`cap:gemini:${day}`, limit, 86_400);
  if (!result) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (result.allowed) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  const ms = Math.max(1000, new Date(result.resetAt).getTime() - Date.now());
  return { allowed: false, retryAfterSeconds: Math.ceil(ms / 1000) };
}
