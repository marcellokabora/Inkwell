import { router } from './init';
import { authRouter } from './routers/auth';
import { documentsRouter } from './routers/documents';
import { billingRouter } from './routers/billing';

export const appRouter = router({
	auth: authRouter,
	documents: documentsRouter,
	billing: billingRouter
});

export type AppRouter = typeof appRouter;
