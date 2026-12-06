import { useQueries, useQuery } from '@tanstack/react-query';

import { findEndpoint } from '@/lib/path-template';

import { type ApiSpec, apiSpecQuery, apiSpecsQuery } from './api';

export interface ResponseField {
    path: string;
    type: string;
}

const SUCCESS_STATUS = /^2(?:\d\d|xx)$/i;

export function specResponseFields(
    specs: readonly (ApiSpec | undefined)[],
    method: string,
    url: string,
): ResponseField[] {
    const endpoints = specs.flatMap((spec) => spec?.endpoints ?? []);
    const endpoint = findEndpoint(endpoints, method, url);
    const fields = new Map<string, ResponseField>();
    for (const response of endpoint?.responses ?? []) {
        if (!SUCCESS_STATUS.test(response.status)) {
            continue;
        }
        for (const field of response.fields ?? []) {
            if (!fields.has(field.path)) {
                fields.set(field.path, { path: field.path, type: field.type });
            }
        }
    }
    return [...fields.values()];
}

export function useSpecResponseFields(method: string, url: string): ResponseField[] {
    const ids = useQuery(apiSpecsQuery).data?.map((spec) => spec.id) ?? [];
    return useQueries({
        queries: ids.map((id) => ({ ...apiSpecQuery(id), enabled: false })),
        combine: (results) =>
            specResponseFields(
                results.map((result) => result.data),
                method,
                url,
            ),
    });
}
