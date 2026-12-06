import { ChevronRight } from 'lucide-react';
import { Fragment, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { NETWORK_ERRORS, type NetworkError, type ResponseSample } from '@/api/live';
import { Card, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { isKnownStatusCode } from '@/lib/http-status';

import { ResponseSamplePanel, type SampleContent } from './response-sample';
import { TargetUrl } from './target-url';
import { useStatusLabel } from './use-status-label';

const CLASS_SWATCHES: Record<string, string> = {
    '2': 'bg-accent',
    '3': 'bg-fg-muted',
    '4': 'bg-info',
    '5': 'bg-danger',
};

interface Row {
    key: string;
    label: string;
    name: string;
    reason?: string;
    count: number;
    swatch: string;
    mono: boolean;
    sample?: SampleContent;
}

export interface StatusCodesCardProps {
    codes: Record<string, number>;
    networkErrors?: Record<NetworkError, number>;
    samples?: Record<string, ResponseSample>;
    errorSamples?: Partial<Record<NetworkError, string>>;
    target?: { method: string; url: string } | null;
    className?: string;
}

export function StatusCodesCard({
    codes,
    networkErrors,
    samples,
    errorSamples,
    target,
    className,
}: StatusCodesCardProps) {
    const { t, i18n } = useTranslation();
    const idPrefix = useId();
    const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
    const statusLabel = useStatusLabel();
    const format = (value: number, digits = 0) => formatNumber(value, digits, i18n.language);

    const rows: Row[] = [
        ...Object.entries(codes)
            .filter(([, count]) => count > 0)
            .toSorted(([first], [second]) => first.localeCompare(second))
            .map(([code, count]) => {
                const sample = samples?.[code];
                return {
                    key: code,
                    label: code,
                    name: statusLabel(code),
                    reason: isKnownStatusCode(code) ? t(`httpStatus.reasons.${code}`) : undefined,
                    count,
                    swatch: CLASS_SWATCHES[code.charAt(0)] ?? 'bg-fg-muted',
                    mono: true,
                    sample: sample
                        ? { kind: 'response' as const, status: statusLabel(code), sample }
                        : undefined,
                };
            }),
        ...NETWORK_ERRORS.filter((kind) => (networkErrors?.[kind] ?? 0) > 0).map((kind) => {
            const message = errorSamples?.[kind];
            return {
                key: kind,
                label: t(`liveMetrics.statusCodes.network.${kind}`),
                name: t(`liveMetrics.statusCodes.network.${kind}`),
                count: networkErrors?.[kind] ?? 0,
                swatch: 'bg-warning',
                mono: false,
                sample: message === undefined ? undefined : { kind: 'error' as const, message },
            };
        }),
    ];
    const toggle = (key: string) => {
        setOpen((current) => {
            const next = new Set(current);
            if (!next.delete(key)) {
                next.add(key);
            }
            return next;
        });
    };
    const total = rows.reduce((sum, row) => sum + row.count, 0);

    return (
        <Card className={cn('flex flex-col gap-2 px-4 py-3', className)}>
            <CardTitle className="text-md font-bold">
                {t('liveMetrics.statusCodes.title')}
            </CardTitle>
            {target && target.url !== '' ? (
                <TargetUrl
                    method={target.method}
                    url={target.url}
                />
            ) : null}
            {rows.length === 0 ? (
                <p className="text-fg-muted text-sm">{t('liveMetrics.statusCodes.empty')}</p>
            ) : (
                <table className="text-label w-full tabular-nums">
                    <thead className="sr-only">
                        <tr>
                            <th scope="col">{t('liveMetrics.statusCodes.columns.response')}</th>
                            <th scope="col">{t('liveMetrics.statusCodes.columns.count')}</th>
                            <th scope="col">{t('liveMetrics.statusCodes.columns.share')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => {
                            const expanded = row.sample !== undefined && open.has(row.key);
                            const panelId = `${idPrefix}-${row.key}`;
                            const label = (
                                <>
                                    <span
                                        aria-hidden
                                        className={cn('size-2 shrink-0 rounded-[2px]', row.swatch)}
                                    />
                                    <span
                                        className={cn('text-fg', row.mono && 'font-mono font-bold')}
                                    >
                                        {row.label}
                                    </span>
                                    {row.reason ? ' ' : null}
                                    {row.reason ? (
                                        <span className="text-fg-muted truncate">{row.reason}</span>
                                    ) : null}
                                </>
                            );
                            return (
                                <Fragment key={row.key}>
                                    <tr className="border-border border-t first:border-t-0">
                                        <th
                                            scope="row"
                                            aria-label={row.sample ? undefined : row.name}
                                            className="py-1 text-left font-normal"
                                        >
                                            {row.sample ? (
                                                <button
                                                    type="button"
                                                    aria-expanded={expanded}
                                                    aria-controls={panelId}
                                                    className="focus-visible:ring-accent/40 hover:bg-surface-2 -mx-1 flex w-full min-w-0 items-center gap-2 rounded-xs px-1 text-left outline-none focus-visible:ring-2"
                                                    onClick={() => toggle(row.key)}
                                                >
                                                    {label}
                                                    <ChevronRight
                                                        aria-hidden
                                                        className={cn(
                                                            'text-fg-muted ml-auto size-3 shrink-0 transition-transform motion-reduce:transition-none',
                                                            expanded && 'rotate-90',
                                                        )}
                                                    />
                                                </button>
                                            ) : (
                                                <span className="flex items-center gap-2">
                                                    {label}
                                                </span>
                                            )}
                                        </th>
                                        <td className="text-fg-muted py-1 text-right font-mono">
                                            {format(row.count)}
                                        </td>
                                        <td className="text-fg w-16 py-1 text-right font-mono font-bold">
                                            {`${format((row.count / total) * 100, 1)}%`}
                                        </td>
                                    </tr>
                                    {expanded && row.sample ? (
                                        <tr>
                                            <td colSpan={3}>
                                                <ResponseSamplePanel
                                                    id={panelId}
                                                    content={row.sample}
                                                />
                                            </td>
                                        </tr>
                                    ) : null}
                                </Fragment>
                            );
                        })}
                    </tbody>
                </table>
            )}
        </Card>
    );
}
