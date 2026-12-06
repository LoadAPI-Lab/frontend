import { describe, expect, it } from 'vitest';

import { newRow } from '@/lib/request-draft';

import { checkScenario } from './scenario-checks';
import { NO_AUTH, type ScenarioDraft, type StepDraft, stepFromSeed } from './scenario-draft';

const step = (
    method: StepDraft['method'],
    url: string,
    { body = '', extract = [] as [string, string][], headers = [] as [string, string][] } = {},
): StepDraft => ({
    ...stepFromSeed({ method, url, body }),
    headers: headers.map(([key, value]) => newRow(key, value)),
    extract: extract.map(([name, path]) => newRow(name, path)),
});

const draft = (...steps: StepDraft[]): ScenarioDraft => ({ name: 'Flow', steps, auth: NO_AUTH });

const withAuth = (auth: ScenarioDraft['auth'], ...steps: StepDraft[]) => ({
    ...draft(...steps),
    auth,
});

describe('checkScenario', () => {
    it('accepts variables extracted by an earlier step', () => {
        const checks = checkScenario(
            draft(
                step('POST', 'http://api.test/tasks', {
                    body: '{"title":"{{$uuid}}"}',
                    extract: [['taskId', 'data.id']],
                }),
                step('GET', 'http://api.test/tasks/{{taskId}}'),
            ),
        );
        expect(checks.steps).toEqual([[], []]);
        expect(checks.canRun).toBe(true);
        expect(checks.variables).toEqual([
            { name: 'taskId', step: 1, path: 'data.id', usedBy: [2], usedByAuth: false },
        ]);
    });

    it('flags a variable used before any step extracts it, per step', () => {
        const checks = checkScenario(
            draft(
                step('GET', 'http://api.test/tasks/{{taskId}}', {
                    headers: [['Authorization', 'Bearer {{token}}']],
                }),
                step('POST', 'http://api.test/tasks', { extract: [['taskId', 'data.id']] }),
            ),
        );
        expect(checks.steps[0]).toEqual([
            { kind: 'undefinedVariable', name: 'taskId', laterStep: 2 },
            { kind: 'undefinedVariable', name: 'token' },
        ]);
        expect(checks.steps[1]).toEqual([]);
        expect(checks.undefinedVariables).toEqual(['taskId', 'token']);
        expect(checks.canRun).toBe(false);
    });

    it('does not let a step use the variable it extracts itself', () => {
        const checks = checkScenario(
            draft(step('GET', 'http://api.test/me/{{id}}', { extract: [['id', 'id']] })),
        );
        expect(checks.steps[0]).toEqual([{ kind: 'undefinedVariable', name: 'id' }]);
    });

    it('ignores the body of a GET step', () => {
        const checks = checkScenario(
            draft(step('GET', 'http://api.test/tasks', { body: '{"broken": {{nope}}' })),
        );
        expect(checks.steps[0]).toEqual([]);
    });

    it('reports URL, path parameter, body, placeholder and extract problems', () => {
        const checks = checkScenario(
            draft(
                step('GET', '/tasks'),
                step('GET', 'http://api.test/tasks/{id}'),
                step('POST', 'http://api.test/tasks', {
                    body: '{"a": {{$nope}}}',
                    extract: [
                        ['bad-name', 'id'],
                        ['ok', ' '],
                    ],
                }),
            ),
        );
        expect(checks.steps[0]).toEqual([{ kind: 'noUrl' }]);
        expect(checks.steps[1]).toEqual([{ kind: 'pathParam', param: '{id}' }]);
        expect(checks.steps[2]).toEqual([
            { kind: 'unknownGenerator', name: 'nope' },
            { kind: 'invalidBody' },
            { kind: 'extractName', name: 'bad-name' },
            { kind: 'extractPath', name: 'ok' },
        ]);
    });

    it('needs steps to run and a name to save', () => {
        expect(checkScenario({ name: 'Empty', steps: [], auth: NO_AUTH })).toMatchObject({
            scenario: [{ kind: 'noSteps' }],
            canRun: false,
            canSave: false,
        });
        const unnamed = checkScenario({
            name: ' ',
            steps: [step('GET', 'http://api.test/')],
            auth: NO_AUTH,
        });
        expect(unnamed).toMatchObject({ canRun: true, canSave: false });
        expect(unnamed.scenario).toEqual([{ kind: 'noName' }]);
    });

    describe('auth', () => {
        const login = step('POST', 'http://api.test/login', {
            extract: [['token', 'accessToken']],
        });
        const me = step('GET', 'http://api.test/me');

        it('counts a variable used only by auth as used, wherever it is extracted', () => {
            const checks = checkScenario(
                withAuth({ kind: 'bearer', token: '{{token}}' }, me, login),
            );
            expect(checks.auth).toEqual([]);
            expect(checks.canSave).toBe(true);
            expect(checks.variables).toEqual([
                { name: 'token', step: 2, path: 'accessToken', usedBy: [], usedByAuth: true },
            ]);
        });

        it('blocks run and save on a variable no step extracts', () => {
            const checks = checkScenario(withAuth({ kind: 'bearer', token: '{{session}}' }, login));
            expect(checks.auth).toEqual([{ kind: 'authVariable', name: 'session' }]);
            expect(checks.scenario).toEqual([{ kind: 'authVariable', name: 'session' }]);
            expect(checks.undefinedVariables).toEqual(['session']);
            expect(checks).toMatchObject({ canRun: false, canSave: false });
        });

        it.each([
            { name: 'an empty token', auth: { kind: 'bearer', token: ' ' }, issue: 'authToken' },
            {
                name: 'an API key name with a space',
                auth: { kind: 'apiKey', name: 'X Key', value: 'k', location: 'header' },
                issue: 'authKeyName',
            },
        ] as const)('flags $name', ({ auth, issue }) => {
            expect(checkScenario(withAuth(auth, me)).auth).toEqual([{ kind: issue }]);
        });

        it('flags an unknown generator in auth', () => {
            expect(
                checkScenario(
                    withAuth(
                        { kind: 'apiKey', name: 'X-Key', value: '{{$nope}}', location: 'query' },
                        me,
                    ),
                ).auth,
            ).toEqual([{ kind: 'authGenerator', name: 'nope' }]);
        });
    });
});
