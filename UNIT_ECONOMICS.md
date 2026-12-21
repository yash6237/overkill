# Unit economics

Every input below is an assumption unless it says otherwise. Meterline is fictional, so there is no real data to
check them against. The one given figure is the 20% discount.

## What a customer is worth

| | |
|---|---|
| LLM spend at list price, after our changes | $20,000 a month |
| What they pay Meterline (20% off) | $16,000 |
| What Meterline pays for that capacity (32% off, assumed) | $13,600 |
| **Gross profit** | **$2,400 a month** |

With 3% of customers leaving each month, the first 24 months are worth 2,400 × (1 − 0.97²⁴) ÷ 0.03 = **about
$41,500**. I stop at 24 months because prices in this market change too fast to count on more.

**The report shrinks what Meterline can sell.** In our own README example, a $5,320 bill becomes $1,004. Meterline
would earn about $120 a month on what is left. So savings, the figure the brief uses to trigger the offer, tells us
who will be grateful. The optimised bill tells us who is worth a call. I would keep the offer at $1,000 in savings but
have sales call first where the *optimised* bill is above $5,000.

## What a customer costs to win

Sales and onboarding take about 14 hours per customer at $75 an hour, so $1,050 each. I assume 1 in 270 reports
becomes a customer (0.375%, worked out below).

| Channel | Monthly cost | Reports | Customers | Cost per customer, with sales |
|---|---|---|---|---|
| Shared report links | $0 | 100 | 0.4 | $1,050 |
| Communities, 20 hours | $1,200 | 250 | 0.9 | $2,330 |
| Search pages, 30 hours | $1,800 | 200 | 0.75 | $3,450 |
| Paid search, $8 a click | $32 per report | any | | $9,580 |

Free channels pay back in one to two months and paid search in about four. The tool itself is almost free: one intake
costs well under a cent.

## From report to paying

| Step | Share that gets here | Number a month at target |
|---|---|---|
| Visits | | 2,900 |
| Finished reports | 25% | 725 |
| Worth a call (optimised bill above $5,000) | 15% | 109 |
| Asked for a call | 10% | 11 |
| **Became customers** | 25% | **2.7** |

Overall: 15% × 10% × 25% = 0.375% of reports. To break even on paid search over 24 months we would need only about
0.08%, so the model survives being wrong by four times.

## $1M ARR in 18 months

On billings, $1M needs just 5 customers at $192,000 a year. That is flattering and mostly other companies' money. I
would count gross profit: $1,000,000 ÷ $28,800 = **35 active customers**.

If the first deals close in month 3, there are 16 months of signing. With 3% leaving each month, that takes 35 ÷ 12.9 =
**2.7 new customers a month**, about 44 in total, and therefore 725 reports a month.

For this to happen, all of these must be true:

1. **Report volume.** The free channels above add up to 550 a month, so about 175 are missing. Meterline's own gateway
   data (see GTM.md) or paid search has to fill that.
2. **A 12-point margin.** If Meterline buys at 26% off instead of 32%, gross profit halves and we need 70 customers.
3. **Bills of $20,000 after optimising.** This is the weakest assumption. Many startups in our target group will be
   smaller, and at $10,000 we also need 70 customers.

I would test the third one first. It needs no sales at all: the median optimised bill across the first 200 reports
answers it.
