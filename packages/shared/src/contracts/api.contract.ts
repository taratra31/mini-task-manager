/**
 * Cross-cutting API contracts shared by `apps/api` and `apps/web`.
 * Domain contracts (Task, Board, DTO payloads, ...) will be added here in step 2.
 */

export type AppEnvironment = 'development' | 'test' | 'production';

/** Payload returned by `GET /api/health`. */
export interface HealthResponse {
  status: 'ok';
  uptime: number;
  timestamp: string;
  environment: AppEnvironment;
}

/** Normalised error body produced by the API exception filters. */
export interface ApiError {
  statusCode: number;
  message: string | string[];
  error?: string;
  path?: string;
  timestamp?: string;
}
