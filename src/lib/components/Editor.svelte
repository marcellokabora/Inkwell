<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { Editor } from '@tiptap/core';
	import StarterKit from '@tiptap/starter-kit';
	import { Bold, Heading2, Italic, List, ListOrdered, LoaderCircle } from '@lucide/svelte';
	import { SpellCheck, type SpellSuggestion } from '$lib/editor/spell-check';

	let { content, onUpdate }: { content: string; onUpdate: (html: string) => void } = $props();

	let element: HTMLDivElement;
	let editor = $state<Editor>();
	// bump on every transaction so `editor.isActive(...)` reads below are re-evaluated on cursor moves too
	let version = $state(0);
	let suggestion = $state<SpellSuggestion | null>(null);

	onMount(() => {
		editor = new Editor({
			element,
			extensions: [StarterKit, SpellCheck.configure({ onSuggestion: (s) => (suggestion = s) })],
			content: content || '<p></p>',
			editorProps: { attributes: { spellcheck: 'true' } },
			onUpdate: ({ editor }) => {
				suggestion = null;
				onUpdate(editor.getHTML());
			},
			onTransaction: () => {
				version++;
			}
		});
	});

	onDestroy(() => editor?.destroy());

	function applySuggestion(word: string) {
		if (!suggestion) return;
		editor
			?.chain()
			.focus()
			.insertContentAt({ from: suggestion.from, to: suggestion.to }, word)
			.run();
		suggestion = null;
	}

	function ignoreSuggestion() {
		if (!suggestion) return;
		editor?.chain().focus().ignoreSpellingWord(suggestion.word).run();
		suggestion = null;
	}
</script>

<div class="rounded-md border border-gray-200 bg-white">
	<div class="flex items-center gap-1 border-b border-gray-200 p-2">
		<button
			type="button"
			disabled={!editor}
			onclick={() => editor?.chain().focus().toggleBold().run()}
			class="rounded p-1.5 hover:bg-gray-100 disabled:pointer-events-none disabled:opacity-40"
			class:bg-gray-200={version >= 0 && editor?.isActive('bold')}
			aria-label="Bold"
		>
			<Bold class="h-4 w-4" />
		</button>
		<button
			type="button"
			disabled={!editor}
			onclick={() => editor?.chain().focus().toggleItalic().run()}
			class="rounded p-1.5 hover:bg-gray-100 disabled:pointer-events-none disabled:opacity-40"
			class:bg-gray-200={version >= 0 && editor?.isActive('italic')}
			aria-label="Italic"
		>
			<Italic class="h-4 w-4" />
		</button>
		<button
			type="button"
			disabled={!editor}
			onclick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
			class="rounded p-1.5 hover:bg-gray-100 disabled:pointer-events-none disabled:opacity-40"
			class:bg-gray-200={version >= 0 && editor?.isActive('heading', { level: 2 })}
			aria-label="Heading"
		>
			<Heading2 class="h-4 w-4" />
		</button>
		<button
			type="button"
			disabled={!editor}
			onclick={() => editor?.chain().focus().toggleBulletList().run()}
			class="rounded p-1.5 hover:bg-gray-100 disabled:pointer-events-none disabled:opacity-40"
			class:bg-gray-200={version >= 0 && editor?.isActive('bulletList')}
			aria-label="Bullet list"
		>
			<List class="h-4 w-4" />
		</button>
		<button
			type="button"
			disabled={!editor}
			onclick={() => editor?.chain().focus().toggleOrderedList().run()}
			class="rounded p-1.5 hover:bg-gray-100 disabled:pointer-events-none disabled:opacity-40"
			class:bg-gray-200={version >= 0 && editor?.isActive('orderedList')}
			aria-label="Numbered list"
		>
			<ListOrdered class="h-4 w-4" />
		</button>
	</div>
	<div class="relative">
		<div bind:this={element} class="min-h-100 p-4"></div>
		{#if !editor}
			<div
				class="pointer-events-none absolute inset-0 flex items-center justify-center text-gray-400"
			>
				<LoaderCircle class="h-5 w-5 animate-spin" />
			</div>
		{/if}
	</div>
</div>

{#if suggestion}
	<div
		class="fixed z-50 mt-1 min-w-32 rounded-md border border-gray-200 bg-white py-1 shadow-lg"
		style="left: {suggestion.left}px; top: {suggestion.top}px"
	>
		{#if suggestion.suggestions.length === 0}
			<p class="px-3 py-1 text-sm text-gray-400">No suggestions</p>
		{:else}
			{#each suggestion.suggestions.slice(0, 5) as word (word)}
				<button
					type="button"
					onclick={() => applySuggestion(word)}
					class="block w-full px-3 py-1 text-left text-sm hover:bg-gray-100"
				>
					{word}
				</button>
			{/each}
		{/if}
		<hr class="my-1 border-gray-200" />
		<button
			type="button"
			onclick={ignoreSuggestion}
			class="block w-full px-3 py-1 text-left text-sm text-gray-500 hover:bg-gray-100"
		>
			Ignore "{suggestion.word}"
		</button>
	</div>
{/if}

<svelte:window
	onkeydown={(e) => {
		if (e.key === 'Escape') suggestion = null;
	}}
/>

<style>
	div :global(.ProseMirror) {
		min-height: 400px;
		outline: none;
	}
	div :global(.ProseMirror p) {
		margin: 0.5em 0;
	}
	div :global(.ProseMirror h1) {
		font-size: 1.5em;
		font-weight: 700;
		margin: 0.75em 0 0.25em;
	}
	div :global(.ProseMirror h2) {
		font-size: 1.25em;
		font-weight: 600;
		margin: 0.75em 0 0.25em;
	}
	div :global(.ProseMirror ul) {
		list-style: disc;
		padding-left: 1.5em;
	}
	div :global(.ProseMirror ol) {
		list-style: decimal;
		padding-left: 1.5em;
	}
	div :global(.spellcheck-error) {
		text-decoration: underline wavy #dc2626;
		text-decoration-skip-ink: none;
	}
</style>
