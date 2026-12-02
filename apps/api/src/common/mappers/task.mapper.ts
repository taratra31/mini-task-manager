import type { Task, TaskPriority, TaskStatus } from '@kanban/shared';
import type { Prisma } from '@prisma/client';
import { toUserDto } from './user.mapper.js';

export type TaskWithAssignee = Prisma.TaskGetPayload<{ include: { assignee: true } }>;

export function toTaskDto(task: TaskWithAssignee): Task {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    // Stored as strings because SQLite has no enum support; the shared lists
    // constrain the values at write time.
    status: task.status as TaskStatus,
    priority: task.priority as TaskPriority,
    assigneeId: task.assigneeId,
    assignee: task.assignee ? toUserDto(task.assignee) : null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}
