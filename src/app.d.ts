// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

// Vite serves these as static asset URLs (vendored from dictionary-en, see src/lib/editor/dictionaries)
declare module '*.aff?url' {
	const url: string;
	export default url;
}
declare module '*.dic?url' {
	const url: string;
	export default url;
}

declare module '@auth/sveltekit' {
	interface Session {
		user?: {
			id: string;
			email?: string | null;
			name?: string | null;
			image?: string | null;
		};
	}
}

export { };
