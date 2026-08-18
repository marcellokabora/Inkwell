# Write-up

## 1. How does the app decide a user is an active subscriber?

Every request that needs subscriber access goes through a `subscriberProcedure` tRPC middleware
(`src/lib/trpc/init.ts`) that re-reads the `subscription_status` column for the current user
directly from the SQLite database on **every single call** — it never trusts the JWT session
payload, a client-supplied flag, or any cached value. If the column isn't exactly `'active'`, the
procedure throws a `FORBIDDEN` error before any document logic runs. The only place that column is
ever written is the Stripe webhook handler (`src/lib/server/stripe/webhook-handler.ts`), which only
runs after Stripe's signature has been verified server-side. This means the UI's "subscriber" badge
and upsell banner are purely cosmetic reflections of state — the actual enforcement is entirely
server-side and independent of anything the browser sends.

## 2. What happens if payment succeeds but the webhook is delayed?

The user is redirected back from Stripe Checkout to `/app?checkout=success` immediately after
payment, but that redirect carries **no authority** — it doesn't unlock anything by itself. The
`/app` dashboard and editor routes both re-check `subscription_status` from the database on load
(via `+layout.server.ts` / `+page.server.ts`), and the document-mutating tRPC procedures re-check
it again per call. Until the webhook actually lands and writes `subscription_status = 'active'`,
the user still sees the free/non-subscriber state (upsell banner, create disabled) even though
they already paid. Once the webhook is processed — typically seconds later — the same page,
re-fetched or reloaded, shows the unlocked workspace. In production, `getSubscriptionStatus`
(a tRPC query) is designed to be polled or re-fetched after returning from checkout so the UI can
transition automatically without a manual refresh; that polling loop wasn't wired up in the current
build to stay inside the time box, but the endpoint it would call already exists.

## 3. One security decision I made and why

**Stripe webhook signature verification with the raw request body, on a plain (non-tRPC) endpoint.**
`src/routes/api/stripe/webhook/+server.ts` reads `request.text()` and passes the unparsed payload
into `stripe.webhooks.constructEvent(payload, signature, STRIPE_WEBHOOK_SECRET)` before trusting
anything in the event. This is deliberately a plain SvelteKit endpoint rather than a tRPC procedure,
because tRPC's request handling parses the body as JSON first — which would mutate/re-serialize it
and break Stripe's HMAC signature check. Skipping signature verification (or verifying against an
already-parsed/re-stringified body) would let anyone who discovers the webhook URL POST a fake
`checkout.session.completed` event and grant themselves a subscription for free. Verifying the raw
body against the shared webhook secret is the only way to guarantee the event genuinely came from
Stripe before it's allowed to write `subscription_status = 'active'` for a user.
