"use client";

import { Sparkle, WarningCircle, X } from "@phosphor-icons/react";
import { useState } from "react";
import { INTAKE_MAX_CHARS } from "@/lib/intake/prompt";
import { getModel } from "@/lib/pricing/catalog";
import type { InferredFlags, WorkloadLine } from "@/lib/types";
import { QUALITY_LABELS, TASK_LABELS } from "@/lib/workload/labels";

interface ExtractedItem {
  line: WorkloadLine;
  inferred: InferredFlags;
}

interface Props {
  onApply: (lines: WorkloadLine[]) => void;
}

const FIELD_NAMES: Partial<Record<keyof WorkloadLine, string>> = {
  label: "name",
  provider: "provider",
  modelId: "model",
  requestsPerMonth: "requests/mo",
  avgInputTokens: "input tokens",
  avgOutputTokens: "output tokens",
  taskType: "task",
  quality: "quality",
  cachedPrefixShare: "cache %",
  batchableShare: "batch %",
};

export default function PlainEnglishIntake({ onApply }: Props) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<ExtractedItem[] | null>(null);

  async function handleExtract(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (trimmed.length < 10) {
      setError("Describe your workload in at least a short sentence.");
      return;
    }
    setLoading(true);
    setError(null);
    setPreview(null);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = (await res.json()) as { items?: ExtractedItem[]; error?: string };
      if (!res.ok || !data.items) {
        setError(
          data.error ??
            "Could not parse your description. Please enter your workload manually below.",
        );
        return;
      }
      setPreview(data.items);
    } catch {
      setError("Network error while parsing. Please enter your workload manually below.");
    } finally {
      setLoading(false);
    }
  }

  function handleConfirm() {
    if (!preview) return;
    onApply(preview.map((item) => item.line));
    setPreview(null);
  }

  return (
    <section className="intake-box" aria-labelledby="intake-title">
      <div className="intake-box__head">
        <h3 id="intake-title">
          <Sparkle size={18} aria-hidden="true" />
          Or describe your stack in plain English
        </h3>
        <span className="hint">
          {text.length}/{INTAKE_MAX_CHARS}
        </span>
      </div>

      <form className="intake-form" onSubmit={handleExtract}>
        <label htmlFor="intake-text" className="sr-only">
          Describe your LLM API workloads
        </label>
        <textarea
          id="intake-text"
          rows={3}
          maxLength={INTAKE_MAX_CHARS}
          placeholder="e.g. We run a support chatbot on GPT-4o with 40k chats/month, ~3500 input tokens (mostly a repeated system prompt) and 300 output tokens. Also nightly ticket tagging, 200k/month on GPT-4o."
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="intake-form__actions">
          <button type="submit" className="btn btn--ghost btn--sm" disabled={loading}>
            {loading ? "Extracting…" : "Extract workload"}
          </button>
          <span className="hint">Nothing is calculated until you confirm.</span>
        </div>
      </form>

      {error ? (
        <p className="field-err" role="alert" style={{ marginTop: 10 }}>
          <WarningCircle size={16} aria-hidden="true" style={{ verticalAlign: "-3px", marginRight: 6 }} />
          {error}
        </p>
      ) : null}

      {preview ? (
        <div className="intake-preview" role="region" aria-label="Extracted workloads to review">
          <div className="intake-preview__head">
            <strong>Review extracted lines ({preview.length})</strong>
            <button
              type="button"
              className="icon-btn"
              aria-label="Discard extracted lines"
              onClick={() => setPreview(null)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <p className="hint">
            Values marked <em>inferred</em> were estimated because they were not stated explicitly.
            Load them into the form to edit before running the bill.
          </p>
          <ul className="intake-preview__list">
            {preview.map((item) => {
              const modelLabel = getModel(item.line.modelId)?.label ?? item.line.modelId;
              const inferredKeys = (Object.keys(item.inferred) as Array<keyof WorkloadLine>).filter(
                (k) => item.inferred[k],
              );
              return (
                <li key={item.line.id} className="intake-preview__item">
                  <div className="intake-preview__top">
                    <strong>{item.line.label}</strong>
                    <span className="mono">{modelLabel}</span>
                  </div>
                  <p className="intake-preview__meta">
                    {item.line.requestsPerMonth.toLocaleString()} req/mo &middot;{" "}
                    {item.line.avgInputTokens.toLocaleString()} in /{" "}
                    {item.line.avgOutputTokens.toLocaleString()} out tokens &middot;{" "}
                    {TASK_LABELS[item.line.taskType]} &middot; {QUALITY_LABELS[item.line.quality]}
                  </p>
                  {inferredKeys.length > 0 ? (
                    <p className="intake-preview__badges">
                      {inferredKeys.map((k) => (
                        <span key={k} className="tag-inferred">
                          {FIELD_NAMES[k] ?? k}: inferred
                        </span>
                      ))}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <div className="intake-form__actions">
            <button type="button" className="btn btn--sm" onClick={handleConfirm}>
              Load into form &amp; review
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setPreview(null)}>
              Discard
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
