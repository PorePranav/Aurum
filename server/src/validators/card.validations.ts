import z from 'zod';

const day = z.coerce.number().int().min(1).max(31);
const money = z.coerce.number().min(0).max(100_000_000);

export const updateCardSchema = z.object({
  statementDay: day,
  cycleEndDay: day,
  dueDays: z.coerce.number().int().min(0).max(60),
  creditLimit: money,
});

export const statementSchema = z
  .object({
    paid: z.boolean().optional(),
    actualAmount: money.nullable().optional(),
  })
  .refine((v) => v.paid !== undefined || v.actualAmount !== undefined, 'Nothing to update');

export const rewardEntrySchema = z.object({
  value: money,
  redeemed: money.nullable().optional(),
});
