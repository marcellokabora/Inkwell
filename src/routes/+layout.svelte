<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import Nav from '$lib/components/Nav.svelte';
	import { page } from '$app/state';

	let { children } = $props();
	// auth pages render their own full-height centered layout, so skip the marketing nav there too
	const showNav = $derived(
		!page.url.pathname.startsWith('/app') &&
			!page.url.pathname.startsWith('/login') &&
			!page.url.pathname.startsWith('/register')
	);
</script>

<svelte:head><link rel="icon" href={favicon} /></svelte:head>
{#if showNav}
	<Nav />
{/if}
{@render children()}
