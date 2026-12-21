// Minimal server-only Supabase REST helper using the secret/service_role key.
// Tables have RLS enabled with no public policies, so all reads and writes go through this module.

export interface SavedReportRow {
  id: string;
  lines: unknown;
  totals: {
    currentMonthly: number;
    optimisedMonthly: number;
    monthlySavings: number;
    annualSavings: number;
    savingsBand: "none" | "small" | "large";
  };
  created_at: string;
}

export interface LeadInsert {
  report_id: string | null;
  email: string;
  company: string | null;
  role: string | null;
  spend_band: string | null;
  kind: "report" | "price_alert" | "meterline";
}

function getConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  return { url, key };
}

export function isSupabaseConfigured(): boolean {
  return getConfig() !== null;
}

function headers(key: string, extra?: Record<string, string>): Record<string, string> {
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    ...extra,
  };
}

export async function insertReport(row: Omit<SavedReportRow, "created_at">): Promise<void> {
  const cfg = getConfig();
  if (!cfg) throw new Error("Supabase is not configured");
  const res = await fetch(`${cfg.url}/rest/v1/reports`, {
    method: "POST",
    headers: headers(cfg.key, { Prefer: "return=minimal" }),
    body: JSON.stringify(row),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Supabase insertReport failed (${res.status})`);
  }
}

export async function fetchReport(id: string): Promise<SavedReportRow | null> {
  const cfg = getConfig();
  if (!cfg) return null;
  const res = await fetch(
    `${cfg.url}/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=id,lines,totals,created_at&limit=1`,
    {
      method: "GET",
      headers: headers(cfg.key),
      cache: "no-store",
    },
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as SavedReportRow[];
  return rows[0] ?? null;
}

export async function insertLead(row: LeadInsert): Promise<void> {
  const cfg = getConfig();
  if (!cfg) throw new Error("Supabase is not configured");
  const res = await fetch(`${cfg.url}/rest/v1/leads`, {
    method: "POST",
    headers: headers(cfg.key, { Prefer: "return=minimal" }),
    body: JSON.stringify(row),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Supabase insertLead failed (${res.status})`);
  }
}

export interface QuotaResult {
  allowed: boolean;
  currentCount: number;
  resetAt: string;
}

export async function consumeQuota(
  bucket: string,
  limit: number,
  windowSeconds: number,
): Promise<QuotaResult | null> {
  const cfg = getConfig();
  if (!cfg) return null;
  const res = await fetch(`${cfg.url}/rest/v1/rpc/consume_quota`, {
    method: "POST",
    headers: headers(cfg.key),
    body: JSON.stringify({
      p_bucket: bucket,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    return null;
  }
  const rows = (await res.json()) as Array<{
    allowed: boolean;
    current_count: number;
    reset_at: string;
  }>;
  const first = rows[0];
  if (!first) return null;
  return {
    allowed: first.allowed,
    currentCount: first.current_count,
    resetAt: first.reset_at,
  };
}
