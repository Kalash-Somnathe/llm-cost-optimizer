# Model quality tiers

The engine never claims a cheaper model is "better". It recommends a model only when that model's
**quality tier meets the user's stated requirement for the task type**. This file defines the tiers,
places every model, and shows which tier each model holds **per task type**, with the source for each
placement and where we had to use judgment.

## What the sources are, and are not

Every placement below rests on **the provider's own documentation**, read on 2026-12-17: the model
pages and "which model should I choose" guidance linked in each row. We did not quote leaderboard
numbers (no Arena Elo, no benchmark scores). A provider describing its own model is a statement of
positioning, not independent evidence of quality, so every placement is a judgment informed by that
positioning and by price, and the report tells the user to test a switch on their own examples.
Where a provider's page gave no task guidance for a model, the placement says "judgment".

## The three tiers

| Tier | Meaning | Satisfies the requirement |
| --- | --- | --- |
| `frontier` | Top of the provider's lineup. | "Must stay frontier", and everything below. |
| `mid` | The balanced workhorse. | "Good enough is fine", and below. |
| `small` | The smallest, cheapest model. | "Cheapest that works". |

## Tier by task type

A model has one base tier (table further down). The only thing that changes per task is this: **a
small model counts as mid on the task types its own provider names it for, and stays small on every
other task.** Frontier and mid models never move. This is `effectiveTier()` in `src/lib/types.ts`,
driven by the `strongFor` list in `src/lib/pricing/catalog.ts`.

| Task type | A small model counts as mid when it is | Source | What still needs a mid model or above |
| --- | --- | --- | --- |
| Classification / extraction | Claude Haiku 5.5, GPT-6 Luna, Gemini 3.5 Flash-Lite | Anthropic: Haiku 5.5 is "for high-volume, latency-sensitive tasks such as classification, extraction, and routing". OpenAI: Luna is "our most efficient model for focused, high-volume tasks" (judgment: we read "focused" as including labelling and extraction). Google: Flash-Lite for "structured JSON extraction at scale". | Every other small model |
| Summarisation | Gemini 3.5 Flash-Lite only | Google: Flash-Lite for "translation, summarization, and structured JSON extraction at scale". Anthropic and OpenAI name no small model for summarisation. | Haiku 5.5, Luna and the other small models |
| Chat | None | No provider page names a small model for open-ended chat. Judgment. | All small models |
| Code generation | None | Providers position mid models for coding: Google Hydrogen "for everyday coding", OpenAI Sol "from coding to powering agents at scale", Mistral Small 4 "unifying instruct, reasoning, and coding". No small model is named. | All small models |
| RAG / Q&A | None | No provider page names a small model for grounded Q&A. Judgment. | All small models |
| Agentic / multi-step | None | Mid models are positioned for everyday agents (Sol, Hydrogen); long-horizon work is positioned for the top tier: Anthropic Fable 5.2 "for demanding reasoning and long-horizon agentic work", Google Carbon "for long-horizon asynchronous work". A user who needs that picks "must stay frontier". | All small models |

What this does in the engine: a classification line set to "good enough is fine" can move to Haiku
5.5, Luna or Flash-Lite, but a chat line with the same setting cannot; it needs a mid model. The
"must stay frontier" setting is never relaxed on any task.

## Base tier of every model

