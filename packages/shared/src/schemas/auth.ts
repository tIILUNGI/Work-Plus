import { z } from "zod";

export const emailSchema = z.string().email().max(320).transform((v) => v.toLowerCase().trim());
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128)
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/[0-9]/, "Password must contain a number");

export const personalRegisterSchema = z.object({
  name: z.string().min(2).max(120).trim(),
  email: emailSchema,
  password: passwordSchema,
});

export const organizationRegisterSchema = z.object({
  name: z.string().min(2).max(120).trim(),
  email: emailSchema,
  password: passwordSchema,
  organizationName: z.string().min(2).max(160).trim(),
  organizationSlug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase letters, numbers, and hyphens")
    .optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: passwordSchema,
});
export const verifyEmailSchema = z.object({ token: z.string().min(1) });
export const acceptInvitationSchema = z.object({
  token: z.string().min(1),
  name: z.string().min(2).max(120).trim().optional(),
  password: passwordSchema.optional(),
});

export type PersonalRegisterInput = z.infer<typeof personalRegisterSchema>;
export type OrganizationRegisterInput = z.infer<typeof organizationRegisterSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
