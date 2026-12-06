import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { KeyValueRow } from '@/lib/request-draft';

import { KeyValueEditor } from './key-value-editor';

function Headers() {
    const [rows, setRows] = useState<KeyValueRow[]>([{ id: 'a', key: 'Authorization', value: '' }]);
    return (
        <KeyValueEditor
            rows={rows}
            onChange={setRows}
            keyLabel="Name"
            valueLabel="Value"
            addLabel="Add"
            removeLabel={(index) => `Remove ${index}`}
            valueVariables={['token', 'taskId', '$uuid']}
        />
    );
}

const optionNames = () => screen.queryAllByRole('option').map((option) => option.textContent);

describe('KeyValueEditor', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('closes {{ in values that take variables', async () => {
        const user = userEvent.setup();
        render(<Headers />);
        const value = screen.getByRole('combobox', { name: 'Value 1' });
        await user.type(value, 'Bearer {{{{token');
        expect(value).toHaveValue('Bearer {{token}}');
        expect(value).toHaveProperty('selectionStart', 'Bearer {{token'.length);
        await user.keyboard('}} ');
        expect(value).toHaveValue('Bearer {{token}} ');
    });

    it('suggests variables after {{ and fills the one picked', async () => {
        const user = userEvent.setup();
        render(<Headers />);
        const value = screen.getByRole('combobox', { name: 'Value 1' });
        await user.type(value, 'Bearer {{{{');
        expect(optionNames()).toEqual(['token', 'taskId', '$uuid']);
        await user.keyboard('t');
        expect(optionNames()).toEqual(['token', 'taskId']);
        const frames: FrameRequestCallback[] = [];
        vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
            frames.push(callback);
            return frames.length;
        });
        await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
        expect(value).toHaveValue('Bearer {{taskId}}');
        expect(optionNames()).toEqual([]);
        await user.keyboard('/');
        for (const frame of frames.splice(0)) {
            frame(performance.now());
        }
        await user.keyboard('x');
        expect(value).toHaveValue('Bearer {{taskId}}/x');
    });

    it('closes on Escape and keeps what was typed', async () => {
        const user = userEvent.setup();
        render(<Headers />);
        const value = screen.getByRole('combobox', { name: 'Value 1' });
        await user.type(value, '{{{{to');
        expect(optionNames()).toEqual(['token']);
        await user.keyboard('{Escape}');
        expect(optionNames()).toEqual([]);
        expect(value).toHaveValue('{{to}}');
        await user.keyboard('k');
        expect(optionNames()).toEqual([]);
    });

    it('leaves pasted text and other fields as typed', async () => {
        const user = userEvent.setup();
        render(<Headers />);
        const value = screen.getByRole('combobox', { name: 'Value 1' });
        await user.click(value);
        await user.paste('{{token');
        expect(value).toHaveValue('{{token');
        const name = screen.getByRole('textbox', { name: 'Name 1' });
        await user.clear(name);
        await user.type(name, '{{{{');
        expect(name).toHaveValue('{{');
    });
});
