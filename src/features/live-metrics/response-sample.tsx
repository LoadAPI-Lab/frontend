import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { ResponseSample } from '@/api/live';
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
    const { t } = useTranslation();
    const [expanded, setExpanded] = useState(false);

    if (sample.binary) {
        return <Note>{t('liveMetrics.statusCodes.sample.binary')}</Note>;
    }
    if (!sample.body) {
        return <Note>{t('liveMetrics.statusCodes.sample.emptyBody')}</Note>;
    }

    const text = prettyBody(sample.body);
    const long = text.length > PREVIEW_CHARS;
    const shown = long && !expanded ? `${text.slice(0, PREVIEW_CHARS)}…` : text;

    return (
        <div className="flex flex-col gap-1.5">
            <pre
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                tabIndex={0}
                aria-label={t('liveMetrics.statusCodes.sample.body')}
                className="bg-surface-code border-track text-syntax-string max-h-64 overflow-auto rounded-md border px-3 py-2 font-mono text-sm break-all whitespace-pre-wrap outline-none focus-visible:ring-1"
            >
                {shown}
            </pre>
            <div className="flex items-center gap-3">
                {long ? (
                    <button
                        type="button"
                        className="text-accent focus-visible:ring-accent/40 rounded-xs text-sm font-medium outline-none hover:underline focus-visible:ring-2"
                        onClick={() => setExpanded(!expanded)}
                    >
                        {expanded
                            ? t('liveMetrics.statusCodes.sample.showLess')
                            : t('liveMetrics.statusCodes.sample.showMore')}
                    </button>
                ) : null}
                {sample.truncated ? (
                    <Note>{t('liveMetrics.statusCodes.sample.truncated')}</Note>
                ) : null}
            </div>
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
