import z from 'zod';

export const createCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Category name should be at least 2 characters')
    .max(30, 'Category name can be at most 30 characters'),
  icon: z.url().optional(),
  color: z.string().trim().optional(),
});
