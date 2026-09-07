# Stripe Billing and Subscriptions

Inkwell sells a single recurring subscription through Stripe Checkout. Stripe owns the payment flow and the subscription lifecycle; the app stores only the identifiers it needs plus a `subscription_status` column that gates paid features.

There is no Stripe Customer Portal, no plan tiers, no proration handling, and no invoice history in the app.

## Components

| Concern                                   | Implementation                                                               |
| ----------------------------------------- | ---------------------------------------------------------------------------- |
| Stripe SDK instance                       | `src/lib/server/stripe/client.ts`                                            |
| Checkout session creation, status query   | `src/lib/trpc/routers/billing.ts`                                            |
| Webhook endpoint (signature verification) | `src/routes/api/stripe/webhook/+server.ts`                                   |
| Webhook event handling and DB writes      | `src/lib/server/stripe/webhook-handler.ts`                                   |
| Subscription columns                      | `users` table in `src/lib/server/db/schema.ts`                               |
| Access enforcement                        | `subscriberProcedure` in `src/lib/trpc/init.ts`, plus route `load` functions |
| Subscribe button state                    | `src/lib/stores/checkout.svelte.ts`                                          |
| Subscribe entry points                    | `src/routes/+page.svelte`, `src/routes/app/+page.svelte`                     |
| Handler tests                             | `src/lib/server/stripe/webhook-handler.spec.ts`                              |

## Environment Variables

| Variable                | Purpose                                                               |
| ----------------------- | --------------------------------------------------------------------- |
| `STRIPE_SECRET_KEY`     | Server-side Stripe API key. Required at module load.                  |
| `STRIPE_PRICE_ID`       | Recurring Price used as the single Checkout line item.                |
| `STRIPE_WEBHOOK_SECRET` | Signing secret used to verify inbound webhook payloads.               |
| `PUBLIC_APP_URL`        | Base URL used to build the Checkout success and cancel redirect URLs. |

`src/lib/server/stripe/client.ts` throws at import time if `STRIPE_SECRET_KEY` is missing, so a misconfigured deployment fails loudly instead of silently degrading. All Stripe secrets are private; only `PUBLIC_APP_URL` is exposed to the browser bundle.

## Data Model

The `users` table carries the billing state:

- `stripe_customer_id` — set the first time the user starts checkout, then used to match incoming subscription webhooks back to a user.
- `stripe_subscription_id` — the most recent subscription for that customer.
- `subscription_status` — one of `none`, `active`, `past_due`, `canceled`. Defaults to `none`.

`subscription_status` is the single source of truth for access. It is only ever written by the webhook handler.

## Checkout Flow

1. The user clicks a subscribe button on `/` or `/app`. Both use `createCheckoutState()`, which tracks `loading`/`error` and captures the current path and hash as `returnPath`.
2. The browser calls the `billing.createCheckoutSession` tRPC mutation (a `protectedProcedure`, so an authenticated session is required).
3. The server loads the user row. If there is no `stripe_customer_id`, it creates a Stripe customer with the user's email and a `userId` metadata field, then persists the new customer ID.
4. The server creates a Checkout session in `subscription` mode with `STRIPE_PRICE_ID` as the only line item, and sets `client_reference_id` to the user ID so the completion webhook can identify the buyer.
5. `success_url` is `returnPath` with `?checkout=success` appended; `cancel_url` is `returnPath` unchanged. Both are resolved against `PUBLIC_APP_URL`.
6. The mutation returns the hosted Checkout URL and the browser navigates to it. Card data never touches Inkwell.

```mermaid
sequenceDiagram
    participant Browser
    participant tRPC as billing.createCheckoutSession
    participant DB as SQLite users table
    participant Stripe

    Browser->>tRPC: subscribe({ returnPath })
    tRPC->>DB: Load current user
    alt No stripe_customer_id
        tRPC->>Stripe: customers.create({ email, metadata.userId })
        Stripe-->>tRPC: Customer ID
        tRPC->>DB: Persist stripe_customer_id
    end
    tRPC->>Stripe: checkout.sessions.create({ price, client_reference_id })
    Stripe-->>tRPC: Hosted Checkout URL
    tRPC-->>Browser: { url }
    Browser->>Stripe: Redirect to hosted Checkout, pay
    Stripe-->>Browser: Redirect to PUBLIC_APP_URL + returnPath?checkout=success
```

### Redirect URL Validation

