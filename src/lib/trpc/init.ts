import { initTRPC, TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import { users } from '$lib/server/db/schema';
import type { Context } from './context';

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;

const isAuthed = t.middleware(({ ctx, next }) => {
	if (!ctx.user) {
		throw new TRPCError({ code: 'UNAUTHORIZED' });
	}
	return next({ ctx: { ...ctx, user: ctx.user } });
});

export const protectedProcedure = publicProcedure.use(isAuthed);

// re-checks subscription status straight from the DB on every call - never trust the JWT/client for this
const isSubscriber = t.middleware(async ({ ctx, next }) => {
	if (!ctx.user) throw new TRPCError({ code: 'UNAUTHORIZED' });

	const [dbUser] = await ctx.db.select().from(users).where(eq(users.id, ctx.user.id)).limit(1);

	if (!dbUser || dbUser.subscriptionStatus !== 'active') {
		throw new TRPCError({ code: 'FORBIDDEN', message: 'An active subscription is required.' });
	}

	return next({ ctx: { ...ctx, user: dbUser } });
});

export const subscriberProcedure = protectedProcedure.use(isSubscriber);
