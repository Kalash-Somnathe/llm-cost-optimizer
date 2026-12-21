# Landing Copy (`LANDING_COPY.md`)

## Hero

- **Headline (7 words):** Find out what your LLM bill hides.
- **Sub-headline (21 words):** Enter your models and monthly volume. Rebill re-issues your bill with every saving itemised from published list prices—no login required.
- **Primary CTA:** Re-issue my bill

## Social proof *(labelled mocked — placeholder only, not real customers)*

> **[MOCKED PLACEHOLDER]** "We dropped our support bot from $4,200 to $1,100 a month once we saw
> caching and batch separated cleanly." — *A. K., Head of Engineering, Series A SaaS*

> **[MOCKED PLACEHOLDER]** "The first calculator that showed the order of savings instead of adding
> three 50% discounts together." — *M. R., Technical Founder*

Replace both with real, attributed quotes only after explicit customer permission.

## Five FAQs

**1. Is my data stored?**
Draft workloads stay in your browser's local storage while you edit. Data only leaves your browser
when you click **Extract workload** (plain-English text sent to Gemini for parsing, not stored by
Rebill), **Create shareable link** (workload lines and totals saved so `/r/[id]` can load), or
submit your email (stored privately in Supabase). Public `/r/[id]` links never display email
addresses or company names.

**2. How accurate is this?**
Every price comes from each provider's published list-price page (see `PRICING_SOURCES.md`, last
checked 17 December 2026). The cost engine is deterministic TypeScript—no LLM touches the math—and
applies five levers sequentially so nothing is double-counted. Still, it is an estimate: cache hit
rates assume 90%, batch and caching are not stacked, cache writes are not charged, and model tiers
are judgment calls based on provider docs. Test any model switch on your own eval set first.

**3. Do I need to create an account or enter my email?**
No. You get the full itemised report and line-by-line model comparison before we ever ask for an
email. Email is optional and only used to send you a copy, alert you on price drops, or follow up on
Meterline committed-use pricing if you opt in.

**4. Why does the engine sometimes tell me to stay on my current model?**
If you are already on the cheapest model that meets your quality bar for that task, Rebill says so
and only counts savings from caching, batch pricing, routing, or committed-use discounts.

**5. What happens if I paste a workload in plain English and the AI fails?**
The manual form always works. If Gemini times out after 8 seconds, hits the daily cap, or returns
invalid JSON, Rebill falls back cleanly to the manual form with a clear error message.
