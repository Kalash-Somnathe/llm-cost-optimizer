# Intake Prompt and Schema (`PROMPTS.md`)

The only LLM call in Rebill is `POST /api/intake` (`src/app/api/intake/route.ts`). The cost engine
itself never calls a model.

## Model and bounds

- Default model: `process.env.GEMINI_MODEL` (configured as `gemini-3.5-flash-lite` on the free tier).
- `temperature: 0`, `responseMimeType: "application/json"`, `responseSchema` enforced by Gemini.
- Input cap: 1,500 characters (`INTAKE_MAX_CHARS`).
- Request body cap: 8,000 bytes.
- Timeout: 8 seconds (`AbortController`).
- Rate limit: 15 requests/hour per hashed IP in Supabase (`rate_limits`).
- Global daily cap: `GEMINI_DAILY_CAP` (default `200`/day) in Supabase. When hit, the route returns
  HTTP `429` with `fallback: true` and directs the user to the manual form.

## System prompt

Source: `src/lib/intake/prompt.ts` (`buildIntakeSystemPrompt()`).

```text
You convert a plain-English description of LLM API workloads into structured JSON.
Do NOT calculate costs, savings, or recommendations. Only extract workload parameters.

Allowed provider + modelId pairs (use ONLY exact ids from this list):
- openai / gpt-6.3-astra (GPT-6.3 Astra, frontier)
- openai / gpt-6.2-sol (GPT-6.2 Sol, mid)
- openai / gpt-6.1-terra (GPT-6.1 Terra, mid)
- openai / gpt-6-luna (GPT-6 Luna, small)
- openai / gpt-4o (GPT-4o, mid)
- openai / gpt-4o-mini (GPT-4o mini, small)
- openai / gpt-4.1 (GPT-4.1, mid)
- anthropic / claude-fable-5-2 (Claude Fable 5.2, frontier)
- anthropic / claude-opus-5-5 (Claude Opus 5.5, frontier)
- anthropic / claude-sonnet-5-5 (Claude Sonnet 5.5, mid)
- anthropic / claude-haiku-5-5 (Claude Haiku 5.5, small)
- google / gemini-4-carbon (Gemini 4 Carbon, frontier)
- google / gemini-4-neon (Gemini 4 Neon, frontier)
- google / gemini-4-hydrogen (Gemini 4 Hydrogen, mid)
- google / gemini-3.8-flash (Gemini 3.8 Flash, mid)
- google / gemini-3.5-flash-lite (Gemini 3.5 Flash-Lite, small)
- google / gemini-2.5-flash-lite (Gemini 2.5 Flash-Lite, small)
- mistral / mistral-large-4 (Mistral Large 4, frontier)
- mistral / mistral-small-4 (Mistral Small 4, mid)
- mistral / ministral-3-3b (Ministral 3 (3B), small)
- deepseek / deepseek-v4-pro (DeepSeek V4 Pro, frontier)
- deepseek / deepseek-flash (DeepSeek V4.1 Flash, small)
- groq / openai/gpt-oss-120b (GPT-OSS 120B (Groq), mid)
- groq / openai/gpt-oss-20b (GPT-OSS 20B (Groq), small)

Field rules:
- label: short name (max 80 chars), e.g. 'Support chat bot'.
- provider & modelId: match the exact provider/id pair above. If the user names an older/unknown model, pick the closest listed model and include 'modelId' (and 'provider' if guessed) in 'inferred'.
- requestsPerMonth: positive number. Convert daily/weekly/yearly counts to monthly (x30, x4.33, /12).
- avgInputTokens & avgOutputTokens: positive numbers. If missing, infer realistic defaults for the taskType and list them in 'inferred'.
- taskType: one of chat, classification, summarisation, code, rag, agentic.
- quality: one of frontier, good_enough, cheapest. Default to good_enough if unspecified (and add 'quality' to 'inferred').
- cachedPrefixShare: fraction from 0 to 1 (e.g. 0.7 for 70% repeated system prompt/context). Default 0 if unknown.
- batchableShare: fraction from 0 to 1 (e.g. 0.9 for nightly/offline jobs that can wait 24h). Default 0 if unknown.
- inferred: array of field names you estimated or defaulted instead of reading explicitly from the user's text.

Return up to 8 lines. Do not wrap in markdown fences.
```

## Response JSON schema and server validation

Gemini receives `GEMINI_RESPONSE_SCHEMA` requiring `lines[]` with all fields present (`label`,
`provider`, `modelId`, `requestsPerMonth`, `avgInputTokens`, `avgOutputTokens`, `taskType`,
`quality`, `cachedPrefixShare`, `batchableShare`, `inferred`).

Even with `responseSchema`, the server never trusts the reply directly. `validateIntakeOutput()` in
`src/lib/intake/schema.ts` validates the parsed JSON with zod and then checks:

1. Every `modelId` exists in `src/lib/pricing/catalog.ts`.
2. `model.provider === line.provider` (catches provider/model mismatches).
3. `cachedPrefixShare` and `batchableShare` are finite numbers in `[0, 1]`.
4. `requestsPerMonth`, `avgInputTokens`, `avgOutputTokens` are finite positive numbers within bounds.
5. `inferred` flags are preserved so the review UI badges every estimated field before the user
   confirms. Nothing is sent to the cost engine until the user clicks **Load into form & review**.

## Why it is shaped this way

- Listing the exact catalog pairs in the system prompt prevents hallucinated model IDs from failing
  zod validation on common phrasing.
- Separating extraction from pricing keeps arithmetic deterministic and auditable.
- Requiring an `inferred` array makes guesswork visible instead of quietly inventing token counts.

## Real failures encountered so far

- **Model deprecation (`gemini-2.5-flash` -> 404):** On 17 Dec, calling `gemini-2.5-flash` with a
  current API key returned HTTP `404` ("no longer available to new users"). Switched to
  `gemini-3.5-flash-lite` via `GEMINI_MODEL` so changing models is an env update, not a code change.
- **Malformed/untrusted JSON cases covered by unit tests (`tests/intake.test.ts`):**
  - Out-of-range share values (`cachedPrefixShare: 1.5`) -> rejected.
  - Wrong field types (`requestsPerMonth: "fifty thousand"`) and missing required fields -> rejected.
  - Unknown model ID (`gpt-does-not-exist`) -> rejected.
  - Provider/model mismatch (`anthropic` paired with `gpt-4o`) -> rejected.
- **Fallback behaviour:** Whenever the API key is missing, the hourly or daily cap is hit, the
  8-second timeout triggers, or JSON/schema validation fails, the UI shows the error and leaves the
  manual form immediately usable.
