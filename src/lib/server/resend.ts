import { formatMoney } from "@/lib/workload/format";

export interface SendReportEmailArgs {
  to: string;
  reportUrl: string;
  currentMonthly: number;
  optimisedMonthly: number;
  annualSavings: number;
  kind: "report" | "price_alert" | "meterline";
}

export async function sendReportEmail(args: SendReportEmailArgs): Promise<{
  sent: boolean;
  reason?: string;
}> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, reason: "resend_not_configured" };
  }

  const from = process.env.RESEND_FROM_EMAIL || "Rebill <onboarding@resend.dev>";

  const subject =
    args.kind === "price_alert"
      ? "You are on the list for LLM price drops"
      : `Your Rebill LLM cost report: ${formatMoney(args.annualSavings)}/yr potential saving`;

  const lines =
    args.kind === "price_alert"
      ? [
          "We saved your request for LLM price-drop alerts.",
          "",
          `View your report anytime: ${args.reportUrl}`,
          "",
          "— Rebill by Meterline",
        ]
      : [
          `Today's estimated bill: ${formatMoney(args.currentMonthly)}/month`,
          `Re-issued estimate: ${formatMoney(args.optimisedMonthly)}/month`,
          `Potential annual saving: ${formatMoney(args.annualSavings)}/year`,
          "",
          `Open your shareable report: ${args.reportUrl}`,
          "",
          args.kind === "meterline"
            ? "We noted your interest in Meterline committed capacity and will follow up."
            : "Prices are published list prices, checked 17 December 2026.",
          "",
          "— Rebill by Meterline",
        ];

  const text = lines.join("\n");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [args.to],
      subject,
      text,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    // Note: without a verified domain, Resend sandbox only delivers to the account owner's email.
    return {
      sent: false,
      reason: res.status === 403 && body.includes("domain") ? "sandbox_domain_restriction" : `resend_${res.status}`,
    };
  }

  return { sent: true };
}
