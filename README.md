# Overkill

Overkill is a free tool that shows teams which of their LLM API calls cost more than they need to. Describe
what you run, and it works out what to switch, cache, batch or route, and what each change saves. It is for
engineering leads at startups with a growing API bill, and it brings Meterline (a fictional seller of
discounted API capacity) people who already know what they could save.

**Live:** https://overkill-pi.vercel.app
**Demo video:** [97-second walkthrough of the live site](https://github.com/yash6237/overkill/blob/main/docs/demo.mp4) (captioned, no sound)

| | |
|---|---|
| ![Landing page with the plain-English box](docs/screenshots/home.png) | ![Report showing $20,373 a year in possible savings, with the bill drawn as a 3D block](docs/screenshots/report.png) |
| ![One workload with its recommended changes and best three models](docs/screenshots/workload.png) | ![Image shown when a report link is shared](docs/screenshots/social-card.png) |
| ![The report on a phone](docs/screenshots/report-mobile.png) | ![The embeddable calculator inside a blog post](docs/screenshots/embed.png) |

## Quick start

You need Node 22. No database or API key is required to run it locally.

```bash
npm install
npm run dev     # http://localhost:3000
npm run check   # lint, type-check and tests
```

Without any configuration, reports are kept in a local Postgres (PGlite, in `.data/`), the plain-English box
sends people to the form, and emails are skipped.

## Deploy

1. Create a Postgres database on [Neon](https://neon.tech). Tables are created on first use.
2. Import the repository into [Vercel](https://vercel.com). The default build settings work.
3. Set the variables below and deploy.

| Variable | Needed for | Notes |
|---|---|---|
| `DATABASE_URL` | Saving reports and leads | Required in production |
| `ANTHROPIC_API_KEY` | Plain-English intake | Without it, people use the form |
| `INTAKE_MODEL` | | Default `claude-haiku-5-5`. Must be a model in our catalog |
| `LLM_DAILY_BUDGET_USD` | | Default 2. Anything above 5 is treated as 5 |
| `RESEND_API_KEY`, `EMAIL_FROM` | Report emails | Resend only sends to strangers from a verified domain |
| `IP_HASH_SECRET` | Rate limiting | Any long random string |
| `MEETING_URL` | | Booking page for high-savings visitors. Without it they leave an email |
| `NEXT_PUBLIC_SITE_URL` | | Only for a custom domain |

## Decisions

1. **AI fills in the form and never touches a number.** Letting a model recommend changes would have been
   quicker to build and would sound smarter. But a finance lead will check the maths, and a figure that changes
   between two runs is worthless. Every cost is plain code with tests.
2. **Quality tiers come from a formula, not from opinion.** Placing models by hand gives nicer-looking results.
   We score each one on public benchmarks and accept the odd surprise, because then anyone can check it. The
   cost: a model with no current score is treated as "light" and is rarely recommended.
3. **We calculate savings one lever at a time, in a fixed order.** Showing each lever on its own gives bigger
   numbers that cannot be added up. Ours always add up to exactly the difference between the two bills, but
   caching looks small on a line where a cheaper model already did most of the work.
4. **Reports are public links without the visitor's own words.** Workload names could contain a customer's name,
   so the server replaces them and only the visitor's browser keeps the originals. The cost: a colleague who
   opens the link sees "Chat", not "Acme support bot".
5. **One Postgres does everything, including rate limits and the LLM budget.** Redis would be faster for
   counters. One database is one thing to set up, and a single SQL statement is enough to make the budget safe
   when requests arrive together. It is the first thing to change at scale.

## Beyond the MVP

- **Usage import.** "Fill this in from a usage file" reads a CSV exported from the OpenAI or Anthropic console, in
  the browser. Task and quality are marked as guesses, because a usage file cannot say what a model is for.
- **Embeddable calculator.** A blogger can add the tool to a post with one line:

  ```html
  <script src="https://YOUR-DEPLOYMENT/embed.js" async></script>
  ```

  It shows the cheaper-model saving for one workload and links to the full report with the numbers filled in.
- **Launch post.** A draft X thread is in [docs/LAUNCH.md](docs/LAUNCH.md).

## Documents

[Architecture](ARCHITECTURE.md) · [Build log](BUILD_LOG.md) · [Retro](RETRO.md) · [Tests](TESTS.md) ·
[Price sources](PRICING_SOURCES.md) · [Model tiers](MODEL_TIERS.md) · [Prompts](PROMPTS.md) · [GTM](GTM.md) ·
[Unit economics](UNIT_ECONOMICS.md) · [Customer conversations](CUSTOMER_CONVERSATIONS.md) ·
[Landing copy](LANDING_COPY.md) · [Metrics](METRICS.md)
