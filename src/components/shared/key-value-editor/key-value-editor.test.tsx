import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import type { KeyValueRow } from '@/lib/request-draft';

import { KeyValueEditor } from './key-value-editor';

function Headers({ valueTakesVariables }: { valueTakesVariables: boolean }) {
    const [rows, setRows] = useState<KeyValueRow[]>([{ id: 'a', key: 'Authorization', value: '' }]);
    return (
        <KeyValueEditor
            rows={rows}
            onChange={setRows}
            keyLabel="Name"
            valueLabel="Value"
            addLabel="Add"
            removeLabel={(index) => `Remove ${index}`}
            valueTakesVariables={valueTakesVariables}
        />
    );
}

describe('KeyValueEditor', () => {
    it('closes {{ in values that take variables', async () => {
        const user = userEvent.setup();
        render(<Headers valueTakesVariables />);
        const value = screen.getByRole('textbox', { name: 'Value 1' });
        await user.type(value, 'Bearer {{{{token');
        expect(value).toHaveValue('Bearer {{token}}');
        expect(value).toHaveProperty('selectionStart', 'Bearer {{token'.length);
        await user.keyboard('}} ');
        expect(value).toHaveValue('Bearer {{token}} ');
    });

    it('leaves pasted text and other fields as typed', async () => {
        const user = userEvent.setup();
        render(<Headers valueTakesVariables />);
        const value = screen.getByRole('textbox', { name: 'Value 1' });
        await user.click(value);
        await user.paste('{{token');
        expect(value).toHaveValue('{{token');
        const name = screen.getByRole('textbox', { name: 'Name 1' });
        await user.clear(name);
        await user.type(name, '{{{{');
        expect(name).toHaveValue('{{');
    });
});
