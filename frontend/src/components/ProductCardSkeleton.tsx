export function ProductCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col justify-between overflow-hidden rounded-2xl border border-surface-border bg-surface-card motion-reduce:animate-none">
      <div>
        <div className="h-44 w-full bg-surface-elevated" />
        <div className="p-5">
          <div className="h-5 w-3/4 rounded-full bg-surface-border" />
          <div className="mt-3 h-3 w-1/2 rounded-full bg-surface-elevated" />
          <div className="mt-4 h-3 w-full rounded-full bg-surface-elevated" />
          <div className="mt-3 h-3 w-2/3 rounded-full bg-surface-elevated" />
        </div>
      </div>
      <div className="flex items-end justify-between border-t border-surface-border px-5 py-4">
        <div className="h-8 w-28 rounded-full bg-surface-border" />
        <div className="h-6 w-24 rounded-full bg-surface-elevated" />
      </div>
    </div>
  );
}
