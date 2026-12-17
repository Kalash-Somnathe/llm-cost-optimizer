"use client";

import { Trash, WarningCircle } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { modelsByProvider, PROVIDER_LABELS } from "@/lib/pricing/catalog";
import type { Provider, QualityRequirement, TaskType, WorkloadLine } from "@/lib/types";
import { formatMoney, formatPercent } from "@/lib/workload/format";
import {
  QUALITY_LABELS,
  QUALITY_ORDER,
  TASK_LABELS,
  TASK_ORDER,
} from "@/lib/workload/labels";
import { validateLine, type LineField } from "@/lib/workload/validate";

const PROVIDERS = Object.keys(PROVIDER_LABELS) as Provider[];

interface Props {
  line: WorkloadLine;
  index: number;
  monthlyCost: number;
  canRemove: boolean;
  showAllErrors: boolean;
  onChange: (patch: Partial<WorkloadLine>) => void;
  onRemove: () => void;
}

function parseCount(text: string): number {
  const n = Number(text.replace(/[,\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

interface NumberFieldProps {
  id: string;
  label: string;
  hint?: string;
  value: number;
  error?: string;
  className: string;
  onChange: (n: number) => void;
  onBlur: () => void;
}

function NumberField({ id, label, hint, value, error, className, onChange, onBlur }: NumberFieldProps) {
  const [text, setText] = useState(value === 0 ? "" : String(value));

  // Follow outside changes (undo, reset) without fighting what the person is typing.
  useEffect(() => {
    setText((t) => (parseCount(t) === value ? t : value === 0 ? "" : String(value)));
  }, [value]);

  const hintId = `${id}-hint`;
  const errId = `${id}-err`;
  const describedBy = [hint ? hintId : "", error ? errId : ""].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`f ${className}`}>
      <label className="f__label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="field mono"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={text}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parseCount(e.target.value));
        }}
        onBlur={onBlur}
      />
      {hint ? (
        <p className="f__hint" id={hintId}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="f__error" id={errId}>
          <WarningCircle size={16} weight="fill" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

export default function LineEditor({
  line,
  index,
  monthlyCost,
  canRemove,
  showAllErrors,
  onChange,
  onRemove,
}: Props) {
  const [touched, setTouched] = useState<Partial<Record<LineField, boolean>>>({});
  const errors = validateLine(line);
  const err = (f: LineField) => (showAllErrors || touched[f] ? errors[f] : undefined);
  const touch = (f: LineField) => () => setTouched((t) => ({ ...t, [f]: true }));

  const models = modelsByProvider(line.provider);
  const name = line.label.trim() || `Line ${index + 1}`;
  const id = line.id;

  return (
    <li className="line" aria-label={name}>
      <div className="line__head">
        <span className="line__no">Line {index + 1}</span>
        <input
          className="line__label"
          type="text"
          value={line.label}
          maxLength={80}
          placeholder="Name this workload"
          aria-label={`Name for line ${index + 1}`}
          onChange={(e) => onChange({ label: e.target.value })}
        />
        {canRemove ? (
          <button
            type="button"
            className="icon-btn line__remove"
            aria-label={`Remove ${name}`}
            onClick={onRemove}
          >
            <Trash size={20} aria-hidden="true" />
          </button>
        ) : null}
        <p className="line__cost">
          Costs about <strong className="mono">{formatMoney(monthlyCost)}</strong> a month today
        </p>
      </div>

      <div className="line__grid">
        <div className="f f--provider">
          <label className="f__label" htmlFor={`${id}-provider`}>
            Provider
          </label>
          <select
            id={`${id}-provider`}
            className="field"
            value={line.provider}
            onChange={(e) => {
              const provider = e.target.value as Provider;
              const first = modelsByProvider(provider)[0];
              onChange({ provider, modelId: first ? first.id : line.modelId });
            }}
          >
            {PROVIDERS.map((p) => (
              <option key={p} value={p}>
                {PROVIDER_LABELS[p]}
              </option>
            ))}
          </select>
        </div>

        <div className="f f--model">
          <label className="f__label" htmlFor={`${id}-model`}>
            Model you use today
          </label>
          <select
            id={`${id}-model`}
            className="field"
            value={line.modelId}
            onChange={(e) => onChange({ modelId: e.target.value })}
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label} ({m.tier})
              </option>
            ))}
          </select>
        </div>

        <NumberField
          id={`${id}-requests`}
          className="f--num"
          label="Requests per month"
          value={line.requestsPerMonth}
          error={err("requestsPerMonth")}
          onChange={(n) => onChange({ requestsPerMonth: n })}
          onBlur={touch("requestsPerMonth")}
        />
        <NumberField
          id={`${id}-in`}
          className="f--num"
          label="Input tokens per request"
          hint="Prompt, context and any retrieved text."
          value={line.avgInputTokens}
          error={err("avgInputTokens")}
          onChange={(n) => onChange({ avgInputTokens: n })}
          onBlur={touch("avgInputTokens")}
        />
        <NumberField
          id={`${id}-out`}
          className="f--num"
          label="Output tokens per request"
          hint="What the model writes back."
          value={line.avgOutputTokens}
          error={err("avgOutputTokens")}
          onChange={(n) => onChange({ avgOutputTokens: n })}
          onBlur={touch("avgOutputTokens")}
        />

        <div className="f f--task">
          <label className="f__label" htmlFor={`${id}-task`}>
            What it does
          </label>
          <select
            id={`${id}-task`}
            className="field"
            value={line.taskType}
            onChange={(e) => onChange({ taskType: e.target.value as TaskType })}
          >
            {TASK_ORDER.map((t) => (
              <option key={t} value={t}>
                {TASK_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="f f--quality">
          <legend className="f__label">Quality you need</legend>
          <div className="seg">
            {QUALITY_ORDER.map((q: QualityRequirement) => (
              <label className="seg__opt" key={q}>
                <input
                  type="radio"
                  name={`${id}-quality`}
                  value={q}
                  checked={line.quality === q}
                  onChange={() => onChange({ quality: q })}
                />
                <span className="seg__dot" aria-hidden="true" />
                <span>{QUALITY_LABELS[q]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="f f--share">
          <label className="f__label" htmlFor={`${id}-prefix`}>
            Repeated prompt prefix
          </label>
          <div className="range">
            <input
              id={`${id}-prefix`}
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(line.cachedPrefixShare * 100)}
              aria-describedby={`${id}-prefix-hint`}
              onChange={(e) => onChange({ cachedPrefixShare: Number(e.target.value) / 100 })}
            />
            <output className="mono" htmlFor={`${id}-prefix`}>
              {formatPercent(line.cachedPrefixShare)}
            </output>
          </div>
          <p className="f__hint" id={`${id}-prefix-hint`}>
            Share of the input that is the same system prompt or context on every request.
          </p>
        </div>

        <div className="f f--share">
          <label className="f__label" htmlFor={`${id}-batch`}>
            Can wait 24 hours
          </label>
          <div className="range">
            <input
              id={`${id}-batch`}
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(line.batchableShare * 100)}
              aria-describedby={`${id}-batch-hint`}
              onChange={(e) => onChange({ batchableShare: Number(e.target.value) / 100 })}
            />
            <output className="mono" htmlFor={`${id}-batch`}>
              {formatPercent(line.batchableShare)}
            </output>
          </div>
          <p className="f__hint" id={`${id}-batch-hint`}>
            Share of requests that do not need an instant answer, such as nightly jobs.
          </p>
        </div>
      </div>
    </li>
  );
}
