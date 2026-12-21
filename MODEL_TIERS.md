# Model tiers

How Overkill decides that one model can stand in for another. The code is `src/lib/catalog/tiers.ts` and the
scores are in `src/lib/catalog/benchmarks.ts`. No model is placed by hand.

**Source for every score:** Artificial Analysis Intelligence Index v5.1,
https://artificialanalysis.ai/leaderboards/models, read on 2026-12-21.
**What each benchmark measures:** https://artificialanalysis.ai/methodology/intelligence-benchmarking

## Method

1. Each task type is represented by the public benchmarks closest to it.

   | Task | Benchmarks (equal weight) | Why |
   |---|---|---|
   | Chat | Intelligence Index, AA-Omniscience accuracy | General ability, plus getting facts right with no context to lean on |
   | Classification / extraction | GDP.pdf | Work done from real business documents |
   | Summarisation | GDP.pdf, Intelligence Index | Reading the source, plus general ability |
   | RAG / Q&A | GDP.pdf, Intelligence Index | Same as above: the answer has to come from the document |
   | Code generation | FrontierCode 2.0, Terminal-Bench 4.1 | Writing code, and getting it to run |
   | Agentic / multi-step | AutomationBench-AA, Terminal-Bench 4.1 | Multi-step tool use |

2. A model's score is its result divided by the best result in our catalog, averaged over those benchmarks.
   1.00 means best at everything we measure for that task.
3. The score sets the tier: **frontier** from 0.75, **strong** from 0.60, **capable** from 0.40, **light** below that.
4. Frontier has a second test: the model's Intelligence Index must be at least 80% of the best one. This stops
   a model that is excellent on a single benchmark from being sold as a frontier replacement.

## What each quality setting requires

| Task | Must stay frontier | Good enough is fine | Cheapest that works |
|---|---|---|---|
| Chat, RAG, code, agentic | frontier | strong | capable |
| Classification, summarisation | frontier | capable | light |

Classification and summarisation get a lower bar because their output is short, easy to check, and has far less
room to go wrong than an agent run.

## Placements

| Model | chat | classification | summarisation | rag | code | agentic |
|---|---|---|---|---|---|---|
| GPT-6.3 Astra | frontier (0.90) | frontier (0.91) | frontier (0.95) | frontier (0.95) | frontier (0.93) | frontier (0.91) |
| GPT-6.2 Sol | frontier (0.84) | frontier (0.85) | frontier (0.86) | frontier (0.86) | frontier (0.84) | frontier (0.81) |
| GPT-6.1 Terra | strong (0.63) | strong (0.83) | strong (0.74) | strong (0.74) | strong (0.70) | strong (0.66) |
| GPT-6 Luna | capable (0.41) | capable (0.59) | capable (0.46) | capable (0.46) | light (0.23) | light (0.26) |
| Claude Fable 5.2 | frontier (1.00) | frontier (0.82) | frontier (0.91) | frontier (0.91) | frontier (0.94) | frontier (0.83) |
| Claude Opus 5.5 | frontier (0.83) | frontier (0.75) | frontier (0.79) | frontier (0.79) | frontier (0.78) | strong (0.72) |
| Claude Sonnet 5.5 | strong (0.65) | strong (0.69) | strong (0.67) | strong (0.67) | capable (0.58) | strong (0.61) |
| Claude Haiku 5.5 | capable (0.43) | capable (0.58) | capable (0.52) | capable (0.52) | capable (0.40) | light (0.36) |
| Gemini Carbon | frontier (0.85) | frontier (0.81) | frontier (0.88) | frontier (0.88) | frontier (0.90) | frontier (0.93) |
| Gemini Neon | frontier (0.87) | frontier (0.83) | frontier (0.90) | frontier (0.90) | frontier (0.91) | frontier (0.97) |
| Gemini Helium | frontier (0.78) | strong (0.72) | frontier (0.79) | frontier (0.79) | frontier (0.80) | frontier (0.89) |
| Gemini Hydrogen | strong (0.71) | frontier (0.83) | frontier (0.82) | frontier (0.82) | frontier (0.78) | frontier (0.86) |
| Gemini 3.5 Flash-Lite ‡ | light | light | light | light | light | light |
| Mistral Large 4 | light (0.38) | strong (0.64) | capable (0.53) | capable (0.53) | light (0.33) | capable (0.52) |
| Mistral 5 Flash † | light (0.55) | capable (0.94) | capable (0.79) | capable (0.79) | light (0.58) | capable (0.78) |
| Mistral 5 Nano † | light (0.41) | capable (0.90) | capable (0.74) | capable (0.74) | light (0.53) | capable (0.67) |
| DeepSeek V4 Pro ‡ | light | light | light | light | light | light |
| DeepSeek V4.1 Flash | capable (0.55) | strong (0.69) | strong (0.65) | strong (0.65) | strong (0.66) | strong (0.81) |
| gpt-oss-120b on Groq ‡ | light | light | light | light | light | light |
| gpt-oss-20b on Groq ‡ | light | light | light | light | light | light |
| Kimi K3.1 Pro on Together | strong (0.69) | strong (1.00) | strong (0.87) | strong (0.87) | strong (0.76) | strong (0.92) |
| DeepSeek V4.1 Flash on Together | capable (0.55) | strong (0.69) | strong (0.65) | strong (0.65) | strong (0.66) | strong (0.81) |
| GLM-5.3 Flash on Together † | light (0.41) | capable (0.61) | light (0.53) | light (0.53) | light (0.42) | light (0.55) |

