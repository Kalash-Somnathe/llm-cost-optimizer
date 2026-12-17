import { ArrowRight } from "@phosphor-icons/react/dist/ssr";
import type { LineResult } from "@/lib/engine/costEngine";
import { PROVIDER_LABELS } from "@/lib/pricing/catalog";
import { formatChange, formatCredit, formatMoney, formatPercent } from "@/lib/workload/format";
import { LEVERS } from "@/lib/workload/labels";
import { lineReason } from "@/lib/workload/reason";
import { tradeOff } from "@/lib/workload/tradeoff";

interface Props {
  result: LineResult;
  index: number;
}

export default function LineStatement({ result: r, index }: Props) {
  const name = r.line.label.trim() || `Line ${index + 1}`;
  const share = r.currentMonthly > 0 ? r.monthlySavings / r.currentMonthly : 0;
  const credits = LEVERS.filter((l) => r.leverSavings[l.key] >= 0.005);

  return (
    <article className="ls" aria-labelledby={`ls-${r.line.id}`}>
      <div className="ls__head">
        <h3 id={`ls-${r.line.id}`}>{name}</h3>
        <p className="ls__save">
          {r.monthlySavings >= 0.005 ? (
            <>
              Saves <strong className="mono">{formatMoney(r.monthlySavings)}</strong> a month (
              {formatPercent(share)})
            </>
          ) : (
            <>No saving found</>
          )}
        </p>
      </div>

      <div className="ls__swap">
        <div className="ls__box">
          <p className="ls__tag">Today</p>
          <p className="ls__model">{r.currentModel.label}</p>
          <p className="ls__sub">{PROVIDER_LABELS[r.currentModel.provider]}</p>
          <p className="ls__cost mono">{formatMoney(r.currentMonthly)} a month</p>
        </div>
        <span className="ls__arrow" aria-hidden="true">
          <ArrowRight size={24} />
        </span>
        <div className="ls__box ls__box--to">
          <p className="ls__tag">Re-issued</p>
          <p className="ls__model">{r.recommendedModel.label}</p>
          <p className="ls__sub">
            {PROVIDER_LABELS[r.recommendedModel.provider]}
            {r.routingTarget ? `, with easy requests on ${r.routingTarget.label}` : ""}
          </p>
          <p className="ls__cost mono">{formatMoney(r.optimisedMonthly)} a month</p>
        </div>
      </div>

      <p className="ls__reason">{lineReason(r)}</p>

      {credits.length > 0 ? (
        <dl className="ls__credits">
          {credits.map((l) => (
            <div key={l.key}>
              <dt>{l.name}</dt>
              <dd className="mono">{formatCredit(r.leverSavings[l.key])}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="ls__compare">
        <h4>Cheapest options that meet your quality bar</h4>
        <div className="tbl-wrap">
          <table className="tbl tbl--stack">
            <thead>
              <tr>
                <th scope="col">Model</th>
                <th scope="col" className="num">
                  A month, with batch and caching
                </th>
                <th scope="col" className="num">
                  Against today
                </th>
                <th scope="col">What you give up</th>
              </tr>
            </thead>
            <tbody>
              {r.topOptions.map((o) => (
                <tr key={o.model.id}>
                  <td data-label="Model">
                    {o.model.label}
                    <br />
                    <span className="ls__sub">{PROVIDER_LABELS[o.model.provider]}</span>
                  </td>
                  <td className="num mono" data-label="A month">
                    {formatMoney(o.monthlyCost)}
                  </td>
                  <td className="num mono" data-label="Against today">
                    {formatChange(r.currentMonthly, o.monthlyCost)}
                  </td>
                  <td data-label="Trade-off">{tradeOff(o.model, r.currentModel, r.line)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </article>
  );
}
