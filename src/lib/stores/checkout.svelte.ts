import { trpc } from '$lib/trpc/client';

// Shared checkout state/logic for the subscribe buttons rendered on the marketing and app pages.
export function createCheckoutState() {
    let loading = $state(false);
    let error = $state<string | null>(null);

    async function subscribe() {
        error = null;
        loading = true;
        try {
            const returnPath = window.location.pathname + window.location.hash;
            const { url } = await trpc.billing.createCheckoutSession.mutate({ returnPath });
            window.location.href = url;
        } catch {
            error = 'Could not start checkout. Please try again.';
            loading = false;
        }
    }

    return {
        get loading() {
            return loading;
        },
        get error() {
            return error;
        },
        subscribe
    };
}
