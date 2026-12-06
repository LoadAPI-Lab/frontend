import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import type { KeyValueRow } from '@/lib/request-draft';

import { KeyValueEditor, type ValueSuggestion } from './key-value-editor';

const suggestions = ['X-Tenant', 'Accept', 'Authorization', 'Content-Type'];

function Headers({ initial }: { initial: KeyValueRow[] }) {
    const [rows, setRows] = useState(initial);
    return (
        <KeyValueEditor
            rows={rows}
            onChange={setRows}
            keyLabel="Name"
            valueLabel="Value"
            addLabel="Add"
            removeLabel={(index) => `Remove ${index}`}
            keySuggestions={suggestions}
        />
    );
}

const row = (id: string, key = '') => ({ id, key, value: '' });

describe('KeyValueEditor key suggestions', () => {
    it('suggests names case-insensitively and fills the one picked with the keyboard', async () => {
        const user = userEvent.setup();
        render(<Headers initial={[row('a')]} />);
        const name = screen.getByRole('combobox', { name: 'Name 1' });
        await user.type(name, 'auth');
        expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
            'Authorization',
        ]);
        await user.keyboard('{ArrowDown}{Enter}');
        expect(name).toHaveValue('Authorization');
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('keeps what was typed unless an item is picked', async () => {
        const user = userEvent.setup();
        render(<Headers initial={[row('a')]} />);
        const name = screen.getByRole('combobox', { name: 'Name 1' });
        await user.type(name, 'Acc');
        expect(screen.getByRole('listbox')).toBeInTheDocument();
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
        expect(name).toHaveValue('Acc');
        await user.keyboard('{Enter}');
        expect(name).toHaveValue('Acc');
    });

    it('leaves out names used in other rows', async () => {
        const user = userEvent.setup();
        render(<Headers initial={[row('a', 'accept'), row('b')]} />);
        await user.type(screen.getByRole('combobox', { name: 'Name 2' }), 'a');
        expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
            'X-Tenant',
            'Authorization',
        ]);
    });

    it('lists suggestions in the order given', async () => {
        const user = userEvent.setup();
        render(<Headers initial={[row('a')]} />);
        await user.type(screen.getByRole('combobox', { name: 'Name 1' }), 't');
        expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
            'X-Tenant',
            'Accept',
            'Authorization',
            'Content-Type',
        ]);
    });
});

const paths: ValueSuggestion[] = [
    { value: 'data.id', detail: 'string' },
    { value: 'data.count', detail: 'integer' },
    { value: 'items.0.id', detail: 'string' },
];

function Rules({ initial }: { initial: KeyValueRow[] }) {
    const [rows, setRows] = useState(initial);
    return (
        <KeyValueEditor
            rows={rows}
            onChange={setRows}
            keyLabel="Variable"
            valueLabel="Path"
            addLabel="Add"
            removeLabel={(index) => `Remove ${index}`}
            valueSuggestions={paths}
        />
    );
}

describe('KeyValueEditor value suggestions', () => {
    it('shows each path with its type and fills the one picked', async () => {
        const user = userEvent.setup();
        render(<Rules initial={[row('a')]} />);
        const path = screen.getByRole('combobox', { name: 'Path 1' });
        await user.type(path, 'id');
        expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
            'data.idstring',
            'items.0.idstring',
        ]);
        await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
        expect(path).toHaveValue('items.0.id');
    });

    it('keeps a free-text path', async () => {
        const user = userEvent.setup();
        render(<Rules initial={[row('a')]} />);
        const path = screen.getByRole('combobox', { name: 'Path 1' });
        await user.type(path, 'meta.total');
        expect(screen.queryByRole('option')).not.toBeInTheDocument();
        expect(path).toHaveValue('meta.total');
    });
});
