import { trpc } from '$lib/trpc/client';

export type DocumentSummary = {
	id: string;
	title: string;
	updatedAt: string | Date;
};

class DocumentsStore {
	items = $state<DocumentSummary[]>([]);
	// starts true so the list route doesn't briefly flash an empty state before the initial refresh() resolves
	loading = $state(true);
	error = $state<string | null>(null);

	async refresh() {
		this.loading = true;
		this.error = null;
		try {
			this.items = await trpc.documents.list.query();
		} catch (err) {
			this.error = err instanceof Error ? err.message : 'Failed to load documents.';
		} finally {
			this.loading = false;
		}
	}

	async create() {
		const doc = await trpc.documents.create.mutate();
		await this.refresh();
		return doc;
	}

	async remove(id: string) {
		await trpc.documents.delete.mutate({ id });
		await this.refresh();
	}
}

export const documentsStore = new DocumentsStore();
