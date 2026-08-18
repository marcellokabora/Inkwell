import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { appRouter } from '$lib/trpc/router';
import { createContext } from '$lib/trpc/context';
import type { RequestHandler } from './$types';

const handler: RequestHandler = async (event) => {
	const response = await fetchRequestHandler({
		endpoint: '/trpc',
		req: event.request,
		router: appRouter,
		createContext: () => createContext(event)
	});
	// no-input queries (e.g. documents.list) share an identical GET URL - never let this be cached
	response.headers.set('cache-control', 'no-store');
	return response;
};

export const GET = handler;
export const POST = handler;
