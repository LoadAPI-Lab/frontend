import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { braceEdit, closeVariableBraces } from './variable-braces';

describe('braceEdit', () => {
    it('closes {{ and leaves the caret between the braces', () => {
        expect(braceEdit('/tasks/{', 8, 8, '{')).toEqual({
            from: 8,
            to: 8,
            insert: '{}}',
            caret: 9,
        });
    });

    it('leaves a single { and a third { alone', () => {
        expect(braceEdit('/tasks/', 7, 7, '{')).toBeNull();
        expect(braceEdit('{{', 2, 2, '{')).toBeNull();
    });

    it('does not close a placeholder that is already closed', () => {
        expect(braceEdit('{taskId}}', 1, 1, '{')).toBeNull();
    });

    it('does nothing over a selection', () => {
        expect(braceEdit('{abc', 1, 4, '{')).toBeNull();
    });

    it('steps over the closing braces instead of adding more', () => {
        expect(braceEdit('{{id}}', 4, 4, '}')).toEqual({
            from: 4,
            to: 4,
            insert: '',
            caret: 5,
        });
        expect(braceEdit('{{id}}', 5, 5, '}')).toEqual({
            from: 5,
            to: 5,
            insert: '',
            caret: 6,
        });
    });

    it('types } normally outside a placeholder', () => {
        expect(braceEdit('{"a":1}', 6, 6, '}')).toBeNull();
        expect(braceEdit('a}}', 1, 1, '}')).toBeNull();
    });

    it('ignores other characters and pasted text', () => {
        expect(braceEdit('{', 1, 1, 'a')).toBeNull();
        expect(braceEdit('{', 1, 1, '{token}}')).toBeNull();
    });
});

function textInput(value: string, caret: number) {
    const input = document.createElement('input');
    input.value = value;
    document.body.append(input);
    input.setSelectionRange(caret, caret);
    return input;
}

const handle = (input: HTMLInputElement, key: string, init: KeyboardEventInit = {}) => {
    input.addEventListener(
        'keydown',
        (event) => {
            closeVariableBraces({
                key: event.key,
                ctrlKey: event.ctrlKey,
                metaKey: event.metaKey,
                altKey: event.altKey,
                nativeEvent: event,
                currentTarget: input,
                preventDefault: () => event.preventDefault(),
            });
        },
        { once: true },
    );
    return fireEvent.keyDown(input, { key, ...init });
};

describe('closeVariableBraces', () => {
    afterEach(() => {
        document.body.replaceChildren();
        vi.restoreAllMocks();
    });

    it('inserts }} after the caret and fires input', () => {
        const input = textInput('/tasks/{', 8);
        const onInput = vi.fn<() => void>();
        input.addEventListener('input', onInput);
        const typedThrough = handle(input, '{');
        expect(typedThrough).toBe(false);
        expect(input.value).toBe('/tasks/{{}}');
        expect(input.selectionStart).toBe(9);
        expect(onInput).toHaveBeenCalledOnce();
    });

    it('uses one insertText command so undo removes it in one step', () => {
        const input = textInput('{', 1);
        const execCommand = vi.fn<typeof document.execCommand>(() => {
            input.setRangeText('{}}', 1, 1, 'end');
            return true;
        });
        Object.defineProperty(document, 'execCommand', {
            value: execCommand,
            configurable: true,
        });
        handle(input, '{');
        expect(execCommand).toHaveBeenCalledExactlyOnceWith('insertText', false, '{}}');
        expect(input.value).toBe('{{}}');
        expect(input.selectionStart).toBe(2);
        Reflect.deleteProperty(document, 'execCommand');
    });

    it('moves past an existing } without changing the value', () => {
        const input = textInput('{{id}}', 4);
        handle(input, '}');
        expect(input.value).toBe('{{id}}');
        expect(input.selectionStart).toBe(5);
    });

    it('leaves shortcuts alone', () => {
        const input = textInput('{', 1);
        expect(handle(input, '{', { ctrlKey: true })).toBe(true);
        expect(input.value).toBe('{');
    });
});
