import type { Meta, StoryObj } from '@storybook/react-vite';

import { Badge } from '@/components/ui/badge';

import { StatusLabel } from './status-label';

const meta = {
    title: 'shared/StatusLabel',
    component: StatusLabel,
    args: { children: 'Completed', tone: 'accent' },
    argTypes: {
        tone: { control: 'select', options: ['neutral', 'info', 'accent', 'danger'] },
    },
} satisfies Meta<typeof StatusLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Completed: Story = {};
export const Running: Story = { args: { tone: 'info', pulse: true, children: 'Running' } };
export const Failed: Story = { args: { tone: 'danger', children: 'Failed' } };
export const Stopped: Story = { args: { tone: 'neutral', children: 'Stopped' } };

export const NextToModeTag: Story = {
    render: () => (
        <div className="flex flex-col gap-3">
            {(
                [
                    ['Single', 'info', 'Running'],
                    ['Single', 'accent', 'Completed'],
                    ['Scenario', 'danger', 'Failed'],
                    ['Single', 'neutral', 'Stopped'],
                ] as const
            ).map(([mode, tone, status]) => (
                <div
                    key={`${mode}-${status}`}
                    className="flex items-center gap-2"
                >
                    <Badge variant="neutral">{mode}</Badge>
                    <StatusLabel
                        tone={tone}
                        pulse={status === 'Running'}
                        className="text-sm"
                    >
                        {status}
                    </StatusLabel>
                </div>
            ))}
        </div>
    ),
};
