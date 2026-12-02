import type { TaskPriority, TaskStatus } from '@kanban/shared';

export interface StatusColumnMeta {
  status: TaskStatus;
  label: string;
  dotClassName: string;
  countClassName: string;
}

export const STATUS_COLUMNS: readonly StatusColumnMeta[] = [
  {
    status: 'TODO',
    label: 'À faire',
    dotClassName: 'bg-amber-400',
    countClassName: 'bg-amber-100 text-amber-700',
  },
  {
    status: 'IN_PROGRESS',
    label: 'En cours',
    dotClassName: 'bg-sky-500',
    countClassName: 'bg-sky-100 text-sky-700',
  },
  {
    status: 'DONE',
    label: 'Terminé',
    dotClassName: 'bg-emerald-500',
    countClassName: 'bg-emerald-100 text-emerald-700',
  },
];

export const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'À faire',
  IN_PROGRESS: 'En cours',
  DONE: 'Terminé',
};

export interface PriorityMeta {
  label: string;
  className: string;
  dotClassName: string;
}

export const PRIORITY_META: Record<TaskPriority, PriorityMeta> = {
  LOW: {
    label: 'Basse',
    className: 'bg-slate-100 text-slate-600 ring-slate-200',
    dotClassName: 'bg-slate-400',
  },
  MEDIUM: {
    label: 'Moyenne',
    className: 'bg-amber-50 text-amber-700 ring-amber-200',
    dotClassName: 'bg-amber-500',
  },
  HIGH: {
    label: 'Haute',
    className: 'bg-rose-50 text-rose-700 ring-rose-200',
    dotClassName: 'bg-rose-500',
  },
};
