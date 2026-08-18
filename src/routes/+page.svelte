<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { createCheckoutState } from '$lib/stores/checkout.svelte';
	import {
		CheckCircle2,
		Globe,
		Mail,
		MessageCircle,
		PenLine,
		ShieldCheck,
		Zap
	} from '@lucide/svelte';

	const session = $derived(page.data.session);
	const isSubscriber = $derived(page.data.subscriptionStatus === 'active');
	const checkout = createCheckoutState();

	const benefits = [
		{
			icon: Zap,
			title: 'Write at the speed of thought',
			description: 'A fast, distraction-free rich text editor that saves as you type.'
		},
		{
			icon: ShieldCheck,
			title: 'Your documents, secured',
			description: 'Every document is private to your account and persisted server-side.'
		},
		{
			icon: PenLine,
			title: 'Full editing control',
			description: 'Create, rename, and organize documents from a simple dashboard.'
		}
	];

	// Free/Premium are unimplemented tiers shown for roadmap context only; Pro is the sole active plan
	const plans = [
		{
			name: 'Free',
			price: '$0',
			description: 'Try Inkwell with a single document.',
			features: ['1 document', 'Valid for 1 month', 'No credit card required'],
			highlighted: false,
			comingSoon: true
		},
		{
			name: 'Pro',
			price: '$9',
			description: 'For people who write every day.',
			features: ['Unlimited documents', 'Rich text editing & autosave', 'Cancel anytime'],
			highlighted: true,
			comingSoon: false
		},
		{
			name: 'Premium',
			price: '$19',
			description: 'For power users who need control.',
			features: ['Everything in Pro', 'Version history', 'Multi-user editing'],
			highlighted: false,
			comingSoon: true
		}
	];

	const faqs = [
		{
			q: 'Can I cancel anytime?',
			a: 'Yes. Your subscription is managed through Stripe and can be canceled anytime; access continues until the end of the billing period.'
		},
		{
			q: 'Is a credit card required to sign up?',
			a: 'No. Creating an account is free. A subscription is only required to create and edit documents.'
		},
		{
			q: 'Is my payment information secure?',
			a: 'Yes. All payments are processed by Stripe — we never see or store your card details.'
		}
	];
</script>

<svelte:head>
	<title>Inkwell — a fast, focused writing workspace</title>
</svelte:head>

