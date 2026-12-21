# Metrics (`METRICS.md`)

## North Star metric

**Weekly completed reports with a share link created or email captured** (not DAU, not pageviews).

Why: a repeat visitor checking the example workload adds zero business value, and a cost calculator
is naturally low-frequency (you run it when an invoice spikes or a model launches). A user who edits
their real workload *and* either generates a `/r/[id]` link or leaves an email has gotten enough
value to bring the statement to a teammate or ask for follow-up.

## Three input metrics

1. **Form completion rate (`report_viewed / form_started`):** measures whether engineers can enter
   their real numbers without abandoning on token counts or model names. Plain-English intake exists
   to lift this.
2. **Trust / edit depth (% of reports where ≥2 fields differ from defaults or example):** separates
   curious clicks on the example workload from genuine bills.
3. **High-intent capture rate (`meterline_leads / large_band_reports`):** of teams whose report
   shows ≥$1,000/month in savings, how many submit the committed-capacity CTA? This is the direct
   bridge from free tool to pipeline.

## First instrumentation to add

No analytics SDK is installed yet. When deploying beyond the prototype, add lightweight server-side
and privacy-friendly client events (no prompt text or raw emails in analytics):

- `intake_used` (`ok` / `fallback_timeout` / `fallback_cap` / `fallback_validation`)
- `report_viewed` (`is_example: boolean`, `savings_band: none|small|large`, `line_count`)
- `share_link_created` (`savings_band`, `line_count`)
- `lead_submitted` (`kind: report|price_alert|meterline`, `spend_band`)

## The one number that changes direction

**If `lead_submitted / report_viewed` stays below 4% across the first 150 real (non-example)
reports**, stop refining the pricing catalog or intake prompt and change **the post-report offer**.
Engineers may trust the math and simply not want a sales follow-up or generic email—in which case
the next experiment is a concrete artefact (e.g., exportable CSV/Terraform snippet or copy-paste
provider migration checklist) behind the email step, or testing a higher-intent landing page aimed
at finance/FinOps owners rather than ICs.
