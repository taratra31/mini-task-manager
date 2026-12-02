/** Trims string inputs so validation runs on the value actually stored. */
export function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/** Empty optional text is stored as `NULL` instead of an empty string. */
export function trimOptionalString(value: unknown): unknown {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}
