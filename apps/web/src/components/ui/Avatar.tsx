import { cn, getInitials } from '@/lib/utils';
import { UserIcon } from './icons';

interface AvatarProps {
  name: string | null;
  size?: 'sm' | 'md';
}

const SIZES = {
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-xs',
};

export function Avatar({ name, size = 'sm' }: AvatarProps) {
  if (!name) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex flex-none items-center justify-center rounded-full border border-dashed border-slate-300 bg-slate-50 text-slate-400',
          SIZES[size],
        )}
      >
        <UserIcon className="h-3.5 w-3.5" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      title={name}
      className={cn(
        'inline-flex flex-none items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200',
        SIZES[size],
      )}
    >
      {getInitials(name)}
    </span>
  );
}
