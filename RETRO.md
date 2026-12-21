# Retrospective (`RETRO.md`)

> Written honestly from the real build history in `BUILD_LOG.md` and git commits. Kalash should
> read and edit any personal reflections before submitting.

## 1. Hardest bug or flaw caught

The hardest flaw was not a crash—it was silently wrong pricing and model-tier logic in the first
draft of the catalog. When I audited every provider's official pricing page on 17 December, half the
catalog turned out to be stale or unsourced: Gemini 2.5 Pro/Flash were no longer on Google's page,
DeepSeek had changed its lineup, Groq's Llama 3.x models were "contact sales" with no public list
price, and legacy GPT-4 models were still marked `frontier`. On top of that, `chooseRecommended`
originally ranked models by **list price** instead of **real levered cost**, which meant a model
with no prompt caching could beat a slightly dearer model that was much cheaper to actually run.
Rewriting the catalog from primary pages, adding per-task `strongFor` tiers, and ranking candidates
by `leveredCost()` fixed the root cause so the engine stopped making misleading recommendations.

## 2. A decision I reversed

I started on Day 1 planning to use **Tailwind CSS** and **Gemini 2.5 Flash**. Both were reversed.
For styling, this app is one statement-style sheet rather than a broad component kit; switching to
plain CSS tokens gave cleaner control over print-like density, dark mode, and contrast with fewer
dependencies. For intake, calling `gemini-2.5-flash` with a current key returned HTTP `404` ("no
longer available to new users"). I switched to `gemini-3.5-flash-lite` behind the `GEMINI_MODEL`
env var so the model can be changed without editing code. I also switched hosting from Vercel to
Netlify at the finish because Netlify was already connected for this project.

## 3. How the intake prompt evolved (and a breaking input)

The intake prompt moved from a loose extraction idea to a strict contract: list every exact
`provider / modelId` pair in the system prompt, explicitly forbid calculating costs, require an
`inferred` array listing estimated fields, and pair Gemini's `responseSchema` with server-side zod
validation plus a catalog lookup. The breaking cases we guard against in `tests/intake.test.ts` are
outputs where the model invents an unlisted model ID (`gpt-does-not-exist`), pairs the wrong
provider with a real model (`anthropic` + `gpt-4o`), emits a string where a number is required
(`"fifty thousand"`), or returns a share outside `[0, 1]` (`cachedPrefixShare: 1.5`). Any of those
rejects cleanly and falls back to the manual form instead of corrupting the cost engine.

## 4. AI tool use (including one time it was wrong)

I used AI coding assistants heavily to scaffold the Next.js app, write tests, draft documentation,
and wire the Supabase/Resend/Gemini routes. One clear time it was wrong: during the initial pricing
pass, unverified model names and prices drifted into the catalog until I forced a direct check
against each provider's official page, which exposed 2–4× discrepancies against summaries and
recalled data. Keeping the cost engine deterministic and requiring primary-source URLs in
`PRICING_SOURCES.md` caught that error before submission.

## 5. Self-ratings (1–10)

- **Discipline:** 4/10 — Commits landed across fewer distinct days than the 5-day target (16, 17,
  and 21 December), leaving a tight rush on deadline day.
- **Code:** 8/10 — Strict TypeScript, pure deterministic engine, sequential no-double-count proof,
  clean ESLint, server-side validation, and 40 unit tests.
- **Design:** 8/10 — Cohesive statement-sheet layout with light/dark tokens, clear visual hierarchy,
  and responsive breakpoints tested at desktop and mobile widths.
- **Problem-solving:** 8/10 — Caught and fixed catalog staleness, cost-based model selection, and
  serverless rate limiting with Supabase RPC instead of broken in-memory counters.
- **Product:** 7/10 — Strong honest UX (no login before results, inferred-field badges, realistic
  savings bands), held back by not completing the three real customer conversations in time.
