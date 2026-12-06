import { type QueryClient, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouterState, useSearch } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useEffectEvent, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useActiveRun } from '@/api/live';
import { Sidebar } from '@/components/layout/sidebar';
import { useSidebarCollapsed } from '@/components/layout/use-sidebar-collapsed';
import { IconButton } from '@/components/ui/icon-button';
import { PlusIcon, UploadIcon } from '@/components/ui/icons';
import { toast } from '@/components/ui/toast';
import { Tooltip } from '@/components/ui/tooltip';
import { isScratchPlace, lastRunFor, SCRATCH_PLACE } from '@/lib/run-memory';
import { useScratchRequest } from '@/lib/scratch-request';
import { rememberedServer } from '@/lib/server-memory';
import { pickStep, seedFromEndpoint, STEP_SEED_MIME, type StepSeed } from '@/lib/step-seed';

import {
    apiSpecQuery,
    apiSpecsQuery,
    type ApiSpecSummary,
    type Endpoint,
    isUsableServer,
} from './api';
import { CollectionsRail } from './collections-rail';
import { CollectionsSearch } from './collections-search';
import { CollectionsTree } from './collections-tree';
import { DeleteSpecDialog } from './delete-spec-dialog';
import { openImportDialog, useImportDialogOpen } from './import-dialog-store';
import type { SpecChanges } from './import-spec';
import { RenameSpecDialog } from './rename-spec-dialog';
import { ScratchRow } from './scratch-row';
import type { SpecAction } from './spec-actions';
import { specNodeId } from './spec-tree';
import { useExpanded } from './use-expanded';

const ImportDialog = lazy(async () => ({
    default: (await import('./import-dialog')).ImportDialog,
}));

interface PendingAction {
    action: SpecAction;
    spec: ApiSpecSummary;
}

function changesText(
    t: ReturnType<typeof useTranslation>['t'],
    { added, changed, removed }: SpecChanges,
) {
    if (added.length + changed.length + removed.length === 0) {
        return t('collections.reimported.noChanges');
    }
    return t('collections.reimported.changes', {
        added: added.length,
        changed: changed.length,
        removed: removed.length,
    });
}

const isEditable = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    (target.isContentEditable ||
        target.closest('input, textarea, select, [role="textbox"]') !== null);

function endpointSeed(queryClient: QueryClient, specId: string, endpoint: Endpoint): StepSeed {
    const spec = queryClient.getQueryData(apiSpecQuery(specId).queryKey);
    const firstServer = spec?.servers.find(isUsableServer)?.url ?? '';
    return seedFromEndpoint(endpoint, rememberedServer(specId) ?? firstServer);
}

