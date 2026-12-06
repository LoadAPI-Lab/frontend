import { type Completion, CompletionContext } from '@codemirror/autocomplete';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { afterEach, describe, expect, it } from 'vitest';

import { editorExtensions, variableCompletions } from './extensions';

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

function pick(view: EditorView, option: Completion | undefined) {
    if (!option || typeof option.apply !== 'function') {
        throw new TypeError('completion has no apply function');
    }
    const { head } = view.state.selection.main;
    option.apply(view, option, head, head);
}

describe('body editor variable completions', () => {
    afterEach(() => {
        for (const view of views.splice(0)) {
            view.destroy();
        }
    });

    const complete = variableCompletions(() => ['taskId', 'token']);

    function suggest(view: EditorView) {
        const { state } = view;
        return complete(new CompletionContext(state, state.selection.main.head, false));
    }

    it('lists variables, then generators, right after {{', () => {
        const view = editor('{"id": ""}', 8);
        type(view, '{');
        type(view, '{');
        const result = suggest(view);
        expect(result?.from).toBe(10);
        expect(result?.options.map((option) => option.label)).toEqual([
            'taskId',
            'token',
            '$uuid',
            '$randomInt',
            '$randomEmail',
            '$timestamp',
        ]);
    });

    it('narrows by what was typed and fills the name inside the braces', () => {
        const view = editor('{"id": ""}', 8);
        for (const char of '{{ta') {
            type(view, char);
        }
        const result = suggest(view);
        expect(result?.options.map((option) => option.label)).toEqual(['taskId', '$timestamp']);
        pick(view, result?.options[0]);
        expect(view.state.doc.toString()).toBe('{"id": "{{taskId}}"}');
        expect(view.state.selection.main.head).toBe(18);
    });

    it('adds the closing braces when they are missing', () => {
        const view = editor('{{to', 4);
        pick(view, suggest(view)?.options[0]);
        expect(view.state.doc.toString()).toBe('{{token}}');
    });

    it('suggests nothing outside a placeholder', () => {
        expect(suggest(editor('{"id": "x"}', 9))).toBeNull();
        expect(suggest(editor('{{token}}', 9))).toBeNull();
    });
});
