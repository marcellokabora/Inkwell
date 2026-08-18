import { TRPCError } from '@trpc/server';
import { and, desc, eq } from 'drizzle-orm';
import { documents } from '$lib/server/db/schema';
import { documentIdSchema, documentRenameSchema, documentSaveSchema } from '$lib/schemas/document';
import { router, subscriberProcedure } from '../init';

export const documentsRouter = router({
	list: subscriberProcedure.query(async ({ ctx }) => {
		return ctx.db
			.select()
			.from(documents)
			.where(eq(documents.userId, ctx.user.id))
			.orderBy(desc(documents.updatedAt));
	}),

	create: subscriberProcedure.mutation(async ({ ctx }) => {
		const [doc] = await ctx.db.insert(documents).values({ userId: ctx.user.id }).returning();
		return doc;
	}),

	// autosave: persists title and/or content, ownership-scoped
	save: subscriberProcedure.input(documentSaveSchema).mutation(async ({ ctx, input }) => {
		const [doc] = await ctx.db
			.update(documents)
			.set({
				content: input.content,
				...(input.title ? { title: input.title } : {}),
				updatedAt: new Date()
			})
			.where(and(eq(documents.id, input.id), eq(documents.userId, ctx.user.id)))
			.returning();

		if (!doc) throw new TRPCError({ code: 'NOT_FOUND', message: 'Document not found.' });
		return doc;
	}),

	rename: subscriberProcedure.input(documentRenameSchema).mutation(async ({ ctx, input }) => {
		const [doc] = await ctx.db
			.update(documents)
			.set({ title: input.title, updatedAt: new Date() })
			.where(and(eq(documents.id, input.id), eq(documents.userId, ctx.user.id)))
			.returning();

		if (!doc) throw new TRPCError({ code: 'NOT_FOUND', message: 'Document not found.' });
		return doc;
	}),

	delete: subscriberProcedure.input(documentIdSchema).mutation(async ({ ctx, input }) => {
		const [doc] = await ctx.db
			.delete(documents)
			.where(and(eq(documents.id, input.id), eq(documents.userId, ctx.user.id)))
			.returning({ id: documents.id });

		if (!doc) throw new TRPCError({ code: 'NOT_FOUND', message: 'Document not found.' });
		return { id: doc.id };
	})
});
