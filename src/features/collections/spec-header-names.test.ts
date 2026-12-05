import { describe, expect, it } from 'vitest';

import { shopSpec, testServerSpec } from '@/mocks/api-specs';

import { specHeaderNames } from './spec-header-names';

describe('specHeaderNames', () => {
    it('collects header parameters from every endpoint', () => {
        const names = specHeaderNames([testServerSpec, undefined, shopSpec]);
        expect(names.length).toBeGreaterThan(0);
        expect(new Set(names)).toEqual(new Set(['Authorization']));
    });

    it('returns nothing for specs not loaded yet', () => {
        expect(specHeaderNames([undefined])).toEqual([]);
    });
});
