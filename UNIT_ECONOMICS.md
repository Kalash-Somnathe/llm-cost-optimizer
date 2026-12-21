# Unit Economics (`UNIT_ECONOMICS.md`)

All figures below are explicit planning assumptions for Meterline (fictional company for this
assignment), not real revenue data.

## What one customer is worth

Assume Meterline sells committed-use LLM capacity plus a routing/caching gateway to seed–Series B
teams spending an average of **$4,000/month** on LLM APIs:

- **Meterline take rate / gross margin on spend:** 12% net margin (blended between committed-use
  resale spread and a small gateway fee).
- **Monthly gross profit per customer:** `$4,000 × 12% = $480/month` (`$5,760/year`).
- **Average contract length (retention):** 18 months (conservative for infra/billing tooling).
- **Gross-profit LTV per customer:** `$480 × 18 = $8,640`.

## CAC by GTM channel

| Channel | Upfront cost | Est. leads/mo | Est. paying/mo | Implied CAC |
| --- | --- | --- | --- | --- |
| Rebill organic (HN, communities, `/r/[id]` shares) | ~$100/mo hosting + founder time (~$1,000 loaded) | 60–100 | 3 | ~$367 |
| Direct warm outbound (founder/eng DMs) | ~$1,500 loaded time | 30 | 2 | ~$750 |
| Content / pricing-update SEO | ~$1,200 loaded time | 80 | 2–3 | ~$400–$600 |
| Existing Meterline pipeline / expansion | ~$300 loaded time | 15 | 2 | ~$150 |

At an $8,640 LTV, even a **$1,000 CAC** produces an **8.6:1 LTV:CAC** ratio and a **2.1-month
payback period** (`$1,000 / $480`).

## Funnel needed for a profitable tool

If Rebill costs **~$1,100/month** to operate (domain, Supabase Pro once past free tier, Resend,
monitoring, plus minimal maintenance time) and **no paid ads**:

- **Break-even:** `$1,100 / $480 ≈ 2.3` new paying customers per year (actually **<1/month** over
  18 months, or 3 customers in month 1 to cover month-1 operating cost).
- Illustrative funnel per **100 completed reports**:
  - `100` completed reports
  - `15%` leave an email (`15` leads)
  - `20%` of leads save over $1,000/month and book a call (`3` calls)
  - `33%` of calls close (`1` paying customer per 100 completed reports)

At that conversion rate, **1 paying customer = $5,760/year gross profit** against **$1,100/year**
marginal hosting/email cost (excluding engineering salary).

## What must be true for $1M ARR in 18 months

Assuming ARR counts Meterline's **net revenue** (12% margin on `$4,000/mo` = `$5,760/yr` per
customer):

- Customers needed: `$1,000,000 / $5,760 ≈ 174` paying customers.
- Average net new customers per month: `174 / 18 ≈ 9.7` (round to **10/month**).
- Required completed reports per month at **1% report → paying**: **1,000 completed reports/month**
  (~33/day), or **500/month** if report → email improves to 25% and call → close hits 40%.

**Alternative path (higher ACV):** if average customer spend is **$12,000/month** (Series B+), net
revenue is `$17,280/yr`, requiring only **58 customers** (~3.2/month, or **320 reports/month** at
1% conversion).

## What breaks the math

1. **Take rate under 6%:** doubles required customers or halves payback speed.
2. **Report → email under 5%:** means the free statement is satisfying enough that people bounce
   without saving/sharing it.
3. **High churn (< 9 months):** cuts LTV in half; only viable if switching cost of the routing
   gateway keeps teams locked in.
