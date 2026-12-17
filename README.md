# Rebill: a free LLM cost check

Rebill takes the way a team uses LLM APIs today and re-issues the bill: what they spend now, which
cheaper models would still meet their quality bar, and how much each saving lever is worth, in a
statement they can read in a minute. It is for engineers and founders whose API bill keeps growing,
and it is a free lead-generation tool for Meterline (a fictional company for this assignment) that sells
committed-use capacity and a routing gateway.

> **Status:** in development. The workload form, the cost engine and the results page are built and
> tested. AI intake, lead capture, the shareable result URL and the deploy are planned for 18 to 20
> December, as set out in `BUILD_LOG.md`. This README fills in as each lands.

**Live URL:** not deployed yet (planned for 19 December).

## What it does

1. **Workload input** (built). Several lines per workload: provider and model, requests per month,
   input and output tokens, task type, quality requirement, share of input that is a repeated prefix,
   and share of requests that can wait 24 hours. The form survives a reload.
2. **Plain-English intake** (planned). Describe the workload in a sentence and an LLM turns it into
   structured lines that you review and edit first. If the call fails, the manual form takes over.
3. **Cost engine** (built). Plain TypeScript, no LLM. Five levers (model downgrade, routing, batch,
   prompt caching, Meterline's committed-use discount) applied in a fixed order so nothing is counted twice.
4. **Results page** (built). Headline saving, a ladder of the credits, a line-by-line statement with the
   three cheapest eligible models and what you give up by taking each.
5. **Lead capture** (planned). Email after the result, stored in Supabase, with a Resend email.
6. **Shareable result** (planned). A public URL with email and company stripped, and a generated
   social preview image.

## Quick start

Needs Node 22.

```bash
npm install
cp .env.example .env.local    # fill in the values below
npm run dev                   # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` then `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, strict |
| `npm test` | Vitest (see `TESTS.md`) |

Environment variables (see `.env.example`; none of them is committed):

| Variable | Used for |
| --- | --- |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Plain-English intake, server side only |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase project (public values) |
| `SUPABASE_SECRET_KEY` | Lead writes, server side only |
| `RESEND_API_KEY` | The report email, server side only |

Deploy: connect the GitHub repository to Vercel and set the same variables there (planned for 19 December).

## Decisions

Five trade-offs made so far, with the reason for each. More are added as the build goes on.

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
5. **Plain CSS tokens instead of a CSS framework,** designed and measured at 1920 by 1080 first. The page
   is one designed statement, so a utility framework would only have added a dependency.

## Repository documents

- `ARCHITECTURE.md`: system diagram, data flow, stack, assumptions, and what changes at scale.
- `BUILD_LOG.md`: daily journal.
- `PRICING_SOURCES.md` and `MODEL_TIERS.md`: where every price and tier placement comes from.
- `TESTS.md`: every automated test and how to run it.
- Still to come: `PROMPTS.md`, `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`,
  `LANDING_COPY.md`, `METRICS.md`, `RETRO.md`.
