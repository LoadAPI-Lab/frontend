import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ResponseSample } from '@/api/live';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import { prettyBody } from '@/lib/pretty-body';

export const PREVIEW_CHARS = 600;

export type SampleContent =
    | { kind: 'response'; status: string; sample: ResponseSample }
    | { kind: 'error'; message: string };

export interface ResponseSampleProps {
    id: string;
    content: SampleContent;
}

function Caption({ children }: { children: string }) {
    return (
        <p className="text-fg-muted tracking-label text-2xs font-semibold uppercase">{children}</p>
    );
}

function Note({ children }: { children: string }) {
    return <p className="text-fg-muted text-sm">{children}</p>;
}

function SampleBody({ sample }: { sample: ResponseSample }) {
    const { t, i18n } = useTranslation();
    const [expanded, setExpanded] = useState(false);
    const bodyId = useId();
    const format = (value: number) => formatNumber(value, 0, i18n.language);

    if (sample.binary) {
        return <Note>{t('liveMetrics.statusCodes.sample.binary')}</Note>;
    }
    if (!sample.body) {
        return <Note>{t('liveMetrics.statusCodes.sample.emptyBody')}</Note>;
    }

    const text = prettyBody(sample.body);
    const long = text.length > PREVIEW_CHARS;
    const collapsed = long && !expanded;
    const truncated = sample.truncated ? (
        <span className="text-fg-muted">{t('liveMetrics.statusCodes.sample.truncated')}</span>
    ) : null;

    return (
        <div className="bg-surface-code border-track flex flex-col overflow-hidden rounded-md border">
            <div className="relative">
                <pre
                    id={bodyId}
                    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                    tabIndex={collapsed ? undefined : 0}
                    aria-label={t('liveMetrics.statusCodes.sample.body')}
                    className={cn(
                        'text-syntax-string px-3 py-2 font-mono text-sm break-all whitespace-pre-wrap outline-none focus-visible:ring-1 focus-visible:ring-inset',
                        expanded ? 'max-h-96 overflow-auto' : 'overflow-hidden',
                    )}
                >
                    {collapsed ? `${text.slice(0, PREVIEW_CHARS)}…` : text}
                </pre>
                {collapsed ? (
                    <div
                        aria-hidden
                        className="from-surface-code pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-linear-to-t to-transparent"
                    />
                ) : null}
            </div>
            {long ? (
                <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={bodyId}
                    className="border-track text-fg-secondary hover:bg-surface-2 hover:text-fg focus-visible:ring-accent/40 flex items-center gap-2 border-t px-3 py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-inset"
                    onClick={() => setExpanded(!expanded)}
                >
                    <ChevronDown
                        aria-hidden
                        className={cn(
                            'size-3.5 shrink-0 transition-transform motion-reduce:transition-none',
                            expanded && 'rotate-180',
                        )}
                    />
                    <span className="font-medium">
                        {expanded
                            ? t('liveMetrics.statusCodes.sample.showLess')
                            : t('liveMetrics.statusCodes.sample.showMore', {
                                  count: text.length,
                                  formatted: format(text.length),
                              })}
                    </span>
                    <span className="ml-auto">{truncated}</span>
                </button>
            ) : null}
            {!long && truncated ? (
                <p className="border-track border-t px-3 py-1.5 text-sm">{truncated}</p>
            ) : null}
        </div>
    );
}

export function ResponseSamplePanel({ id, content }: ResponseSampleProps) {
    const { t } = useTranslation();

    if (content.kind === 'error') {
        return (
            <div
                id={id}
                className="flex flex-col gap-1.5 pt-1 pb-2"
            >
                <Caption>{t('liveMetrics.statusCodes.sample.errorCaption')}</Caption>
                <pre className="text-fg font-mono text-sm break-all whitespace-pre-wrap">
                    {content.message}
                </pre>
            </div>
        );
    }

    const headers = Object.entries(content.sample.headers ?? {}).toSorted(([first], [second]) =>
        first.localeCompare(second),
    );

    return (
        <div
            id={id}
            className="flex flex-col gap-2 pt-1 pb-2"
        >
            <Caption>{t('liveMetrics.statusCodes.sample.caption')}</Caption>
            <p className="text-fg font-mono text-sm font-bold">
                {t('liveMetrics.statusCodes.sample.statusLine', { status: content.status })}
            </p>
            {headers.length > 0 ? (
                <dl
                    aria-label={t('liveMetrics.statusCodes.sample.headers')}
                    className="grid grid-cols-[minmax(0,max-content)_minmax(0,1fr)] gap-x-3 gap-y-0.5 font-mono text-sm"
                >
                    {headers.map(([name, value]) => (
                        <div
                            key={name}
                            className="contents"
                        >
                            <dt className="text-fg-secondary break-all">{name}</dt>
                            <dd className="text-fg break-all">{value}</dd>
                        </div>
                    ))}
                </dl>
            ) : null}
            <SampleBody sample={content.sample} />
        </div>
    );
}
