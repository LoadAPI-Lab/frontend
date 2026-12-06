import { describe, expect, it } from 'vitest';

import type { SendRequestResponseDto } from '@/api/generated/model';
import { newRow } from '@/lib/request-draft';

import { checkScenario } from './scenario-checks';
import { NO_AUTH, type StepDraft, stepFromSeed } from './scenario-draft';
import { sendBlockFor, stepRequest, type StepSend, valuesBeforeEach } from './use-step-sends';

const login: StepDraft = {
    ...stepFromSeed({ method: 'POST', url: 'http://api.dev/auth/login', body: '{}' }),
    extract: [newRow('token', 'accessToken')],
};
const create: StepDraft = {
    ...stepFromSeed({
        method: 'POST',
        url: 'http://api.dev/tasks',
        headers: { Authorization: 'Bearer {{token}}' },
        body: '{"title":"{{token}}-{{$uuid}}"}',
    }),
    extract: [newRow('taskId', 'data.id')],
};
const read = stepFromSeed({ method: 'GET', url: 'http://api.dev/tasks/{{taskId}}', body: 'x' });
const steps = [login, create, read];

const responded = (body: string): StepSend => {
    const outcome: SendRequestResponseDto = {
        kind: 'response',
        status: 200,
        headers: [],
        body,
        sizeBytes: body.length,
        durationMs: 10,
    };
    return { sending: false, outcome, problem: null };
};

describe('stepRequest', () => {
    it('fills variables and leaves generators for core', () => {
        expect(stepRequest(create, { token: 'abc' })).toEqual({
            method: 'POST',
            url: 'http://api.dev/tasks',
            headers: { Authorization: 'Bearer abc' },
            body: '{"title":"abc-{{$uuid}}"}',
        });
    });

    it('drops the body for GET', () => {
        expect(stepRequest(read, { taskId: '7' })).toEqual({
            method: 'GET',
            url: 'http://api.dev/tasks/7',
        });
    });
});

describe('stepRequest with scenario auth', () => {
    const bearer = { kind: 'bearer', token: '{{token}}' } as const;

    it('adds the auth header once its variable has a value', () => {
        expect(stepRequest(read, { taskId: '7', token: 'abc' }, bearer).headers).toEqual({
            Authorization: 'Bearer abc',
        });
    });

    it('sends without auth while its variable has no value', () => {
        expect(stepRequest(login, {}, bearer)).not.toHaveProperty('headers');
    });

    it("keeps the step's own header, whatever its case", () => {
        const own = stepFromSeed({
            method: 'GET',
            url: 'http://api.dev/me',
            headers: { authorization: 'Bearer own' },
        });
        expect(stepRequest(own, { token: 'abc' }, bearer).headers).toEqual({
            authorization: 'Bearer own',
        });
    });

    it('encodes basic credentials', () => {
        const basic = { kind: 'basic', username: 'demo', password: 'secret' } as const;
        expect(stepRequest(login, {}, basic).headers).toEqual({
            Authorization: 'Basic ZGVtbzpzZWNyZXQ=',
        });
    });

    it('adds an API key to the query unless the URL has it', () => {
        const apiKey = { kind: 'apiKey', name: 'api_key', value: 'k', location: 'query' } as const;
        expect(stepRequest(login, {}, apiKey).url).toBe('http://api.dev/auth/login?api_key=k');
        const own = stepFromSeed({ method: 'GET', url: 'http://api.dev/me?api_key=own' });
        expect(stepRequest(own, {}, apiKey).url).toBe('http://api.dev/me?api_key=own');
    });
});

describe('valuesBeforeEach', () => {
    it('collects values from responses of earlier steps', () => {
        const values = valuesBeforeEach(steps, {
            [login.id]: responded('{"accessToken":"abc"}'),
            [create.id]: responded('{"data":{"id":"task-1"}}'),
        });
        expect(values).toEqual([{}, { token: 'abc' }, { token: 'abc', taskId: 'task-1' }]);
    });
});

describe('sendBlockFor', () => {
    const issues = checkScenario({ name: 'x', steps, auth: NO_AUTH }).steps;

    it('lets a step without variables send', () => {
        expect(sendBlockFor(steps, 0, issues[0] ?? [], {})).toBeNull();
    });

    it('points at the earlier step to send first', () => {
        expect(sendBlockFor(steps, 2, issues[2] ?? [], { token: 'abc' })).toEqual({
            kind: 'needsValues',
            names: ['taskId'],
            fromStep: 2,
        });
        expect(sendBlockFor(steps, 2, issues[2] ?? [], { taskId: '1' })).toBeNull();
    });

    it('blocks a step with problems', () => {
        const broken = [stepFromSeed({ method: 'GET', url: '' })];
        const brokenIssues = checkScenario({ name: 'x', steps: broken, auth: NO_AUTH }).steps;
        expect(sendBlockFor(broken, 0, brokenIssues[0] ?? [], {})).toEqual({ kind: 'issues' });
    });

    it('waits for the step that extracts an auth variable', () => {
        const bearer = { kind: 'bearer', token: '{{token}}' } as const;
        const me = stepFromSeed({ method: 'GET', url: 'http://api.dev/me' });
        const flow = [login, me];
        const flowIssues = checkScenario({ name: 'x', steps: flow, auth: bearer }).steps;
        expect(sendBlockFor(flow, 0, flowIssues[0] ?? [], {}, bearer)).toBeNull();
        expect(sendBlockFor(flow, 1, flowIssues[1] ?? [], {}, bearer)).toEqual({
            kind: 'needsValues',
            names: ['token'],
            fromStep: 1,
        });
        expect(sendBlockFor(flow, 1, flowIssues[1] ?? [], { token: 'abc' }, bearer)).toBeNull();
    });

    it('blocks every step while auth has problems', () => {
        expect(
            sendBlockFor(steps, 0, issues[0] ?? [], {}, NO_AUTH, [{ kind: 'authToken' }]),
        ).toEqual({ kind: 'issues' });
    });
});
