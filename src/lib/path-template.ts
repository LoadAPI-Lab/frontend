const SCHEME_AND_HOST = /^[a-z][a-z\d+.-]*:\/\/[^/?#]*/i;
const PARAMETER = /\{[^/{}]+\}/g;

export interface TemplatedEndpoint {
    method: string;
    path: string;
}

const segmentsOf = (path: string) => path.split('/').filter((segment) => segment !== '');

export function urlSegments(url: string): string[] {
    const [path = ''] = url.trim().replace(SCHEME_AND_HOST, '').split(/[?#]/);
    return segmentsOf(path);
}

const escapeRegExp = (text: string) => text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

function segmentMatches(template: string, segment: string): boolean {
    if (!template.includes('{')) {
        return template === segment;
    }
    const pattern = template
        .split(PARAMETER)
        .map((literal) => escapeRegExp(literal))
        .join('.+');
    return new RegExp(`^${pattern}$`).test(segment);
}

export function matchPathTemplate(template: string, url: string): number | null {
    const templateSegments = segmentsOf(template);
    const segments = urlSegments(url);
    if (templateSegments.length === 0 || templateSegments.length > segments.length) {
        return null;
    }
    const tail = segments.slice(segments.length - templateSegments.length);
    if (!templateSegments.every((part, index) => segmentMatches(part, tail[index] ?? ''))) {
        return null;
    }
    const literals = templateSegments.filter((part) => !part.includes('{')).length;
    if (literals === 0 && templateSegments.length !== segments.length) {
        return null;
    }
    return literals;
}

export function findEndpoint<T extends TemplatedEndpoint>(
    endpoints: readonly T[],
    method: string,
    url: string,
): T | undefined {
    let best: T | undefined;
    let bestScore = -1;
    for (const endpoint of endpoints) {
        if (endpoint.method.toUpperCase() !== method.toUpperCase()) {
            continue;
        }
        const score = matchPathTemplate(endpoint.path, url);
        if (score !== null && score > bestScore) {
            best = endpoint;
            bestScore = score;
        }
    }
    return best;
}
