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

export interface VariableToken {
    from: number;
    to: number;
    query: string;
    closed: boolean;
}

const tokenBefore = /\{\{([\w$]*)$/;
const nameAfter = /^[\w$]*/;

export function variableTokenAt(value: string, caret: number): VariableToken | null {
    const query = tokenBefore.exec(value.slice(0, caret))?.[1];
    if (query === undefined) {
        return null;
    }
    const rest = nameAfter.exec(value.slice(caret))?.[0] ?? '';
    const to = caret + rest.length;
    return { from: caret - query.length, to, query, closed: value.startsWith('}}', to) };
}

export function matchVariables(names: readonly string[], query: string): string[] {
    const needle = query.toLowerCase();
    return names.filter((name) => name !== query && name.toLowerCase().includes(needle));
}

export function insertVariableName(value: string, token: VariableToken, name: string) {
    const close = token.closed ? '' : '}}';
    return {
        value: value.slice(0, token.from) + name + close + value.slice(token.to),
        caret: token.from + name.length + 2,
    };
}
