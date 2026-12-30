export function ProductCardSkeleton() {
  return (
    <div className="rounded-xl border border-white/10 bg-[#121629] p-4 animate-pulse">
      <div className="mb-4 h-44 w-full rounded-lg bg-white/10" />
      <div className="mb-2 h-4 w-3/4 rounded bg-white/10" />
      <div className="mb-4 h-3 w-1/2 rounded bg-white/10" />
      <div className="flex items-center justify-between">
        <div className="h-6 w-24 rounded bg-white/10" />
        <div className="h-4 w-16 rounded bg-white/10" />
      </div>
    </div>
  );
}
