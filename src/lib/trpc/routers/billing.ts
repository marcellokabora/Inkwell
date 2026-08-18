import { TRPCError } from '@trpc/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { env } from '$env/dynamic/private';
import { env as publicEnv } from '$env/dynamic/public';
import { stripe } from '$lib/server/stripe/client';
import { users } from '$lib/server/db/schema';
import { router, protectedProcedure } from '../init';

// must be a same-origin relative path (leading single "/") to prevent Stripe redirecting to an attacker-controlled host
const returnPathSchema = z
    .string()
    .regex(/^\/(?!\/)\S*$/)
    .optional();

export const billingRouter = router({
    createCheckoutSession: protectedProcedure
        .input(z.object({ returnPath: returnPathSchema }).optional())
        .mutation(async ({ ctx, input }) => {
            const [user] = await ctx.db.select().from(users).where(eq(users.id, ctx.user.id)).limit(1);
            if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

            let customerId = user.stripeCustomerId;
            if (!customerId) {
                const customer = await stripe.customers.create({
                    email: user.email,
                    metadata: { userId: user.id }
                });
                customerId = customer.id;
                await ctx.db
                    .update(users)
                    .set({ stripeCustomerId: customerId })
                    .where(eq(users.id, user.id));
            }

            const returnPath = input?.returnPath ?? '/app';
            const [pathAndQuery, hash] = returnPath.split('#');
            const successUrl = new URL(pathAndQuery, publicEnv.PUBLIC_APP_URL);
            successUrl.searchParams.set('checkout', 'success');
            if (hash) successUrl.hash = hash;

            const checkoutSession = await stripe.checkout.sessions.create({
                mode: 'subscription',
                customer: customerId,
                line_items: [{ price: env.STRIPE_PRICE_ID, quantity: 1 }],
                success_url: successUrl.toString(),
                cancel_url: new URL(returnPath, publicEnv.PUBLIC_APP_URL).toString(),
                client_reference_id: user.id
            });

            if (!checkoutSession.url) {
                throw new TRPCError({
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Could not create checkout session.'
                });
            }

            return { url: checkoutSession.url };
        }),

    // polled by the app after redirect back from Stripe; the DB row is only ever flipped by the webhook handler
    getSubscriptionStatus: protectedProcedure.query(async ({ ctx }) => {
        const [user] = await ctx.db
            .select({ subscriptionStatus: users.subscriptionStatus })
            .from(users)
            .where(eq(users.id, ctx.user.id))
            .limit(1);

        return { subscriptionStatus: user?.subscriptionStatus ?? 'none' };
    })
});
