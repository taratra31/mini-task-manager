import type { CreateTaskPayload, Task, TaskStatus, UpdateTaskPayload, User } from '@kanban/shared';
import { create } from 'zustand';
import { getApiErrorMessage, tasksApi, usersApi } from '@/lib/api';

export type LoadState = 'idle' | 'loading' | 'ready' | 'error';

export interface BoardFilters {
  search: string;
  assigneeId: string | null;
}

export type TaskDialog =
  { type: 'create' } | { type: 'edit'; taskId: string } | { type: 'delete'; taskId: string };

interface TaskStore {
  tasks: Task[];
  users: User[];
  loadState: LoadState;
  error: string | null;
  filters: BoardFilters;
  dialog: TaskDialog | null;
  pendingMoves: Record<string, true>;
  pendingAssignments: Record<string, true>;

  fetchTasks: () => Promise<void>;
  fetchUsers: () => Promise<void>;
  addTask: (payload: CreateTaskPayload) => Promise<void>;
  updateTask: (id: string, payload: UpdateTaskPayload) => Promise<void>;
  moveTask: (id: string, status: TaskStatus) => Promise<void>;
  assignTask: (id: string, assigneeId: string | null) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  setSearch: (search: string) => void;
  setAssigneeFilter: (assigneeId: string | null) => void;
  resetFilters: () => void;
  openCreateDialog: () => void;
  openEditDialog: (taskId: string) => void;
  openDeleteDialog: (taskId: string) => void;
  closeDialog: () => void;
  clearError: () => void;
}

const INITIAL_FILTERS: BoardFilters = { search: '', assigneeId: null };

function replaceTask(tasks: Task[], updated: Task): Task[] {
  return tasks.map((task) => (task.id === updated.id ? updated : task));
}

function markPending(record: Record<string, true>, id: string): Record<string, true> {
  return { ...record, [id]: true };
}

function clearPending(record: Record<string, true>, id: string): Record<string, true> {
  if (!(id in record)) {
    return record;
  }

  const next = { ...record };
  delete next[id];
  return next;
}

export const useTaskStore = create<TaskStore>()((set, get) => ({
  tasks: [],
  users: [],
  loadState: 'idle',
  error: null,
  filters: INITIAL_FILTERS,
  dialog: null,
  pendingMoves: {},
  pendingAssignments: {},

  fetchTasks: async () => {
    set({ loadState: 'loading', error: null });

    try {
      const tasks = await tasksApi.list();
      set({ tasks, loadState: 'ready' });
    } catch (error) {
      set({
        loadState: 'error',
        error: getApiErrorMessage(error, 'Impossible de charger le tableau.'),
      });
    }
  },

  fetchUsers: async () => {
    try {
      const users = await usersApi.list();
      set({ users });
    } catch (error) {
      set((state) => ({
        error:
          state.error ??
          getApiErrorMessage(error, 'Impossible de charger les membres de l’équipe.'),
      }));
    }
  },

  addTask: async (payload) => {
    set({ error: null });

    try {
      const task = await tasksApi.create(payload);
      set((state) => ({ tasks: [task, ...state.tasks] }));
    } catch (error) {
      set({ error: getApiErrorMessage(error, 'Impossible de créer la tâche.') });
      throw error;
    }
  },

  updateTask: async (id, payload) => {
    set({ error: null });

    try {
      const task = await tasksApi.update(id, payload);
      set((state) => ({ tasks: replaceTask(state.tasks, task) }));
    } catch (error) {
      set({ error: getApiErrorMessage(error, 'Impossible de modifier la tâche.') });
      throw error;
    }
  },

  moveTask: async (id, status) => {
    const task = get().tasks.find((candidate) => candidate.id === id);

    if (!task || task.status === status || get().pendingMoves[id]) {
      return;
    }

    // Optimistic update: the card moves before the server answers.
    const previousStatus = task.status;
    set((state) => ({
      tasks: state.tasks.map((candidate) =>
        candidate.id === id ? { ...candidate, status } : candidate,
      ),
      pendingMoves: markPending(state.pendingMoves, id),
      error: null,
    }));

    try {
      const updated = await tasksApi.update(id, { status });
      set((state) => ({
        tasks: replaceTask(state.tasks, updated),
        pendingMoves: clearPending(state.pendingMoves, id),
      }));
    } catch (error) {
      // Roll back only the status: it is the only field changed optimistically.
      set((state) => ({
        tasks: state.tasks.map((candidate) =>
          candidate.id === id ? { ...candidate, status: previousStatus } : candidate,
        ),
        pendingMoves: clearPending(state.pendingMoves, id),
        error: getApiErrorMessage(
          error,
          'Impossible de changer le statut. La modification a été annulée.',
        ),
      }));
    }
  },

  assignTask: async (id, assigneeId) => {
    const task = get().tasks.find((candidate) => candidate.id === id);

    if (!task || task.assigneeId === assigneeId || get().pendingAssignments[id]) {
      return;
    }

    set((state) => ({
      pendingAssignments: markPending(state.pendingAssignments, id),
      error: null,
    }));

    try {
      const updated = await tasksApi.update(id, { assigneeId });
      set((state) => ({
        tasks: replaceTask(state.tasks, updated),
        pendingAssignments: clearPending(state.pendingAssignments, id),
      }));
    } catch (error) {
      set((state) => ({
        pendingAssignments: clearPending(state.pendingAssignments, id),
        error: getApiErrorMessage(error, 'Impossible de modifier l’assignation.'),
      }));
    }
  },

  deleteTask: async (id) => {
    set({ error: null });

    try {
      await tasksApi.remove(id);
      set((state) => ({ tasks: state.tasks.filter((task) => task.id !== id) }));
    } catch (error) {
      set({ error: getApiErrorMessage(error, 'Impossible de supprimer la tâche.') });
      throw error;
    }
  },

  setSearch: (search) => {
    set((state) => ({ filters: { ...state.filters, search } }));
  },

  setAssigneeFilter: (assigneeId) => {
    set((state) => ({ filters: { ...state.filters, assigneeId } }));
  },

  resetFilters: () => {
    set({ filters: INITIAL_FILTERS });
  },

  openCreateDialog: () => {
    set({ dialog: { type: 'create' }, error: null });
  },

  openEditDialog: (taskId) => {
    set({ dialog: { type: 'edit', taskId }, error: null });
  },

  openDeleteDialog: (taskId) => {
    set({ dialog: { type: 'delete', taskId }, error: null });
  },

  closeDialog: () => {
    set({ dialog: null, error: null });
  },

  clearError: () => {
    set({ error: null });
  },
}));

/** Derived state: tasks matching the search and assignee filters. */
export function selectFilteredTasks(state: TaskStore): Task[] {
  const search = state.filters.search.trim().toLocaleLowerCase('fr');
  const { assigneeId } = state.filters;

  return state.tasks.filter((task) => {
    if (assigneeId && task.assigneeId !== assigneeId) {
      return false;
    }

    return !search || task.title.toLocaleLowerCase('fr').includes(search);
  });
}
