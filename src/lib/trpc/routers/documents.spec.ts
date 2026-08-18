import { describe, expect, it } from 'vitest';
import { createTestDb } from '$lib/server/db/test-utils';
import { users, type SubscriptionStatus } from '$lib/server/db/schema';
import { appRouter } from '../router';

async function seedUser(
	db: Awaited<ReturnType<typeof createTestDb>>,
	subscriptionStatus: SubscriptionStatus = 'none'
) {
	const [user] = await db
		.insert(users)
		.values({
			email: `${crypto.randomUUID()}@example.com`,
			passwordHash: 'irrelevant-for-this-test',
			subscriptionStatus
		})
		.returning();
	return user;
}

describe('documentsRouter authorization', () => {
	it('rejects unauthenticated calls', async () => {
		const db = await createTestDb();
		const caller = appRouter.createCaller({ db, user: null });

		await expect(caller.documents.list()).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
	});

	it('blocks non-subscribers from listing or creating documents', async () => {
		const db = await createTestDb();
		const user = await seedUser(db, 'none');
		const caller = appRouter.createCaller({ db, user: { id: user.id, email: user.email } });

		await expect(caller.documents.list()).rejects.toMatchObject({ code: 'FORBIDDEN' });
		await expect(caller.documents.create()).rejects.toMatchObject({ code: 'FORBIDDEN' });
	});

	it('allows active subscribers to create and list their own documents', async () => {
		const db = await createTestDb();
		const user = await seedUser(db, 'active');
		const caller = appRouter.createCaller({ db, user: { id: user.id, email: user.email } });

		const created = await caller.documents.create();
		const list = await caller.documents.list();

		expect(list).toHaveLength(1);
		expect(list[0].id).toBe(created.id);
	});

	it("prevents a subscriber from reading or modifying another user's document", async () => {
		const db = await createTestDb();
		const owner = await seedUser(db, 'active');
		const intruder = await seedUser(db, 'active');

		const ownerCaller = appRouter.createCaller({ db, user: { id: owner.id, email: owner.email } });
		const intruderCaller = appRouter.createCaller({
			db,
			user: { id: intruder.id, email: intruder.email }
		});

		const doc = await ownerCaller.documents.create();

		await expect(
			intruderCaller.documents.save({ id: doc.id, content: 'hijacked' })
		).rejects.toMatchObject({ code: 'NOT_FOUND' });
		await expect(intruderCaller.documents.list()).resolves.toHaveLength(0);
	});
});
