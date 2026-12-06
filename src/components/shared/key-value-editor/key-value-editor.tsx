import { X } from 'lucide-react';

import { VariableInput } from '@/components/shared/variable-input';
import { Autocomplete } from '@/components/ui/autocomplete';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { PlusIcon } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/cn';
import { withoutUsed } from '@/lib/http-headers';
import { type KeyValueRow, newRow } from '@/lib/request-draft';

export interface ValueSuggestion {
    value: string;
    detail?: string;
}

const suggestionText = (suggestion: ValueSuggestion) => suggestion.value;

export interface KeyValueEditorProps {
    rows: KeyValueRow[];
    onChange: (rows: KeyValueRow[]) => void;
    keyLabel: string;
    valueLabel: string;
    addLabel: string;
    removeLabel: (index: number) => string;
    keyPlaceholder?: string;
    keySuggestions?: readonly string[];
    valuePlaceholder?: string;
    valueSuggestions?: readonly ValueSuggestion[];
    readOnly?: boolean;
    showLabels?: boolean;
    valueVariables?: readonly string[];
    emptyText?: string;
    className?: string;
}

export function KeyValueEditor({
    rows,
    onChange,
    keyLabel,
    valueLabel,
    addLabel,
    removeLabel,
    keyPlaceholder,
    keySuggestions,
    valuePlaceholder,
    valueSuggestions,
    readOnly = false,
    showLabels = false,
    valueVariables,
    emptyText,
    className,
}: KeyValueEditorProps) {
    const update = (id: string, change: Partial<KeyValueRow>) =>
        onChange(rows.map((row) => (row.id === id ? { ...row, ...change } : row)));

    return (
        <div className={cn('flex flex-col gap-2', className)}>
            {showLabels && rows.length > 0 ? (
                <div
                    aria-hidden
                    className="text-fg-muted text-label flex items-center gap-1.5"
                >
                    <span className="w-2/5">{keyLabel}</span>
                    <span className="flex-1">{valueLabel}</span>
                    {readOnly ? null : <span className="w-8 shrink-0" />}
                </div>
            ) : null}
            {rows.length > 0 ? (
                <ul className="flex flex-col gap-1.5">
                    {rows.map((row, index) => (
                        <li
                            key={row.id}
                            className="flex items-center gap-1.5"
                        >
                            {keySuggestions && !readOnly ? (
                                <Autocomplete.Root
                                    items={withoutUsed(
                                        keySuggestions,
                                        rows
                                            .filter((other) => other.id !== row.id)
                                            .map((other) => other.key),
                                    )}
                                    value={row.key}
                                    onValueChange={(key) => update(row.id, { key })}
                                >
                                    <Autocomplete.Input
                                        aria-label={`${keyLabel} ${index + 1}`}
                                        placeholder={keyPlaceholder}
                                        spellCheck={false}
                                        className="w-2/5 font-mono"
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
                            ) : (
                                <Input
                                    aria-label={`${keyLabel} ${index + 1}`}
                                    value={row.key}
                                    placeholder={keyPlaceholder}
                                    spellCheck={false}
                                    readOnly={readOnly}
                                    className="w-2/5 font-mono"
                                    onValueChange={(key) => update(row.id, { key })}
                                />
                            )}
                            {valueSuggestions && !readOnly ? (
                                <Autocomplete.Root
                                    items={valueSuggestions}
                                    itemToStringValue={suggestionText}
                                    value={row.value}
                                    onValueChange={(value) => update(row.id, { value })}
                                >
                                    <Autocomplete.Input
                                        aria-label={`${valueLabel} ${index + 1}`}
                                        placeholder={valuePlaceholder}
                                        spellCheck={false}
                                        className="min-w-0 flex-1 font-mono"
                                    />
                                    <Autocomplete.Popup>
                                        {(suggestion: ValueSuggestion) => (
                                            <Autocomplete.Item
                                                key={suggestion.value}
                                                value={suggestion}
                                                className="justify-between font-mono"
                                            >
                                                <span className="truncate">{suggestion.value}</span>
                                                {suggestion.detail ? (
                                                    <span className="text-fg-muted shrink-0 text-sm">
                                                        {suggestion.detail}
                                                    </span>
                                                ) : null}
                                            </Autocomplete.Item>
                                        )}
                                    </Autocomplete.Popup>
                                </Autocomplete.Root>
                            ) : valueVariables && !readOnly ? (
                                <VariableInput
                                    aria-label={`${valueLabel} ${index + 1}`}
                                    value={row.value}
                                    variables={valueVariables}
                                    placeholder={valuePlaceholder}
                                    spellCheck={false}
                                    className="flex-1 font-mono"
                                    onValueChange={(value) => update(row.id, { value })}
                                />
                            ) : (
                                <Input
                                    aria-label={`${valueLabel} ${index + 1}`}
                                    value={row.value}
                                    placeholder={valuePlaceholder}
                                    spellCheck={false}
                                    readOnly={readOnly}
                                    className="flex-1 font-mono"
                                    onValueChange={(value) => update(row.id, { value })}
                                />
                            )}
                            {readOnly ? null : (
                                <IconButton
                                    variant="ghost"
                                    size="md"
                                    aria-label={removeLabel(index + 1)}
                                    onClick={() =>
                                        onChange(rows.filter((other) => other.id !== row.id))
                                    }
                                >
                                    <X aria-hidden />
                                </IconButton>
                            )}
                        </li>
                    ))}
                </ul>
            ) : null}
            {readOnly && rows.length === 0 && emptyText ? (
                <p className="text-fg-muted text-base">{emptyText}</p>
            ) : null}
            {readOnly ? null : (
                <Button
                    variant="ghost"
                    size="sm"
                    className="self-start"
                    onClick={() => onChange([...rows, newRow()])}
                >
                    <PlusIcon aria-hidden />
                    {addLabel}
                </Button>
            )}
        </div>
    );
}
