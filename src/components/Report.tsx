import { PencilSimple, Warning } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import {
  CACHE_HIT_RATE,
  COMMITTED_DISCOUNT,
  ROUTING_SHARE,
  evaluateReport,
} from "@/lib/engine/costEngine";
import { MODELS } from "@/lib/pricing/catalog";
import type { WorkloadLine } from "@/lib/types";
import { formatCredit, formatIsoDate, formatMoney, formatPercent } from "@/lib/workload/format";
import { LEVERS } from "@/lib/workload/labels";
import { buildLadder } from "@/lib/workload/ladder";
import LeverLadder from "./LeverLadder";
import LeadCapture from "./LeadCapture";
import LineStatement from "./LineStatement";

interface Props {
  lines: WorkloadLine[];
  isExample: boolean;
  isShared?: boolean;
}

function latestPriceDate(): string {
  return MODELS.reduce((max, m) => (m.priceChecked > max ? m.priceChecked : max), "");
}

export default function Report({ lines, isExample, isShared = false }: Props) {
  const report = evaluateReport(lines);
  const ladder = buildLadder(report);
  const checked = formatIsoDate(latestPriceDate());

  const credits = Math.max(0, report.currentMonthly - report.optimisedMonthly);
  const offShare = report.currentMonthly > 0 ? credits / report.currentMonthly : 0;

  const ranked = LEVERS.map((l) => ({ ...l, amount: report.leverSavings[l.key] }))
    .filter((l) => l.amount >= 0.005)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 3);

  // Any model the report leans on whose price still needs a re-check.
  const used = new Map<string, string>();
  for (const r of report.lines) {
    for (const m of [r.currentModel, r.recommendedModel, r.routingTarget]) {
      if (m?.priceProvisional) used.set(m.id, m.label);
    }
  }
  const provisional = [...used.values()];

  const band = report.savingsBand;
  const title = band === "none" ? "Savings available" : "You could save";

  return (
    <div className="shell">
      <article className="sheet" aria-labelledby="report-title">
        {isShared ? (
          <div className="example-bar">
            <span>Shared read-only report. No email or company details are shown here.</span>
            <Link href="/">Run your own check</Link>
          </div>
        ) : isExample ? (
          <div className="example-bar">
            <span>This is the example workload. Replace it with yours to get your own bill.</span>
            <Link href="/">Enter my workload</Link>
          </div>
        ) : null}

        <section className="sec sec--hero">
          <div className="stmt-meta">
            <span>Statement of LLM spend, per month</span>
            <span>Prices as of {checked}</span>
          </div>

          <div className="hero">
            <div className="load-in" style={{ "--i": 0 } as React.CSSProperties}>
              <h1 className="hero__title" id="report-title">
                {title}
              </h1>
              <strong className="hero__fig">{formatMoney(report.annualSavings)}</strong>
              <span className="hero__unit">a year</span>
              <p className="hero__says">
                <del>{formatMoney(report.currentMonthly)}</del> a month today becomes{" "}
                <ins>{formatMoney(report.optimisedMonthly)}</ins>
                {offShare > 0 ? `, which is ${formatPercent(offShare)} off.` : "."}
              </p>
              <p style={{ marginTop: 20 }}>
                <Link className="btn btn--ghost btn--sm" href="/">
                  <PencilSimple size={18} aria-hidden="true" />
                  Edit my workload
                </Link>
              </p>
            </div>

            <section
              className="totals load-in"
              style={{ "--i": 1 } as React.CSSProperties}
              aria-labelledby="totals-title"
            >
              <h2 id="totals-title">Per month</h2>
              <div className="t-row">
                <span className="t-row__name">Today&rsquo;s bill</span>
                <span className="t-row__dots" aria-hidden="true" />
                <span className="t-row__amt mono">{formatMoney(report.currentMonthly)}</span>
              </div>
              <div className="t-row">
                <span className="t-row__name">Credits applied</span>
                <span className="t-row__dots" aria-hidden="true" />
                <span className="t-row__amt mono">
                  {credits < 0.005 ? formatMoney(0) : formatCredit(credits)}
                </span>
              </div>
              <div className="t-row t-row--final">
                <span className="t-row__name">Re-issued bill</span>
                <span className="t-row__dots" aria-hidden="true" />
                <span className="t-row__amt mono">{formatMoney(report.optimisedMonthly)}</span>
              </div>
            </section>
          </div>
        </section>

        <LeverLadder ladder={ladder} />

        <section className="sec sec--lines" aria-labelledby="lines-report-title">
          <h2 id="lines-report-title">Line by line</h2>
          <p className="sec__lede">
            What each workload costs now, what it costs after the credits, and the three cheapest
            models that still meet your quality bar.
          </p>
          <div className="ls-grid">
            {report.lines.map((r, i) => (
              <LineStatement key={r.line.id} result={r} index={i} />
            ))}
          </div>
        </section>

        <section className="sec sec--band" aria-labelledby="band-title">
          {band === "large" ? (
            <div className="band band--large">
              <h2 id="band-title">At this volume, committed capacity matters most</h2>
              <p>
                The committed-use credit alone is worth{" "}
                <strong className="mono">{formatMoney(report.leverSavings.committed * 12)}</strong> a
                year on this workload. We assume Meterline&rsquo;s committed-use discount is a flat{" "}
                {formatPercent(COMMITTED_DISCOUNT)} off list price; a real quote may differ.
              </p>
              {ranked.length > 0 ? (
                <ul className="band__list">
                  {ranked.map((l) => (
                    <li key={l.key}>
                      {l.name}: <span className="mono">{formatCredit(l.amount)}</span> a month
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : band === "none" ? (
            <div className="band">
              <h2 id="band-title">Not much to take off, and that is a real result</h2>
              <p>
                Your workload is small or already priced close to the floor, so we would rather say so
                than invent a saving. List prices change often, and a price drop can reopen this.
              </p>
            </div>
          ) : (
            <div className="band">
              <h2 id="band-title">Where to start</h2>
              <p>The three credits worth the most on your workload, largest first.</p>
              <ul className="band__list">
                {ranked.map((l) => (
                  <li key={l.key}>
                    {l.name}: <span className="mono">{formatCredit(l.amount)}</span> a month
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {!isShared ? (
          <LeadCapture lines={lines} savingsBand={band} isExample={isExample} />
        ) : null}

        <section className="sec method sec--method" aria-labelledby="method-title">
          <h2 id="method-title">How this was worked out</h2>
          <div className="method__grid">
            <div>
              <h3>The sums</h3>
              <ol>
                <li>
                  <span>
                    Each line costs requests times input tokens at the input price, plus output tokens
                    at the output price, per million tokens.
                  </span>
                </li>
                <li>
                  <span>
                    Models are matched to your quality bar by tier: frontier, mid or small. Only models
                    at or above the tier you ask for are considered. A small model counts as mid only
                    on the tasks its own provider names it for. We then pick the one that is cheapest
                    to run with your batch share and cached prefix priced in, never one with a higher
                    list price than today&rsquo;s.
                  </span>
                </li>
                <li>
                  <span>
                    The five credits are applied in a fixed order, each measured on what is left after
                    the one before, so nothing is counted twice.
                  </span>
                </li>
                <li>
                  <span>
                    Prices are published list prices, checked {checked}. Nothing is negotiated or
                    estimated from usage.
                  </span>
                </li>
              </ol>
            </div>
            <div>
              <h3>What we assumed</h3>
              <ul>
                <li>
                  Easy requests routed to the cheapest small model:{" "}
                  {formatPercent(ROUTING_SHARE.good_enough)} when good enough is fine,{" "}
                  {formatPercent(ROUTING_SHARE.cheapest)} when the cheapest that works is fine, none
                  when you must stay frontier.
                </li>
                <li>
                  Batch pricing uses each provider&rsquo;s published batch discount, on the share you
                  said can wait 24 hours.
                </li>
                <li>
                  Caching bills the repeated prefix at the cache-read price, and we assume{" "}
                  {formatPercent(CACHE_HIT_RATE)} of requests hit the cache. Cache writes are not
                  charged separately, and low-volume lines will see fewer hits.
                </li>
                <li>
                  Model tiers are our own placement, based on how each provider describes its
                  models. They are judgment, not benchmark scores. Test any switch on your own
                  examples first.
                </li>
              </ul>
            </div>
          </div>

          {provisional.length > 0 ? (
            <p className="provisional">
              <Warning size={18} aria-hidden="true" />
              <span>
                The price for {provisional.join(" and ")} is provisional and still being confirmed
                against the provider&rsquo;s page. Check it before acting on this line.
              </span>
            </p>
          ) : null}
        </section>
      </article>
    </div>
  );
}
