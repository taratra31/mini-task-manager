'use client';

import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import type { Task, TaskStatus } from '@kanban/shared';
import { useEffect, useMemo, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { BoardColumn } from '@/components/board/BoardColumn';
import { BoardSkeleton } from '@/components/board/BoardSkeleton';
import { DeleteTaskDialog } from '@/components/board/DeleteTaskDialog';
import { FiltersBar } from '@/components/board/FiltersBar';
import { TaskDragPreview } from '@/components/board/TaskDragPreview';
import { TaskFormModal } from '@/components/board/TaskFormModal';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorAlert } from '@/components/ui/ErrorAlert';
import { ClipboardListIcon, KanbanIcon, PlusIcon } from '@/components/ui/icons';
import { STATUS_COLUMNS } from '@/constants/task-display';
import { useBoardData } from '@/hooks/use-board-data';
import { getDropStatus } from '@/lib/drag-and-drop';
import { formatTaskCount } from '@/lib/utils';
import type { TaskFormValues } from '@/lib/task-form';
import { selectFilteredTasks, useTaskStore } from '@/stores/task-store';

const DND_ANNOUNCEMENTS: Announcements = {
  onDragStart({ active }) {
    const task = active.data.current?.task as Task | undefined;
    return task ? `Tâche « ${task.title} » saisie.` : 'Tâche saisie.';
  },
  onDragOver({ active, over }) {
    const task = active.data.current?.task as Task | undefined;
    const column = over?.data.current?.label as string | undefined;

    if (!column) {
      return task ? `Tâche « ${task.title} » hors d’une colonne.` : 'Déplacement en cours.';
    }

    return `Tâche « ${task?.title ?? ''} » au-dessus de la colonne ${column}.`;
  },
  onDragEnd({ active, over }) {
    const task = active.data.current?.task as Task | undefined;
    const column = over?.data.current?.label as string | undefined;

    if (!column) {
      return 'Déplacement annulé.';
    }

    return `Tâche « ${task?.title ?? ''} » déposée dans ${column}.`;
  },
  onDragCancel({ active }) {
    const task = active.data.current?.task as Task | undefined;
    return task ? `Déplacement de « ${task.title} » annulé.` : 'Déplacement annulé.';
  },
};

const DND_INSTRUCTIONS = {
  draggable:
    'Pour déplacer une tâche, appuyez sur Espace ou Entrée, utilisez les flèches pour rejoindre une colonne, puis validez avec Espace ou Entrée. Appuyez sur Échap pour annuler.',
};

