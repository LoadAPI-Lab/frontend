import { describe, expect, it } from 'vitest';

import {
    p95Trend,
    chartsReplayable,
    dayGroup,
    elapsedSeconds,
    percentChange,
    runHost,
    runPath,
    shortRunId,
    trendWidth,
} from './history-format';

const now = new Date(2026, 10, 9, 10, 0);

describe('dayGroup', () => {
    it('groups by calendar day relative to now', () => {
        expect(dayGroup(new Date(2026, 10, 9, 0, 5).toISOString(), now)).toBe('today');
        expect(dayGroup(new Date(2026, 10, 8, 23, 59).toISOString(), now)).toBe('yesterday');
        expect(dayGroup(new Date(2026, 10, 4, 12).toISOString(), now)).toBe('thisWeek');
        expect(dayGroup(new Date(2026, 9, 20).toISOString(), now)).toBe('earlier');
    });
});

describe('run labels', () => {
    it('shows the path and host of the tested URL', () => {
        expect(runPath('http://testserver:8080/status/429?delay=10ms')).toBe(
            '/status/429?delay=10ms',
        );
        expect(runPath('http://testserver:8080/tasks/{id}')).toBe('/tasks/{id}');
        expect(runHost('https://api.shop.example.com/v2/orders')).toBe('api.shop.example.com');
        expect(runPath('not a url')).toBe('not a url');
    });

    it('shortens the run id', () => {
        expect(shortRunId('7f3a91c2-1111-4222-8333-444455556666')).toBe('7f3a91');
    });

    it('computes a percent change, or nothing from zero', () => {
        expect(percentChange(110, 100)).toBeCloseTo(10);
        expect(percentChange(5, 0)).toBeNull();
    });
});

describe('trendWidth', () => {
    it('sizes each p95 against the slowest run', () => {
        expect(trendWidth(146, 146)).toBe(100);
        expect(trendWidth(73, 146)).toBe(50);
        expect(trendWidth(1, 1000)).toBe(4);
        expect(trendWidth(0, 0)).toBe(0);
    });
});

describe('chartsReplayable', () => {
    const at = new Date(2026, 10, 9, 10, 0).getTime();

    it('is open while a run is live and for an hour after it ends', () => {
        expect(chartsReplayable({ status: 'RUNNING' }, at)).toBe(true);
        expect(
            chartsReplayable(
                { status: 'COMPLETED', finishedAt: new Date(at - 30 * 60_000).toISOString() },
                at,
            ),
        ).toBe(true);
        expect(
            chartsReplayable(
                { status: 'COMPLETED', finishedAt: new Date(at - 61 * 60_000).toISOString() },
                at,
            ),
        ).toBe(false);
        expect(chartsReplayable({ status: 'STOPPED' }, at)).toBe(false);
    });
});

describe('elapsedSeconds', () => {
    const start = '2026-11-09T10:00:00.000Z';
    const startMs = new Date(start).getTime();

    it('counts whole seconds since the run started', () => {
        expect(elapsedSeconds(start, startMs + 12_900)).toBe(12);
    });

    it('is zero before the run has started or with clock skew', () => {
        expect(elapsedSeconds(undefined, startMs)).toBe(0);
        expect(elapsedSeconds(start, startMs - 5000)).toBe(0);
    });
});

describe('p95Trend', () => {
    it('lists p95 oldest first with the change against the previous run', () => {
        expect(p95Trend([{ p95Ms: 3 }, { p95Ms: 6 }, { p95Ms: 9 }, { p95Ms: 15 }])).toEqual({
            values: [15, 9, 6, 3],
            from: 15,
            to: 3,
            delta: -3,
        });
    });

    it('skips runs without a p95', () => {
        expect(p95Trend([{ p95Ms: 4 }, {}, { p95Ms: 2 }])).toEqual({
            values: [2, 4],
            from: 2,
            to: 4,
            delta: null,
        });
    });

    it('needs two runs with a p95', () => {
        expect(p95Trend([{ p95Ms: 4 }, {}])).toBeNull();
        expect(p95Trend([])).toBeNull();
    });
});
