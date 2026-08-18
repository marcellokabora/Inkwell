import { eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';
import type { LayoutServerLoad } from './$types';

// hooks.server.ts already redirects unauthenticated users away from /app; session is guaranteed here
export const load: LayoutServerLoad = async (event) => {
	const session = await event.locals.auth();
	const [user] = await db
		.select({ email: users.email, subscriptionStatus: users.subscriptionStatus })
		.from(users)
		.where(eq(users.id, session!.user!.id))
		.limit(1);

	return { email: user?.email ?? '', subscriptionStatus: user?.subscriptionStatus ?? 'none' };
};
