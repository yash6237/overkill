import type { Provider, ProviderId } from "./types";

export const PROVIDERS: Record<ProviderId, Provider> = {
  openai: {
    id: "openai",
    name: "OpenAI",
    pricingUrl: "https://developers.openai.com/api/docs/pricing",
  },
  anthropic: {
    id: "anthropic",
    name: "Anthropic",
    pricingUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
  },
  google: {
    id: "google",
    name: "Google",
    pricingUrl: "https://ai.google.dev/gemini-api/docs/pricing",
  },
  mistral: {
    id: "mistral",
    name: "Mistral",
    pricingUrl: "https://docs.mistral.ai/inference/pricing",
  },
  deepseek: {
    id: "deepseek",
    name: "DeepSeek",
    pricingUrl: "https://api-docs.deepseek.com/quick_start/pricing",
  },
  groq: {
    id: "groq",
    name: "Groq",
    pricingUrl: "https://console.groq.com/docs/models",
  },
  together: {
    id: "together",
    name: "Together AI",
    pricingUrl: "https://docs.together.ai/docs/serverless/models",
  },
};

export const PROVIDER_IDS = Object.keys(PROVIDERS) as ProviderId[];
