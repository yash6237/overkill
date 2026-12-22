# Architecture

```mermaid
flowchart LR
  text[Plain-English text] -->|POST /api/intake| guard1[Rate limit and daily budget]
  guard1 --> claude[Claude Haiku 5.5]
  claude --> check[Schema check in code]
  check --> form[Form in the browser]
  guard1 -. any failure .-> form
  form -->|POST /api/reports| engine[Cost engine]
  catalog[(Prices and tiers, in the repo)] --> engine
  engine --> db[(Postgres)]
  db --> page["/r/id: report page"]
  db --> card[Social image]
  csv[Usage CSV] -->|read in the browser| form
  embed["/embed in a blog's iframe"] -->|numbers in the URL hash| form
  page -->|POST /api/leads| leads[Lead saved, email sent]
  leads --> db
```

## From a sentence to a report

1. The visitor describes their usage. `/api/intake` checks the length (15 to 2,000 characters), the per-IP limit
   and the daily budget, then makes one Claude call that must answer in our JSON format.
2. `parseIntake` (`src/lib/intake/schema.ts`) checks that answer with the same rules as the form. One bad line
   rejects everything. If the text contains no numbers, all numeric fields are marked as guesses, whatever the
   model said.
3. The form fills in and guesses are labelled. Nothing is calculated yet. The form saves itself to localStorage
   on every change.
4. "Show my savings" sends the workload to `/api/reports`. The server swaps workload names for generic ones, runs
   the engine and stores the workload and result under a random 16-character ID.
5. The browser opens `/r/<id>`. The page and its social image both read that stored result, so they always agree.
6. If saving fails, the browser runs the same engine itself and shows the results without a link.

Two other ways in skip the LLM completely:

- **A usage CSV** from the OpenAI or Anthropic console (`src/lib/usage-import`). It is parsed in the browser and
  never uploaded, so there is nothing to rate-limit and no privacy question. Neither console documents its export
  columns, so columns are found by name from a list that covers both providers' usage API field names. OpenAI counts
  cached tokens inside input; Anthropic lists uncached input, cache reads and cache writes separately, and has no
  request counts, so the visitor is asked for those instead of us inventing them.
- **The embeddable calculator** (`/embed`, added to a page by `public/embed.js`). It runs the same engine in the
  reader's browser for one workload and counts only the cheaper-model saving, so with the same inputs the full report
  can only show more. "Full breakdown" opens the tool with the numbers in the URL hash, which never reaches a server
  and is checked before use. Only `/embed` may be framed; every other page sends `frame-ancestors 'none'`.

The engine (`src/lib/engine`) is plain TypeScript with no network calls, which is why it runs in both places. One
workload line takes about 0.25 ms.

## Why this stack

- **Next.js on Vercel.** Social crawlers need server-rendered tags and an image made per report. Next.js does
  that, the page and the API in one project. A single-page app would have needed a second service.
- **TypeScript with Zod.** One schema checks the form, the API and the model's output.
- **Postgres (Neon).** Reports, leads and counters are small rows. Neon works over HTTP, so serverless functions
  do not run out of connections. In development and tests we use PGlite, which is Postgres compiled to
  WebAssembly, so the same SQL runs without installing anything.
- **Prices in the repo, not the database.** A price change is then a commit with a date and a source, and a test
  checks that the code matches `PRICING_SOURCES.md`.

## Keeping LLM cost and waiting time bounded

| Limit | Value | What happens when it is reached |
|---|---|---|
| Text length | 2,000 characters | The box stops accepting text, and the API returns 400 |
| Requests per IP | 10 an hour | A message points to the form |
| Output | 4,000 tokens | The answer is incomplete, so it is rejected and the form is used |
| Time | 15 seconds, no retries | A message offers another try or the form |
| Spend per day, all visitors | $2 by default, never above $5 | The box says so until midnight UTC. Everything else works |

**The budget cannot be overshot by many requests at once.** Before each call we reserve the most it could cost,
about $0.003, in one SQL statement that fails if the day's total would pass the cap. Afterwards we give back what
was not used. If a call times out we may still have been billed, so its reservation is kept. A test sends 30
requests together and checks that only the affordable ones pass.

The lead form allows 5 submissions an hour per IP and has a hidden field that bots fill in. Report creation allows
40 an hour. IP addresses are stored only as keyed hashes and deleted after a day.

## At 10,000 reports a day

That is about 7 a minute on average, perhaps 10 times that at peak. The maths is not the problem. In the order
things would break:

1. **The LLM budget.** If half the visitors use the box, that is 5,000 calls. I estimate about $0.0005 each, so
   $2.50 a day, which is over the default cap. I would raise the cap to $5 and reuse the answer when the same text
   comes in twice, since the example text will be common.
2. **Email.** Free plans allow around 100 a day. I would pay for one and send from a queue with retries. Today a
   failed email is reported on the page and not retried.
3. **Counters in Postgres.** Every request writes a row. I would move rate limits to Redis and keep the budget in
   Postgres, where being exact matters more than being quick.
4. **Storage.** A report is 2 to 14 KB, so roughly 40 MB a day. I would store only the inputs and an engine version
   and recalculate when a report is opened, and delete unopened reports after 90 days.
5. **Setup on cold start.** Tables are created if missing whenever a server starts. That should become a migration
   step in the deploy.
6. **Social images.** Each is drawn when requested. Reports never change, so the CDN could keep them for good.
