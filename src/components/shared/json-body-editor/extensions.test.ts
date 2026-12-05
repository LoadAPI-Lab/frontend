import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { afterEach, describe, expect, it } from 'vitest';

import { editorExtensions } from './extensions';

const views: EditorView[] = [];

function editor(doc: string, caret: number) {
    const view = new EditorView({
        parent: document.body,
        state: EditorState.create({
            doc,
            selection: { anchor: caret },
            extensions: editorExtensions({ label: 'Body', emptyText: '', onDocChange: () => {} }),
        }),
    });
    views.push(view);
    return view;
}

function type(view: EditorView, text: string) {
    const { from, to } = view.state.selection.main;
    const handled = view.state
        .facet(EditorView.inputHandler)
        .some((handler) => handler(view, from, to, text, () => view.state.update({})));
    if (!handled) {
        view.dispatch({
            changes: { from, to, insert: text },
            selection: { anchor: from + text.length },
        });
    }
}

describe('body editor braces', () => {
    afterEach(() => {
        for (const view of views.splice(0)) {
            view.destroy();
        }
    });

    it('closes {{ and steps over the closing braces', () => {
        const view = editor('{"id": ""}', 8);
        for (const char of '{{taskId}}') {
            type(view, char);
        }
        expect(view.state.doc.toString()).toBe('{"id": "{{taskId}}"}');
        expect(view.state.selection.main.head).toBe(18);
    });

    it('keeps single braces as typed', () => {
        const view = editor('', 0);
        type(view, '{');
        type(view, '}');
        expect(view.state.doc.toString()).toBe('{}');
    });
});
