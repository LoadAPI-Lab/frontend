import {
    failingCause,
    type LiveTest,
    type RunSummary,
    snapshotLatency,
    useLiveTest,
} from '@/api/live';
import {
    FailingWarning,
    LiveCharts,
    LiveStats,
    RunProgress,
    StatusCodesCard,
    type StatusCodesCardProps,
} from '@/features/live-metrics';

interface LiveRunProps {
    runId: string | undefined;
    durationSeconds: number | null;
}

const useRun = ({ runId, durationSeconds }: LiveRunProps): LiveTest =>
    useLiveTest(runId, { durationSeconds: durationSeconds ?? undefined });

export function LiveRunProgress({
    summary,
    ...run
}: LiveRunProps & { summary: RunSummary | null }) {
    const live = useRun(run);
    return (
        <RunProgress
            status={live.status}
            elapsedSeconds={live.latest?.elapsedSeconds ?? summary?.durationSeconds ?? 0}
            durationSeconds={run.durationSeconds}
        />
    );
}

export function LiveRunFailing({
    watching,
    stopping,
    onStop,
    ...run
}: LiveRunProps & { watching: boolean; stopping: boolean; onStop: () => void }) {
    const live = useRun(run);
    return (
        <FailingWarning
            cause={watching ? failingCause(live.snapshots) : null}
            stopping={stopping}
            onStop={onStop}
        />
    );
}

export function LiveRunStats({
    summary,
    targetRps,
    ...run
}: LiveRunProps & { summary: RunSummary | null; targetRps: number | null }) {
    const live = useRun(run);
    return (
        <LiveStats
            rps={summary?.avgRps ?? live.latest?.actualRps ?? null}
            latency={summary ? summary.latency : live.latest ? snapshotLatency(live.latest) : null}
            totals={summary?.totals ?? live.totals}
            targetRps={summary?.targetRps ?? targetRps}
            scope={summary ? 'run' : 'second'}
        />
    );
}

export function LiveRunMetrics({
    summary,
    emptyMessage,
    target,
    ...run
}: LiveRunProps & {
    summary: RunSummary | null;
    emptyMessage: string;
    target: StatusCodesCardProps['target'];
}) {
    const live = useRun(run);
    const totals = summary?.totals ?? live.totals;
    return (
        <>
            <LiveCharts
                snapshots={live.snapshots}
                durationSeconds={run.durationSeconds}
                emptyMessage={emptyMessage}
            />
            <StatusCodesCard
                codes={totals.codes}
                networkErrors={totals.networkErrors}
                samples={totals.samples}
                errorSamples={totals.errorSamples}
                target={target}
            />
        </>
    );
}
