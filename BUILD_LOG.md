# Build Log

A daily journal of the work. Honest about what shipped, what I learned, and where I got
stuck.

## Day 1 — 2026-12-16

**Hours worked:** ~1.5

**Shipped today:**
- Read the brief end to end and pulled out the six required features and the full list of
  required documents and constraints.
- Decided the stack: Next.js + TypeScript + Tailwind, Supabase for storage, Resend for
  email, Vercel for hosting, GitHub Actions for CI.
- Made the core architecture decision: the cost engine is pure, deterministic TypeScript
  and never calls an LLM — the only LLM use is the plain-English intake, and the manual
  form always works without it.
- Initialized the repo with `README.md`, `ARCHITECTURE.md`, and this log.

**Learned:**
- The assignment is really a product assignment that happens to need code — the rubric
  weights entrepreneurial thinking and customer conversations heavily, so the business
  docs matter as much as the app.
- Keeping the cost maths out of the LLM is the single most important design choice: it's
  what makes the results trustworthy and testable.

**Stuck on:**
- Need to confirm which LLM provider to use for the intake feature (Anthropic vs OpenAI)
  before wiring that route, so the SDK dependency and env vars are right from the start.

**Tomorrow:**
- Scaffold the Next.js app, commit the empty-but-running shell.
- Start the pricing table (`MODEL_TIERS.md` + `PRICING_SOURCES.md`) from primary sources.
- Build the first slice of the deterministic cost engine with its unit tests.

## Day 2 — 2026-12-17

**Hours worked:** ~3

**Shipped today:**
- Scaffolded the app: Next.js 15 + TypeScript (strict, `noUncheckedIndexedAccess`) + Vitest.
- Built the pricing catalog (`src/lib/pricing/catalog.ts`) covering all six required providers —
  OpenAI, Anthropic, Google, Mistral, DeepSeek, Groq — flagship/mid/small tiers. Every price is
  checked against the official pricing page and recorded in `PRICING_SOURCES.md`; volatile or
  not-cleanly-rendered figures are flagged `priceProvisional` rather than guessed.
- Built the deterministic cost engine (`src/lib/engine/costEngine.ts`). It applies the five levers —
  model downgrade, routing, batch, prompt caching, and the Meterline committed-use discount — as a
  sequential pipeline, so each lever's saving is the marginal drop after the previous one. The
  per-lever savings therefore sum **exactly** to total savings: no lever can be double-counted.
- Wrote 14 passing tests (10 engine + 4 catalog), including the explicit no-double-count proof and a
  test that Groq models (no cache tier) get zero caching savings.
- Wrote `MODEL_TIERS.md` (tier framework + per-model placement + honest judgment notes).
- Decision: use **Gemini 3.5 Flash-Lite (free tier)** for the intake LLM — native structured output and a
  hard $0 cost ceiling, which is the cleanest answer to the "$5/day cap" rule. Built behind an adapter
  so Groq/OpenAI is a one-file swap. (First choice was Gemini 2.5 Flash, but the API returns 404 for it
  on a current key: "no longer available to new users". 3.5 Flash-Lite answered a live test call.)

**Learned:**
- The Dec-2026 pricing landscape moved a lot (new model generations, peak/off-peak tiers). Pulling the
  official `.md` pricing pages directly beats trusting aggregators, which disagreed by 2-4x on some models.
- Measuring each lever as a marginal step (rather than independent percentages) makes "don't double-count"
  a structural property instead of something to remember — and it made the proof test trivial.

**Stuck on:**
- A few official price cells (Gemini 3.x/4 flagship output, Haiku 5.5, Mistral) didn't render cleanly in
  this pass; flagged provisional in the catalog and queued for re-verification on Day 3.

**Tomorrow:**
- Build the workload input form (feature 1) with reload-persistent state, and the results page (feature 4)
  with the per-lever contribution chart.
- Re-verify the provisional prices against the rendered official pages.
