import "server-only";

const optional = (name: string): string | undefined => process.env[name]?.trim() || undefined;

function positiveNumber(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/** The brief's hard ceiling. The configured cap can only lower it. */
const MAX_DAILY_LLM_USD = 5;

/** Read at call time so tests and serverless cold starts see the current values. */
export const env = {
  get databaseUrl() {
    return optional("DATABASE_URL");
  },
  get anthropicApiKey() {
    return optional("ANTHROPIC_API_KEY");
  },
  get intakeModel() {
    return optional("INTAKE_MODEL") ?? "claude-haiku-5-5";
  },
  get dailyLlmBudgetUsd() {
    return Math.min(positiveNumber("LLM_DAILY_BUDGET_USD", 2), MAX_DAILY_LLM_USD);
  },
  get resendApiKey() {
    return optional("RESEND_API_KEY");
  },
  get emailFrom() {
    return optional("EMAIL_FROM");
  },
  get bookingUrl() {
    return optional("MEETING_URL");
  },
  /** Keys the hash that stands in for IP addresses in the rate-limit table. */
  get ipHashSecret() {
    return optional("IP_HASH_SECRET");
  },
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
};
