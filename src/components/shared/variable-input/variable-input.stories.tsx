import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Field } from '@/components/ui/field';
import { generatorNames } from '@/lib/placeholders';

import { VariableInput } from './variable-input';

function StepUrl({ initial = '', readOnly = false }: { initial?: string; readOnly?: boolean }) {
    const [value, setValue] = useState(initial);
    return (
        <Field.Root className="w-96">
            <Field.Label>Step URL</Field.Label>
            <VariableInput
                value={value}
                onValueChange={setValue}
                variables={['token', 'taskId', ...generatorNames]}
                placeholder="https://api.example.com/tasks/{{taskId}}"
                spellCheck={false}
                readOnly={readOnly}
                className="font-mono"
            />
        </Field.Root>
    );
}

const meta = {
    title: 'shared/VariableInput',
    component: StepUrl,
} satisfies Meta<typeof StepUrl>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const PickVariable: Story = {
    args: { initial: 'https://api.dev/tasks/{{t' },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const body = within(canvasElement.ownerDocument.body);
        const input = canvas.getByRole('combobox', { name: 'Step URL' });
        await userEvent.type(input, 'a');
        await userEvent.click(await body.findByRole('option', { name: 'taskId' }));
        await expect(input).toHaveValue('https://api.dev/tasks/{{taskId}}');
        await waitFor(() => expect(body.queryByRole('listbox')).not.toBeInTheDocument());
    },
};

export const Filled: Story = { args: { initial: 'https://api.dev/tasks/{{taskId}}?r={{$uuid}}' } };

export const ReadOnly: Story = {
    args: { initial: 'https://api.dev/tasks/{{taskId}}', readOnly: true },
};
