import { useDroppable } from '@dnd-kit/core';
import type { Task, TaskStatus, User } from '@kanban/shared';
import type { StatusColumnMeta } from '@/constants/task-display';
import { cn, formatTaskCount } from '@/lib/utils';
import { TaskCard } from './TaskCard';

interface BoardColumnProps {
  column: StatusColumnMeta;
  tasks: Task[];
  users: User[];
  pendingMoves: Record<string, true>;
  pendingAssignments: Record<string, true>;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onMove: (task: Task, status: TaskStatus) => void;
  onAssign: (task: Task, assigneeId: string | null) => void;
}

export function BoardColumn({
  column,
  tasks,
  users,
  pendingMoves,
  pendingAssignments,
  onEdit,
  onDelete,
  onMove,
  onAssign,
}: BoardColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.status,
    data: { status: column.status, label: column.label },
  });

  return (
    <section
      ref={setNodeRef}
      aria-label={`Colonne ${column.label}`}
      className={cn(
        'flex flex-col rounded-2xl border bg-slate-100/70 transition',
        isOver ? 'border-indigo-400 bg-indigo-50/70 ring-2 ring-indigo-200' : 'border-slate-200',
      )}
    >
      <header className="flex items-center gap-2 px-3.5 py-3">
        <span className={cn('h-2.5 w-2.5 rounded-full', column.dotClassName)} />
        <h2 className="text-sm font-semibold text-slate-700">{column.label}</h2>
        <span
          aria-label={`${formatTaskCount(tasks.length)} dans la colonne ${column.label}`}
          className={cn(
            'ml-auto inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-semibold',
            column.countClassName,
          )}
        >
          {tasks.length}
        </span>
      </header>

      <div className="flex flex-1 flex-col gap-2.5 px-2.5 pb-2.5">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            users={users}
            isMoving={Boolean(pendingMoves[task.id])}
            isAssigning={Boolean(pendingAssignments[task.id])}
            onEdit={onEdit}
            onDelete={onDelete}
            onMove={onMove}
            onAssign={onAssign}
          />
        ))}

        {tasks.length === 0 ? (
          <p className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300/80 px-3 py-8 text-center text-xs text-slate-400">
            Aucune tâche
          </p>
        ) : null}
      </div>
    </section>
  );
}
