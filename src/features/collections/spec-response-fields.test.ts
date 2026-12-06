import { describe, expect, it } from 'vitest';

import { shopSpec, testServerSpec } from '@/mocks/api-specs';

import { specResponseFields } from './spec-response-fields';

describe('specResponseFields', () => {
    it('lists 2xx response fields of the endpoint matching the method and URL', () => {
        const fields = specResponseFields(
            [shopSpec, undefined, testServerSpec],
            'POST',
            'http://testserver:8080/auth/login',
        );
        expect(fields).toEqual([
            { path: 'accessToken', type: 'string' },
            { path: 'tokenType', type: 'string' },
            { path: 'expiresIn', type: 'integer' },
        ]);
    });

    it('matches a path parameter filled with a variable', () => {
        const fields = specResponseFields([testServerSpec], 'GET', '{{baseUrl}}/tasks/{{taskId}}');
        expect(fields.map((field) => field.path)).toContain('data.owner.email');
    });

    it('returns nothing without a matching endpoint or loaded spec', () => {
        expect(
            specResponseFields([testServerSpec], 'PUT', 'http://testserver:8080/tasks/1'),
        ).toEqual([]);
        expect(specResponseFields([undefined], 'GET', 'http://testserver:8080/tasks/1')).toEqual(
            [],
        );
    });
});
