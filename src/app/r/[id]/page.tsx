import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Report from "@/components/Report";
import { fetchReport } from "@/lib/server/supabase";
import { formatMoney } from "@/lib/workload/format";
import { parseStored } from "@/lib/workload/schema";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const row = await fetchReport(id);
  if (!row) {
    return { title: "Report not found | Rebill" };
  }
  const annual = formatMoney(row.totals.annualSavings);
  const title = `Rebill LLM cost check — ${annual}/year potential saving`;
  const description = `${formatMoney(row.totals.currentMonthly)}/month today becomes ${formatMoney(row.totals.optimisedMonthly)}/month after optimisation levers. Priced from published list prices.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function SharedReportPage({ params }: Props) {
  const { id } = await params;
  const row = await fetchReport(id);
  if (!row) {
    notFound();
  }
  const parsed = parseStored({ version: 1, isExample: false, lines: row.lines });
  if (!parsed) {
    notFound();
  }
  // Never pass email or company to the shared report view.
  return <Report lines={parsed.lines} isExample={false} isShared />;
}
