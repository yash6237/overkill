import { z } from "zod";
import { LEAD_KINDS, SPEND_BANDS } from "./lead-options";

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
