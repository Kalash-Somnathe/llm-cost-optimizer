# Model quality tiers

The engine never claims a cheaper model is "better." It only recommends a model when that model's
**quality tier meets the user's stated requirement** for the task type. This file defines the tiers,
places each model, and cites a public source per placement. Where a provider's lineup forced a
judgment call, that is stated.

## The three tiers

| Tier | Meaning | Satisfies requirement |
| --- | --- | --- |
| `frontier` | Top-of-lineup reasoning/quality model. | "must stay frontier", and anything below. |
| `mid` | Balanced workhorse; near-frontier quality on most non-reasoning tasks. | "good enough is fine", and below. |
| `small` | Smallest/cheapest model; strong on classification, extraction, short chat. | "cheapest that works". |

A `good_enough` requirement is met by any `mid` or `frontier` model; `cheapest` by any tier. This is
enforced in `src/lib/types.ts` (`REQUIREMENT_MIN_TIER`) and exercised by the engine tests.

## Placements and sources

Primary references (public, provider-independent):
- Artificial Analysis — intelligence index + price/quality frontier: https://artificialanalysis.ai
- LMArena (Chatbot Arena) leaderboard — human preference Elo: https://lmarena.ai
- Each provider's own model card / docs (linked per provider).

| Model | Tier | Basis |
| --- | --- | --- |
| GPT-6.3 Astra, GPT-4o, GPT-4.1 | frontier | OpenAI flagship chat/reasoning tier; top Arena Elo band. https://developers.openai.com/api/docs/models |
| GPT-6.1 Terra, GPT-4o mini | mid | OpenAI mid tier; strong non-reasoning quality at a fraction of flagship cost. |
| GPT-6 Luna | small | OpenAI smallest text model. |
| Claude Opus 5.5 | frontier | Anthropic flagship. https://platform.claude.com/docs/en/about-claude/models |
| Claude Sonnet 5.5 | mid | Anthropic balanced tier; near-Opus on most non-reasoning work. |
| Claude Haiku 4.5 | small | Anthropic smallest/fastest tier. |
| Gemini 2.5 Pro | frontier | Google flagship reasoning. https://ai.google.dev/gemini-api/docs/models |
| Gemini 2.5 Flash | mid | Google balanced, high-throughput tier. |
| Gemini 2.5 Flash-Lite | small | Google cheapest tier, built for high-volume simple tasks. |
| Mistral Large | frontier | Mistral flagship. https://docs.mistral.ai/getting-started/models/models_overview |
| Mistral Medium | mid | Mistral balanced tier. |
| Mistral Small | small | Mistral smallest tier. |
| DeepSeek Reasoner | frontier | DeepSeek reasoning model. https://api-docs.deepseek.com |
| DeepSeek Chat | mid | DeepSeek general chat model. |
| Llama 3.3 70B (Groq) | mid | Open-weight 70B; Arena Elo in the mid band. https://artificialanalysis.ai |
| Llama 3.1 8B (Groq) | small | Open-weight 8B; small tier. |

## Judgment calls (stated honestly, as the brief asks)

1. **Per-task-type nuance (v1 is coarse).** The current tiers are task-agnostic. A model can be
   "frontier" for chat but only "mid" for code or agentic use. The next iteration splits the table by
   task type (chat / classification / summarisation / code / RAG / agentic) with a benchmark per cell
   (e.g. SWE-bench for code, MMLU-Pro for reasoning, a classification benchmark for extraction). The
   engine already keys recommendations on `taskType`, so this is a data change, not a code change.
2. **DeepSeek has no distinct "small" model.** Its public lineup is chat + reasoner. We place reasoner
   as `frontier` and chat as `mid` rather than invent a small tier for it.
3. **Groq is the required open-weight provider**, included for one+ open-weight model rather than a full
   three-tier lineup; we list a 70B (mid) and an 8B (small).
4. **Downgrade targets the cheapest model whose tier clears the bar**, so a "good_enough" chat workload
   on a frontier model is typically moved to the cheapest `mid` model across *all* providers, not just
   within the current provider — that cross-provider move is usually the single biggest saving.
