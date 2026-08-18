<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import UserMenu from './UserMenu.svelte';

	const session = $derived(page.data.session);
	const subscriptionStatus = $derived(page.data.subscriptionStatus as string | undefined);
	const email = $derived(page.data.email as string | undefined);
</script>

<header class="sticky top-0 z-10 border-b border-gray-200 bg-white">
	<div class="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
		<a href={resolve('/')} class="text-lg font-semibold text-gray-900">Inkwell</a>

		<nav class="flex items-center gap-4 text-sm">
			{#if !session?.user}
				<a href={resolve('/login')} class="text-gray-600 hover:text-gray-900">Log in</a>
				<a
					href={resolve('/register')}
					class="rounded-md bg-brand-600 px-3 py-1.5 font-medium text-white hover:bg-brand-700"
				>
					Get started
				</a>
			{:else}
				<a href={resolve('/app')} class="text-gray-600 hover:text-gray-900">My documents</a>
				<UserMenu email={email ?? ''} subscriptionStatus={subscriptionStatus ?? 'none'} />
			{/if}
		</nav>
	</div>
</header>
