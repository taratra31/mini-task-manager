const DEFAULT_API_BASE_URL = 'http://localhost:4000/api';

/**
 * Resolves the API base URL at runtime and keeps it in one single place,
 * so features never hard-code the backend address.
 */
export function getApiBaseUrl(): string {
  const configuredUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

  if (!configuredUrl) {
    return DEFAULT_API_BASE_URL;
  }

  return configuredUrl.replace(/\/+$/, '');
}
