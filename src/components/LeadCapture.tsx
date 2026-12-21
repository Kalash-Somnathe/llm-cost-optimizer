"use client";

import { Check, LinkSimple, PaperPlaneTilt } from "@phosphor-icons/react";
import { useState } from "react";
import type { WorkloadLine } from "@/lib/types";

interface Props {
  lines: WorkloadLine[];
  savingsBand: "none" | "small" | "large";
  isExample: boolean;
}

export default function LeadCapture({ lines, savingsBand, isExample }: Props) {
  const defaultKind =
    savingsBand === "large" ? "meterline" : savingsBand === "none" ? "price_alert" : "report";

  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [kind, setKind] = useState<"report" | "price_alert" | "meterline">(defaultKind);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{
    reportUrl?: string;
    emailSent?: boolean;
    emailNote?: string;
  } | null>(null);

  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    setSharing(true);
    setShareError(null);
    setCopied(false);
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setShareError(data.error ?? "Could not create a share link right now.");
        return;
      }
      setShareUrl(data.url);
    } catch {
      setShareError("Network error creating share link.");
    } finally {
      setSharing(false);
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in some browsers; link stays selectable.
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          company,
          role,
          kind,
          website,
          lines,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        reportUrl?: string;
        emailSent?: boolean;
        emailNote?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not submit. Please check your email and try again.");
        return;
      }
      setDone({
        reportUrl: data.reportUrl,
        emailSent: data.emailSent,
        emailNote: data.emailNote,
      });
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const heading =
    savingsBand === "large"
      ? "Get a committed-capacity quote & save this report"
      : savingsBand === "none"
        ? "Tell me when prices drop"
        : "Save or email this report";

  const lede =
    savingsBand === "large"
      ? "Your workload shows over $1,000/month in potential savings. Leave your email to get the shareable link and talk to Meterline about committed pricing."
      : savingsBand === "none"
        ? "List prices move often. Leave your email and we will notify you when a model drop changes this result."
        : "Get a copy in your inbox with a read-only link you can paste into Slack or a PR. No email is ever shown on the shared page.";

  return (
    <section className="sec sec--lead" aria-labelledby="lead-title">
      <div className="lead-card">
        <div className="lead-card__share">
          <h2 id="lead-title">{heading}</h2>
          <p className="sec__lede">{lede}</p>
          {isExample ? (
            <p className="hint" style={{ marginTop: 8 }}>
              Note: this is the example workload. Edit it first if you want your own link.
            </p>
          ) : null}

          <div className="share-row">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={handleShare}
              disabled={sharing}
            >
              <LinkSimple size={18} aria-hidden="true" />
              {sharing ? "Creating link…" : "Create shareable link"}
            </button>
            {shareUrl ? (
              <div className="share-result">
                <a href={shareUrl} className="mono">
                  {shareUrl}
                </a>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => copyUrl(shareUrl)}
                >
                  {copied ? <Check size={16} aria-hidden="true" /> : null}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            ) : null}
          </div>
          {shareError ? (
            <p className="field-err" role="alert">
              {shareError}
            </p>
          ) : null}
        </div>

        {done ? (
          <div className="lead-done" role="status">
            <p>
              <strong>Saved.</strong>{" "}
              {done.emailSent
                ? "Check your inbox for the report link."
                : done.emailNote ?? "Your shareable link is ready below."}
            </p>
            {done.reportUrl ? (
              <p className="mono" style={{ marginTop: 8 }}>
                <a href={done.reportUrl}>{done.reportUrl}</a>
              </p>
            ) : null}
          </div>
        ) : (
          <form className="lead-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="lead-email">Work or personal email</label>
              <input
                id="lead-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="lead-form__pair">
              <div className="field">
                <label htmlFor="lead-company">Company (optional)</label>
                <input
                  id="lead-company"
                  name="company"
                  type="text"
                  autoComplete="organization"
                  placeholder="Acme"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="lead-role">Role (optional)</label>
                <input
                  id="lead-role"
                  name="role"
                  type="text"
                  autoComplete="organization-title"
                  placeholder="Founder / Eng Lead"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                />
              </div>
            </div>

            {/* Honeypot for basic spam bots */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="lead-website">Website</label>
              <input
                id="lead-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            {savingsBand === "large" ? (
              <label className="lead-check">
                <input
                  type="checkbox"
                  checked={kind === "meterline"}
                  onChange={(e) => setKind(e.target.checked ? "meterline" : "report")}
                />
                <span>Also have Meterline follow up about committed-use pricing</span>
              </label>
            ) : null}

            {error ? (
              <p className="field-err" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="btn" disabled={submitting}>
              <PaperPlaneTilt size={18} aria-hidden="true" />
              {submitting
                ? "Sending…"
                : savingsBand === "large"
                  ? "Email report & request quote"
                  : savingsBand === "none"
                    ? "Notify me on price drops"
                    : "Email me this report"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
