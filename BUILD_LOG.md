# Build log

One entry per day, written on that day.

## Day 1 -- 2026-12-21
**Hours worked:** TODO
**Shipped today:** The whole path from input to shared report, running locally. Prices for 31 models read from the
providers' own pages, quality tiers calculated from public benchmarks, the cost engine, the plain-English intake with
its limits and fallbacks, the form, the results page, share links with a social image, lead capture and the
methodology page. 58 tests pass. Lighthouse on a local production build, mobile: 95 performance, 100 accessibility, 100
best practices. First drafts of the written documents.
**Learned:** Batch and cache discounts stack at some providers and not at others, so "add up all the discounts" is
wrong. When a cheaper model already removes most of the cost, caching saves much less than expected.
**Stuck on:** New reports sometimes opened as "not found". Pages and API routes had each opened their own copy of the
local database (more in RETRO.md). The plain-English intake has not been run against the live Claude API yet, because
there is no key set up.
**Tomorrow:** Set up the database, API key and hosting. Run real descriptions through the intake and fix the prompt.
Talk to the first potential user.

**Assumptions made today, because we cannot ask questions:**
- "Open-weight hosted" means a provider that hosts open models. I used Groq and Together AI.
- "Savings" excludes Meterline's 20%, which is shown separately. Mixing them would make the tool look like an advert.
- A setup also counts as efficient when savings are under 5% of the bill, even if that is more than $50 a month.
- Workload names can identify a customer, so I treat them like an email address and keep them off public reports.
