import { ImageResponse } from "next/og";
import { fetchReport } from "@/lib/server/supabase";
import { formatMoney } from "@/lib/workload/format";

export const runtime = "nodejs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const row = await fetchReport(id);

  const annual = row ? formatMoney(row.totals.annualSavings) : "$0";
  const current = row ? formatMoney(row.totals.currentMonthly) : "$0";
  const optimised = row ? formatMoney(row.totals.optimisedMonthly) : "$0";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#e3e7ea",
          padding: 56,
          color: "#16191c",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#fafbfb",
            border: "1px solid #d5dbdf",
            borderRadius: 16,
            padding: 56,
            height: "100%",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 32, fontWeight: 700, color: "#1f6f77" }}>Rebill</div>
            <div style={{ fontSize: 22, color: "#4f585f" }}>LLM cost check by Meterline</div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontSize: 28, color: "#4f585f" }}>Estimated annual saving</div>
            <div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1 }}>{annual}</div>
            <div style={{ fontSize: 30, color: "#4f585f", marginTop: 8 }}>
              {current}/mo today → {optimised}/mo optimised
            </div>
          </div>

          <div style={{ fontSize: 20, color: "#5f686f" }}>
            Itemised from published list prices &middot; No account data shared
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
