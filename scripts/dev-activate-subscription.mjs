// One-off local dev helper: mark a test user as subscribed, bypassing Stripe, for manual editor testing.
import { createClient } from '@libsql/client';

const email = process.argv[2];
if (!email) {
    console.error('Usage: node scripts/dev-activate-subscription.mjs <email>');
    process.exit(1);
}

const client = createClient({ url: 'file:local.db' });
const result = await client.execute({
    sql: "UPDATE users SET subscription_status = 'active' WHERE email = ?",
    args: [email]
});
console.log(`Updated ${result.rowsAffected} row(s) for ${email}`);
client.close();
