# LLM Cost Optimizer

A free web tool that tells a team, in plain numbers, how much they could cut their
monthly LLM API bill — and how. You describe your workloads (either by filling a form
or by writing a sentence and letting the app structure it), and it computes the savings
from concrete levers: switching models, prompt caching, batch pricing, routing, and
committed-capacity discounts.

Built for Meterline's product assignment.

> **Status:** in active development (see `BUILD_LOG.md` for daily progress). This README
> grows as features land.

---

## What it does (the 6 pieces)

1. **Workload input** — add one or more lines of usage: provider + model, requests/month,
   avg input/output tokens, task type, quality requirement, repeated-prefix share (for
   caching), and batchable share. Form state survives a reload.
2. **Plain-English intake** — type a sentence like *"we run ~2M GPT-4o chat requests a
   month, mostly short"* and an LLM turns it into structured, reviewable fields. Works
   with the AI switched off (manual form is always the fallback). This is the **only**
   place an LLM is used — the cost maths is fully deterministic.
3. **Cost engine** — current spend vs optimized spend, broken down by lever, with the
   order the levers are applied shown so nothing is double-counted.
4. **Results** — headline savings, per-line breakdown, a top-3 model comparison, and a
   chart of how much each lever contributed.
5. **Lead capture** — optional email + company/role, stored in a real backend, with a
   transactional confirmation email and abuse protection.
6. **Shareable result** — a public URL (with personal fields stripped) and a dynamic
   social preview image showing the savings figure.

---

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | one codebase for UI + serverless API; strong typing for the cost engine |
| Styling | Tailwind CSS | fast, no custom build; no page-builder templates |
| Backend | Supabase (Postgres) | real database for leads, generous free tier |
| Email | Resend | simple transactional email API |
| LLM | *(to be confirmed: Anthropic or OpenAI)* | only for the intake feature, server-side, with a hard daily spend cap |
| Hosting | Vercel | native Next.js deploys, preview URLs |
| CI | GitHub Actions | lint + type-check + tests on every push to main |

---

## Running locally

> Setup instructions land with the first app commit. Planned:
>
> ```bash
> npm install
> cp .env.example .env.local   # fill in Supabase, Resend, and LLM keys
> npm run dev
> ```

---

## Repository documents

This repo keeps its thinking in the open, as the assignment requires:

- `ARCHITECTURE.md` — how the system fits together and why.
- `BUILD_LOG.md` — daily progress journal (the most important file).
- `PRICING_SOURCES.md` / `MODEL_TIERS.md` — where every price and model tier comes from.
- `PROMPTS.md` — the exact prompts used for the intake feature.
- `TESTS.md` — the test plan and what each test proves.
- Business docs: `GTM.md`, `UNIT_ECONOMICS.md`, `CUSTOMER_CONVERSATIONS.md`,
  `LANDING_COPY.md`, `METRICS.md`, `RETRO.md`.
