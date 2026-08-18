<script lang="ts">
	import { resolve } from '$app/paths';
	import UserMenu from '$lib/components/UserMenu.svelte';

	let { data, children } = $props();
</script>

<div class="min-h-screen bg-gray-50">
	<header class="sticky top-0 z-10 border-b border-gray-200 bg-white">
		<div class="mx-auto flex max-w-3xl items-center justify-between px-6 py-3">
			<a href={resolve('/app')} class="text-lg font-semibold text-gray-900">Inkwell</a>
			<UserMenu email={data.email} subscriptionStatus={data.subscriptionStatus} />
		</div>
	</header>
	{@render children()}
</div>
