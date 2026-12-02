import { TASK_PRIORITIES, type TaskPriority } from '@kanban/shared';

export interface TaskFormValues {
  title: string;
  description: string | null;
  priority: TaskPriority;
  assigneeId: string | null;
}

export interface TaskFormErrors {
  title?: string;
  description?: string;
  priority?: string;
}

export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 1000;

/**
 * Mirrors the server-side rules (`trim`, required title, max lengths) so the
 * form can fail fast without a network round-trip.
 */
export function validateTaskForm(values: TaskFormValues): TaskFormErrors {
  const errors: TaskFormErrors = {};
  const title = values.title.trim();
  const description = values.description?.trim() ?? '';

  if (!title) {
    errors.title = 'Le titre est obligatoire.';
  } else if (title.length > TITLE_MAX_LENGTH) {
    errors.title = `Le titre ne doit pas dépasser ${TITLE_MAX_LENGTH} caractères.`;
  }

  if (description.length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `La description ne doit pas dépasser ${DESCRIPTION_MAX_LENGTH} caractères.`;
  }

  if (!TASK_PRIORITIES.includes(values.priority)) {
    errors.priority = 'La priorité sélectionnée est invalide.';
  }

  return errors;
}
