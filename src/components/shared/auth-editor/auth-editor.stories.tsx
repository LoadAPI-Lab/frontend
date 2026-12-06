import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

import { generatorNames } from '@/lib/placeholders';
import type { AuthConfig } from '@/lib/request-draft';

import { AuthEditor } from './auth-editor';

function Editor({
    initial,
    withVariables = false,
    narrow = false,
    readOnly = false,
}: {
    initial: AuthConfig;
    withVariables?: boolean;
    narrow?: boolean;
    readOnly?: boolean;
}) {
    const [auth, setAuth] = useState(initial);
    return (
        <div className={narrow ? 'w-80' : 'w-160'}>
            <AuthEditor
                auth={auth}
                onChange={setAuth}
                readOnly={readOnly}
                variables={withVariables ? ['token', ...generatorNames] : undefined}
            />
        </div>
    );
}

const meta = {
    title: 'shared/AuthEditor',
    component: Editor,
    args: { initial: { kind: 'none' } },
} satisfies Meta<typeof Editor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const None: Story = {};

export const Bearer: Story = {
    args: { initial: { kind: 'bearer', token: 'eyJhbGciOiJIUzI1NiJ9' } },
};

export const Basic: Story = {
    args: { initial: { kind: 'basic', username: 'demo', password: 'secret' } },
};

export const ApiKeyInQuery: Story = {
    args: { initial: { kind: 'apiKey', name: 'api_key', value: 'k-123', location: 'query' } },
};

export const ReadOnly: Story = {
    args: { initial: { kind: 'bearer', token: 'eyJhbGciOiJIUzI1NiJ9' }, readOnly: true },
};

export const ScenarioVariables: Story = {
    args: {
        initial: { kind: 'basic', username: '', password: '' },
        withVariables: true,
        narrow: true,
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement);
        const password = canvas.getByLabelText('Password');
        await userEvent.click(password);
        await userEvent.paste('{{to');
        await userEvent.click(await within(document.body).findByRole('option', { name: 'token' }));
        await userEvent.click(canvas.getByRole('button', { name: 'Show' }));
        await expect(password).toHaveValue('{{token}}');
        await expect(password).toHaveAttribute('type', 'text');
    },
};
