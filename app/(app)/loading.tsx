/** Skeleton in the final shape: title, then disc rows (DESIGN §5.12). */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto flex max-w-feed flex-col gap-24">
      <div className="h-32 w-[160px] animate-pulse rounded-full bg-shading" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-16 rounded-24 border border-shading p-8">
          <div className="h-[84px] w-[84px] animate-pulse rounded-full bg-shading" />
          <div className="flex flex-1 flex-col gap-8">
            <div className="h-16 w-3/4 animate-pulse rounded-full bg-shading" />
            <div className="h-12 w-1/2 animate-pulse rounded-full bg-shading" />
          </div>
        </div>
      ))}
    </div>
  );
}