`returnPath` comes from the browser, so it is validated with the regex `/^\/(?!\/)\S*$/`. This accepts only a same-origin relative path: it must begin with a single `/`, and a leading `//` (which a URL parser would read as a protocol-relative absolute URL) is rejected. Without this check an attacker could hand Stripe a redirect target on a host they control. The path is also split on `#` so the fragment is reattached after the `checkout=success` query parameter is added, rather than being swallowed by the query string.

## Webhook Flow

`POST /api/stripe/webhook` is a plain SvelteKit endpoint rather than a tRPC procedure. tRPC parses and re-serializes the request body, which would invalidate Stripe's HMAC signature. The endpoint:

1. Rejects the request with `400` if the `stripe-signature` header is missing.
2. Reads the **raw** body with `request.text()`.
3. Calls `stripe.webhooks.constructEvent(payload, signature, STRIPE_WEBHOOK_SECRET)`, returning `400` on any verification failure.
4. Passes the verified event and the database handle to `handleStripeWebhookEvent`.
5. Responds `{ received: true }`.

Nothing in the event body is trusted before signature verification succeeds. Skipping this step would let anyone who discovers the URL POST a forged `checkout.session.completed` and grant themselves a subscription.

### Handled Events

| Event                           | Matched by            | Effect                                                                                            |
| ------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------- |
| `checkout.session.completed`    | `client_reference_id` | Stores `stripe_customer_id` and `stripe_subscription_id`, sets `subscription_status` to `active`. |
| `customer.subscription.updated` | `stripe_customer_id`  | Maps the Stripe status and updates `stripe_subscription_id`.                                      |
| `customer.subscription.deleted` | `stripe_customer_id`  | Sets `subscription_status` to `canceled`.                                                         |
| Anything else                   | —                     | Ignored.                                                                                          |

`checkout.session.completed` is matched on `client_reference_id` because that is the only field guaranteed to identify the user on a first-ever purchase. Later subscription events match on `stripe_customer_id`, which by then is persisted. Events missing a customer ID or user ID are dropped rather than applied to a guessed row.

Stripe statuses are collapsed into the app's four values by `mapStripeStatus`:

- `active`, `trialing` → `active`
- `past_due`, `unpaid` → `past_due`
- everything else → `canceled`

The handler is a plain function whose only side effect is the database write, so `webhook-handler.spec.ts` exercises it against an in-memory database without an HTTP server or a real Stripe event.

## Access Enforcement

Payment success and the `?checkout=success` redirect carry no authority on their own. Access is decided by re-reading `subscription_status` from the database:

- `subscriberProcedure` (`src/lib/trpc/init.ts`) re-queries the user on every call and throws `FORBIDDEN` unless the status is exactly `active`. Document mutations use it.
- `src/routes/app/+layout.server.ts` and `src/routes/app/documents/[id]/+page.server.ts` re-check the same column on load; non-subscribers are kept on `/app`.
- The subscriber badge and upsell banner in the UI are cosmetic reflections of that server-side state.

Because the status never enters the JWT, a client cannot forge it, and a cancellation takes effect on the next request rather than on the next login.

## Delayed Webhooks

The redirect back from Stripe happens immediately after payment; the webhook may arrive seconds later. In that window the user is already charged but `subscription_status` is still `none`, so the app continues to show the non-subscriber state. Once the webhook lands, a re-fetch or reload shows the unlocked workspace.

`billing.getSubscriptionStatus` exists for this purpose — it returns the current stored status so the UI can poll after returning from checkout and transition without a manual refresh. That polling loop is not wired up in the current build.

## Local Development

`STRIPE_*` values can stay as placeholders if you are not exercising payments; everything except checkout and the webhook works without them. To test the real flow, create a recurring Price in the Stripe test dashboard, put its ID in `STRIPE_PRICE_ID`, and forward events locally:

```sh
stripe listen --forward-to localhost:5173/api/stripe/webhook
```

Copy the printed `whsec_...` value into `STRIPE_WEBHOOK_SECRET`. See the README for the full setup steps.

## Current Limits

- A single Price and a single subscription tier; no upgrades, downgrades, or proration.
- No Customer Portal link, so cancellations and payment-method updates happen in the Stripe dashboard.
- Webhook processing is not idempotent by event ID. The handled events are all idempotent writes (setting the same status twice is harmless), but a redelivered event is not explicitly deduplicated.
- `subscription_current_period_end` exists in the schema but is not populated or used.
- `past_due` is stored but treated the same as any non-`active` status by the access checks.
- Webhook handling is synchronous with no retry queue; Stripe's own retry behavior is the only recovery path if a delivery fails.
