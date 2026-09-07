# Production Guide

This document summarizes the production database and authentication options discussed for Inkwell.

## Database

### Local development

The current project uses SQLite through Drizzle ORM and `@libsql/client`. Local development can use a
SQLite file:

```env
DATABASE_URL=file:local.db
```

SQLite is convenient for local development and isolated tests. A single local SQLite file should not
be used as the shared database for a multi-instance production deployment.

### Recommended production database

For a general-purpose SaaS deployment, use a **managed PostgreSQL database**. PostgreSQL supports
concurrent users, transactions, backups, and multiple application instances.

Possible providers include:

- Neon
- Supabase
- Railway
- Render
- AWS RDS
- Google Cloud SQL

The production application should use the provider's database URL, with credentials stored as
secrets in the hosting platform.

Moving this project from SQLite to PostgreSQL requires:

- Changing the Drizzle database client and schema imports.
- Changing `dialect: 'sqlite'` to `dialect: 'postgresql'` in `drizzle.config.ts`.
- Adding a PostgreSQL driver.
- Generating and applying PostgreSQL migrations.
- Setting the production PostgreSQL connection URL.

### SQLite-compatible production option

For a smaller deployment, managed SQLite-compatible **libSQL**, such as Turso, is another option.
It allows the project to stay closer to its current SQLite-oriented implementation. Do not deploy a
local `file:local.db` URL on ephemeral or multi-instance hosting.

## Authentication

The current implementation uses **Auth.js with the Credentials provider**:

- Users register and log in with email and password.
- Passwords are hashed with Argon2; plaintext passwords are never stored.
- Auth.js creates signed JWT-based sessions stored in cookies.
- Protected routes validate the Auth.js session.
- Subscription access is re-checked from the database on relevant requests instead of being trusted
  from client state or stale session data.

The configuration is in `src/auth.ts`; route protection is handled in `src/hooks.server.ts`.

## OAuth providers

Auth.js can also integrate OAuth providers such as:

- Google
- Facebook
- GitHub
- Apple
- Discord

Adding Google or Facebook would require:

1. Creating an OAuth application with the provider.
2. Storing the provider client ID and secret as deployment environment variables.
3. Registering the production callback URL with the provider.
4. Adding the provider to `src/auth.ts`.
5. Adding a corresponding button to the login page.
6. Updating the user schema to support accounts without passwords and to link provider accounts to
   local users.

OAuth users do not have a local password. Therefore, `users.password_hash` cannot remain mandatory
for every user if OAuth is added. The account model should also define how an OAuth login is linked
to an existing email/password account. Accounts should not be silently merged based only on an email
address without verifying ownership.

## Suggested rollout

For the least disruptive production path:

1. Keep email/password authentication.
2. Use managed PostgreSQL for production.
3. Keep SQLite for local development and tests.
4. Add Google or Facebook OAuth after the account-linking and callback flows are implemented and
   tested.

Required production secrets also include `AUTH_SECRET`, Stripe secrets, and `PUBLIC_APP_URL`. Never
commit these values to the repository.
