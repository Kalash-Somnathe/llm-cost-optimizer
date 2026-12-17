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

## Day 2, second session (Day 3 scope) — 2026-12-17

**Hours worked:** ~4

**Shipped today:**
- Built the workload input page (feature 1): several lines per workload, all seven fields from the brief,
  six providers with flagship/mid/small models, and form state that survives a reload (browser storage,
  validated with zod; a stale or tampered value falls back to the example instead of crashing).
- Built the results page (feature 4): headline annual saving, a "credit ladder" that shows the five levers
  in the order the engine applies them with bars drawn to scale, a line-by-line statement with the three
  cheapest eligible models and what you give up by taking each, and three honest endings for the savings
  band (under $50 says so plainly, over $1,000 quantifies the committed-use credit).
- Named the app **Rebill**: your LLM bill, re-issued with every saving itemised. The page is a statement,
  so the credits are shown as arithmetic you can check.
- 16 new tests (30 in total). The ladder test proves the printed arithmetic is exact to the cent:
  today's bill minus every credit equals the re-issued bill.

**Decisions:**
- The engine's own per-line note quotes internal codes ("good_enough"). I left the engine alone and wrote
  the sentence the reader sees in a separate function, so the engine stays pure maths.
- Show errors only after a field is left or a submit is attempted, then focus the first bad field.
  Clearing a number to retype it should not flash red.
- Designed and checked at 1920 x 1080 first (the real screen this is shown on), then 1440 and 375.
  An earlier pass at 1440 left both sides of the page empty; fixed before commit.

**Learned:**
- Storing form state in a hand-rolled external store (not component state) let the input page and the
  results page read the same workload with no context provider, and server render stays stable.

**Stuck on:**
- Still owed: re-verify the prices flagged provisional against the official pages. Not done today.
- No email capture or call booking yet. The page only states the honest band; lead capture is Day 4.

**Tomorrow:**
- Plain-English intake with Gemini, schema validation and the manual fallback; PROMPTS.md.
- Lead capture in the database (server side only), and the report email.
