import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

/** Fresh in-memory SQLite DB with the app schema applied - isolated per test call. */
export async function createTestDb() {
	const client = createClient({ url: ':memory:' });

	await client.executeMultiple(`
		CREATE TABLE users (
			id text PRIMARY KEY NOT NULL,
			email text NOT NULL UNIQUE,
			password_hash text NOT NULL,
			created_at integer NOT NULL DEFAULT (unixepoch()),
			stripe_customer_id text,
			stripe_subscription_id text,
			subscription_status text NOT NULL DEFAULT 'none',
			subscription_current_period_end integer
		);

		CREATE TABLE documents (
			id text PRIMARY KEY NOT NULL,
			user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
			title text NOT NULL DEFAULT 'Untitled document',
			content text NOT NULL DEFAULT '',
			created_at integer NOT NULL DEFAULT (unixepoch()),
			updated_at integer NOT NULL DEFAULT (unixepoch())
		);
	`);

	return drizzle(client, { schema });
}
