import z from 'zod';

export const createFriendSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(40, 'Name can be at most 40 characters'),
});

export const updateShareSchema = z.object({
  settled: z.boolean(),
});
