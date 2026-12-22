# Build log

One entry per day, written on that day.

## Day 1 -- 2026-12-21
**Hours worked:** 1 (about 0.8 hours of active work between 14:08 and 16:21 IST, measured from the timestamps of my working session)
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

## Day 2 -- 2026-12-22
**Hours worked:** 2 (about 1.7 hours of active work between 18:54 and 22:38 IST, measured the same way; the rest was waiting on account logins)
**Shipped today:** Two ways in that need no typing and no LLM. First, a usage CSV from the OpenAI or Anthropic console
fills in the form; the file is read in the browser and never uploaded. Second, an embeddable calculator: a blogger adds
one script tag, readers see the cheaper-model saving for one workload, and "Full breakdown" opens the tool with their
numbers filled in. The report page now shows the bill as a 3D block whose removed share lifts off (plain SVG, no
JavaScript). 67 tests pass. Lighthouse mobile on a local production build: home 96/100/100, embed 90/100/100,
methodology 93/100/100. Draft launch thread in docs/LAUNCH.md.
**Learned:** Neither console documents the columns of its usage export, and the two disagree on what "input tokens"
means: OpenAI counts cached tokens inside it, Anthropic lists cache reads and writes separately. Anthropic's usage data
also has no request counts, so per-request averages cannot be worked out from the file alone.
**Deployed today:** https://overkill-pi.vercel.app (Vercel, with a Neon Postgres). Lighthouse mobile on the live URL: home 99, report 98, embed 99, methodology 100; accessibility and best practices 100 on all four. CI is green after a fix: route types are now generated before type-checking.
**Also today:** recorded a 97-second captioned walkthrough of the live site (form, report, methodology, embed). It is not uploaded yet.
**Stuck on:** The plain-English box is switched off live until an Anthropic API key is added, and report emails are skipped until a Resend key is added. The CSV reader is tested against files shaped like the providers' usage API fields, not against a real
export, because I have no console account with usage on it.
**Tomorrow:** Add the API keys, run real descriptions and a real usage export through the live site and fix what
breaks. Record the demo video.

**Assumptions made today, because we cannot ask questions:**
- A usage file shows volumes, not purpose, so task and quality are always marked as guesses for the visitor to set.
- When a file has no request counts, we ask for them rather than assume an average prompt length.
- The embed counts only the cheaper-model saving. With the same inputs and quality, the full report can only show more.
