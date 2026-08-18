import { SvelteKitAuth } from '@auth/sveltekit';
import Credentials from '@auth/sveltekit/providers/credentials';
import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db';
import { users } from '$lib/server/db/schema';
import { verifyPassword } from '$lib/server/auth/password';
import { eq } from 'drizzle-orm';
import { loginSchema } from '$lib/schemas/auth';

export const { handle, signIn, signOut } = SvelteKitAuth({
	secret: env.AUTH_SECRET,
	trustHost: true,
	session: { strategy: 'jwt' },
	providers: [
		Credentials({
			name: 'Credentials',
			credentials: {
				email: { label: 'Email', type: 'email' },
				password: { label: 'Password', type: 'password' }
			},
			authorize: async (rawCredentials) => {
				const parsed = loginSchema.safeParse(rawCredentials);
				if (!parsed.success) return null;

				const [user] = await db
					.select()
					.from(users)
					.where(eq(users.email, parsed.data.email))
					.limit(1);
				if (!user) return null;

				const valid = await verifyPassword(user.passwordHash, parsed.data.password);
				if (!valid) return null;

				return { id: user.id, email: user.email };
			}
		})
	],
	callbacks: {
		// only the user id travels in the JWT; subscription status is always re-read from the DB per request
		jwt: ({ token, user }) => {
			if (user) token.sub = user.id;
			return token;
		},
		session: ({ session, token }) => {
			if (session.user && token.sub) session.user.id = token.sub;
			return session;
		}
	},
	pages: {
		signIn: '/login'
	}
});
