import type Stripe from 'stripe';
import { eq } from 'drizzle-orm';
import { users, type SubscriptionStatus } from '$lib/server/db/schema';
import type { db as Db } from '$lib/server/db';

function mapStripeStatus(status: Stripe.Subscription.Status): SubscriptionStatus {
	if (status === 'active' || status === 'trialing') return 'active';
	if (status === 'past_due' || status === 'unpaid') return 'past_due';
	return 'canceled';
}

/**
 * Pure-ish handler (only side effect is the DB write) so it's directly unit-testable
 * without spinning up an HTTP server or a real Stripe webhook.
 */
export async function handleStripeWebhookEvent(event: Stripe.Event, db: typeof Db) {
	switch (event.type) {
		case 'checkout.session.completed': {
			const session = event.data.object as Stripe.Checkout.Session;
			const customerId =
				typeof session.customer === 'string' ? session.customer : session.customer?.id;
			const subscriptionId =
				typeof session.subscription === 'string' ? session.subscription : session.subscription?.id;
			const userId = session.client_reference_id;

			if (!customerId || !userId) return;

			await db
				.update(users)
				.set({
					stripeCustomerId: customerId,
					stripeSubscriptionId: subscriptionId ?? null,
					subscriptionStatus: 'active'
				})
				.where(eq(users.id, userId));
			return;
		}

		case 'customer.subscription.updated': {
			const subscription = event.data.object as Stripe.Subscription;
			const customerId =
				typeof subscription.customer === 'string'
					? subscription.customer
					: subscription.customer.id;

			await db
				.update(users)
				.set({
					subscriptionStatus: mapStripeStatus(subscription.status),
					stripeSubscriptionId: subscription.id
				})
				.where(eq(users.stripeCustomerId, customerId));
			return;
		}

		case 'customer.subscription.deleted': {
			const subscription = event.data.object as Stripe.Subscription;
			const customerId =
				typeof subscription.customer === 'string'
					? subscription.customer
					: subscription.customer.id;

			await db
				.update(users)
				.set({ subscriptionStatus: 'canceled' })
				.where(eq(users.stripeCustomerId, customerId));
			return;
		}

		default:
			return;
	}
}
