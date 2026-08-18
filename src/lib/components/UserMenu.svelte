<script lang="ts">
	import { signOut } from '@auth/sveltekit/client';
	import { CircleUser, LogOut } from '@lucide/svelte';

	let { email, subscriptionStatus }: { email: string; subscriptionStatus: string } = $props();

	let open = $state(false);
	let menuEl: HTMLDivElement;

	function toggle() {
		open = !open;
	}

	// closes the menu on any click outside it, including the toggle button itself when already open
	function handleClickOutside(event: MouseEvent) {
		if (open && menuEl && !menuEl.contains(event.target as Node)) open = false;
	}
</script>

<svelte:window onclick={handleClickOutside} />

<div class="relative" bind:this={menuEl}>
	<button
		type="button"
		onclick={toggle}
		aria-haspopup="menu"
		aria-expanded={open}
		class="flex items-center gap-2 rounded-md p-1.5 text-sm text-gray-700 hover:bg-gray-100"
	>
		<CircleUser class="h-5 w-5" />
	</button>

	{#if open}
		<div
			role="menu"
			class="absolute right-0 z-20 mt-2 w-max min-w-48 rounded-md border border-gray-200 bg-white py-1 shadow-lg"
		>
			<div class="border-b border-gray-100 px-3 py-2 text-right">
				<p class="text-sm font-medium whitespace-nowrap text-gray-900">{email}</p>
				{#if subscriptionStatus === 'active'}
					<span
						class="mt-1 inline-block rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-800"
						>Subscriber</span
					>
				{:else}
					<span
						class="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
						>Free account</span
					>
				{/if}
			</div>
			<button
				type="button"
				onclick={() => signOut({ redirectTo: '/' })}
				class="flex w-full items-center justify-end gap-2 px-3 py-2 text-right text-sm text-gray-600 hover:bg-red-50 hover:text-red-600"
			>
				Log out <LogOut class="h-4 w-4" />
			</button>
		</div>
	{/if}
</div>
