# Architecture

Status key: **built** means it exists in the repo and is tested; **planned** means designed here and
due on the date named, not yet written.

## System diagram

```
Browser (Next.js client)
  |  workload form (built), results page (built), shared result page (planned, 19 Dec)
  |
  |  state: browser storage, validated on read              (built)
  |  cost engine: pure TypeScript, runs in the browser      (built)
  |
  +-- POST /api/intake      -> Gemini (server-side key) -> JSON -> zod schema   (planned, 18 Dec)
  +-- POST /api/lead        -> Supabase (leads) -> Resend email                   (planned, 18 Dec)
  +-- GET  /r/[id]          -> Supabase (stripped result) -> same Report view     (planned, 19 Dec)
  +-- GET  /r/[id]/og       -> generated Open Graph image with the savings figure (planned, 19 Dec)
```

## Data flow, from plain English to the final report

1. **Describe.** The visitor types a sentence about their workload, or skips this and uses the form.
2. **Extract (planned, 18 Dec).** The server sends the text to Gemini with a fixed prompt (`PROMPTS.md`)
   and a response schema. The reply is parsed and validated with zod. Anything that fails validation,
   times out or errors is discarded and the visitor sees the manual form with a clear message.
3. **Review.** Extracted fields are shown for editing, with the inferred ones marked. No cost is
   calculated until the visitor confirms.
4. **Compute.** The confirmed lines go to the cost engine, which is plain TypeScript with no network
   call and no LLM. Same input, same output, always.
5. **Report.** The result is rendered as a statement: headline saving, a ladder of the five credits in
   the order they were applied, a line-by-line section with the three cheapest eligible models.
6. **Save or share (planned, 18 and 19 Dec).** Only after seeing the result the visitor may enter an
   email. The lead goes to Supabase, an email goes out through Resend, and the report gets a public URL
   with the email and company name stripped.

## Why this stack

- **Next.js (App Router) and TypeScript.** One codebase for the pages and the few server routes that
  must not run in the browser (the LLM call, the lead write, the share image). Strict TypeScript
  (`noUncheckedIndexedAccess`) keeps the engine honest: a price lookup that can be missing is a type
  error, not a silent `NaN`.
- **Plain CSS with design tokens, no CSS framework.** The page is one designed statement, not a
  component kit. Tokens for light and dark live in one place and every colour was contrast-measured.
  A utility framework would have added a build dependency for a page this size.
- **Supabase.** A real Postgres database with row-level security, a free tier, and a server-side key
  for writes. The browser never writes leads directly.
- **Gemini 3.5 Flash-Lite for intake.** It supports structured output and has a free tier, which makes
  the daily spend ceiling zero by construction (see below). The call sits behind one adapter, so
  swapping providers is a one-file change.
- **Resend and Vercel.** Resend for the one transactional email; Vercel because the app is Next.js and
  gets preview URLs for free.

## The cost engine

`src/lib/engine/costEngine.ts`. Pure functions, 14 tests.

**Order of levers, and why.** Downgrade, then routing, then batch, then caching, then the committed
discount. Each lever is measured as the drop it adds after the one before it, so the five credits
add up exactly to the total saving and nothing is counted twice (there is a test that proves the sum).
Downgrade is first because every other lever prices against the model you end up on: caching a prefix
on a model you are about to leave is not a real saving.

**Choosing the model.** Among models that meet the quality bar for the task type and do not cost more
at list price than today's, the engine picks the one that is cheapest to actually run once the batch
share and the cached prefix are priced in. Ranking by list price alone would pick a model with no cache
price even when a slightly dearer one with a cache is cheaper in practice.

**Assumptions, all stated on the results page.**

| Assumption | Value | Why |
| --- | --- | --- |
| Committed-use discount | flat 20% off list, applied last | Given by the brief |
| Routing | 30% of easy requests when "good enough", 50% when "cheapest", 0% when "must stay frontier" | A stated split; the more latitude the user gives, the more we route |
| Cache hit rate | 90% of requests carrying the prefix hit the cache | First requests and expired entries miss; low-volume lines will see fewer hits, so caching is an upper bound for them |
| Cache writes | not charged | Provider write premiums are small against read savings on a hot prefix; noted as a limitation |
| Batch and caching | not stacked | Batch traffic is priced at the batch rate alone, which understates a few providers |
| Prices | published list prices, `PRICING_SOURCES.md` | Nothing negotiated, nothing estimated from usage |

**Tiers.** Quality tiers per task type, with sources and judgment calls, are in `MODEL_TIERS.md`.

## How LLM cost and latency stay bounded (planned, 18 Dec)

- The LLM is used in exactly one place, the intake call. The cost engine never calls one.
- Free tier on the intake model, so the key cannot be billed beyond zero. If the free quota is hit the
  endpoint returns the manual-form fallback rather than failing.
- A maximum input length on the intake text, a per-IP rate limit on the intake and lead routes, and a
  hard daily call counter on the server. When the counter is reached, intake is switched off for the
  day and the visitor sees the manual form with a message saying why.
- A request timeout on the model call, so a slow reply costs the visitor a few seconds, not a hang.

## Data model (Supabase, planned 18 Dec)

- `leads`: email, optional company, role and monthly spend band, and the id of the report. Private.
  Row-level security on, inserts only through the server route.
- `reports`: the workload lines and computed totals, with a public id. No email or company.

## What to change to handle 10,000 reports a day (planned write-up, 20 Dec)

Today's design already keeps the expensive part off the server: the cost engine runs in the browser,
so report volume does not cost compute. The pressure points at 10,000 a day are the share page and the
Open Graph image (cache them at the edge by report id), the lead write (queue it, and de-duplicate by
email), and the intake call (a paid tier with a real budget, a queue, and caching of identical inputs).

## What is deliberately not here

- No website builder, template kit or dashboard template.
- No secret in the repo or in the client bundle; every key is a server-side environment variable.
