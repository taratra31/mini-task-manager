import type { Task } from '@kanban/shared';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { PRIORITY_META } from '@/constants/task-display';

interface TaskDragPreviewProps {
  task: Task;
}

/** Lightweight card rendered under the pointer while dragging. */
export function TaskDragPreview({ task }: TaskDragPreviewProps) {
  const priority = PRIORITY_META[task.priority];

  return (
    <div
      aria-hidden="true"
      className="w-72 rotate-2 cursor-grabbing rounded-xl border border-indigo-200 bg-white p-3.5 shadow-xl ring-2 ring-indigo-200"
    >
      <Badge className={priority.className} dotClassName={priority.dotClassName}>
        {priority.label}
      </Badge>

      <p className="mt-2 text-sm font-semibold leading-snug text-slate-900">{task.title}</p>

      {task.description ? (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {task.description}
        </p>
      ) : null}

      <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-2.5">
        <Avatar name={task.assignee?.name ?? null} />
        <span className="truncate text-xs font-medium text-slate-600">
          {task.assignee?.name ?? 'Non assignée'}
        </span>
      </div>
    </div>
  );
}
