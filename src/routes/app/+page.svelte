<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { documentsStore } from '$lib/stores/documents.svelte';
	import { createCheckoutState } from '$lib/stores/checkout.svelte';
	import { FileText, LoaderCircle, Plus } from '@lucide/svelte';

	let { data } = $props();
	const isSubscriber = $derived(data.subscriptionStatus === 'active');
	const checkout = createCheckoutState();

	onMount(() => {
		if (isSubscriber) documentsStore.refresh();
	});

	async function handleCreate() {
		const doc = await documentsStore.create();
		if (doc) goto(resolve('/app/documents/[id]', { id: doc.id }));
	}
</script>

<svelte:head>
	<title>My documents — Inkwell</title>
</svelte:head>

<div class="mx-auto max-w-3xl p-6">
	{#if !isSubscriber}
		<div class="mb-6 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
			<p class="font-medium">Subscribe to create and edit documents.</p>
			<p class="mt-1">Your account is free — upgrade to unlock the writing workspace.</p>
			{#if checkout.error}
				<p class="mt-2 text-red-700">{checkout.error}</p>
			{/if}
			<button
				type="button"
				onclick={checkout.subscribe}
				disabled={checkout.loading}
				class="mt-3 rounded-md bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-60"
			>
				{checkout.loading ? 'Redirecting to checkout…' : 'Subscribe now'}
			</button>
		</div>
	{/if}

	<div class="mb-4 flex items-center justify-between">
		<h1 class="text-xl font-semibold text-gray-900">Documents</h1>
		<button
			type="button"
			onclick={handleCreate}
			disabled={!isSubscriber}
			class="flex items-center gap-1.5 rounded-md bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
		>
			<Plus class="h-4 w-4" /> New
		</button>
	</div>

	{#if !isSubscriber}
		<!-- non-subscribers never have documents to show; enforcement mirrors the server-side subscriberProcedure gate -->
	{:else if documentsStore.loading}
		<div class="flex justify-center py-8">
			<LoaderCircle class="h-5 w-5 animate-spin text-gray-400" />
		</div>
	{:else if documentsStore.error}
		<p class="text-sm text-red-600">{documentsStore.error}</p>
	{:else if documentsStore.items.length === 0}
		<div
			class="rounded-md border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500"
		>
			<FileText class="mx-auto h-8 w-8 text-gray-300" />
			<p class="mt-2">No documents yet. Create your first one to get started.</p>
		</div>
	{:else}
		<ul class="divide-y divide-gray-200 rounded-md border border-gray-200 bg-white">
			{#each documentsStore.items as doc (doc.id)}
				<li>
					<a
						href={resolve('/app/documents/[id]', { id: doc.id })}
						class="flex items-center justify-between px-4 py-3 hover:bg-gray-50"
					>
						<span class="font-medium text-gray-900">{doc.title}</span>
						<span class="text-xs text-gray-400">{new Date(doc.updatedAt).toLocaleString()}</span>
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</div>
