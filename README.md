# Rebill: a free LLM cost check

Rebill takes the way a team uses LLM APIs today and re-issues the bill: what they spend now, which
cheaper models would still meet their quality bar, and how much each saving lever is worth, in a
statement they can read in a minute. It is for engineers and founders whose API bill keeps growing,
and it is a free lead-generation tool for Meterline (a fictional company for this assignment) that sells
committed-use capacity and a routing gateway.

**Live URL:** `https://rebill-llm.netlify.app` *(verify after pushing latest commit to Netlify)*

**Demo video:** [docs/demo.mp4](docs/demo.mp4)

## Screenshots

- Plain-English intake & workload form: [docs/screenshots/01-input.png](docs/screenshots/01-input.png)
- Re-issued bill report: [docs/screenshots/02-report.png](docs/screenshots/02-report.png)
- Shareable read-only report (`/r/[id]`): [docs/screenshots/03-shared-report.png](docs/screenshots/03-shared-report.png)

## What it does

1. **Workload input** (built). Several lines per workload: provider and model, requests per month,
   input and output tokens, task type, quality requirement, share of input that is a repeated prefix,
   and share of requests that can wait 24 hours. The form survives a reload.
2. **Plain-English intake** (built). Describe the workload in a sentence and `POST /api/intake`
   turns it into structured lines via Gemini (`responseSchema` + zod validation). Inferred values are
   badged and nothing is calculated until confirmed. If the call fails, times out, or hits the daily
   cap, the manual form takes over cleanly.
3. **Cost engine** (built). Plain TypeScript, no LLM. Five levers (model downgrade, routing, batch,
   prompt caching, Meterline's committed-use discount) applied in a fixed order so nothing is counted twice.
4. **Results page** (built). Headline saving, a ladder of the credits, a line-by-line statement with the
   three cheapest eligible models and what you give up by taking each.
5. **Lead capture** (built). Asked only after results (`POST /api/lead`), stored privately in
   Supabase (RLS on, no public policies), with optional Resend email delivery. Savings ≥ $1,000/mo
   show the Meterline CTA; < $50/mo show the price-drop alert signup.
6. **Shareable result** (built). `POST /api/report` stores stripped lines and server-recomputed
   totals. `/r/[id]` reuses `Report` with no email or company shown, plus a dynamic Open Graph image
   at `/r/[id]/opengraph-image`.

## Quick start

Needs Node 20+.

```bash
npm ci
cp .env.example .env.local    # fill in the values below
npm run dev                   # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` then `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, strict |
| `npm test` | Vitest (40 tests; see `TESTS.md`) |

Environment variables (see `.env.example`; none of them is committed):

| Variable | Used for |
| --- | --- |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_DAILY_CAP` | Plain-English intake, server side only |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase project (public values) |
| `SUPABASE_SECRET_KEY` | Server-only reads/writes to `reports`, `leads`, and `rate_limits` |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Report email, server side only |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin for `metadataBase` and `/r/[id]` links |

> **Resend note:** without a verified sending domain on Resend, `onboarding@resend.dev` only
> delivers emails to the Resend account owner's own address. Leads and `/r/[id]` share links are
> still saved in Supabase.

Deploy: connect the GitHub repository to Netlify (or Vercel), run `supabase/schema.sql` in the
Supabase SQL Editor, and set the same environment variables in the host dashboard.

## Decisions

1. **The cost engine is deterministic and the LLM stays out of it.** A model that can hallucinate a
   price has no place in a tool whose whole value is a trustworthy number. The LLM only turns text into
   fields that a person then reviews.
2. **Levers are measured one after another, not independently.** Summing independent percentages
   double-counts: a prefix you cache on a model you are leaving is not a saving. The sequential order
   makes the five credits add up to the total exactly, and a test proves it.
3. **The model is chosen by what it costs to run, not its list price,** and never one with a higher list
   price than today's. Otherwise a model with no cache price can win just because its sticker is lower.
4. **Tier placements are judgment grounded in provider documentation, not benchmark scores,** and a small
   model only counts as mid on the tasks its own provider names it for (`MODEL_TIERS.md`). That errs
   toward fewer, safer recommendations rather than bigger headline savings.
5. **Serverless rate limiting via Supabase RPC instead of in-memory counters.** In-memory maps reset
   on every cold start; `consume_quota` keeps per-IP limits and the global daily Gemini cap atomic in Postgres.

## Repository documents

- `ARCHITECTURE.md`: system diagram, data flow, stack, assumptions, and what changes at scale.
- `BUILD_LOG.md`: daily journal (Days 1–6).
- `PROMPTS.md`: intake system prompt, JSON schema, validation, and real failures.
- `PRICING_SOURCES.md` and `MODEL_TIERS.md`: where every price and tier placement comes from.
- `TESTS.md`: automated test list and how to run them.
- `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `LANDING_COPY.md`, `RETRO.md`.
- `supabase/schema.sql`: database schema and RLS setup.
