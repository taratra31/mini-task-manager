/** Joins conditional Tailwind class names without adding a dependency. */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return '?';
  }

  return parts
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

/** French pluralisation: 0 and 1 stay singular, 2 and above are plural. */
export function formatTaskCount(count: number): string {
  return `${count} ${count > 1 ? 'tâches' : 'tâche'}`;
}
