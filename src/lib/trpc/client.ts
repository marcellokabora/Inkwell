import { createTRPCClient, httpBatchLink } from '@trpc/client';
import type { AppRouter } from './router';

export const trpc = createTRPCClient<AppRouter>({
	links: [
		httpBatchLink({
			url: '/trpc',
			// queries with identical (empty) input share a GET URL - disable HTTP caching so browsers/proxies don't serve stale reads
			fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' })
		})
	]
});
