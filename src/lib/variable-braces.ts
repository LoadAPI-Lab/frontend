export interface BraceEdit {
    from: number;
    to: number;
    insert: string;
    caret: number;
}

const closedAhead = /^[\w$]*\}\}/;
const openBefore = /\{\{[^{}]*$/;
const halfClosedBefore = /\{\{[^{}]*\}$/;

export function braceEdit(
    value: string,
    from: number,
    to: number,
    typed: string,
): BraceEdit | null {
    if (from !== to) {
        return null;
    }
    const before = value.slice(0, from);
    const after = value.slice(from);
    if (typed === '{') {
        if (!before.endsWith('{') || before.endsWith('{{') || closedAhead.test(after)) {
            return null;
        }
        return { from, to, insert: '{}}', caret: from + 1 };
    }
    if (typed === '}') {
        const skips =
            (after.startsWith('}}') && openBefore.test(before)) ||
            (after.startsWith('}') && halfClosedBefore.test(before));
        return skips ? { from, to, insert: '', caret: from + 1 } : null;
    }
    return null;
}

function applyEdit(input: HTMLInputElement, edit: BraceEdit) {
    if (edit.insert) {
        input.setSelectionRange(edit.from, edit.to);
        const inserted =
            typeof document.execCommand === 'function' &&
            document.execCommand('insertText', false, edit.insert);
        if (!inserted) {
            input.setRangeText(edit.insert, edit.from, edit.to, 'end');
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }
    input.setSelectionRange(edit.caret, edit.caret);
}

export interface BraceKeyEvent {
    key: string;
    ctrlKey: boolean;
    metaKey: boolean;
    altKey: boolean;
    nativeEvent: { isComposing: boolean };
    currentTarget: HTMLInputElement;
    preventDefault: () => void;
}

export function closeVariableBraces(event: BraceKeyEvent) {
    if (
        event.nativeEvent.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.key !== '{' && event.key !== '}')
    ) {
        return;
    }
    const input = event.currentTarget;
    const { selectionStart, selectionEnd } = input;
    if (selectionStart === null || selectionEnd === null) {
        return;
    }
    const edit = braceEdit(input.value, selectionStart, selectionEnd, event.key);
    if (edit) {
        event.preventDefault();
        applyEdit(input, edit);
    }
}
