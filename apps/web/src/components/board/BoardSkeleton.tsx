export function BoardSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-3" aria-busy="true" aria-live="polite">
      <span className="sr-only">Chargement des tâches…</span>

      {[0, 1, 2].map((column) => (
        <div key={column} className="rounded-2xl border border-slate-200 bg-white/70 p-3">
          <div className="mb-3 flex items-center gap-2 px-0.5">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-slate-300" />
            <span className="h-4 w-24 animate-pulse rounded bg-slate-200" />
            <span className="ml-auto h-6 w-6 animate-pulse rounded-full bg-slate-200" />
          </div>

          <div className="space-y-2.5">
            {[0, 1].map((card) => (
              <div key={card} className="rounded-xl border border-slate-200 bg-white p-3.5">
                <span className="block h-4 w-16 animate-pulse rounded bg-slate-200" />
                <span className="mt-3 block h-3 w-3/4 animate-pulse rounded bg-slate-200" />
                <span className="mt-2 block h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                <span className="mt-4 block h-6 w-full animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
