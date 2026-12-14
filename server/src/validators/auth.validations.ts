import z from 'zod';

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email('Invalid email address'));

const password = z
  .string()
  .min(8, 'Password should be at least 8 characters')
  .max(72, 'Password can be at most 72 characters');

export const signupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name should be at least 2 characters')
    .max(50, 'Name can be at most 50 characters'),
  email,
  password,
  confirmPassword: z.string(),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});
