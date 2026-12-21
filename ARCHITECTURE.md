# Architecture

Status key: **built** means it exists in the repo and passes typecheck/lint/tests.

## System diagram

```
Browser (Next.js client)
  |  workload form (built), results page (built), shared result page /r/[id] (built)
  |
  |  state: browser storage, validated on read              (built)
  |  cost engine: pure TypeScript, runs in the browser      (built)
  |
  +-- POST /api/intake      -> Gemini (server-side key) -> JSON -> zod + catalog check   (built)
  +-- POST /api/report      -> Supabase (reports, stripped + server-recomputed)          (built)
  +-- POST /api/lead        -> Supabase (leads) -> Resend email                          (built)
  +-- GET  /r/[id]          -> Supabase (stripped result) -> same Report view            (built)
  +-- GET  /r/[id]/opengraph-image -> ImageResponse with the savings figure              (built)
```

## Data flow, from plain English to the final report

1. **Describe.** The visitor types a sentence about their workload, or skips this and uses the form.
2. **Extract (built).** The server sends the text to Gemini with a fixed prompt (`PROMPTS.md`)
   and a response schema. The reply is parsed and validated with zod plus catalog/provider checks.
   Anything that fails validation, times out (8 s), hits a limit, or errors is discarded and the
   visitor sees the manual form with a clear message.
3. **Review.** Extracted fields are shown for editing, with the inferred ones marked. No cost is
   calculated until the visitor confirms.
4. **Compute.** The confirmed lines go to the cost engine, which is plain TypeScript with no network
   call and no LLM. Same input, same output, always.
5. **Report.** The result is rendered as a statement: headline saving, a ladder of the five credits in
   the order they were applied, a line-by-line section with the three cheapest eligible models.
6. **Save or share (built).** Only after seeing the result the visitor may create a share link
   (`POST /api/report`) or enter an email (`POST /api/lead`). Leads go to Supabase, an optional email
   goes out through Resend, and `/r/[id]` renders the public report with email and company stripped.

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
- **Resend and Netlify.** Resend for the one transactional email; Netlify hosts the Next.js app
  with environment variables configured in the site dashboard.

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

## How LLM cost and latency stay bounded (built)

- The LLM is used in exactly one place, `POST /api/intake`. The cost engine never calls one.
- Free tier on `gemini-3.5-flash-lite` keeps direct spend at zero on the starter quota.
- Input capped at 1,500 chars (8 KB body cap), per-IP rate limit of 15/hour, and global daily cap
  (`GEMINI_DAILY_CAP`, default 200/day) stored in Supabase via `consume_quota`. When the counter is
  reached, intake returns HTTP `429` with `fallback: true` and directs the user to the manual form.
- An 8-second `AbortController` timeout prevents slow upstream responses from hanging requests.

## Data model (`supabase/schema.sql`)

- `reports`: `id text pk`, `lines jsonb`, `totals jsonb`, `created_at`. Public share snapshots, with
  no email or company fields.
- `leads`: `id uuid pk`, `report_id`, `email`, `company`, `role`, `spend_band`, `kind` (`report` |
  `price_alert` | `meterline`), `created_at`. Private.
- `rate_limits`: `bucket text pk`, `count integer`, `reset_at timestamptz`. Accessed atomically via
  `public.consume_quota(p_bucket, p_limit, p_window_seconds)`.
- Row-level security is enabled on all three tables with **no public policies**. Every read and write
  goes through server routes using `SUPABASE_SECRET_KEY`.

## What to change to handle 10,000 reports a day

Today's design already keeps the expensive part off the server: the cost engine runs in the browser,
so report volume does not cost compute. The pressure points at 10,000 a day are the share page and the
Open Graph image (cache them at the edge by report id), the lead write (queue it, and de-duplicate by
email), and the intake call (a paid tier with a real budget, a queue, and caching of identical inputs).

## What is deliberately not here

- No website builder, template kit or dashboard template.
- No secret in the repo or in the client bundle; every key is a server-side environment variable.
