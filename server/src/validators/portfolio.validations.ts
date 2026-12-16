import z from 'zod';

export const holdingTypes = ['CASH', 'BANK', 'PPF', 'EPF', 'NPS', 'MUTUAL_FUNDS', 'STOCKS', 'GOLD', 'BONDS', 'OTHER'] as const;

const name = z.string().trim().min(1).max(60);
const note = z.string().trim().max(80).nullable().optional();

export const createHoldingSchema = z.object({
  name,
  type: z.enum(holdingTypes),
  note,
});

export const updateHoldingSchema = z.object({
  name: name.optional(),
  type: z.enum(holdingTypes).optional(),
  note,
  archived: z.boolean().optional(),
});

export const snapshotSchema = z.object({
  values: z
    .array(
      z.object({
        holdingId: z.string().min(1),
        amount: z.coerce.number().min(0).max(10_000_000_000),
      }),
    )
    .min(1)
    .max(100),
});
