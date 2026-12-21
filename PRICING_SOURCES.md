# Pricing sources

All prices are USD per 1M tokens, standard tier, read from the official pages below on 2026-12-21.
The same numbers live in `src/lib/catalog/models.ts`. `tests/catalog.test.ts` fails if the two disagree.

## OpenAI

- GPT-6.3 Astra: input $8 / output $40 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $10 / read $0.4 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompts over 272,000 tokens: input $16 / output $60, cache write $20 / read $0.8 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
- GPT-6.2 Sol: input $2 / output $10 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $2.5 / read $0.1 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompts over 272,000 tokens: input $4 / output $15, cache write $5 / read $0.2 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
- GPT-6.1 Terra: input $1 / output $5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $1.25 / read $0.05 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompts over 272,000 tokens: input $2 / output $7.5, cache write $2.5 / read $0.1 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
- GPT-6 Luna: input $0.1 / output $0.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompts over 272,000 tokens: input $0.2 / output $0.75, cache write $0.25 / read $0.02 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
- GPT-5.4: input $2.5 / output $15 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $2.5 / read $0.25 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompts over 272,000 tokens: input $5 / output $22.5, cache write $5 / read $0.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
- GPT-5.4 mini: input $0.75 / output $4.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $0.75 / read $0.075 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
- GPT-4.1: input $2 / output $8 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $2 / read $0.5 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
- GPT-4o: input $2.5 / output $10 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $2.5 / read $1.25 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
- GPT-4o mini: input $0.15 / output $0.6 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $0.15 / read $0.075 per 1M tokens -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21
- Caching rules: writes 1.25x input on GPT-5.6 and later, no surcharge on older models; 30-minute minimum lifetime; 1,024-token minimum -- https://developers.openai.com/api/docs/guides/prompt-caching -- checked 2026-12-21
- Batch rules: 50% off; cached input is also half price on GPT-5.4 and later. No cached batch price is listed for GPT-4o, 4o mini or 4.1, so we do not stack them -- https://developers.openai.com/api/docs/pricing -- checked 2026-12-21

## Anthropic

- Claude Fable 5.2: input $8 / output $40 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
  - Prompt caching: write $10 / read $0.2 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
- Claude Opus 5.5: input $4 / output $20 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
  - Prompt caching: write $5 / read $0.2 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
- Claude Sonnet 5.5: input $2 / output $10 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
  - Prompt caching: write $2.5 / read $0.1 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
- Claude Haiku 5.5: input $0.1 / output $0.5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
  - Prompt caching: write $0.125 / read $0.01 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
  - Prompts over 100,000 tokens: input $0.5 / output $2.5, cache write $0.625 / read $0.05 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
- Claude Opus 4.6: input $5 / output $25 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
  - Prompt caching: write $6.25 / read $0.5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
- Claude Sonnet 4.6: input $3 / output $15 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
  - Prompt caching: write $3.75 / read $0.3 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
- Claude Haiku 4.5: input $1 / output $5 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
  - Prompt caching: write $1.25 / read $0.1 per 1M tokens -- https://platform.claude.com/docs/en/about-claude/pricing -- checked 2026-12-21
- Caching rules: 5-minute write 1.25x input; minimum 512 tokens on the 5.5 generation and Fable 5.2, 1,024 on Sonnet 4.6, 4,096 on Opus 4.6 and Haiku 4.5 -- https://platform.claude.com/docs/en/build-with-claude/prompt-caching -- checked 2026-12-21
- Batch rules: 50% off; stacks with caching, best effort (30% to 98% hits reported) -- https://platform.claude.com/docs/en/build-with-claude/batch-processing -- checked 2026-12-21

## Google

- Gemini Carbon: input $4 / output $20 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $4 / read $0.2 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-21
- Gemini Neon: input $3 / output $15 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $3 / read $0.15 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-21
- Gemini Helium: input $1.5 / output $7.5 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $1.5 / read $0.075 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-21
- Gemini Hydrogen: input $1.5 / output $7.5 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $1.5 / read $0.075 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-21
- Gemini 3.5 Flash-Lite: input $0.3 / output $2.5 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-21
  - Prompt caching: write $0.3 / read $0.03 per 1M tokens -- https://ai.google.dev/gemini-api/docs/pricing -- checked 2026-12-21
