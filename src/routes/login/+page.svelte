<script lang="ts">
	import { signIn } from '@auth/sveltekit/client';
	import { loginSchema } from '$lib/schemas/auth';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import AuthCard from '$lib/components/AuthCard.svelte';
	import PasswordInput from '$lib/components/PasswordInput.svelte';

	let email = $state('');
	let password = $state('');
	let error = $state<string | null>(null);
	let loading = $state(false);

	const redirectTo = page.url.searchParams.get('redirectTo') ?? '/app';

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		error = null;

		const parsed = loginSchema.safeParse({ email, password });
		if (!parsed.success) {
			error = parsed.error.issues[0]?.message ?? 'Invalid input';
			return;
		}

		loading = true;
		try {
			const result = await signIn('credentials', {
				...parsed.data,
				redirectTo,
				redirect: false
			});
			if (result?.error) {
				error = 'Invalid email or password.';
				loading = false;
				return;
			}
			window.location.href = redirectTo;
		} catch {
			error = 'Invalid email or password.';
			loading = false;
		}
	}
</script>

<svelte:head>
	<title>Log in</title>
</svelte:head>

<AuthCard title="Welcome back" subtitle="Log in to continue writing.">
	<form class="mt-6 space-y-4" onsubmit={handleSubmit}>
		<div>
			<label for="email" class="block text-sm font-medium text-gray-700">Email</label>
			<input
				id="email"
				type="email"
				autocomplete="email"
				required
				bind:value={email}
				class="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-brand-500 focus:ring-brand-500 focus:outline-none"
			/>
		</div>
		<PasswordInput id="password" autocomplete="current-password" bind:value={password} />

		{#if error}
			<p class="text-sm text-red-600">{error}</p>
		{/if}

		<button
			type="submit"
			disabled={loading}
			class="w-full rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-60"
		>
			{loading ? 'Logging in…' : 'Log in'}
		</button>
	</form>
	{#snippet footer()}
		Don't have an account? <a
			href={resolve('/register')}
			class="font-medium text-brand-600 hover:text-brand-700">Create one</a
		>
	{/snippet}
</AuthCard>