† Published only at "max" reasoning effort, so it is held one tier lower than its score. See below.
‡ No Intelligence Index v5.1 result, so it is treated as light. See below.

## Scores behind the placements

| Model | Effort | Intelligence Index | AA-Omniscience accuracy | GDP.pdf | FrontierCode 2.0 | Terminal-Bench 4.1 | AutomationBench-AA |
|---|---|---|---|---|---|---|---|
| GPT-6.3 Astra | high | 57.6 | 0.628 | 0.458 | 0.45 | 0.641 | 0.777 |
| GPT-6.2 Sol | high | 51.1 | 0.614 | 0.428 | 0.402 | 0.581 | 0.674 |
| GPT-6.1 Terra | high | 37.9 | 0.473 | 0.42 | 0.375 | 0.429 | 0.603 |
| GPT-6 Luna | high | 18.8 | 0.39 | 0.298 | 0.186 | 0.051 | 0.386 |
| Claude Fable 5.2 | high | 58.1 | 0.772 | 0.416 | 0.491 | 0.601 | 0.686 |
| Claude Opus 5.5 | high | 47.6 | 0.648 | 0.38 | 0.359 | 0.561 | 0.547 |
| Claude Sonnet 5.5 | high | 37.7 | 0.503 | 0.348 | 0.255 | 0.439 | 0.496 |
| Claude Haiku 5.5 | high | 26.3 | 0.318 | 0.296 | 0.232 | 0.227 | 0.337 |
| Gemini Carbon | high | 55.1 | 0.583 | 0.412 | 0.406 | 0.662 | 0.775 |
| Gemini Neon | high | 56.8 | 0.594 | 0.42 | 0.433 | 0.636 | 0.873 |
| Gemini Helium | high | 49.8 | 0.538 | 0.364 | 0.371 | 0.581 | 0.805 |
| Gemini Hydrogen | high | 46.8 | 0.482 | 0.418 | 0.363 | 0.561 | 0.786 |
| Mistral Large 4 | high | 24.4 | 0.26 | 0.322 | 0.15 | 0.247 | 0.588 |
| Mistral 5 Flash | max | 36.7 | 0.367 | 0.478 | 0.249 | 0.444 | 0.793 |
| Mistral 5 Nano | max | 33.3 | 0.197 | 0.456 | 0.282 | 0.328 | 0.752 |
| DeepSeek V4.1 Flash | high | 35.6 | 0.378 | 0.35 | 0.269 | 0.525 | 0.744 |
| Kimi K3.1 Pro on Together | default | 43.1 | 0.489 | 0.506 | 0.255 | 0.682 | 0.732 |
| DeepSeek V4.1 Flash on Together | high | 35.6 | 0.378 | 0.35 | 0.269 | 0.525 | 0.744 |
| GLM-5.3 Flash on Together | max | 25.9 | 0.282 | 0.308 | 0.172 | 0.328 | 0.54 |

## Where we used judgment

- **Reasoning effort.** The same model can score 17 or 34 depending on effort. We use the "high" run for every
  model that has one. That is not always the API default, so a team running at low or medium effort should
  expect less than the table suggests.
- **Max-effort-only models.** Mistral 5 Flash, Mistral 5 Nano and GLM-5.3 Flash are only published at max effort.
  They were scored while spending more output tokens than their rivals, so we drop them one tier.
- **Unscored models.** gpt-oss-120b, gpt-oss-20b, DeepSeek V4 Pro and Gemini 3.5 Flash-Lite have no v5.1 result. They may
  well be better than "light". We would rather miss a saving than recommend a model we cannot back up, so they
  are only suggested for classification and summarisation on "cheapest that works".
- **Proxies.** There is no strong public benchmark for simple ticket tagging. GDP.pdf is harder than that, so
  small models are probably better at classification than this table says.
- **Hosted copies.** DeepSeek V4.1 Flash on Together uses the score measured for the model itself. Together serves
  a quantised (FP4) version, which can score slightly lower.
- **Thresholds.** 0.75 / 0.60 / 0.40 are our choice, made after reading the scores and before running any prices
  through them. They sit in one place in the code so they are easy to challenge.
- **Results that may surprise you.** Claude Sonnet 5.5 is "capable" rather than "strong" for code (0.58). At high effort it
  trails GPT-6.1 Terra on FrontierCode 2.0. At max effort it scores much higher, at a higher token cost.

A tier says which models are worth testing. It does not replace running your own evals before you switch.
