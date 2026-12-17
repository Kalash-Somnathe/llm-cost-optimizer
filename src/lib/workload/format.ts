const usd0 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const usd2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const int = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

// Whole dollars once an amount is $100 or more; cents below that, where they still matter.
export function formatMoney(n: number): string {
  return Math.abs(n) < 100 ? usd2.format(n) : usd0.format(n);
}

// A credit line prints as a true minus sign, the way a statement shows money taken off.
export function formatCredit(n: number): string {
  return `−${formatMoney(Math.abs(n))}`;
}

export function formatInt(n: number): string {
  return int.format(n);
}

// Change versus today, e.g. "−62%" or "+8%". Zero prints as "0%".
export function formatChange(from: number, to: number): string {
  if (from <= 0) return "n/a";
  const pct = Math.round(((to - from) / from) * 100);
  if (pct === 0) return "0%";
  return pct < 0 ? `−${Math.abs(pct)}%` : `+${pct}%`;
}

export function formatPercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

const longDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function formatLongDate(d: Date): string {
  return longDate.format(d);
}

export function formatIsoDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(d);
}
