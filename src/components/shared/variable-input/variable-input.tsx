import type { ComponentProps } from 'react';
import { useRef, useState } from 'react';

import { Autocomplete } from '@/components/ui/autocomplete';
import {
    closeVariableBraces,
    insertVariableName,
    matchVariables,
    variableTokenAt,
} from '@/lib/variable-braces';

const dismissReasons = new Set(['escape-key', 'focus-out', 'outside-press']);

export interface VariableInputProps extends Omit<
    ComponentProps<typeof Autocomplete.Input>,
    'value' | 'defaultValue' | 'onChange'
> {
    value: string;
    onValueChange: (value: string) => void;
    variables: readonly string[];
}

export function VariableInput({
    value,
    onValueChange,
    variables,
    onKeyDown,
    onKeyUp,
    onSelect,
    readOnly,
    ...props
}: VariableInputProps) {
    const input = useRef<HTMLInputElement>(null);
    const [caret, setCaret] = useState<number | null>(null);
    const [dismissedAt, setDismissedAt] = useState<number | null>(null);
    const token = caret === null || readOnly ? null : variableTokenAt(value, caret);
    const items = token ? matchVariables(variables, token.query) : [];
    const open = token !== null && items.length > 0 && dismissedAt !== token.from;
    const track = ({ selectionStart, selectionEnd }: HTMLInputElement) =>
        setCaret(selectionStart === selectionEnd ? selectionStart : null);

    return (
        <Autocomplete.Root
            items={items}
            filter={null}
            open={open}
            onOpenChange={(next, details) => {
                if (!next && token && dismissReasons.has(details.reason)) {
                    setDismissedAt(token.from);
                }
            }}
            value={value}
            onValueChange={(next, details) => {
                if (details.reason === 'item-press' && token) {
                    const edit = insertVariableName(value, token, next);
                    onValueChange(edit.value);
                    setCaret(edit.caret);
                    requestAnimationFrame(() => {
                        if (input.current?.value === edit.value) {
                            input.current.setSelectionRange(edit.caret, edit.caret);
                        }
                    });
                    return;
                }
                if (input.current) {
                    track(input.current);
                }
                onValueChange(next);
            }}
        >
            <Autocomplete.Input
                ref={input}
                readOnly={readOnly}
                {...props}
                onKeyDown={(event) => {
                    if (!readOnly) {
                        closeVariableBraces(event);
                        track(event.currentTarget);
                    }
                    onKeyDown?.(event);
                }}
                onKeyUp={(event) => {
                    track(event.currentTarget);
                    onKeyUp?.(event);
                }}
                onSelect={(event) => {
                    track(event.currentTarget);
                    onSelect?.(event);
                }}
            />
            <Autocomplete.Popup>
                {(name: string) => (
                    <Autocomplete.Item
                        key={name}
                        value={name}
                        className="font-mono"
                    >
                        {name}
                    </Autocomplete.Item>
                )}
            </Autocomplete.Popup>
        </Autocomplete.Root>
    );
}
