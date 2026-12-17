# Pricing sources

Every per-token price in the cost engine, with the official pricing page and the date checked.
All figures are **USD per 1,000,000 tokens**. Prices verified **2026-12-17** against the official
pages below. The code (`src/lib/pricing/catalog.ts`) carries the same `priceChecked` date.

No entry is provisional: each price below was read from the official page on the date shown. Where a
page publishes more than one rate (peak and off-peak, prompt-length bands, introductory pricing) the
choice we made is written next to the price. Models whose price we could not find on a public page
(for example Groq's Llama 3.x, which is now "contact sales") are not in the catalog.

---

## OpenAI
Source: https://developers.openai.com/api/docs/pricing — checked 2026-12-17
- GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 — cached input $0.40
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2.00 / output $10.00 — cached input $0.10
- GPT-6.1 Terra (`gpt-6.1-terra`): input $1.00 / output $5.00 — cached input $0.05
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 — cached input $0.01
- GPT-4o (`gpt-4o`): input $2.50 / output $10.00 — cached input $1.25
- GPT-4o mini (`gpt-4o-mini`): input $0.15 / output $0.60 — cached input $0.075
- GPT-4.1 (`gpt-4.1`): input $2.00 / output $8.00 — cached input $0.50
- Batch API: 50% off standard rates — https://developers.openai.com/api/docs/pricing — checked 2026-12-17

## Anthropic
Source: https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-17
- Claude Fable 5.2 (`claude-fable-5-2`): input $8.00 / output $40.00
  - Prompt caching: 5m write $10.00 / 1h write $16.00 / cache read $0.20
  - Batch: input $4.00 / output $20.00
- Claude Opus 5.5 (`claude-opus-5-5`): input $4.00 / output $20.00
  - Prompt caching: 5m write $5.00 / 1h write $8.00 / cache read $0.20 (0.05x input)
  - Batch: input $2.00 / output $10.00
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2.00 / output $10.00
  - Prompt caching: 5m write $2.50 / cache read $0.10 (0.05x input)
  - Batch: input $1.00 / output $5.00
- Claude Haiku 5.5 (`claude-haiku-5-5`): input $0.10 / output $0.50 (prompts up to 100,000 tokens)
  - Prompt caching: 5m write $0.125 / 1h write $0.20 / cache read $0.01
  - Batch: input $0.05 / output $0.25
  - Judgment: Haiku 5.5 charges more for prompts over 100,000 tokens (input $0.50 / output $2.50).
    The engine uses the up-to-100k rates; a workload with prompts above 100k would be under-costed.

## Google (Gemini)
Source: https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-17 (paid tier, standard)
- Gemini 4 Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 — cache read $0.20 — batch $2.00 / $10.00
- Gemini 4 Neon (`gemini-4-neon`): input $3.00 / output $15.00 — cache read $0.15 — batch $1.50 / $7.50
- Gemini 4 Hydrogen (`gemini-4-hydrogen`): input $1.50 / output $7.50 — cache read $0.075 — batch $0.75 / $3.75
- Gemini 3.8 Flash (`gemini-3.8-flash`): input $0.75 / output $3.75 — cache read $0.075
  - Judgment: this is the introductory rate through 31 December 2026. From 1 January 2027 the page
    lists $1.50 / $7.50 and cache $0.15. We use the rate in force today.
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.30 / output $2.50 — cache read $0.03
- Gemini 2.5 Flash-Lite (`gemini-2.5-flash-lite`): input $0.10 / output $0.40 — cache read $0.01
- Batch API: 50% cost reduction (stated on the page; the Carbon batch row confirms $2.00 / $10.00).
  - Judgment: Gemini 4 caching is implicit only (a hit is not guaranteed), and from 12 January 2027
    cache writes on Gemini 4 models cost 1.25x input. The engine prices the read as the page does.
  - Gemini 2.5 Pro and 2.5 Flash no longer appear on the page and were removed.

## Mistral
Source: https://docs.mistral.ai/inference/pricing — checked 2026-12-17
- Mistral Large 4 (`mistral-large-4`): input $0.70 / output $2.10 — cached input $0.07
- Mistral Small 4 (`mistral-small-4`): input $0.15 / output $0.60 — no cached-input price listed
- Ministral 3 (3B) (`ministral-3-3b`): input $0.10 / output $0.10 — no cached-input price listed
- Batch API: 50% discount — https://docs.mistral.ai/inference/batch-processing — checked 2026-12-17
- Global endpoint prices; regional (EU) inference adds 10%.

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-17
- DeepSeek V4 Pro (`deepseek-v4-pro`): input $1.32 / output $3.96 — cache hit $0.044 (peak rates)
- DeepSeek V4.1 Flash (`deepseek-flash`): input $0.30 / output $1.20 — cache hit $0.006 (peak rates)
  - Judgment: DeepSeek publishes peak and off-peak rates, and off-peak is half the peak rate. Peak is
    01:00-04:00 and 06:00-10:00 UTC on weekdays. We use the peak rate so that recommending DeepSeek
    never overstates a saving. DeepSeek has a two-model lineup, so there is no mid tier.
  - No batch discount is published for DeepSeek.

## Groq (open-weight, hosted)
Source: https://console.groq.com/docs/models — checked 2026-12-17
- GPT-OSS 120B (`openai/gpt-oss-120b`): input $0.33 / output $0.71 — cached input $0.165
- GPT-OSS 20B (`openai/gpt-oss-20b`): input $0.17 / output $0.36 — cached input $0.085
- Prompt caching: 50% discount on cached input tokens — https://console.groq.com/docs/prompt-caching — checked 2026-12-17
  (applies to the GPT-OSS models, which is what the catalog uses)
- Batch: 50% lower cost — https://console.groq.com/docs/batch — checked 2026-12-17
  - Judgment: Groq's Llama 3.3 70B and Llama 3.1 8B are listed as "contact sales" with no public price,
    so they are not in the catalog. Groq's self-serve open-weight models are used instead.
