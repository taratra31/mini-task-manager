import type { ApiError, CreateTaskPayload, Task, UpdateTaskPayload, User } from '@kanban/shared';
import { getApiBaseUrl } from './env';

/**
 * Error thrown by the API client. It keeps the HTTP status so callers can turn
 * transport failures into short, actionable French messages.
 */
export class ApiClientError extends Error {
  readonly status: number;
  readonly details: ApiError | null;

  constructor(status: number, details: ApiError | null) {
    super(resolveMessage(details, status));
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
  }
}

function resolveMessage(details: ApiError | null, status: number): string {
  const message = details?.message;

  if (Array.isArray(message)) {
    return message.join(' ');
  }

  return message ?? `Request failed with status ${status}`;
}

async function parseErrorBody(response: Response): Promise<ApiError | null> {
  try {
    return (await response.json()) as ApiError;
  } catch {
    return null;
  }
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('Accept', 'application/json');

  if (init?.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;

  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, { ...init, headers });
  } catch (error) {
    // `fetch` rejects with a TypeError on DNS/connection failures.
    throw new TypeError(error instanceof Error ? error.message : 'Network request failed');
  }

  if (!response.ok) {
    throw new ApiClientError(response.status, await parseErrorBody(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const tasksApi = {
  list: (): Promise<Task[]> => apiRequest<Task[]>('/tasks'),

  create: (payload: CreateTaskPayload): Promise<Task> =>
    apiRequest<Task>('/tasks', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: UpdateTaskPayload): Promise<Task> =>
    apiRequest<Task>(`/tasks/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  remove: (id: string): Promise<void> =>
    apiRequest<void>(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const usersApi = {
  list: (): Promise<User[]> => apiRequest<User[]>('/users'),
};

/** Converts a technical error into the message shown in the UI. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) {
    if (error.status === 400) {
      return 'Les données envoyées ne sont pas valides.';
    }

    if (error.status === 404) {
      return 'La tâche demandée n’existe plus.';
    }

    if (error.status >= 500) {
      return 'Le serveur a rencontré une erreur. Réessayez plus tard.';
    }
  }

  if (error instanceof TypeError) {
    return 'Impossible de joindre le serveur. Vérifiez que l’API est démarrée.';
  }

  return fallback;
}