export function Board() {
  useBoardData();
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );

  const {
    tasks,
    users,
    loadState,
    error,
    filters,
    dialog,
    pendingMoves,
    pendingAssignments,
    fetchTasks,
    addTask,
    updateTask,
    moveTask,
    assignTask,
    deleteTask,
    setSearch,
    setAssigneeFilter,
    resetFilters,
    openCreateDialog,
    openEditDialog,
    openDeleteDialog,
    closeDialog,
    clearError,
  } = useTaskStore();

  const filteredTasks = useTaskStore(useShallow(selectFilteredTasks));

  const columns = useMemo(
    () =>
      STATUS_COLUMNS.map((column) => ({
        ...column,
        tasks: filteredTasks.filter((task) => task.status === column.status),
      })),
    [filteredTasks],
  );

  const dialogTask =
    dialog && dialog.type !== 'create'
      ? (tasks.find((task) => task.id === dialog.taskId) ?? null)
      : null;

  useEffect(() => {
    if (dialog && dialog.type !== 'create' && !dialogTask) {
      closeDialog();
    }
  }, [dialog, dialogTask, closeDialog]);

  const isInitialLoading = loadState === 'idle' || (loadState === 'loading' && tasks.length === 0);
  const showErrorBanner =
    Boolean(error) && !dialog && !(loadState === 'error' && tasks.length === 0);

  function handleMove(task: Task, status: TaskStatus) {
    void moveTask(task.id, status);
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveTask((event.active.data.current?.task as Task | undefined) ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const task = event.active.data.current?.task as Task | undefined;
    setActiveTask(null);

    if (!task) {
      return;
    }

    const status = getDropStatus(event.over?.id, task.status);

    if (status) {
      void moveTask(task.id, status);
    }
  }

  function handleDragCancel() {
    setActiveTask(null);
  }

  function handleAssign(task: Task, assigneeId: string | null) {
    void assignTask(task.id, assigneeId);
  }

  async function handleSubmit(values: TaskFormValues) {
    if (dialog?.type === 'create') {
      await addTask(values);
    } else if (dialog?.type === 'edit') {
      await updateTask(dialog.taskId, values);
    }

    closeDialog();
  }

  async function handleDeleteConfirm() {
    if (dialog?.type !== 'delete') {
      return;
    }

    await deleteTask(dialog.taskId);
    closeDialog();
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <KanbanIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold tracking-tight text-slate-900">
                Mini Task Manager
              </p>
              <p className="hidden text-xs text-slate-500 sm:block">Espace d’équipe</p>
            </div>
          </div>

          <Button onClick={openCreateDialog} size="sm" className="sm:h-10 sm:px-4">
            <PlusIcon className="h-4 w-4" />
            Nouvelle tâche
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tableau Kanban</h1>
            <p className="mt-1 text-sm text-slate-500">
              Visualisez l’avancement des tâches de l’équipe en un coup d’œil.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-500">
            {formatTaskCount(tasks.length)} au total
          </p>
        </div>

        <FiltersBar
          search={filters.search}
          assigneeId={filters.assigneeId}
          users={users}
          resultCount={filteredTasks.length}
          onSearchChange={setSearch}
          onAssigneeChange={setAssigneeFilter}
          onReset={resetFilters}
        />

        {showErrorBanner && error ? (
          <div className="mb-4">
            <ErrorAlert title="Action impossible" message={error} onDismiss={clearError} />
          </div>
        ) : null}

        {isInitialLoading ? (
          <BoardSkeleton />
        ) : loadState === 'error' && tasks.length === 0 ? (
          <ErrorAlert
            title="Chargement impossible"
            message={error ?? 'Impossible de charger le tableau.'}
            onRetry={() => void fetchTasks()}
          />
        ) : tasks.length === 0 ? (
          <EmptyState
            icon={<ClipboardListIcon className="h-6 w-6" />}
            title="Aucune tâche pour le moment"
            description="Créez votre première tâche pour commencer à organiser le travail de l’équipe."
            action={
              <Button onClick={openCreateDialog}>
                <PlusIcon className="h-4 w-4" />
                Créer une tâche
              </Button>
            }
          />
        ) : (
          <>
            {filteredTasks.length === 0 ? (
              <div className="mb-4 flex flex-col items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-center sm:flex-row sm:text-left">
                <p className="text-sm text-slate-600">
                  Aucune tâche ne correspond à votre recherche ou au filtre sélectionné.
                </p>
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Réinitialiser les filtres
                </Button>
              </div>
            ) : null}

            <DndContext
              sensors={sensors}
              collisionDetection={closestCorners}
              accessibility={{
                announcements: DND_ANNOUNCEMENTS,
                screenReaderInstructions: DND_INSTRUCTIONS,
              }}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={handleDragCancel}
            >
              <div className="grid gap-4 md:grid-cols-3">
                {columns.map((column) => (
                  <BoardColumn
                    key={column.status}
                    column={column}
                    tasks={column.tasks}
                    users={users}
                    pendingMoves={pendingMoves}
                    pendingAssignments={pendingAssignments}
                    onEdit={(task) => openEditDialog(task.id)}
                    onDelete={(task) => openDeleteDialog(task.id)}
                    onMove={handleMove}
                    onAssign={handleAssign}
                  />
                ))}
              </div>

              <DragOverlay dropAnimation={null}>
                {activeTask ? <TaskDragPreview task={activeTask} /> : null}
              </DragOverlay>
            </DndContext>
          </>
        )}
      </main>

      {dialog?.type === 'create' ? (
        <TaskFormModal
          key="create"
          mode="create"
          users={users}
          error={error}
          onClose={closeDialog}
          onClearError={clearError}
          onSubmit={handleSubmit}
        />
      ) : null}

      {dialog?.type === 'edit' && dialogTask ? (
        <TaskFormModal
          key={dialogTask.id}
          mode="edit"
          task={dialogTask}
          users={users}
          error={error}
          onClose={closeDialog}
          onClearError={clearError}
          onSubmit={handleSubmit}
        />
      ) : null}

      {dialog?.type === 'delete' && dialogTask ? (
        <DeleteTaskDialog
          key={dialogTask.id}
          task={dialogTask}
          error={error}
          onClose={closeDialog}
          onConfirm={handleDeleteConfirm}
        />
      ) : null}
    </div>
  );
}
