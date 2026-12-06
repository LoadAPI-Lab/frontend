import { describe, expect, it } from 'vitest';

import { COMMON_HEADERS, headerSuggestions, withoutUsed } from './http-headers';

describe('headerSuggestions', () => {
    it('lists project headers before the common ones', () => {
        const names = headerSuggestions(['X-Tenant', 'X-Trace']);
        expect(names.slice(0, 2)).toEqual(['X-Tenant', 'X-Trace']);
        expect(names).toHaveLength(COMMON_HEADERS.length + 2);
    });

    it('drops duplicates whatever their case, keeping the first spelling', () => {
        expect(
            headerSuggestions(['x-api-key', 'X-Tenant', 'x-tenant'], ['X-API-Key', 'Accept']),
        ).toEqual(['x-api-key', 'X-Tenant', 'Accept']);
    });

    it('ignores blank names', () => {
        expect(headerSuggestions(['', '  '], ['Accept'])).toEqual(['Accept']);
    });

    it('has no duplicates in the common list', () => {
        expect(new Set(COMMON_HEADERS.map((name) => name.toLowerCase())).size).toBe(
            COMMON_HEADERS.length,
        );
    });
});

describe('withoutUsed', () => {
    it('removes names already used, case-insensitively', () => {
        expect(withoutUsed(['Accept', 'Authorization', 'Cookie'], ['authorization ', ''])).toEqual([
            'Accept',
            'Cookie',
        ]);
    });
});
