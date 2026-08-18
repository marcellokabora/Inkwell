import { describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import type Stripe from 'stripe';
import { createTestDb } from '$lib/server/db/test-utils';
import { users } from '$lib/server/db/schema';
import { handleStripeWebhookEvent } from './webhook-handler';

async function seedUser(db: Awaited<ReturnType<typeof createTestDb>>) {
	const [user] = await db
		.insert(users)
		.values({ email: 'jane@example.com', passwordHash: 'irrelevant-for-this-test' })
		.returning();
	return user;
}

function fakeEvent(type: string, object: Record<string, unknown>): Stripe.Event {
	return { type, data: { object } } as unknown as Stripe.Event;
}

describe('handleStripeWebhookEvent', () => {
	it('activates a subscription on checkout.session.completed', async () => {
		const db = await createTestDb();
		const user = await seedUser(db);

		await handleStripeWebhookEvent(
			fakeEvent('checkout.session.completed', {
				customer: 'cus_123',
				subscription: 'sub_123',
				client_reference_id: user.id
			}),
			db
		);

		const [updated] = await db.select().from(users).where(eq(users.id, user.id));
		expect(updated.subscriptionStatus).toBe('active');
		expect(updated.stripeCustomerId).toBe('cus_123');
		expect(updated.stripeSubscriptionId).toBe('sub_123');
	});

	it('cancels a subscription on customer.subscription.deleted', async () => {
		const db = await createTestDb();
		const user = await seedUser(db);
		await db
			.update(users)
			.set({ stripeCustomerId: 'cus_123', subscriptionStatus: 'active' })
			.where(eq(users.id, user.id));

		await handleStripeWebhookEvent(
			fakeEvent('customer.subscription.deleted', { customer: 'cus_123' }),
			db
		);

		const [updated] = await db.select().from(users).where(eq(users.id, user.id));
		expect(updated.subscriptionStatus).toBe('canceled');
	});

	it('ignores unrelated event types', async () => {
		const db = await createTestDb();
		const user = await seedUser(db);

		await handleStripeWebhookEvent(fakeEvent('invoice.paid', {}), db);

		const [unchanged] = await db.select().from(users).where(eq(users.id, user.id));
		expect(unchanged.subscriptionStatus).toBe('none');
	});
});
