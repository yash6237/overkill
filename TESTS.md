# Tests

```bash
npm test                               # everything, about 4 seconds
npx vitest run tests/engine.test.ts    # one file
npm run check                          # lint, type-check and tests, as in CI
```

There are 58 test cases in 6 files. They need no network, API key or database: server tests run the real SQL on an
in-memory Postgres. CI also runs a production build on every push.

## `tests/engine.test.ts`: recommendations and totals

| Test | What it covers |
|---|---|
| adds up to exactly current minus optimised for every model, task and requirement | **No double counting.** Runs every combination and checks that the four savings add up to the difference between the two bills |
| values caching on the recommended model, not on the one being replaced | **No double counting.** Caching is worth less once a cheaper model is chosen |
| counts nothing for levers the user already uses | Savings already in the current bill are not offered again |
| never recommends a legacy, excluded or below-bar model, and never a dearer one | Recommendation rules |
| never routes requests below the bar when everything must stay frontier | Routing respects "must stay frontier" |
| does not suggest a model whose context window is too small | Long prompts |
| reports the output growth at which a switch stops paying off | Break-even figure shown to users |
| finds nothing to sell to a workload that is already efficient | Honest result for a lean setup |
| classifies savings at the brief's thresholds | $50 and $1,000 boundaries |
| totals lines and keeps Meterline's 20% separate from the headline savings | Several lines, and committed capacity |

## `tests/cost.test.ts`: price arithmetic

| Test | What it covers |
|---|---|
| prices plain traffic from published per-token rates | Basic cost |
| halves only the deferrable share on batch pricing | Batch |
| charges cache reads for hits and cache writes for misses | Caching |
| ignores caching when the prefix is under the provider's minimum | Minimum prompt length |
| does not stack batch and cache discounts where the provider does not | **No double counting** |
| uses long-prompt rates above the threshold | Higher rates for long prompts |
| restates tokens when moving from the old Claude tokenizer to the new one | Token count changes |
| is near zero for sparse traffic and capped for dense traffic | Cache hit rate |

## `tests/intake.test.ts`: checking LLM output

| Test | What it covers |
|---|---|
| accepts valid output and keeps track of what was guessed | Normal case |
| rejects … (9 cases) | Unknown model, share above 100%, negative volume, numbers sent as text, missing field, no lines, too many lines, plain text, nothing |
| rejects the whole result when one line of several is bad | No half-filled forms |
| tells unrelated text apart from a failed reading | Different message to the user |
| marks numbers as guessed when the text only has a model version (3 cases) | "GPT-4o" contains a digit but says nothing about volume |
| trusts the model's own list when the text has numbers (3 cases) | The check above does not go too far |
| stops the text from closing its own tag | Prompt injection |

## `tests/server.test.ts`: abuse limits, storage and privacy

| Test | What it covers |
|---|---|
| holds when many requests arrive at once | 30 parallel requests cannot pass the daily LLM budget |
| cannot be configured above $5 a day | Hard ceiling |
| starts again the next day | Budget reset |
| records the real cost of a successful call | Unused budget is returned |
| falls back when the model times out, fails or returns junk (3 cases) | Fallback to the form |
| gives the money back when the API refused the request | Unbilled calls |
| does not call the model when it is switched off or over budget | Tool works with AI off |
| blocks one IP without affecting others, then resets | Rate limit |
| never stores the IP itself | Privacy |
| prefers the header Vercel sets over one a visitor can send | Rate limit cannot be dodged with a fake header |
| contain no free text, email or company name | Public reports are safe to share |
| return nothing for unknown or malformed ids | Bad links |
| save the same person once per report | Duplicate leads |
| are linked from the email with matching numbers | Email content |

## `tests/catalog.test.ts` and `tests/format.test.ts`

| Test | What it covers |
|---|---|
| matches PRICING_SOURCES.md for every model | The document and the code cannot drift apart |
| covers the providers and sizes the product promises | Catalog completeness |
| only scores models that exist, and treats unscored ones as light | Tier data |
| shows cents only on small amounts | Money on the page |
| writes token prices the way price pages do | $2.50, not $2.5 |

## Not covered by automated tests

The pages themselves. I checked them with a browser script (form, reload, report, sharing, small screens) and by
looking at screenshots. The live Claude call is replaced by a stand-in in tests.
