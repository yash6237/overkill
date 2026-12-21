/** Kept apart from the Zod schema so the browser can use these without downloading Zod. */
export const LEAD_KINDS = ["report", "call", "price_alert"] as const;
export type LeadKind = (typeof LEAD_KINDS)[number];

export const SPEND_BANDS = [
  "Under $1k",
  "$1k to $5k",
  "$5k to $25k",
  "$25k to $100k",
  "Over $100k",
] as const;
