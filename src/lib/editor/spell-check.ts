import { Extension } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import nspell from 'nspell';
import affUrl from './dictionaries/en.aff?url';
import dicUrl from './dictionaries/en.dic?url';

type Speller = ReturnType<typeof nspell>;

export interface SpellSuggestion {
    word: string;
    from: number;
    to: number;
    suggestions: string[];
    left: number;
    top: number;
}

export interface SpellCheckOptions {
    onSuggestion: (suggestion: SpellSuggestion | null) => void;
}

export interface SpellCheckStorage {
    speller: Speller | null;
}

declare module '@tiptap/core' {
    interface Commands<ReturnType> {
        spellCheck: {
            /** Marks `word` as correctly spelled everywhere in the document (and going forward). */
            ignoreSpellingWord: (word: string) => ReturnType;
        };
    }
}

const spellCheckKey = new PluginKey<DecorationSet>('spellCheck');
const WORD_PATTERN = /[A-Za-z']+/g;

// module-level cache so the dictionary is only fetched/parsed once per page load
let spellerPromise: Promise<Speller> | null = null;
function loadSpeller(): Promise<Speller> {
    spellerPromise ??= Promise.all([
        fetch(affUrl).then((res) => res.text()),
        fetch(dicUrl).then((res) => res.text())
    ]).then(([aff, dic]) => nspell({ aff, dic }));
    return spellerPromise;
}

function findMisspellings(doc: ProseMirrorNode, speller: Speller) {
    const decorations: Decoration[] = [];
    doc.descendants((node, pos) => {
        if (!node.isText || !node.text) return;
        for (const match of node.text.matchAll(WORD_PATTERN)) {
            const word = match[0];
            if (word.length < 2 || speller.correct(word)) continue;
            const from = pos + (match.index ?? 0);
            decorations.push(Decoration.inline(from, from + word.length, { class: 'spellcheck-error' }));
        }
    });
    return DecorationSet.create(doc, decorations);
}

export const SpellCheck = Extension.create<SpellCheckOptions, SpellCheckStorage>({
    name: 'spellCheck',

    addOptions() {
        return { onSuggestion: () => { } };
    },

    addStorage() {
        return { speller: null };
    },

    addProseMirrorPlugins() {
        const options = this.options;
        const storage = this.storage;

        loadSpeller().then((loaded) => {
            storage.speller = loaded;
            // re-run the check once the dictionary is ready, since content may already exist
            const view = this.editor.view;
            view.dispatch(view.state.tr.setMeta(spellCheckKey, true));
        });

        return [
            new Plugin({
                key: spellCheckKey,
                state: {
                    init: () => DecorationSet.empty,
                    apply(tr, old) {
                        if (!storage.speller) return DecorationSet.empty;
                        if (!tr.docChanged && !tr.getMeta(spellCheckKey)) return old.map(tr.mapping, tr.doc);
                        return findMisspellings(tr.doc, storage.speller);
                    }
                },
                props: {
                    decorations(state) {
                        return spellCheckKey.getState(state);
                    },
                    handleClick(view, pos) {
                        const found = spellCheckKey.getState(view.state)?.find(pos, pos) ?? [];
                        if (!found.length || !storage.speller) {
                            options.onSuggestion(null);
                            return false;
                        }
                        const { from, to } = found[0];
                        const word = view.state.doc.textBetween(from, to);
                        const coords = view.coordsAtPos(from);
                        options.onSuggestion({
                            word,
                            from,
                            to,
                            suggestions: storage.speller.suggest(word),
                            left: coords.left,
                            top: coords.bottom
                        });
                        // let ProseMirror still place the cursor normally
                        return false;
                    }
                }
            })
        ];
    },

    addCommands() {
        return {
            ignoreSpellingWord:
                (word: string) =>
                    ({ editor }) => {
                        if (!this.storage.speller) return false;
                        this.storage.speller.add(word);
                        const { view } = editor;
                        view.dispatch(view.state.tr.setMeta(spellCheckKey, true));
                        return true;
                    }
        };
    }
});
