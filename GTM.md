# Go-to-Market Plan (`GTM.md`)

## Target user

**Engineering lead, Staff/Principal engineer, or technical founder at a seed-to-Series B SaaS or AI
product company** (5–60 engineers) spending roughly **$1,500–$25,000/month** on OpenAI, Anthropic, or
Google APIs. Too small for an enterprise procurement team, big enough that an unexpected invoice
hurts runway and gets asked about in the Monday founder/ops review.

## Trigger moment and search terms

The trigger is **invoice shock or a new model release**: the monthly API bill doubles after shipping a
chat or agent feature, a CFO/investor asks "why did COGS jump?", or a provider announces cheaper
models and someone has to decide whether switching is worth a week of evals.

Search terms they type:
- `openai api cost calculator`
- `gpt-4o vs claude sonnet cost comparison`
- `reduce llm api bill`
- `prompt caching savings calculator`
- `llm batch api pricing`

## Where they already spend time

- **Hacker News** (`Show HN` and pricing-change threads)
- **r/LocalLLaMA**, **r/OpenAI**, **r/SaaS**, **r/startups**
- **X/Twitter** AI-engineering circles following provider pricing announcements
- **Indie Hackers** and **founder Slack/Discord communities** (e.g., YC Startup School forums,
  Latent Space Discord, MLOps Community Slack)
- **GitHub** issues and READMEs of wrappers/frameworks (LiteLLM, Vercel AI SDK, LangChain)

## First 100 users in 30 days at $0 budget

1. **Days 1–7 (20 users) — Direct outbound to warm dev network:** DM 30 founders/engineers running
   LLM features in production with a pre-filled example link (`/r/...`) matching their rough stack.
   Ask for feedback on one thing: "does this match your invoice within 20%?"
2. **Days 8–14 (35 users) — Pricing-change response posts:** Every time a provider ships or
   discounts a model, update `catalog.ts`, post a clean before/after statement screenshot and a
   shareable `/r/[id]` link in Hacker News comments, Latent Space Discord, and X.
3. **Days 15–22 (30 users) — `Show HN` + Indie Hackers post:** Lead with the transparent,
   deterministic math ("no LLM in the cost engine, sequential levers so nothing is double-counted")
   and invite readers to poke holes in the assumptions.
4. **Days 23–30 (15 users) — Community teardowns:** Offer free public "bill teardowns" for 5 teams
   who share anonymised token counts; publish each as a shareable `/r/[id]` link.

## The one channel only Meterline has

**Existing Meterline gateway/billing customers and prospects.** Any team already routing traffic
through Meterline or sitting in the sales pipeline has real token counts by model and task type.
Rebill can turn those numbers into a zero-friction, shareable cost statement during renewal reviews,
quarterly business reviews, or lost-deal follow-ups—and every forwarded `/r/[id]` link carries the
Meterline brand into another team's Slack without spending a dollar on ads.

## Week-1 numbers to track

- **60–100 unique visitors** to `/`
- **25+ completed reports** (`/report` viewed with edited lines, not just the example)
- **8+ shareable `/r/[id]` links created**
- **5+ emails captured** (split across `report`, `meterline`, and `price_alert`)
- **2+ qualified replies** asking about committed-use pricing or routing accuracy
