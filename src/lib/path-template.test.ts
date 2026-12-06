import { describe, expect, it } from 'vitest';

import { findEndpoint, matchPathTemplate, urlSegments } from './path-template';

describe('urlSegments', () => {
    it('drops the scheme, host, query, fragment and empty segments', () => {
        expect(urlSegments('https://api.test:8080//v1/tasks/?page=2#top')).toEqual(['v1', 'tasks']);
    });

    it('keeps a variable used as the base URL as a segment', () => {
        expect(urlSegments('{{baseUrl}}/tasks/{{taskId}}')).toEqual([
            '{{baseUrl}}',
            'tasks',
            '{{taskId}}',
        ]);
    });
});

describe('matchPathTemplate', () => {
    it.each([
        ['/tasks/{id}', 'https://api.test/tasks/42', 1],
        ['/tasks/{id}', 'https://api.test/tasks/{{taskId}}', 1],
        ['/tasks/{id}/', 'https://api.test/tasks/42/', 1],
        ['/tasks', 'https://api.test/api/v1/tasks?done=true', 1],
        ['/files/{name}.json', 'https://api.test/files/report.json', 1],
        ['/{id}', 'https://api.test/42', 0],
    ])('matches %s against %s', (template, url, score) => {
        expect(matchPathTemplate(template, url)).toBe(score);
    });

    it.each([
        ['/tasks/{id}', 'https://api.test/tasks'],
        ['/tasks/{id}', 'https://api.test/users/42'],
        ['/files/{name}.json', 'https://api.test/files/report.csv'],
        ['/', 'https://api.test/tasks'],
        ['/{id}', 'https://api.test/api/42'],
    ])('does not match %s against %s', (template, url) => {
        expect(matchPathTemplate(template, url)).toBeNull();
    });
});

describe('findEndpoint', () => {
    const endpoints = [
        { method: 'GET', path: '/tasks' },
        { method: 'GET', path: '/tasks/{id}' },
        { method: 'GET', path: '/tasks/mine' },
        { method: 'DELETE', path: '/tasks/{id}' },
    ];

    it('picks the endpoint with the same method', () => {
        expect(findEndpoint(endpoints, 'delete', 'https://api.test/tasks/7')).toBe(endpoints[3]);
    });

    it('prefers a literal segment over a path parameter', () => {
        expect(findEndpoint(endpoints, 'GET', 'https://api.test/tasks/mine')).toBe(endpoints[2]);
        expect(findEndpoint(endpoints, 'GET', 'https://api.test/tasks/7')).toBe(endpoints[1]);
    });

    it('returns undefined without a match', () => {
        expect(findEndpoint(endpoints, 'POST', 'https://api.test/tasks')).toBeUndefined();
        expect(findEndpoint(endpoints, 'GET', '')).toBeUndefined();
    });
});
