/**
 * Domain contracts shared by the API and the web app.
 *
 * SQLite does not support Prisma enums, so statuses and priorities are stored
 * as strings constrained by these `as const` lists: the lists are the single
 * source of truth used by the Prisma mapping, the validation DTOs and the UI.
 */

export const TASK_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const DEFAULT_TASK_STATUS: TaskStatus = 'TODO';
export const DEFAULT_TASK_PRIORITY: TaskPriority = 'MEDIUM';

/** Team member stored in database. Read-only through the API (seeded data). */
export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

/** Task returned by the API. `assignee` is `null` when the task is unassigned. */
export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  assignee: User | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: string | null;
}

/** Every field is optional: `PATCH /api/tasks/:id` is a partial update. */
export type UpdateTaskPayload = Partial<CreateTaskPayload>;

/** Optional filters accepted by `GET /api/tasks`. */
export interface TaskFilters {
  status?: TaskStatus;
  assigneeId?: string;
  search?: string;
}
