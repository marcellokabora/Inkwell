import type { RequestEvent } from '@sveltejs/kit';
import { db } from '$lib/server/db';

export async function createContext(event: RequestEvent) {
	const session = await event.locals.auth();
	const user = session?.user ? { id: session.user.id, email: session.user.email ?? null } : null;
	return { db, user };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
