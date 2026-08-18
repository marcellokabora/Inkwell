<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { trpc } from '$lib/trpc/client';
	import { documentsStore } from '$lib/stores/documents.svelte';
	import Editor from '$lib/components/Editor.svelte';
	import { ArrowLeft, Pencil, Trash2 } from '@lucide/svelte';

	let { data } = $props();

	// writable $derived: initializes from data.document.title and auto-resyncs when navigating between documents
	let title = $derived(data.document.title);
	let status = $state<'idle' | 'saving' | 'saved' | 'error'>('idle');
	let saveTimeout: ReturnType<typeof setTimeout> | undefined;

	function scheduleSave(content?: string) {
		status = 'saving';
		clearTimeout(saveTimeout);
		saveTimeout = setTimeout(async () => {
			try {
				await trpc.documents.save.mutate({
					id: data.document.id,
					title,
					content: content ?? data.document.content
				});
				status = 'saved';
				documentsStore.refresh();
			} catch {
				status = 'error';
			}
		}, 800);
	}

	function handleContentUpdate(html: string) {
		data.document.content = html;
		scheduleSave(html);
	}
</script>

<svelte:head>
	<title>{title} — Inkwell</title>
</svelte:head>

<div class="mx-auto max-w-3xl p-6">
	<div class="mb-4 flex items-center justify-between gap-4">
		<a
			href={resolve('/app')}
			class="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900"
		>
			<ArrowLeft class="h-4 w-4" /> Documents
		</a>
		<div class="flex items-center gap-3">
			<p class="text-xs text-gray-400">
				{#if status === 'saving'}
					Saving…
				{:else if status === 'saved'}
					All changes saved
				{:else if status === 'error'}
					Failed to save — edit again to retry
				{/if}
			</p>
			<button
				type="button"
				onclick={async () => {
					if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
					await documentsStore.remove(data.document.id);
					goto(resolve('/app'));
				}}
				class="shrink-0 rounded-md p-2 text-gray-400 hover:bg-red-50 hover:text-red-600"
				aria-label="Delete document"
			>
				<Trash2 class="h-5 w-5" />
			</button>
		</div>
	</div>
	<div class="relative mb-4 flex items-center justify-between gap-4">
		<div class="group relative flex w-full items-center">
			<input
				bind:value={title}
				oninput={() => scheduleSave()}
				placeholder="Untitled document"
				class="w-full rounded-md border border-gray-200 bg-white px-4 py-2 text-2xl font-semibold text-gray-900 transition-colors focus:border-brand-300 focus:ring-2 focus:ring-brand-100 focus:outline-none"
				aria-label="Document title"
			/>
			<Pencil
				class="pointer-events-none absolute right-4 h-4 w-4 shrink-0 text-gray-300 opacity-0 transition-opacity group-focus-within:opacity-0 group-hover:opacity-100"
			/>
		</div>
	</div>

	<Editor content={data.document.content} onUpdate={handleContentUpdate} />
</div>