| Model | Base tier | Basis |
| --- | --- | --- |
| GPT-6.3 Astra | frontier | OpenAI: "our flagship model for complex reasoning and coding". https://developers.openai.com/api/docs/models |
| GPT-6.2 Sol | mid | OpenAI: "our go-to model for everyday work, from coding to powering agents at scale"; "balance intelligence and cost". |
| GPT-6.1 Terra | mid | OpenAI: "a fast, efficient model for visual reasoning, precise computer use, and clear, natural writing". Judgment: it sits between Sol and Luna on price; placed mid because OpenAI does not call it a high-volume model. |
| GPT-6 Luna | small | OpenAI: "our most efficient model for focused, high-volume tasks". |
| GPT-4.1, GPT-4o | mid | Previous generation. Judgment: OpenAI's current model guidance points to the GPT-6 family, so these are placed a tier below the current flagship. They stay in the catalog because many teams still run them. |
| GPT-4o mini | small | Previous-generation small model. Judgment. |
| Claude Fable 5.2 | frontier | Anthropic: "for demanding reasoning and long-horizon agentic work". https://platform.claude.com/docs/en/about-claude/models/overview |
| Claude Opus 5.5 | frontier | Anthropic: "for long-running agentic coding and knowledge work". |
| Claude Sonnet 5.5 | mid | Anthropic: "the best combination of speed and intelligence". |
| Claude Haiku 5.5 | small | Anthropic: "for high-volume, latency-sensitive tasks". |
| Gemini 4 Carbon | frontier | Google: "built for long-horizon asynchronous work and deep verification". https://ai.google.dev/gemini-api/docs/choosing-a-model |
| Gemini 4 Neon | frontier | Google: "built for complex, interactive software engineering, dense knowledge work, and science workflows", with deeper reasoning than Hydrogen. Judgment: placed with Carbon because it is priced just below it and Google says it reasons deeper than the mid model. |
| Gemini 4 Hydrogen | mid | Google: "fast and cost-efficient for everyday coding and agentic workflows". |
| Gemini 3.8 Flash | mid | Previous-generation general model; Google compares Hydrogen to it as its successor. Judgment. |
| Gemini 3.5 Flash-Lite | small | Google: "our fastest, lowest-cost general model for high-volume tasks". |
| Gemini 2.5 Flash-Lite | small | Previous-generation lowest-cost Gemini. Judgment: no task guidance found, so it gets no per-task promotion. |
| Mistral Large 4 | frontier | Mistral: "our most capable model for agentic coding and cybersecurity". https://docs.mistral.ai/inference/model-selection |
| Mistral Small 4 | mid | Mistral: "hybrid model unifying instruct, reasoning, and coding in a single efficient model". |
| Ministral 3 (3B) | small | Mistral's smallest general model. Judgment: no task guidance found, so no per-task promotion. |
| DeepSeek V4 Pro | frontier | DeepSeek's larger model. Judgment: its docs give pricing and specs, not task guidance. https://api-docs.deepseek.com/quick_start/pricing |
| DeepSeek V4.1 Flash | small | DeepSeek's cheaper model. Judgment, same reason. |
| GPT-OSS 120B (Groq) | mid | Groq: "OpenAI's flagship open-weight language model" with reasoning. Judgment: placed mid, not frontier, because we have no evidence it matches the closed flagships. https://console.groq.com/docs/models |
| GPT-OSS 20B (Groq) | small | The smaller open-weight model from the same family. Judgment. |

## Judgment calls, stated plainly

1. **No leaderboard numbers.** See "What the sources are". A reader who wants independent evidence
   should check Artificial Analysis or LMArena for the specific models before a real migration; the
   report says as much.
2. **Per-task promotion is narrow on purpose.** Only three small models are promoted, only on the
   tasks their own provider names them for. Everything else stays strict, so a mistake here makes the
   tool too cautious, not too optimistic.
3. **DeepSeek has no mid tier and Groq has no frontier tier.** DeepSeek's lineup is two models.
   Groq's self-serve open-weight models are not placed at frontier. The brief needs one open-weight
   hosted model, which Groq provides.
4. **Previous-generation models are placed a tier down** (GPT-4.1, GPT-4o, GPT-4o mini, Gemini 3.8
   Flash, Gemini 2.5 Flash-Lite). That is what makes "good enough" workloads on GPT-4o show a saving.
5. **The downgrade target is the model that is cheapest to actually run**, after batch and caching,
   among eligible models whose list price is not above today's. It can be another provider's model,
   which is usually the biggest single saving.
