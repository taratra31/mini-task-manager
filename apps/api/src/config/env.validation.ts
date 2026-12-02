import type { AppEnvironment } from '@kanban/shared';

export interface EnvironmentVariables {
  NODE_ENV: AppEnvironment;
  PORT: number;
  DATABASE_URL: string;
  CORS_ORIGIN: string;
}

const ALLOWED_ENVIRONMENTS: readonly AppEnvironment[] = ['development', 'test', 'production'];

/**
 * Fails fast at boot time instead of letting a missing variable surface later
 * as an obscure database or network error.
 */
export function validateEnv(raw: Record<string, unknown>): EnvironmentVariables {
  const errors: string[] = [];

  const nodeEnv = String(raw.NODE_ENV ?? 'development');
  if (!ALLOWED_ENVIRONMENTS.includes(nodeEnv as AppEnvironment)) {
    errors.push(`NODE_ENV must be one of: ${ALLOWED_ENVIRONMENTS.join(', ')}`);
  }

  const port = Number(raw.PORT ?? 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    errors.push('PORT must be an integer between 1 and 65535');
  }

  const databaseUrl = raw.DATABASE_URL;
  if (typeof databaseUrl !== 'string' || databaseUrl.trim().length === 0) {
    errors.push('DATABASE_URL is required');
  }

  const corsOrigin =
    typeof raw.CORS_ORIGIN === 'string' && raw.CORS_ORIGIN.trim().length > 0
      ? raw.CORS_ORIGIN
      : 'http://localhost:3000';

  if (errors.length > 0) {
    throw new Error(`Invalid environment variables:\n- ${errors.join('\n- ')}`);
  }

  return {
    NODE_ENV: nodeEnv as AppEnvironment,
    PORT: port,
    DATABASE_URL: databaseUrl as string,
    CORS_ORIGIN: corsOrigin,
  };
}
