import { describe, expect, it } from 'vitest';

import { prettyBody } from './pretty-body';

describe('prettyBody', () => {
    it('indents JSON and keeps other text as it is', () => {
        expect(prettyBody('{"a":1}')).toBe('{\n  "a": 1\n}');
        expect(prettyBody('plain <b>text</b>')).toBe('plain <b>text</b>');
    });
});
