import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import { users } from '$lib/server/db/schema';
import { hashPassword } from '$lib/server/auth/password';
import { registerSchema } from '$lib/schemas/auth';
import { router, publicProcedure } from '../init';

export const authRouter = router({
	register: publicProcedure.input(registerSchema).mutation(async ({ ctx, input }) => {
		const [existing] = await ctx.db
			.select({ id: users.id })
			.from(users)
			.where(eq(users.email, input.email))
			.limit(1);

		if (existing) {
			throw new TRPCError({
				code: 'CONFLICT',
				message: 'An account with this email already exists.'
			});
		}

		const passwordHash = await hashPassword(input.password);
		const [user] = await ctx.db
			.insert(users)
			.values({ email: input.email, passwordHash })
			.returning({ id: users.id, email: users.email });

		return user;
	})
});
