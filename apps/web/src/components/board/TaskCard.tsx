import { useDraggable } from '@dnd-kit/core';
import { TASK_STATUSES, type Task, type TaskStatus, type User } from '@kanban/shared';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  GripVerticalIcon,
  PencilIcon,
  TrashIcon,
} from '@/components/ui/icons';
import { PRIORITY_META, STATUS_LABELS } from '@/constants/task-display';
import { cn } from '@/lib/utils';

interface TaskCardProps {
  task: Task;
  users: User[];
  isMoving: boolean;
  isAssigning: boolean;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onMove: (task: Task, status: TaskStatus) => void;
  onAssign: (task: Task, assigneeId: string | null) => void;
}

export function TaskCard({
  task,
  users,
  isMoving,
  isAssigning,
  onEdit,
  onDelete,
  onMove,
  onAssign,
}: TaskCardProps) {
  const priority = PRIORITY_META[task.priority];
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
    data: { task },
    disabled: isMoving,
  });
  const statusIndex = TASK_STATUSES.indexOf(task.status);
  const previousStatus = statusIndex > 0 ? TASK_STATUSES[statusIndex - 1] : null;
  const nextStatus =
    statusIndex >= 0 && statusIndex < TASK_STATUSES.length - 1
      ? TASK_STATUSES[statusIndex + 1]
      : null;
  const assigneeIsKnown = task.assignee
    ? users.some((user) => user.id === task.assignee?.id)
    : false;

  return (
    <article
      ref={setNodeRef}
      aria-busy={isMoving}
      className={cn(
        'group rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-slate-300 hover:shadow-md',
        isMoving && 'opacity-80',
        isDragging && 'border-dashed opacity-40 shadow-none',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          <button
            type="button"
            {...listeners}
            {...attributes}
            aria-label={`Déplacer la tâche « ${task.title} »`}
            title="Glisser pour changer de colonne"
            className="-ml-1 inline-flex h-6 w-6 flex-none touch-none items-center justify-center rounded-md text-slate-300 transition hover:bg-slate-100 hover:text-slate-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
            disabled={isMoving}
          >
            <GripVerticalIcon className="h-4 w-4" />
          </button>

          <Badge className={priority.className} dotClassName={priority.dotClassName}>
            {priority.label}
          </Badge>
        </div>

        <div className="-mr-1 -mt-1 flex items-center gap-0.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onEdit(task)}
            aria-label={`Modifier « ${task.title} »`}
          >
            <PencilIcon className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-rose-50 hover:text-rose-600"
            onClick={() => onDelete(task)}
            aria-label={`Supprimer « ${task.title} »`}
          >
            <TrashIcon className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <h3 className="mt-2 text-sm font-semibold leading-snug text-slate-900">{task.title}</h3>

      {task.description ? (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {task.description}
        </p>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Avatar name={task.assignee?.name ?? null} />
          <select
            value={task.assigneeId ?? ''}
            onChange={(event) => onAssign(task, event.target.value || null)}
            disabled={isAssigning}
            aria-label={`Assigner la tâche « ${task.title} »`}
            className="max-w-[130px] cursor-pointer truncate rounded-md border-0 bg-transparent py-0 pl-0 pr-1 text-xs font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 disabled:cursor-wait disabled:opacity-60"
          >
            <option value="">Non assignée</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
            {task.assignee && !assigneeIsKnown ? (
              <option value={task.assignee.id}>{task.assignee.name}</option>
            ) : null}
          </select>
          {isAssigning ? <Spinner className="h-3.5 w-3.5 text-indigo-500" /> : null}
        </div>

        <div className="flex flex-none items-center gap-0.5">
          <span className="flex w-4 justify-center">
            {isMoving ? <Spinner className="h-3.5 w-3.5 text-indigo-500" /> : null}
          </span>

          {previousStatus ? (
            <button
              type="button"
              onClick={() => onMove(task, previousStatus)}
              disabled={isMoving}
              aria-label={`Déplacer « ${task.title} » vers ${STATUS_LABELS[previousStatus]}`}
              title={`Déplacer vers ${STATUS_LABELS[previousStatus]}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
          ) : null}

          {nextStatus ? (
            <button
              type="button"
              onClick={() => onMove(task, nextStatus)}
              disabled={isMoving}
              aria-label={`Déplacer « ${task.title} » vers ${STATUS_LABELS[nextStatus]}`}
              title={`Déplacer vers ${STATUS_LABELS[nextStatus]}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
