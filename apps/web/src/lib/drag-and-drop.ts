import { TASK_STATUSES, type TaskStatus } from '@kanban/shared';

/**
 * Resolves the column a task was dropped on. Returns `null` when the drop
 * target is not a column or when the task is already in that column.
 */
export function getDropStatus(
  overId: string | number | undefined | null,
  currentStatus: TaskStatus,
): TaskStatus | null {
  if (typeof overId !== 'string') {
    return null;
  }

  const status = TASK_STATUSES.find((candidate) => candidate === overId);

  if (!status || status === currentStatus) {
    return null;
  }

  return status;
}
