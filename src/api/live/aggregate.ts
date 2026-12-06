import {
    type NetworkError,
    networkErrorSchema,
    type ResponseSample,
    type RouteSnapshot,
    type Snapshot,
} from './schemas';

export interface StatusBreakdown {
    '2xx': number;
    '3xx': number;
    '4xx': number;
    '5xx': number;
    network: number;
}

const STATUS_KEYS = [
    '2xx',
    '3xx',
    '4xx',
    '5xx',
    'network',
] as const satisfies readonly (keyof StatusBreakdown)[];

const isStatusKey = (key: string): key is keyof StatusBreakdown =>
    STATUS_KEYS.some((statusKey) => statusKey === key);

const emptyBreakdown = (): StatusBreakdown => ({
    '2xx': 0,
    '3xx': 0,
    '4xx': 0,
    '5xx': 0,
    network: 0,
});

export function groupStatusCodes(
    route: Pick<RouteSnapshot, 'statusCodes' | 'errors'>,
): StatusBreakdown {
    const result = emptyBreakdown();
    for (const [code, count] of Object.entries(route.statusCodes ?? {})) {
        const key = `${code.charAt(0)}xx`;
        if (isStatusKey(key)) {
            result[key] += count;
        }
    }
    for (const count of Object.values(route.errors ?? {})) {
        result.network += count ?? 0;
    }
    return result;
}

export interface RunningTotals {
    requests: number;
    errors: number;
    errorRate: number;
    late: number;
    statuses: StatusBreakdown;
    codes: Record<string, number>;
    networkErrors: Record<NetworkError, number>;
    samples: Record<string, ResponseSample>;
    errorSamples: Partial<Record<NetworkError, string>>;
}

export const NETWORK_ERRORS = networkErrorSchema.options;

const emptyNetworkErrors = (): Record<NetworkError, number> => ({
    timeout: 0,
    connection_refused: 0,
    connection_reset: 0,
    dns: 0,
    blocked: 0,
    other: 0,
});

export type RouteCounts = Pick<
    RouteSnapshot,
    | 'successCount'
    | 'errorCount'
    | 'lateCount'
    | 'statusCodes'
    | 'errors'
    | 'samples'
    | 'errorSamples'
>;

export function runningTotals(snapshots: readonly Snapshot[]): RunningTotals {
    return routeTotals(snapshots.flatMap((snapshot) => snapshot.targets));
}

export function routeTotals(routes: readonly RouteCounts[]): RunningTotals {
    const statuses = emptyBreakdown();
    const networkErrors = emptyNetworkErrors();
    const codes: Record<string, number> = {};
    const samples: Record<string, ResponseSample> = {};
    const errorSamples: Partial<Record<NetworkError, string>> = {};
    let requests = 0;
    let errors = 0;
    let late = 0;

    for (const route of routes) {
        requests += route.successCount + route.errorCount;
        errors += route.errorCount;
        late += route.lateCount;
        for (const [code, count] of Object.entries(route.statusCodes ?? {})) {
            codes[code] = (codes[code] ?? 0) + count;
        }
        for (const [code, sample] of Object.entries(route.samples ?? {})) {
            samples[code] ??= sample;
        }
        for (const kind of NETWORK_ERRORS) {
            networkErrors[kind] += route.errors?.[kind] ?? 0;
            const message = route.errorSamples?.[kind];
            if (message !== undefined) {
                errorSamples[kind] ??= message;
            }
        }
        const grouped = groupStatusCodes(route);
        for (const key of STATUS_KEYS) {
            statuses[key] += grouped[key];
        }
    }

    return {
        requests,
        errors,
        errorRate: requests === 0 ? 0 : errors / requests,
        late,
        statuses,
        codes,
        networkErrors,
        samples,
        errorSamples,
    };
}

export const noSuccesses = (totals: Pick<RunningTotals, 'requests' | 'errors'>) =>
    totals.requests > 0 && totals.errors >= totals.requests;
