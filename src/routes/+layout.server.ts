import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async (event) => {
	const session = await event.locals.auth();

	// exposed for UI state only (logged out / non-subscriber / subscriber); actual access
	// control always re-checks this same column server-side in the subscriberProcedure middleware
	let subscriptionStatus = 'none';
	let email = '';
	if (session?.user) {
		const [user] = await db
			.select({ email: users.email, subscriptionStatus: users.subscriptionStatus })
			.from(users)
			.where(eq(users.id, session.user.id))
			.limit(1);
		subscriptionStatus = user?.subscriptionStatus ?? 'none';
		email = user?.email ?? '';
	}

	return { session, subscriptionStatus, email };
};
