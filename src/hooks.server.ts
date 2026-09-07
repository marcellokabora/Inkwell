import { redirect, type Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import { handle as authenticationHandle } from './auth';

const authorizationHandle: Handle = async ({ event, resolve }) => {
	const isAppRoute = event.url.pathname === '/app' || event.url.pathname.startsWith('/app/');

	if (isAppRoute) {
		const session = await event.locals.auth();
		if (!session?.user) {
			const redirectTo = `${event.url.pathname}${event.url.search}`;
			redirect(303, `/login?redirectTo=${encodeURIComponent(redirectTo)}`);
		}
	}
	return resolve(event);
};

export const handle: Handle = sequence(authenticationHandle, authorizationHandle);
