import { z } from 'zod';

export const documentIdSchema = z.object({ id: z.uuid() });

export const documentTitleSchema = z
	.string()
	.trim()
	.min(1, 'Title cannot be empty')
	.max(200, 'Title is too long');

export const documentRenameSchema = z.object({
	id: z.uuid(),
	title: documentTitleSchema
});
export type DocumentRenameInput = z.infer<typeof documentRenameSchema>;

export const documentSaveSchema = z.object({
	id: z.uuid(),
	title: documentTitleSchema.optional(),
	content: z.string().max(1_000_000, 'Document is too large')
});
export type DocumentSaveInput = z.infer<typeof documentSaveSchema>;
