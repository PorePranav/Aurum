import z from 'zod';

import { PaymentMethod } from '../../prisma/generated';

const money = z.coerce
  .number()
  .max(9_999_999_999, 'Amount is too large')
  .transform((val) => Math.round(val * 100) / 100);

export const splitSchema = z.object({
  total: money.refine((v) => v > 0, 'Total bill must be greater than 0'),
  shares: z
    .array(
      z.object({
        friendId: z.cuid('Please choose a friend'),
        amount: money.refine((v) => v > 0, 'Each share must be greater than 0'),
      }),
    )
    .min(1, 'Pick at least one friend to split with')
    .max(30),
});

export type SplitInput = z.infer<typeof splitSchema>;

const expenseFields = z.object({
  date: z.iso
    .date('Date must be in YYYY-MM-DD format')
    .transform((val) => new Date(`${val}T00:00:00.000Z`)),
  item: z
    .string()
    .trim()
    .min(2, 'Item should be at least 2 characters')
    .max(50, 'Item can be at most 50 characters'),
  paidTo: z
    .string()
    .trim()
    .min(2, 'Paid to should be at least 2 characters')
    .max(50, 'Paid to can be at most 50 characters'),
  description: z
    .string()
    .trim()
    .max(200)
    .nullish()
    .transform((val) => (val ? val : null)),
  amount: money.refine((v) => v >= 0, 'Amount cannot be negative').optional(),
  paymentMethod: z.enum(PaymentMethod).nullish(),
  cardId: z.cuid('Please choose a card').nullish(),
  categoryId: z.cuid('Please choose a category'),
  split: splitSchema.nullish(),
});

export const createExpenseSchema = expenseFields.superRefine((data, ctx) => {
  if (!data.split && !(data.amount && data.amount > 0))
    ctx.addIssue({ code: 'custom', path: ['amount'], message: 'Amount must be greater than 0' });
});

export const updateExpenseSchema = expenseFields.partial();

export const listExpensesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((val) => (val ? val : undefined)),
});
