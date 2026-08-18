<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';

	let {
		title,
		subtitle,
		children,
		footer
	}: {
		title: string;
		subtitle: string;
		children: Snippet;
		footer: Snippet;
	} = $props();
</script>

<div class="flex min-h-screen flex-col items-center justify-center gap-6 bg-gray-50 px-4">
	<a href={resolve('/')} class="text-3xl font-bold text-gray-900">Inkwell</a>
	<div class="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
		<h1 class="text-xl font-semibold text-gray-900">{title}</h1>
		<p class="mt-1 text-sm text-gray-500">{subtitle}</p>

		{@render children()}

		<p class="mt-6 text-center text-sm text-gray-500">
			{@render footer()}
		</p>
	</div>
</div>