<main>
	<!-- Hero -->
	<section class="bg-linear-to-b from-brand-50 to-white px-4 py-20">
		<div class="mx-auto max-w-3xl text-center">
			<h1 class="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
				A focused writing workspace for professionals
			</h1>
			<p class="mt-4 text-lg text-gray-600">
				Inkwell is a simple, fast rich text editor for people who just want to write, save, and
				organize documents without the clutter.
			</p>
			<div class="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
				{#if isSubscriber}
					<a
						href={resolve('/app')}
						class="w-full rounded-md bg-brand-600 px-6 py-3 text-center font-medium text-white shadow-sm hover:bg-brand-700 sm:w-auto"
					>
						Go to my documents
					</a>
				{:else if session?.user}
					<button
						type="button"
						onclick={checkout.subscribe}
						disabled={checkout.loading}
						class="w-full rounded-md bg-brand-600 px-6 py-3 text-center font-medium text-white shadow-sm hover:bg-brand-700 disabled:opacity-60 sm:w-auto"
					>
						{checkout.loading ? 'Redirecting to checkout…' : 'Subscribe to start writing'}
					</button>
				{:else}
					<a
						href={resolve('/register')}
						class="w-full rounded-md bg-brand-600 px-6 py-3 text-center font-medium text-white shadow-sm hover:bg-brand-700 sm:w-auto"
					>
						Subscribe to start writing
					</a>
				{/if}
				<a
					href="#pricing"
					class="w-full rounded-md border border-gray-300 px-6 py-3 text-center font-medium text-gray-700 hover:bg-gray-50 sm:w-auto"
				>
					See pricing
				</a>
			</div>
			{#if checkout.error}
				<p class="mt-3 text-sm text-red-600">{checkout.error}</p>
			{/if}
		</div>
	</section>

	<!-- Benefits -->
	<section class="mx-auto max-w-6xl px-4 py-16">
		<div class="grid gap-8 sm:grid-cols-3">
			{#each benefits as benefit (benefit.title)}
				<div class="rounded-xl border border-gray-200 p-6">
					<benefit.icon class="h-6 w-6 text-brand-600" />
					<h3 class="mt-4 font-semibold text-gray-900">{benefit.title}</h3>
					<p class="mt-2 text-sm text-gray-600">{benefit.description}</p>
				</div>
			{/each}
		</div>
	</section>

	<!-- Pricing -->
	<section id="pricing" class="bg-gray-50 px-4 py-16">
		<div class="mx-auto max-w-5xl">
			<div class="grid gap-8 sm:grid-cols-3">
				{#each plans as plan (plan.name)}
					<div
						class="relative flex flex-col rounded-xl border bg-white p-8 shadow-sm {plan.highlighted
							? 'border-brand-200 ring-1 ring-brand-200'
							: 'border-gray-200'} {plan.comingSoon ? 'opacity-60 grayscale' : ''}"
					>
						{#if plan.highlighted}
							<span
								class="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-600 px-3 py-1 text-xs font-medium text-white"
							>
								Most popular
							</span>
						{:else if plan.comingSoon}
							<span
								class="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-gray-400 px-3 py-1 text-xs font-medium text-white"
							>
								Coming soon
							</span>
						{/if}
						<h2 class="text-lg font-semibold text-gray-900">{plan.name}</h2>
						<p class="mt-1 text-sm text-gray-500">{plan.description}</p>
						<p class="mt-4">
							<span class="text-4xl font-bold text-gray-900">{plan.price}</span>
							<span class="text-gray-500">/month</span>
						</p>
						<ul class="mt-6 space-y-3 text-sm text-gray-700">
							{#each plan.features as feature (feature)}
								<li class="flex items-center gap-2">
									<CheckCircle2 class="h-4 w-4 shrink-0 text-brand-600" />
									{feature}
								</li>
							{/each}
						</ul>
						<div class="mt-8">
							{#if plan.comingSoon}
								<button
									type="button"
									disabled
									class="block w-full cursor-not-allowed rounded-md border border-gray-300 px-4 py-2.5 text-center font-medium text-gray-400"
								>
									Coming soon
								</button>
							{:else if isSubscriber}
								<a
									href={resolve('/app')}
									class="block w-full rounded-md bg-brand-600 px-4 py-2.5 text-center font-medium text-white hover:bg-brand-700"
								>
									Go to my documents
								</a>
							{:else if session?.user}
								<button
									type="button"
									onclick={checkout.subscribe}
									disabled={checkout.loading}
									class="block w-full rounded-md bg-brand-600 px-4 py-2.5 text-center font-medium text-white hover:bg-brand-700 disabled:opacity-60"
								>
									{checkout.loading ? 'Redirecting to checkout…' : 'Subscribe'}
								</button>
							{:else}
								<a
									href={resolve('/register')}
									class="block w-full rounded-md bg-brand-600 px-4 py-2.5 text-center font-medium text-white hover:bg-brand-700"
								>
									Subscribe
								</a>
							{/if}
						</div>
					</div>
				{/each}
			</div>
			{#if checkout.error}
				<p class="mt-6 text-center text-sm text-red-600">{checkout.error}</p>
			{/if}
		</div>
	</section>

	<!-- FAQ -->
	<section class="mx-auto max-w-3xl px-4 py-16">
		<h2 class="text-center text-2xl font-bold text-gray-900">Frequently asked questions</h2>
		<dl class="mt-8 space-y-6">
			{#each faqs as faq (faq.q)}
				<div>
					<dt class="font-medium text-gray-900">{faq.q}</dt>
					<dd class="mt-1 text-sm text-gray-600">{faq.a}</dd>
				</div>
			{/each}
		</dl>
	</section>
</main>

<footer class="border-t border-gray-200 bg-white px-4 py-10">
	<div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
		<div class="text-center sm:text-left">
			<p class="font-semibold text-gray-900">Inkwell</p>
			<p class="mt-1 text-sm text-gray-500">A fast, focused writing workspace for professionals.</p>
		</div>
		<div class="flex items-center gap-4 text-gray-400">
			<a href="mailto:hello@inkwell.app" aria-label="Email" class="hover:text-brand-600">
				<Mail class="h-5 w-5" />
			</a>
			<a href={resolve('/')} aria-label="Home" class="hover:text-brand-600">
				<Globe class="h-5 w-5" />
			</a>
			<a href="#pricing" aria-label="Contact sales" class="hover:text-brand-600">
				<MessageCircle class="h-5 w-5" />
			</a>
		</div>
		<p class="text-sm text-gray-400">© {new Date().getFullYear()} Inkwell. All rights reserved.</p>
	</div>
</footer>
