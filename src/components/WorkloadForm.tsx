"use client";

import { ArrowCounterClockwise, Info, Plus, WarningCircle } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { evaluateReport } from "@/lib/engine/costEngine";
import type { WorkloadLine } from "@/lib/types";
import { formatMoney } from "@/lib/workload/format";
import { MAX_LINES, newLine } from "@/lib/workload/schema";
import {
  getServerSnapshot,
  getWorkloadSnapshot,
  resetWorkload,
  saveWorkload,
  subscribeWorkload,
} from "@/lib/workload/storage";
import { countErrors } from "@/lib/workload/validate";
import LineEditor from "./LineEditor";
import PlainEnglishIntake from "./PlainEnglishIntake";
import { useTween } from "./useTween";

export default function WorkloadForm() {
  const router = useRouter();
  const stored = useSyncExternalStore(subscribeWorkload, getWorkloadSnapshot, getServerSnapshot);
  const lines = stored.lines;

  const [showAllErrors, setShowAllErrors] = useState(false);
  const [undo, setUndo] = useState<{ line: WorkloadLine; index: number } | null>(null);

  const report = useMemo(() => evaluateReport(lines), [lines]);
  const errorCount = countErrors(lines);
  const rolling = useTween(report.currentMonthly);

  function commit(next: WorkloadLine[]) {
    saveWorkload({ version: 1, isExample: false, lines: next });
  }

  function patch(id: string, p: Partial<WorkloadLine>) {
    commit(lines.map((l) => (l.id === id ? { ...l, ...p } : l)));
  }

  function remove(id: string) {
    const index = lines.findIndex((l) => l.id === id);
    const line = lines[index];
    if (!line || lines.length === 1) return;
    setUndo({ line, index });
    commit(lines.filter((l) => l.id !== id));
  }

  function restore() {
    if (!undo) return;
    const next = [...lines];
    next.splice(Math.min(undo.index, next.length), 0, undo.line);
    commit(next);
    setUndo(null);
  }

  function add() {
    if (lines.length >= MAX_LINES) return;
    commit([...lines, newLine()]);
    setUndo(null);
  }

  function submit() {
    if (errorCount > 0) {
      setShowAllErrors(true);
      requestAnimationFrame(() => {
        const first = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        first?.focus();
        first?.scrollIntoView({ block: "center", behavior: "auto" });
      });
      return;
    }
    router.push("/report");
  }

  return (
    <div className="shell">
      <div className="workbench">
        <section className="paper lines" aria-labelledby="lines-title">
          <div className="lines__head">
            <h2 id="lines-title">What you run today</h2>
            <p>One line for each place you call an LLM API. Add a line for every distinct workload.</p>
          </div>

          {stored.isExample ? (
            <p className="example-note">
              <Info size={18} aria-hidden="true" />
              <span>
                Example workload: a support chat bot and a nightly ticket tagger. Change any figure
                to use yours.
              </span>
            </p>
          ) : null}

          <PlainEnglishIntake
            onApply={(next) => {
              commit(next);
              setShowAllErrors(false);
              setUndo(null);
            }}
          />

          <ol className="lines__list">
            {lines.map((line, i) => (
              <LineEditor
                key={line.id}
                line={line}
                index={i}
                monthlyCost={report.lines[i]?.currentMonthly ?? 0}
                canRemove={lines.length > 1}
                showAllErrors={showAllErrors}
                onChange={(p) => patch(line.id, p)}
                onRemove={() => remove(line.id)}
              />
            ))}
          </ol>

          {undo ? (
            <div className="notice" role="status">
              <span>Removed {undo.line.label.trim() || "a line"}.</span>
              <button type="button" onClick={restore}>
                Undo
              </button>
            </div>
          ) : null}

          <div className="lines__foot">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={add}
              disabled={lines.length >= MAX_LINES}
            >
              <Plus size={18} aria-hidden="true" />
              Add a line
            </button>
            {lines.length >= MAX_LINES ? (
              <span className="hint">Up to {MAX_LINES} lines.</span>
            ) : null}
            {!stored.isExample ? (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  resetWorkload();
                  setShowAllErrors(false);
                  setUndo(null);
                }}
              >
                <ArrowCounterClockwise size={18} aria-hidden="true" />
                Reset to example
              </button>
            ) : null}
          </div>
        </section>

        <aside className="paper slip" aria-labelledby="slip-title">
          <h2 className="slip__title" id="slip-title">
            Today&rsquo;s bill
          </h2>
          <ul className="slip__rows">
            {report.lines.map((r, i) => (
              <li className="leader-row" key={r.line.id}>
                <span className="leader-row__name">{r.line.label.trim() || `Line ${i + 1}`}</span>
                <span className="leader-row__dots" aria-hidden="true" />
                <span className="leader-row__amt mono">{formatMoney(r.currentMonthly)}</span>
              </li>
            ))}
          </ul>
          <p className="slip__total">
            <span className="slip__fig mono" aria-hidden="true">
              {formatMoney(Math.round(rolling * 100) / 100)}
            </span>
            <span className="sr-only">{formatMoney(report.currentMonthly)} per month</span>
            <span className="slip__unit">a month</span>
          </p>
          <p className="slip__note">
            At list prices, before any saving. The next page re-issues this bill with each saving
            itemised.
          </p>
          {errorCount > 0 && showAllErrors ? (
            <p className="slip__error" role="alert">
              <WarningCircle size={18} weight="fill" aria-hidden="true" />
              <span>
                {errorCount === 1 ? "One field needs a fix." : `${errorCount} fields need a fix.`}
              </span>
            </p>
          ) : null}
          <button type="button" className="btn btn--block" onClick={submit}>
            Re-issue my bill
          </button>
        </aside>
      </div>
    </div>
  );
}
