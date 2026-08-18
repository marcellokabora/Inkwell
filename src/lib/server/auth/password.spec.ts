import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password';

describe('password hashing', () => {
	it('hashes and verifies a matching password', async () => {
		const hash = await hashPassword('correct horse battery staple');
		expect(await verifyPassword(hash, 'correct horse battery staple')).toBe(true);
	});

	it('rejects an incorrect password', async () => {
		const hash = await hashPassword('correct horse battery staple');
		expect(await verifyPassword(hash, 'wrong password')).toBe(false);
	});

	it('never stores the password in plaintext', async () => {
		const password = 'correct horse battery staple';
		const hash = await hashPassword(password);
		expect(hash).not.toContain(password);
	});
});
