<script lang="ts">
	import { Eye, EyeOff } from '@lucide/svelte';

	let {
		id,
		label = 'Password',
		autocomplete,
		value = $bindable('')
	}: {
		id: string;
		label?: string;
		autocomplete: 'current-password' | 'new-password';
		value: string;
	} = $props();

	let showPassword = $state(false);
</script>

<div>
	<label for={id} class="block text-sm font-medium text-gray-700">{label}</label>
	<div class="relative mt-1">
		<input
			{id}
			type={showPassword ? 'text' : 'password'}
			{autocomplete}
			required
			bind:value
			class="w-full rounded-md border border-gray-300 px-3 py-2 pr-10 text-sm focus:border-brand-500 focus:ring-brand-500 focus:outline-none"
		/>
		<button
			type="button"
			onclick={() => (showPassword = !showPassword)}
			class="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
			aria-label={showPassword ? 'Hide password' : 'Show password'}
		>
			{#if showPassword}
				<EyeOff class="size-4" />
			{:else}
				<Eye class="size-4" />
			{/if}
		</button>
	</div>
</div>
