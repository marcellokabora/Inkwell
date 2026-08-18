import { z } from 'zod';

export const emailSchema = z.email('Enter a valid email address').trim().toLowerCase();
export const passwordSchema = z
	.string()
	.min(8, 'Password must be at least 8 characters')
	.max(72, 'Password is too long');

export const registerSchema = z.object({
	email: emailSchema,
	password: passwordSchema
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
	email: emailSchema,
	password: z.string().min(1, 'Password is required')
});
export type LoginInput = z.infer<typeof loginSchema>;
