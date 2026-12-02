import type { User } from '@kanban/shared';
import { Button } from '@/components/ui/Button';
import { inputClassName } from '@/components/ui/Field';
import { SearchIcon, XIcon } from '@/components/ui/icons';
import { cn, formatTaskCount } from '@/lib/utils';

interface FiltersBarProps {
  search: string;
  assigneeId: string | null;
  users: User[];
  resultCount: number;
  onSearchChange: (value: string) => void;
  onAssigneeChange: (value: string | null) => void;
  onReset: () => void;
}

export function FiltersBar({
  search,
  assigneeId,
  users,
  resultCount,
  onSearchChange,
  onAssigneeChange,
  onReset,
}: FiltersBarProps) {
  const hasFilters = search.trim().length > 0 || assigneeId !== null;

  return (
    <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            aria-label="Rechercher par titre"
            placeholder="Rechercher une tâche…"
            className={cn(inputClassName(), 'h-10 pl-10 pr-9')}
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div>
            <label htmlFor="assignee-filter" className="sr-only">
              Filtrer par personne assignée
            </label>
            <select
              id="assignee-filter"
              value={assigneeId ?? ''}
              onChange={(event) => onAssigneeChange(event.target.value || null)}
              className={cn(inputClassName(), 'h-10 min-w-52 cursor-pointer')}
            >
              <option value="">Toutes les personnes</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>

          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={onReset} className="self-start sm:self-auto">
              <XIcon className="h-4 w-4" />
              Réinitialiser
            </Button>
          ) : null}

          <span
            aria-live="polite"
            className="text-xs font-medium text-slate-500 sm:ml-auto sm:pl-2"
          >
            {formatTaskCount(resultCount)}
          </span>
        </div>
      </div>
    </section>
  );
}
