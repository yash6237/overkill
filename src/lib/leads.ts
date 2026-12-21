import { z } from "zod";

export const LEAD_KINDS = ["report", "call", "price_alert"] as const;
export const SPEND_BANDS = [
  "Under $1k",
  "$1k to $5k",
  "$5k to $25k",
  "$25k to $100k",
  "Over $100k",
] as const;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || undefined)
    .optional();

export const leadSchema = z.object({
  reportId: z.string().regex(/^[A-Za-z0-9_-]{16}$/),
  kind: z.enum(LEAD_KINDS),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  company: optionalText(100),
  role: optionalText(100),
  spendBand: z.enum(SPEND_BANDS).optional(),
  /** Hidden from people. Only bots fill it in. */
  website: z.string().max(200).optional(),
});

export type Lead = z.infer<typeof leadSchema>;
