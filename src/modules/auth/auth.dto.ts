import { z } from 'zod';

export const requestOtpSchema = z?.object({
  email: z.email(),
});

export type RequestOtpDto = z.infer<typeof requestOtpSchema>;

export const verifyOtpSchema = z?.object({
  code: z.string().min(8).max(8),
});

export type VerifyOtpDto = z.infer<typeof verifyOtpSchema>;

export const createUserWithEmailSchema = z?.object({
  name: z.string().min(3).max(250),
  username: z.string().min(3).max(250),
  password: z.string().min(8).max(250),
});

export type CreateUserWithEmailDto = z.infer<typeof createUserWithEmailSchema>;

export const emailPasswordSchema = z?.object({
  email: z.email(),
  password: z.string().min(8).max(250),
});

export type EmailPasswordDto = z.infer<typeof emailPasswordSchema>;

export const updatePasswordWithEmailSchema = z
  ?.object({
    password: z.string().min(3).max(250),
    confirmPassword: z.string().min(8).max(250),
  })
  .superRefine((val, ctx) => {
    if (val?.password !== val?.confirmPassword) {
      ctx?.addIssue({
        code: 'custom',
        message: 'Passwords must match',
        path: ['password'],
      });
    }
  });

export type UpdatePasswordWithEmailDto = z.infer<
  typeof updatePasswordWithEmailSchema
>;
