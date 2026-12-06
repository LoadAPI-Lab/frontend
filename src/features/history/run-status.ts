import type { RunStatus } from '@/api/live';
import type { StatusTone } from '@/components/shared/status-label';

export const STATUS_TONE: Record<RunStatus, StatusTone> = {
    PENDING: 'neutral',
    RUNNING: 'info',
    COMPLETED: 'accent',
    STOPPED: 'neutral',
    FAILED: 'danger',
};
