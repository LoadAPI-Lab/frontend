import { useQueries, useQuery } from '@tanstack/react-query';

import { type ApiSpec, apiSpecQuery, apiSpecsQuery } from './api';

export function specHeaderNames(specs: readonly (ApiSpec | undefined)[]): string[] {
    const names: string[] = [];
    for (const spec of specs) {
        for (const endpoint of spec?.endpoints ?? []) {
            for (const parameter of endpoint.parameters) {
                if (parameter.in === 'header') {
                    names.push(parameter.name);
                }
            }
        }
    }
    return names;
}

export function useSpecHeaderNames(): string[] {
    const ids = useQuery(apiSpecsQuery).data?.map((spec) => spec.id) ?? [];
    return useQueries({
        queries: ids.map((id) => ({ ...apiSpecQuery(id), enabled: false })),
        combine: (results) => specHeaderNames(results.map((result) => result.data)),
    });
}
