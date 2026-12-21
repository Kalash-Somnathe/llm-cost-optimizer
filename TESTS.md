# Tests

40 automated tests in 4 files, run with Vitest. All pass locally; CI runs them on every push to main.

```bash
npm test              # run everything once
npm run test:watch    # re-run on change
npm run lint          # ESLint
npm run typecheck     # TypeScript, strict
```

The brief asks for 8 or more tests, at least 5 on the cost engine (including one that proves levers are
not double-counted) and at least 2 on validating LLM output. The engine has 14, including that proof,
and intake validation has 4 (`tests/intake.test.ts`).

## `tests/engine.test.ts`: the cost engine (14)

| Test | What it covers |
| --- | --- |
| computes current monthly cost from published per-token prices | The baseline arithmetic: requests x tokens x price per million |
| recommends the cheapest model that still meets the quality bar | Downgrade picks the lowest-cost eligible model |
| never downgrades below frontier when quality must stay frontier, and does not route | "Must stay frontier" is never relaxed; routing share is zero |
| **PROOF: per-lever savings sum exactly to total savings (no double counting)** | The five credits add up to today's bill minus the re-issued bill |
| gives no caching savings when there is no repeated prefix | Caching is zero with a 0% prefix |
| gives no caching savings on a model with no cache tier (e.g. Ministral), even with a prefix | A model with no cache price earns no caching credit |
| picks a model that is cheaper to run with caching over one with a lower list price | Selection uses the cost with batch and caching priced in |
| never recommends a model whose list price is higher than today's | The downgrade credit is never negative |
| gives no batch savings when nothing can wait | Batch is zero with a 0% batchable share |
| applies the committed-use discount last, as 20% of the post-lever cost | The flat 20% comes after every other lever |
| flags an already-efficient setup honestly instead of inventing savings | Staying on the cheapest model reports no model switch |
| aggregates a multi-line report and bands savings for the CTA | Multi-line totals and the none / small / large band |
| lets a small model satisfy 'good enough' only on the tasks its provider names it for | Per-task tiers change the recommendation for classification but not for code |
| moves a small model up to mid only on the task types its provider names it for | `effectiveTier` for Flash-Lite, Haiku and a frontier model |

## `tests/catalog.test.ts`: the pricing catalog (4)

| Test | What it covers |
| --- | --- |
| has positive, well-formed prices for every model | No zero, negative or missing price; a cache price is always below the input price |
| covers flagship, mid, and smallest tiers for each full provider | Tier coverage for OpenAI, Anthropic, Google and Mistral |
| includes all six required providers | OpenAI, Anthropic, Google, Mistral, DeepSeek, an open-weight host |
| resolves models by id | Lookup by id |

## `tests/workload.test.ts`: the form, storage, formatting and statement (18)

| Group | Tests | What it covers |
| --- | --- | --- |
| parseStored | 5 | A saved workload is accepted only if it is well formed; stale versions, unknown models, mismatched providers and out-of-range shares are rejected or dropped, so a corrupt browser value falls back to the example instead of crashing |
| validateLine | 2 | Zero, fractional and oversized numbers are flagged with a fix in the message |
| formatting | 3 | Money shows cents under $100, credits use a true minus sign, percent change shows a sign or "n/a" |
| tradeOff | 3 | The "what you give up" sentence: current model, tier drop with provider switch, and a missing cache price only when the line has a cached prefix |
| buildLadder | 3 | The printed statement is exact: today minus every credit equals the re-issued bill to the cent, in the documented order |
| lineReason | 2 | The one-sentence reason never shows an internal code, and says so plainly when the saving is under a dollar |

## `tests/intake.test.ts`: validating LLM intake output (4)

| Test | What it covers |
| --- | --- |
| accepts a valid extracted workload and preserves inferred flags | Well-formed JSON passes and keeps `inferred` flags for the review UI |
| rejects out-of-range share values | `cachedPrefixShare: 1.5` is rejected |
| rejects missing required fields and wrong types | String `requestsPerMonth` and missing required fields are rejected |
| rejects unknown model ids and provider mismatches | Unlisted model id (`gpt-does-not-exist`) and mismatched provider (`anthropic` + `gpt-4o`) are rejected |
