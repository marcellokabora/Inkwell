import { error, json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { stripe } from '$lib/server/stripe/client';
import { handleStripeWebhookEvent } from '$lib/server/stripe/webhook-handler';
import { db } from '$lib/server/db';
import type { RequestHandler } from './$types';

// plain endpoint (not tRPC) - Stripe signature verification needs the raw request body
export const POST: RequestHandler = async ({ request }) => {
	const signature = request.headers.get('stripe-signature');
	if (!signature) error(400, 'Missing stripe-signature header');

	const payload = await request.text();

	let event;
	try {
		event = stripe.webhooks.constructEvent(payload, signature, env.STRIPE_WEBHOOK_SECRET);
	} catch (err) {
		console.error('Stripe webhook signature verification failed', err);
		error(400, 'Invalid signature');
	}

	await handleStripeWebhookEvent(event, db);

	return json({ received: true });
};