export function CollectionsSidebar() {
    const { t } = useTranslation();
    const [savedCollapsed, setSavedCollapsed] = useSidebarCollapsed();
    const pathname = useRouterState({ select: (state) => state.location.pathname });
    const onHistory = pathname.startsWith('/history');
    const onScenarios = pathname.startsWith('/scenarios');
    const queryClient = useQueryClient();
    const [visit, setVisit] = useState({ onHistory, open: false });
    if (visit.onHistory !== onHistory) {
        setVisit({ onHistory, open: false });
    }
    const collapsed = onHistory ? !visit.open : savedCollapsed;
    const setCollapsed = (next: boolean) => {
        if (onHistory) {
            setVisit({ onHistory, open: !next });
        } else {
            setSavedCollapsed(next);
        }
    };
    const navigate = useNavigate();
    const [expanded, setExpanded] = useExpanded();
    const [importing, setImporting] = useImportDialogOpen();
    const [importUsed, setImportUsed] = useState(importing);
    if (importing && !importUsed) {
        setImportUsed(true);
    }
    const [specAction, setSpecAction] = useState<PendingAction | null>(null);
    const [specActionOpen, setSpecActionOpen] = useState(false);
    const search = useSearch({ strict: false });
    const selected =
        search.spec && search.endpoint
            ? { specId: search.spec, endpointKey: search.endpoint }
            : null;
    const scratch = useScratchRequest();
    const scratchSelected = pathname.startsWith('/tests') && search.scratch === 1 && !search.spec;
    const scratchRunning = isScratchPlace(useActiveRun().active?.place);
    const hasSpecs = (useQuery(apiSpecsQuery).data?.length ?? 0) > 0;
    const [query, setQuery] = useState('');
    const searchRef = useRef<HTMLInputElement>(null);
    const focusPending = useRef(false);
    const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
        if (
            event.key !== '/' ||
            event.metaKey ||
            event.ctrlKey ||
            event.altKey ||
            event.defaultPrevented ||
            isEditable(event.target) ||
            onHistory ||
            !hasSpecs
        ) {
            return;
        }
        event.preventDefault();
        if (collapsed) {
            focusPending.current = true;
            setCollapsed(false);
        } else {
            searchRef.current?.focus();
        }
    });

    useEffect(() => {
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, []);

    useEffect(() => {
        if (!collapsed && focusPending.current) {
            focusPending.current = false;
            searchRef.current?.focus();
        }
    }, [collapsed]);

    return (
        <>
            <Sidebar
                title={t('collections.title')}
                collapsed={collapsed}
                onCollapsedChange={setCollapsed}
                rail={
                    <CollectionsRail
                        activeSpecId={selected?.specId ?? null}
                        onOpen={(specId) => {
                            setExpanded(specNodeId(specId), true);
                            setCollapsed(false);
                        }}
                    />
                }
                actions={
                    <>
                        <Tooltip.Root>
                            <Tooltip.Trigger
                                render={
                                    <IconButton
                                        aria-label={t('collections.newRequest')}
                                        onClick={() =>
                                            void navigate({ to: '/tests', search: { scratch: 1 } })
                                        }
                                    >
                                        <PlusIcon />
                                    </IconButton>
                                }
                            />
                            <Tooltip.Content>{t('collections.newRequest')}</Tooltip.Content>
                        </Tooltip.Root>
                        <Tooltip.Root>
                            <Tooltip.Trigger
                                render={
                                    <IconButton
                                        aria-label={t('collections.importShort')}
                                        onClick={openImportDialog}
                                    >
                                        <UploadIcon />
                                    </IconButton>
                                }
                            />
                            <Tooltip.Content>{t('collections.importShort')}</Tooltip.Content>
                        </Tooltip.Root>
                    </>
                }
            >
                {hasSpecs ? (
                    <CollectionsSearch
                        ref={searchRef}
                        value={query}
                        onChange={setQuery}
                        className="mb-2"
                    />
                ) : null}
                {scratch ? (
                    <div className="border-divider mb-2 border-b pb-2">
                        <ScratchRow
                            method={scratch.method}
                            url={scratch.url}
                            selected={scratchSelected}
                            running={scratchRunning}
                            onOpen={() => {
                                void navigate({
                                    to: '/tests',
                                    search: { scratch: 1, run: lastRunFor(SCRATCH_PLACE) },
                                });
                            }}
                        />
                    </div>
                ) : null}
                {onScenarios ? (
                    <p className="border-accent/30 bg-accent/5 text-fg-secondary text-label mb-2 rounded-md border border-dashed px-2.5 py-2">
                        {t('collections.addStepHint')}
                    </p>
                ) : null}
                <CollectionsTree
                    selected={onScenarios ? null : selected}
                    expanded={expanded}
                    onExpandedChange={setExpanded}
                    onEndpointDragStart={
                        onScenarios
                            ? (specId, endpoint, event) => {
                                  event.dataTransfer.effectAllowed = 'copy';
                                  event.dataTransfer.setData(
                                      STEP_SEED_MIME,
                                      JSON.stringify(endpointSeed(queryClient, specId, endpoint)),
                                  );
                              }
                            : undefined
                    }
                    onSelect={({ specId, endpointKey }) => {
                        if (onScenarios) {
                            const endpoint = queryClient
                                .getQueryData(apiSpecQuery(specId).queryKey)
                                ?.endpoints.find((candidate) => candidate.key === endpointKey);
                            if (endpoint) {
                                pickStep(endpointSeed(queryClient, specId, endpoint));
                            }
                            return;
                        }
                        void navigate({
                            to: '/tests',
                            search: {
                                spec: specId,
                                endpoint: endpointKey,
                                run: lastRunFor({ spec: specId, endpoint: endpointKey }),
                            },
                        });
                    }}
                    query={query}
                    onImport={openImportDialog}
                    onSpecAction={(action, spec) => {
                        setSpecAction({ action, spec });
                        setSpecActionOpen(true);
                    }}
                />
            </Sidebar>
            <Suspense fallback={null}>
                {importUsed ? (
                    <ImportDialog
                        open={importing}
                        onOpenChange={setImporting}
                        onImported={({ spec }) => setExpanded(specNodeId(spec.id), true)}
                    />
                ) : null}
                {specAction?.action === 'rename' ? (
                    <RenameSpecDialog
                        key={specAction.spec.id}
                        spec={specAction.spec}
                        open={specActionOpen}
                        onOpenChange={setSpecActionOpen}
                        onRenamed={(spec) =>
                            toast.success({ title: t('collections.renamed', { name: spec.name }) })
                        }
                    />
                ) : null}
                {specAction?.action === 'reimport' ? (
                    <ImportDialog
                        key={specAction.spec.id}
                        replacing={specAction.spec}
                        open={specActionOpen}
                        onOpenChange={setSpecActionOpen}
                        onImported={({ spec, changes }) => {
                            setExpanded(specNodeId(spec.id), true);
                            toast.success({
                                title: t('collections.reimported.title', { name: spec.name }),
                                description: changes ? changesText(t, changes) : undefined,
                            });
                        }}
                    />
                ) : null}
            </Suspense>
            <DeleteSpecDialog
                spec={specAction?.action === 'delete' ? specAction.spec : null}
                open={specActionOpen && specAction?.action === 'delete'}
                onOpenChange={setSpecActionOpen}
                onDeleted={(spec) => {
                    setExpanded(specNodeId(spec.id), false);
                    toast.success({ title: t('collections.deleted', { name: spec.name }) });
                    if (selected?.specId === spec.id) {
                        void navigate({ to: '/tests', search: {} });
                    }
                }}
            />
        </>
    );
}
