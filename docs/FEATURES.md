# Future Features

This document records ideas and an implementation direction for expanding Inkwell beyond its current
single-user editor.

## Current editor baseline

The editor is implemented in `src/lib/components/Editor.svelte` with Tiptap `StarterKit`. It currently
supports bold, italic, headings, bullet lists, and numbered lists.

The editor currently sends `editor.getHTML()` to the parent component, and the document record stores
content as text. Before adding collaboration, choose one canonical document format. Tiptap
collaboration is best built around the ProseMirror/Tiptap JSON document represented by a Yjs document;
HTML can be generated for export or previews.

## Real-time collaboration

Tiptap collaboration uses **Yjs**, a CRDT system that merges concurrent edits from multiple clients.
Each change is stored as a Yjs update, allowing users to edit the same document at the same time.
Presence and cursor information are handled through Yjs awareness.

Tiptap's collaboration options include:

- **Hocuspocus**: an open-source collaboration server that can be self-hosted.
- **Tiptap Collaboration Cloud**: a managed collaboration service.
- **Tiptap on-premises**: a supported self-managed enterprise deployment.

### Proposed architecture

```text
Browser A ─┐
Browser B ─┼─ WebSocket collaboration server ── shared document state
Browser C ─┘                    │
                                ├─ authentication and document authorization
                                └─ durable storage and backups

Inkwell application server ─── SQL database for users, ownership, billing, and metadata
```

The SQL database should remain the source of truth for users, subscriptions, document ownership,
titles, and metadata. The collaboration server should manage the real-time editing state and durable
Yjs document updates. Do not allow a client to join a collaboration room until the server has checked
that the authenticated user owns the document or has been granted access.

### Main implementation steps

1. Decide between self-hosted Hocuspocus and Tiptap Collaboration Cloud.
2. Add the Collaboration extension and a Yjs provider to the editor.
3. Replace the current HTML autosave path with a synchronized Yjs document.
4. Add authenticated WebSocket connections and document-level access checks.
5. Add user presence, cursor colors, and a list of active collaborators.
6. Keep document title, owner, membership, billing, and permissions in the SQL database.
7. Add snapshots, backups, reconnection handling, and offline/error states.
8. Test concurrent edits, reconnects, authorization failures, and schema upgrades.

### Collaboration data model

The existing `documents` table can continue to hold document metadata. A future collaboration model
could add:

- `document_members`: document ID, user ID, role, and timestamps.
- `document_snapshots`: document ID, snapshot ID, creator, serialized state, and timestamp.
- `document_events` or provider-managed storage for audit and recovery, if needed.

The collaboration provider may store the Yjs state separately from SQL. The application should still
keep regular backups and should define how a collaborative document is exported to Tiptap JSON or
HTML.

### Schema management

All connected clients must use compatible Tiptap extensions and schema versions. If one client does
not understand a node or mark introduced by another client, synchronized content can be discarded or
rendered incorrectly. Roll out schema changes deliberately, and test old and new clients during
upgrades.

## Version history

Version history should work before real-time collaboration is introduced. On each meaningful save,
Inkwell can retain an immutable Tiptap JSON snapshot alongside the current document. Users should be
able to view when a version was created, preview its content, and restore it without deleting the
current version.

Autosave the current document after 800 milliseconds without an edit, but do not create a historical
version for every autosave. Create a snapshot at most once every five minutes when content has changed
since the previous snapshot. Users can also create an immediate, optionally named restore point.

Before restoring an older version, create a snapshot of the current document. Restoring then copies
the selected snapshot's content into the current document while retaining every existing version, so
the restore itself is reversible.

The `document_snapshots` table can store the document ID, serialized content, creator, timestamp, and
an optional label. Initially retain the 100 newest snapshots per document and delete older snapshots
when that limit is exceeded. Revisit the retention limit before enabling the feature for all users.

## AI-assisted editing

Tiptap's AI Toolkit can work with the Vercel AI SDK, LangChain, OpenAI SDK, Anthropic SDK, or a custom
AI implementation. It can be used from the browser or through a server-side AI agent, depending on
security and product requirements.

Potential Inkwell features include:

- Rewrite or improve selected text.
- Change tone, length, or reading level.
- Proofread spelling, grammar, and clarity.
- Summarize a document or selection.
- Generate an outline or continuation.
- Ask questions about the current document.
- Convert plain text into structured headings and lists.
- Generate comments or suggested edits instead of changing content immediately.

### Recommended AI architecture

AI requests should go through a SvelteKit server endpoint or tRPC procedure. The browser should never
receive an OpenAI, Anthropic, or other model provider secret.

```text
Editor selection ──► Inkwell server ──► AI provider or Tiptap AI Toolkit
       ▲                    │
       └── preview/apply ◄──┘
```

The server should validate the session, verify document access, limit input size, enforce subscriber
entitlements, and record usage where billing or rate limits require it. Return structured edits or
Tiptap-compatible content rather than blindly inserting raw model output.

### AI user experience

AI changes should be reviewable before they are committed. A good first version would:

1. Let the user select text or place the cursor.
2. Send only the required selection and nearby context.
3. Show the result as a preview or suggestion.
4. Allow apply, reject, and retry actions.
5. Preserve undo history and identify AI-generated changes.

For collaborative documents, AI edits must be applied through the shared Yjs document so other users
receive the change correctly. An AI job should also handle the document changing while the request is
running and avoid overwriting newer user edits.

## Suggested delivery order

1. Normalize storage around Tiptap JSON and add export to HTML.
2. Add document sharing and membership permissions without real-time editing.
3. Add version history, previews, and restore points.
4. Add real-time collaboration with Hocuspocus or Collaboration Cloud.
5. Add presence, cursors, snapshots, and recovery tools.
6. Add a server-side proofread or rewrite feature.
7. Add reviewable AI suggestions and usage limits.
8. Expand to document chat, comments, and more advanced AI workflows.

## Decisions to make later

- Self-host Hocuspocus or use Tiptap Collaboration Cloud?
- Store Yjs updates with the provider or in our own infrastructure?
- Should sharing support viewer, commenter, and editor roles?
- Which AI provider and model should power the first feature?
- Are AI requests included in the subscription or metered separately?
- How long should document content and AI request data be retained?
