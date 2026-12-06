import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { headerSuggestions } from '@/lib/http-headers';
import { type KeyValueRow, newRow } from '@/lib/request-draft';

import { KeyValueEditor } from './key-value-editor';

function Controlled({
    initial,
    showLabels,
    suggest,
}: {
    initial: KeyValueRow[];
    showLabels?: boolean;
    suggest?: boolean;
}) {
    const [rows, setRows] = useState(initial);
    return (
        <div className="w-[480px]">
            <KeyValueEditor
                rows={rows}
                onChange={setRows}
                keyLabel="Header name"
                valueLabel="Header value"
                addLabel="Add header"
                removeLabel={(index) => `Remove header ${index}`}
                keyPlaceholder="Name"
                valuePlaceholder="Value"
                showLabels={showLabels}
                keySuggestions={suggest ? headerSuggestions(['X-Tenant']) : undefined}
            />
        </div>
    );
}

const meta = {
    title: 'shared/KeyValueEditor',
    render: (args) => (
        <Controlled
            initial={args.initial}
            showLabels={args.showLabels}
            suggest={args.suggest}
        />
    ),
    args: { initial: [] as KeyValueRow[], showLabels: false, suggest: false },
} satisfies Meta<{ initial: KeyValueRow[]; showLabels: boolean; suggest: boolean }>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const WithRows: Story = {
    args: {
        initial: [
            newRow('Content-Type', 'application/json'),
            newRow('X-Request-Source', 'loadapi'),
            newRow('Accept-Language', 'en'),
        ],
    },
};

export const AddAndRemove: Story = {
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await userEvent.click(canvas.getByRole('button', { name: 'Add header' }));
        await userEvent.type(canvas.getByRole('textbox', { name: 'Header name 1' }), 'X-Trace');
        await userEvent.type(canvas.getByRole('textbox', { name: 'Header value 1' }), 'on');
        await expect(canvas.getByRole('textbox', { name: 'Header name 1' })).toHaveValue('X-Trace');
        await userEvent.click(canvas.getByRole('button', { name: 'Remove header 1' }));
        await expect(canvas.queryByRole('textbox', { name: 'Header name 1' })).toBeNull();
    },
};

export const WithLabels: Story = {
    args: {
        showLabels: true,
        initial: [newRow('Content-Type', 'application/json'), newRow('Accept', '*/*')],
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        await expect(canvas.getByText('Header name')).toBeVisible();
        await expect(canvas.getByRole('textbox', { name: 'Header name 1' })).toHaveValue(
            'Content-Type',
        );
    },
};

export const KeySuggestions: Story = {
    args: { suggest: true, initial: [newRow('Accept', '*/*'), newRow()] },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        const name = canvas.getByRole('combobox', { name: 'Header name 2' });
        await userEvent.type(name, 'x-t');
        await userEvent.click(await body.findByRole('option', { name: 'X-Tenant' }));
        await expect(name).toHaveValue('X-Tenant');
        await waitFor(() => expect(body.queryByRole('listbox')).not.toBeInTheDocument());
    },
};
