import { error, redirect } from '@sveltejs/kit';
import { and, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { documents, users } from '$lib/server/db/schema';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const session = await event.locals.auth();
	if (!session?.user) redirect(303, '/login');

	const [user] = await db
		.select({ subscriptionStatus: users.subscriptionStatus })
		.from(users)
		.where(eq(users.id, session.user.id))
		.limit(1);

	if (!user || user.subscriptionStatus !== 'active') {
		redirect(303, '/app');
	}

	const [doc] = await db
		.select()
		.from(documents)
		.where(and(eq(documents.id, event.params.id), eq(documents.userId, session.user.id)))
		.limit(1);

	if (!doc) error(404, 'Document not found');

	return {
		document: { id: doc.id, title: doc.title, content: doc.content }
	};
};
