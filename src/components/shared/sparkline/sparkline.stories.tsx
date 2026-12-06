import type { Meta, StoryObj } from '@storybook/react-vite';

import { Sparkline } from './sparkline';

const meta = {
    title: 'shared/Sparkline',
    component: Sparkline,
    args: {
        values: [40, 42, 41, 45, 52, 48, 47, 60, 58, 55, 54, 57],
        className: 'text-accent',
    },
} satisfies Meta<typeof Sparkline>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithGaps: Story = { args: { values: [10, 12, null, 14, 13, null, 15] } };
export const Empty: Story = { args: { values: [] } };
export const Labelled: Story = {
    args: { values: [15, 9, 6, 3], label: 'p95 went from 15 ms to 3 ms over 4 runs' },
};
