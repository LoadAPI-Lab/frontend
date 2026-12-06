import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Field } from '@/components/ui/field';

import { Autocomplete } from './autocomplete';

const fruits = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry', 'Grape', 'Mango'];

function FruitAutocomplete({ disabled = false }: { disabled?: boolean }) {
    const [value, setValue] = useState('');
    return (
        <Field.Root className="w-72">
            <Field.Label>Fruit</Field.Label>
            <Autocomplete.Root
                items={fruits}
                value={value}
                onValueChange={setValue}
            >
                <Autocomplete.Input
                    placeholder="Start typing"
                    disabled={disabled}
                />
                <Autocomplete.Popup>
                    {(fruit: string) => (
                        <Autocomplete.Item
                            key={fruit}
                            value={fruit}
                        >
                            {fruit}
                        </Autocomplete.Item>
                    )}
                </Autocomplete.Popup>
            </Autocomplete.Root>
        </Field.Root>
    );
}

const meta = {
    title: 'ui/Autocomplete',
    component: FruitAutocomplete,
} satisfies Meta<typeof FruitAutocomplete>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        const input = canvas.getByRole('combobox', { name: 'Fruit' });
        await userEvent.type(input, 'ap');
        await expect(await body.findAllByRole('option')).toHaveLength(3);
        await userEvent.keyboard('{ArrowDown}{Enter}');
        await expect(input).toHaveValue('Apple');
        await waitFor(() => expect(body.queryByRole('listbox')).not.toBeInTheDocument());
    },
};

export const NoMatches: Story = {
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const input = canvas.getByRole('combobox', { name: 'Fruit' });
        await userEvent.type(input, 'kiwi');
        await expect(input).toHaveValue('kiwi');
        await expect(
            within(canvasElement.ownerDocument.body).queryAllByRole('option'),
        ).toHaveLength(0);
    },
};

export const Disabled: Story = { args: { disabled: true } };
