import type { CSSProperties } from "react";
import { formatCredit, formatMoney } from "@/lib/workload/format";
import type { Ladder } from "@/lib/workload/ladder";

interface Props {
  ladder: Ladder;
}

function barStyle(left: number, width: number, i: number): CSSProperties {
  return { "--l": left, "--w": width, "--i": i } as CSSProperties;
}

export default function LeverLadder({ ladder }: Props) {
  const scale = ladder.start > 0 ? ladder.start : 1;
  const pct = (n: number) => Math.max(0, Math.min(100, (n / scale) * 100));

  return (
    <section className="sec ladder" aria-labelledby="ladder-title">
      <h2 id="ladder-title">Where the credits come from</h2>
      <p className="sec__lede">
        Each credit is measured after the one above it, so together they add up exactly to the
        difference between the two bills.
      </p>

      <ol className="ladder__rows">
        <li className="lad-row lad-row--start">
          <div className="lad-row__label">
            <span className="lad-row__order mono" aria-hidden="true" />
            <span className="lad-row__name">Today&rsquo;s bill</span>
          </div>
          <p className="lad-row__why">What you pay now, at list prices.</p>
          <div className="lad-row__track" aria-hidden="true">
            <span className="lad-bar lad-bar--now bar-in" style={barStyle(0, 100, 0)} />
          </div>
          <span className="lad-row__value mono">{formatMoney(ladder.start)}</span>
        </li>

        {ladder.rows.map((row) => {
          const zero = row.saving < 0.005;
          return (
            <li className={`lad-row${zero ? " lad-row--zero" : ""}`} key={row.key}>
              <div className="lad-row__label">
                <span className="lad-row__order mono" aria-hidden="true">
                  {row.order}
                </span>
                <span className="lad-row__name">{row.name}</span>
              </div>
              <p className="lad-row__why">{zero ? row.zero : row.why}</p>
              <div className="lad-row__track" aria-hidden="true">
                {zero ? null : (
                  <span
                    className="lad-bar bar-in"
                    style={barStyle(pct(row.after), pct(row.saving), row.order)}
                  />
                )}
              </div>
              <span className="lad-row__value mono">
                {zero ? formatMoney(0) : formatCredit(row.saving)}
              </span>
            </li>
          );
        })}

        <li className="lad-row lad-row--end">
          <div className="lad-row__label">
            <span className="lad-row__order mono" aria-hidden="true" />
            <span className="lad-row__name">Re-issued bill</span>
          </div>
          <p className="lad-row__why">What you pay once every credit is applied.</p>
          <div className="lad-row__track" aria-hidden="true">
            <span
              className="lad-bar lad-bar--final bar-in"
              style={barStyle(0, pct(ladder.end), ladder.rows.length + 1)}
            />
          </div>
          <span className="lad-row__value mono">{formatMoney(ladder.end)}</span>
        </li>
      </ol>

      <p className="ladder__scale">
        Bars are drawn to scale against today&rsquo;s bill of {formatMoney(ladder.start)} a month.
      </p>

      <details className="table-twin">
        <summary>View as a table</summary>
        <div className="tbl-wrap">
          <table className="tbl tbl--stack">
            <thead>
              <tr>
                <th scope="col">Step</th>
                <th scope="col" className="num">
                  Credit
                </th>
                <th scope="col" className="num">
                  Bill after this step
                </th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td data-label="Step">Today&rsquo;s bill</td>
                <td className="num mono" data-label="Credit">
                  {formatMoney(0)}
                </td>
                <td className="num mono" data-label="Bill after">
                  {formatMoney(ladder.start)}
                </td>
              </tr>
              {ladder.rows.map((row) => (
                <tr key={row.key}>
                  <td data-label="Step">
                    {row.order}. {row.name}
                  </td>
                  <td className="num mono" data-label="Credit">
                    {row.saving < 0.005 ? formatMoney(0) : formatCredit(row.saving)}
                  </td>
                  <td className="num mono" data-label="Bill after">
                    {formatMoney(row.after)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
