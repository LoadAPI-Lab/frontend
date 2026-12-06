export const COMMON_HEADERS = [
    'Accept',
    'Accept-Encoding',
    'Accept-Language',
    'Authorization',
    'Cache-Control',
    'Connection',
    'Content-Encoding',
    'Content-Language',
    'Content-Length',
    'Content-Type',
    'Cookie',
    'DNT',
    'ETag',
    'Forwarded',
    'From',
    'Host',
    'If-Match',
    'If-Modified-Since',
    'If-None-Match',
    'If-Range',
    'If-Unmodified-Since',
    'Idempotency-Key',
    'Origin',
    'Pragma',
    'Prefer',
    'Range',
    'Referer',
    'TE',
    'User-Agent',
    'Via',
    'X-API-Key',
    'X-Correlation-ID',
    'X-CSRF-Token',
    'X-Forwarded-For',
    'X-Forwarded-Host',
    'X-Forwarded-Proto',
    'X-Request-ID',
    'X-Requested-With',
] as const;

export function headerSuggestions(
    project: Iterable<string>,
    common: readonly string[] = COMMON_HEADERS,
): string[] {
    const seen = new Set<string>();
    const names: string[] = [];
    for (const raw of [...project, ...common]) {
        const name = raw.trim();
        const key = name.toLowerCase();
        if (name && !seen.has(key)) {
            seen.add(key);
            names.push(name);
        }
    }
    return names;
}

export function withoutUsed(names: readonly string[], used: Iterable<string>): string[] {
    const taken = new Set([...used].map((name) => name.trim().toLowerCase()));
    return names.filter((name) => !taken.has(name.toLowerCase()));
}