- Caching rules: implicit only on Gemini 4; 4,096-token minimum; writes free today, 1.25x input from 2027-01-12 -- https://ai.google.dev/gemini-api/docs/caching -- checked 2026-12-21
- Batch rules: 50% off; cached batch price is listed -- https://ai.google.dev/gemini-api/docs/batch-api -- checked 2026-12-21

## Mistral

- Mistral Large 4: input $0.7 / output $2.1 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-21
  - Prompt caching: write $0.7 / read $0.07 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-21
- Mistral 5 Flash: input $0.21 / output $0.6 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-21
  - Prompt caching: write $0.21 / read $0.025 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-21
- Mistral 5 Nano: input $0.105 / output $0.3 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-21
  - Prompt caching: write $0.105 / read $0.0125 per 1M tokens -- https://docs.mistral.ai/inference/pricing -- checked 2026-12-21
- Caching rules: needs `prompt_cache_key`; 64-token blocks; no lifetime published, we assume 5 minutes -- https://docs.mistral.ai/inference/conversations/advanced/prompt-caching -- checked 2026-12-21
- Batch rules: 50% off; stacking with caching is not documented, so we do not stack -- https://docs.mistral.ai/inference/batch-processing -- checked 2026-12-21

## DeepSeek

- DeepSeek V4 Pro: input $1.32 / output $3.96 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-21
  - Prompt caching: write $1.32 / read $0.044 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-21
- DeepSeek V4.1 Flash: input $0.3 / output $1.2 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-21
  - Prompt caching: write $0.3 / read $0.006 per 1M tokens -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-21
- Caching rules: automatic; entries last "a few hours to a few days", we assume 60 minutes; no minimum published, we assume 1,024 -- https://api-docs.deepseek.com/guides/kv_cache -- checked 2026-12-21
- Batch rules: no batch API. Off-peak is half the peak rate; peak is 01:00-04:00 and 06:00-10:00 UTC, Monday to Friday. We price live traffic at peak and treat deferrable traffic as off-peak -- https://api-docs.deepseek.com/quick_start/pricing -- checked 2026-12-21

## Groq

- gpt-oss-120b on Groq: input $0.33 / output $0.71 per 1M tokens -- https://console.groq.com/docs/models -- checked 2026-12-21
  - Prompt caching: write $0.33 / read $0.17 per 1M tokens -- https://console.groq.com/docs/models -- checked 2026-12-21
- gpt-oss-20b on Groq: input $0.17 / output $0.36 per 1M tokens -- https://console.groq.com/docs/models -- checked 2026-12-21
  - Prompt caching: write $0.17 / read $0.09 per 1M tokens -- https://console.groq.com/docs/models -- checked 2026-12-21
- Caching rules: automatic on gpt-oss; 2-hour expiry; minimum 128 to 1,024 depending on model, we use 1,024 -- https://console.groq.com/docs/prompt-caching -- checked 2026-12-21
- Batch rules: 50% off; does not stack with caching (stated by Groq) -- https://console.groq.com/docs/batch -- checked 2026-12-21

## Together AI

- Kimi K3.1 Pro on Together: input $2 / output $10 per 1M tokens -- https://docs.together.ai/docs/serverless/models -- checked 2026-12-21
  - Prompt caching: write $2 / read $0.2 per 1M tokens -- https://docs.together.ai/docs/serverless/models -- checked 2026-12-21
- DeepSeek V4.1 Flash on Together: input $0.24 / output $0.96 per 1M tokens -- https://docs.together.ai/docs/serverless/models -- checked 2026-12-21
  - Prompt caching: write $0.24 / read $0.0048 per 1M tokens -- https://docs.together.ai/docs/serverless/models -- checked 2026-12-21
- GLM-5.3 Flash on Together: input $0.15 / output $0.5 per 1M tokens -- https://docs.together.ai/docs/serverless/models -- checked 2026-12-21
  - Prompt caching: write $0.15 / read $0.03 per 1M tokens -- https://docs.together.ai/docs/serverless/models -- checked 2026-12-21
- Caching rules: cached input price is published, lifetime is not; we assume 5 minutes and 1,024 tokens -- https://docs.together.ai/docs/serverless/models -- checked 2026-12-21
- Batch rules: 50% off for listed audio models only, so we give no batch discount on chat models -- https://docs.together.ai/docs/inference/batch/overview -- checked 2026-12-21

## Meterline

- Committed capacity: flat 20% off list price. This is the assumption given in the assignment brief, not a published price.
