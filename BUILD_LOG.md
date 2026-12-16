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
