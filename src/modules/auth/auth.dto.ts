import { z } from 'zod';

export const ZodNameSchema = z.string().min(3).max(255);
export const ZodEmailSchema = z.email().max(255);
export const ZodPasswordSchema = z.string().min(8).max(255);
export const ZodUsernameSchema = z
  .string()
  .min(8)
  .max(255)
  .refine((val) => !val?.includes('@'))
  .refine((val) => !val?.includes('.'))
  .refine((val) => !val?.includes('.com'));
export const ZodCodeSchema = z.string().min(8).max(8);

export const requestOtpSchema = z?.object({
  email: ZodEmailSchema,
});

export type RequestOtpDto = z.infer<typeof requestOtpSchema>;

export const verifyOtpSchema = z?.object({
  code: ZodCodeSchema,
});

export type VerifyOtpDto = z.infer<typeof verifyOtpSchema>;

export const createUserWithEmailSchema = z?.object({
  name: ZodNameSchema,
  username: ZodUsernameSchema,
  password: z.string().or(ZodPasswordSchema),
});

export type CreateUserWithEmailDto = z.infer<typeof createUserWithEmailSchema>;

export const emailPasswordSchema = z?.object({
  email: ZodEmailSchema,
  password: ZodPasswordSchema,
});

export type EmailPasswordDto = z.infer<typeof emailPasswordSchema>;

export const updatePasswordWithEmailSchema = z
  ?.object({
    password: ZodPasswordSchema,
    confirmPassword: ZodPasswordSchema,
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

export const createUserWithEmailPasskeySchema = z?.object({
  name: ZodNameSchema,
  username: ZodUsernameSchema,
});

export type CreateUserWithEmailPasskeyDto = z.infer<
  typeof createUserWithEmailPasskeySchema
>;
