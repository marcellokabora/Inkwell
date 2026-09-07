# Authentication and Authorization

Inkwell uses Auth.js (`@auth/sveltekit`) with its Credentials provider. Accounts use an email and password; there are no OAuth providers, email verification, password reset, or server-stored sessions.

## Components

| Concern                                               | Implementation                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------------- |
| Authentication configuration                          | `src/auth.ts`                                                       |
| Password hashing and verification                     | `src/lib/server/auth/password.ts` (`@node-rs/argon2`)               |
| Account records                                       | `users` table in `src/lib/server/db/schema.ts`                      |
| Request/session initialization and `/app` route guard | `src/hooks.server.ts`                                               |
| Registration API                                      | `src/lib/trpc/routers/auth.ts`                                      |
| tRPC request context and procedure middleware         | `src/lib/trpc/context.ts`, `src/lib/trpc/init.ts`                   |
| Login and registration pages                          | `src/routes/login/+page.svelte`, `src/routes/register/+page.svelte` |

## Account Data and Validation

Each `users` row contains a generated UUID `id`, a unique `email`, and an Argon2 `passwordHash`. The database never stores a plaintext password.

Shared Zod schemas in `src/lib/schemas/auth.ts` validate credentials on both the browser and server:

- Email addresses must be valid, are trimmed, and are normalized to lowercase.
- New passwords must be 8 to 72 characters.
- Login requires a non-empty password, then verifies it against the stored Argon2 hash.

Server-side validation is authoritative. Client-side validation only gives the user faster feedback.

## Registration Flow

1. The user submits `/register`.
2. The page validates the input with `registerSchema`.
3. It calls the public `auth.register` tRPC mutation.
4. The server checks whether the normalized email already exists. It returns a `CONFLICT` error when it does.
5. The server hashes the password with Argon2 and inserts the user record.
6. The page calls Auth.js `signIn('credentials', ...)`, which immediately authenticates the newly created account and redirects to `/app` (or the supplied `redirectTo` path).

## Login and Session Flow

1. The user submits `/login`.
2. The page validates the input with `loginSchema` and calls Auth.js `signIn('credentials', ...)`.
3. The Credentials provider in `src/auth.ts` validates the credentials again, queries the user by email, and verifies the supplied password against `passwordHash`.
4. Authentication succeeds only when every check succeeds. Invalid input, an unknown user, and a bad password all return the same generic login failure to the browser.
5. Auth.js issues a signed JWT-based session cookie. `AUTH_SECRET` is the signing secret and must be set as a private environment variable.
6. The JWT stores only the user ID (`sub`). The session callback maps that value to `session.user.id`; `src/app.d.ts` augments the Auth.js Session type to expose it safely in TypeScript.

```mermaid
sequenceDiagram
    participant Browser
    participant Login as Login page
    participant Auth as Auth.js Credentials provider
    participant DB as SQLite users table

    Browser->>Login: Submit email and password
    Login->>Login: Validate loginSchema
    Login->>Auth: signIn('credentials')
    Auth->>Auth: Validate loginSchema again
    Auth->>DB: Find user by normalized email
    DB-->>Auth: User and passwordHash
    Auth->>Auth: Verify Argon2 hash
    Auth-->>Browser: Set signed JWT session cookie
    Browser->>Browser: Navigate to redirectTo or /app
```

## Request Authentication and Route Protection

`src/hooks.server.ts` composes Auth.js's `handle` hook before the app's authorization hook. This ordering makes `event.locals.auth()` available for every later server operation.

Any request whose path starts with `/app` must have a session user. Otherwise, the hook responds with a `303` redirect to `/login?redirectTo=<requested path>`. That protects the application workspace routes before they render.

The root and `/app` server layouts call `event.locals.auth()` to obtain the current session. They query the current user record to provide the email and subscription status for UI rendering. The user menu signs out through the Auth.js client `signOut()` helper and returns the visitor to `/`.

## tRPC Authorization

tRPC does not trust client state. Its context builder calls `event.locals.auth()` and exposes either the authenticated user ID and email or `null`.

`src/lib/trpc/init.ts` defines three procedure levels:

| Procedure             | Requirement                                                                           |
| --------------------- | ------------------------------------------------------------------------------------- |
| `publicProcedure`     | No session required. Registration uses this.                                          |
| `protectedProcedure`  | A valid Auth.js session is required.                                                  |
| `subscriberProcedure` | A valid session and a current database `subscriptionStatus` of `active` are required. |

`subscriberProcedure` re-reads the user from the database for every call. Subscription state therefore does not live in the JWT and cannot be changed by a client. Document operations also constrain their database queries to the authenticated user ID, preventing one user from accessing another user's documents.

Document page loads apply the same rule server-side: `src/routes/app/documents/[id]/+page.server.ts` redirects non-subscribers to `/app` and queries documents by both document ID and owner ID.

## Security Properties and Current Limits

- Passwords are hashed with Argon2 before storage and verified only on the server.
- Session cookies use Auth.js's signed JWT strategy; their signing key is `AUTH_SECRET`.
- `trustHost: true` is enabled for Auth.js deployment behind the expected host/proxy configuration.
- Access to paid features is based on a fresh database subscription check, not a JWT claim.
- The JWT session strategy has no built-in server-side revocation list. A user can be signed out locally, but global session revocation would require a session store or a deny-list/versioning strategy.
- Login and registration currently have no rate limiting or brute-force protection.
- There is currently no email verification, password-reset workflow, or OAuth account linking.
