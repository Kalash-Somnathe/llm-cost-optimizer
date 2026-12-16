# Pricing sources

Every per-token price in the cost engine, with the official pricing page and the date checked.
All figures are **USD per 1,000,000 tokens**. Prices verified **2026-12-17** against the official
pages below. The code (`src/lib/pricing/catalog.ts`) carries the same `priceChecked` date.

Entries tagged **(provisional)** are flagged `priceProvisional: true` in the catalog: the official
figure is volatile (peak/off-peak or recent changes) or did not render cleanly from the pricing page,
and must be re-confirmed before a public launch. We would rather under-promise savings than cite a
price we could not pin to source.

---

## OpenAI
Source: https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 — cached input $0.40
- GPT-6.1 Terra (`gpt-6.1-terra`): input $1.00 / output $5.00 — cached input $0.05
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 — cached input $0.01
- GPT-4o (`gpt-4o`): input $2.50 / output $10.00 — cached input $1.25
- GPT-4o mini (`gpt-4o-mini`): input $0.15 / output $0.60 — cached input $0.075
- GPT-4.1 (`gpt-4.1`): input $2.00 / output $8.00 — cached input $0.50
- Batch API: 50% off standard rates — https://developers.openai.com/api/docs/pricing — checked 2026-12-17

## Anthropic
Source: https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Claude Opus 5.5 (`claude-opus-5-5`): input $4.00 / output $20.00
  - Prompt caching: 5m write $5.00 / 1h write $8.00 / cache read $0.20 (0.05x input)
  - Batch: input $2.00 / output $10.00
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2.00 / output $10.00
  - Prompt caching: 5m write $2.50 / cache read $0.10 (0.05x input)
  - Batch: input $1.00 / output $5.00
- Claude Haiku 4.5 (`claude-haiku-4-5`): input $1.00 / output $5.00 — cache read $0.10 — batch $0.50 / $2.50 **(provisional)**
  - Judgment: Haiku 5.5 is now the current small model; its exact row was not captured in this pass.
    We use the confirmed Haiku 4.5 figures and will swap to Haiku 5.5 once verified.

## Google (Gemini)
Source: https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17
- Gemini 2.5 Pro (`gemini-2.5-pro`): input $1.25 / output $10.00 — cache read $0.31 **(provisional)**
- Gemini 2.5 Flash (`gemini-2.5-flash`): input $0.30 / output $2.50 — cache read $0.075 **(provisional)**
- Gemini 2.5 Flash-Lite (`gemini-2.5-flash-lite`): input $0.10 / output $0.40 — cache read $0.025 **(provisional)**
  - Judgment: newer Gemini 3.x / 4 Carbon models exist; the flagship 4 Carbon output rate did not
    render cleanly from the page, so we ship the fully-sourced 2.5 family and will add the 3.x/4 tier
    once their table is confirmed. Batch API: 50% off (stated on the pricing page).

## Mistral
Source: https://mistral.ai/pricing/api/ — checked 2026-12-17 **(provisional — page rendered partially)**
- Mistral Large (`mistral-large-latest`): input $2.00 / output $6.00
- Mistral Medium (`mistral-medium-latest`): input $0.40 / output $2.00
- Mistral Small (`mistral-small-latest`): input $0.10 / output $0.30
- Batch API: 50% off (stated by Mistral). All three to be re-confirmed against the rendered page.

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17 **(provisional — peak/off-peak tiers, prices moved in 2026)**
- DeepSeek Reasoner (`deepseek-reasoner`): input $0.55 / output $2.19 — cache-hit input $0.14
- DeepSeek Chat (`deepseek-chat`): input $0.27 / output $0.42 — cache-hit input $0.028
  - Judgment: DeepSeek publishes standard (off-peak) and peak rates; we use the standard rate and
    note the peak premium. DeepSeek ships a two-model lineup (chat/reasoner) — see MODEL_TIERS.md.

## Groq (open-weight, hosted)
Source: https://groq.com/pricing — checked 2026-12-17
- Llama 3.3 70B Versatile (`llama-3.3-70b-versatile`): input $0.59 / output $0.79
- Llama 3.1 8B Instant (`llama-3.1-8b-instant`): input $0.05 / output $0.08
  - Groq bills a flat per-token rate with **no prompt-caching discount tier**; the engine therefore
    applies zero caching savings to Groq models (proven by a test in `tests/engine.test.ts`).
