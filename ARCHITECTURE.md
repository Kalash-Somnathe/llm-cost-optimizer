# Architecture

## Shape of the system

A single Next.js app, deployed on Vercel. The browser renders the UI and holds the
workload form; a few serverless API routes handle the three things that must not run in
the browser: the LLM intake call, saving a lead, and generating the share image.

```
Browser (Next.js client)
  │  workload form, results view, share view
  │
  ├── POST /api/intake      → LLM provider (server-side key) → structured JSON (validated)
  ├── POST /api/lead        → Supabase (store lead) → Resend (confirmation email)
  ├── GET  /api/result/[id] → Supabase (fetch a shared, stripped result)
  └── GET  /api/og/[id]     → dynamic OG image with the savings figure
  │
  └── Cost engine: pure TypeScript, runs on the client AND is unit-tested in isolation
```

## Key decision: the cost engine is deterministic and pure

The savings calculation never calls an LLM. It's a set of pure functions that take the
workload lines + a pricing table and return numbers. This means:

- results are reproducible and testable (the test suite can assert exact figures);
- an LLM hallucination can never change a price or a total;
- the only LLM use is turning free text into structured input, which a human then reviews.

## Lever order (so nothing is double-counted)

Levers are applied in a fixed, documented sequence, each on the *output* of the previous
one:

1. **Model downgrade** — move a line to a cheaper model that still meets its quality bar.
2. **Prompt caching** — discount the repeated-prefix share of input tokens.
3. **Batch pricing** — discount the batchable share of requests.
4. **Routing** — split a line across models by task (state the split).
5. **Committed capacity** — a flat discount on the remaining list price.

Each lever reports its own contribution to the total saving, computed as the delta it
adds at its step — so the contributions sum to the headline number exactly.

## Data model (Supabase)

- `results` — the computed result (anonymized): inputs, totals, lever breakdown, a public
  id. No email/company here.
- `leads` — email + optional company/role/spend-band, linked to a result id. Private.

## Abuse protection

- Per-IP rate limit on the intake and lead routes.
- Max input length on the intake text box.
- A hard daily spend cap on the LLM key, enforced server-side, so one visitor can never
  run up the bill.

## What's deliberately NOT here

- No website builder or template kit (Tailwind + hand-built components only).
- No secret in the repo or shipped to the client — all keys are server-side env vars.
