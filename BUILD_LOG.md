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

**Hours worked:** ~8

**Shipped today:**
- Deterministic cost engine with five levers (model downgrade, routing, batch, prompt caching, Meterline's
  committed-use discount). Each lever is measured as the drop it adds after the one before it, so the
  credits sum exactly to the total saving: no lever can be double-counted. A test proves the sum.
- Pricing catalog for six providers and `PRICING_SOURCES.md`, `MODEL_TIERS.md`.
- Workload input page (feature 1): several lines per workload, all seven fields from the brief, form state
  that survives a reload (validated with zod; a stale or tampered value falls back to the example).
- Results page (feature 4): headline saving, a "credit ladder" drawn to scale, a line-by-line statement with
  the three cheapest eligible models and what you give up, and an honest ending for each savings band.
- Named the app **Rebill**: your LLM bill, re-issued with every saving itemised.
- Lint (ESLint), type-check and test scripts, and the GitHub Actions workflow that runs all three.
- 36 tests across engine, catalog and workload code. `TESTS.md` lists them.

**Audit pass, and what it found (the part worth reading):**
- **Half the catalog was stale.** I re-read every provider's official page against the catalog. Gemini 2.5 Pro
  and 2.5 Flash no longer appear on Google's page, so those rows were unsourced guesses. DeepSeek now lists
  two different models than I had. Groq's Llama 3.x are "contact sales" with no public price. Mistral's lineup
  had changed. Anthropic had a flagship above Opus (Fable 5.2) and OpenAI had a mid model I had skipped
  (GPT-6.2 Sol). All rewritten from the pages; nothing is flagged provisional any more.
- **The tiers were not per task type, which the brief requires.** I had written "v1 is coarse" in
  `MODEL_TIERS.md`. Now a small model counts as mid only on the task types its own provider names it for
  (Anthropic names Haiku for classification, extraction and routing; Google names Flash-Lite for
  summarisation and extraction). Everything else stays strict.
- **Model choice ignored caching and batch.** It picked the lowest list price, so a model with no cache
  price could win over a slightly dearer one that is cheaper to run. It now ranks by real cost, and never
  recommends a model with a higher list price than today's.
- **Caching assumed a 100% hit rate.** Now 90%, stated on the results page, with the limitation for
  low-volume lines written down.
- **The legacy GPT-4 models were labelled frontier**, which they are not in December 2026. Moved down a tier.
  That is what changed the example result.
- Fixed wording in the app that these changes made untrue ("from public benchmarks" became "how each
  provider describes its models"), and rewrote ARCHITECTURE.md and README.md, which still said Tailwind and
  listed the levers in the wrong order.

**Decisions:**
- Chose Gemini 3.5 Flash-Lite (free tier) for the intake LLM: structured output and a hard $0 ceiling,
  which is the cleanest answer to the "$5/day" rule. Behind an adapter so it can be swapped.
  (First choice, Gemini 2.5 Flash, returns 404 for a current key: "no longer available to new users".)
- Written the engine's explanation separately from the engine, so the engine stays pure maths and the
  reader never sees an internal code like "good_enough".
- Errors show only after a field is left or a submit is attempted, then focus moves to the first bad field.
- Designed and checked at 1920 by 1080 first (the screen this is shown on), then 1440 and 375. A first pass
  at 1440 left both sides of the page empty; fixed before commit.

**Learned:**
- Aggregators disagreed with the official pages by 2 to 4 times on some models. Reading the `.md` pricing
  pages directly beats any summary.
- A provider describing its own model is positioning, not evidence. The tier file says so in its first
  section instead of citing a leaderboard I had not read.
- Measuring each lever as a marginal step makes "don't double-count" a property of the code, not something
  to remember.

**Stuck on:**
- The example report shows 97% off ($850 a month to $25). That is the honest arithmetic of GPT-4o's price
  against Mistral Small 4's, but it reads as too good. To revisit on 20 Dec with a more realistic example.
- The verifier flagged one pixel-change under reduced motion in a single parallel run; two re-runs passed
  and ten manual probes saw nothing, so I treated it as load noise. Noting it rather than hiding it.
- No email capture or call booking yet. The page states the honest band; lead capture is 18 Dec.

**Tomorrow:**
- Plain-English intake with Gemini, schema validation and the manual fallback; `PROMPTS.md`.
- Lead capture in Supabase (server side only) and the report email through Resend.
- The 2 tests on validating LLM output.
