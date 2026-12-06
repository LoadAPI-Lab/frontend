import type { ResponseSample, Snapshot } from '@/api/live';

export const SAMPLE_RESPONSES: Record<string, ResponseSample> = {
    '200': {
        headers: { 'content-type': 'application/json', 'x-request-id': 'req-7f3a' },
        body: '{"id":"task_81","title":"Write docs","status":"open"}',
    },
    '404': {
        headers: { 'content-type': 'application/json' },
        body: '{"error":"NOT_FOUND","message":"Task not found"}',
    },
    '503': {
        headers: { 'content-type': 'text/html', 'retry-after': '30' },
        body: `<html><body><h1>Service Unavailable</h1>${'<p>Upstream is busy, try again later.</p>'.repeat(30)}</body></html>`,
        truncated: true,
    },
};

export const TIMEOUT_MESSAGE =
    'context deadline exceeded (Client.Timeout exceeded while awaiting headers)';

export function sampleSnapshot(second: number, overrides: Partial<Snapshot> = {}): Snapshot {
    const wave = Math.sin(second / 3);
    const p50 = Math.round(40 + wave * 3 + second * 0.05);
    return {
        testId: 'sample-run',
        timestamp: new Date(Date.UTC(2026, 10, 6, 12, 0, second)).toISOString(),
        elapsedSeconds: second,
        targetRps: 300,
        actualRps: 297.4,
        targets: [
            {
                method: 'POST',
                url: 'https://staging.tasks.dev/api/tasks',
                successCount: 294,
                errorCount: 1,
                lateCount: 0,
                responseTime: {
                    p50Ms: p50,
                    p95Ms: Math.round(p50 * 2.8),
                    p99Ms: Math.round(p50 * 4.3),
                },
                serviceTime: {
                    p50Ms: Math.round(p50 * 0.85),
                    p95Ms: Math.round(p50 * 2.2),
                    p99Ms: Math.round(p50 * 3.2),
                },
                statusCodes: { '200': 288, '404': 6, '503': 1 },
                ...(second === 1 ? { samples: SAMPLE_RESPONSES } : {}),
            },
        ],
        ...overrides,
    };
}

export function troubledSnapshot(second: number): Snapshot {
    const base = sampleSnapshot(second);
    const [route] = base.targets;
    if (!route || second % 4 !== 0) {
        return base;
    }
    return {
        ...base,
        targets: [
            {
                ...route,
                errorCount: route.errorCount + 3,
                lateCount: 12,
                errors: { timeout: 2, connection_reset: 1 },
                errorSamples: { timeout: TIMEOUT_MESSAGE },
            },
        ],
    };
}

export const sampleSnapshots = (count: number, troubled = false) =>
    Array.from({ length: count }, (_, index) =>
        troubled ? troubledSnapshot(index + 1) : sampleSnapshot(index + 1),
    );
