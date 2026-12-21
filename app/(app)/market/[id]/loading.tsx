/** Skeleton in the market page's own shape: stage (disc, chance, scoreboard), stat tiles, chart, then the order panel. */
const Block = ({ className }: { className: string }) => <div className={`animate-pulse bg-shading ${className}`} />;

export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="grid gap-24 max-md:pb-[88px] md:grid-cols-[minmax(0,1fr)_380px] md:gap-32">
      <div className="flex min-w-0 flex-col gap-12 sm:gap-16">
        <section className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-20 gap-y-16 rounded-32 bg-secondary-background-dark p-16 sm:gap-x-32 sm:p-24">
          <Block className="aspect-square w-[112px] rounded-full sm:w-[176px]" />
          <div className="flex flex-col gap-12">
            <Block className="h-16 w-3/4 rounded-8" />
            <Block className="h-[clamp(48px,8vw,92px)] w-[60%] max-w-[260px] rounded-16" />
          </div>
          <div className="col-span-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-12 rounded-20 bg-shading px-16 py-16 sm:px-20">
            <div className="flex items-center gap-12">
              <Block className="h-32 w-32 rounded-full bg-secondary-background-dark sm:h-40 sm:w-40" />
              <Block className="h-16 w-40 rounded-8 bg-secondary-background-dark" />
            </div>
            <Block className="h-[36px] w-[96px] rounded-12 bg-secondary-background-dark" />
            <div className="flex items-center justify-end gap-12">
              <Block className="h-16 w-40 rounded-8 bg-secondary-background-dark" />
              <Block className="h-32 w-32 rounded-full bg-secondary-background-dark sm:h-40 sm:w-40" />
            </div>
          </div>
        </section>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 sm:gap-12">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col gap-8 rounded-20 bg-secondary-background-dark px-16 py-12">
              <Block className="h-12 w-1/2 rounded-8" />
              <Block className="h-[26px] w-[64px] rounded-8" />
            </div>
          ))}
        </div>
        <section className="flex flex-col gap-12 rounded-24 bg-secondary-background-dark p-16 sm:p-20">
          <div className="flex items-center justify-between">
            <Block className="h-20 w-48 rounded-8" />
            <Block className="h-32 w-[160px] rounded-12" />
          </div>
          <Block className="h-[220px] w-full rounded-16 sm:h-[280px]" />
          <Block className="h-12 w-full rounded-4" />
        </section>
      </div>
      <aside className="max-md:hidden">
        <div className="flex flex-col gap-20 rounded-24 bg-secondary-background-dark p-24">
          <div className="grid grid-cols-2 gap-8">
            <Block className="h-44 rounded-12" />
            <Block className="h-44 rounded-12" />
          </div>
          <Block className="h-54 w-full rounded-12" />
          <div className="flex gap-8">
            {[0, 1, 2, 3].map((i) => (
              <Block key={i} className="h-32 w-[56px] rounded-12" />
            ))}
          </div>
          {[0, 1, 2, 3].map((i) => (
            <Block key={i} className="h-16 w-full rounded-8" />
          ))}
          <Block className="h-54 w-full rounded-16" />
        </div>
      </aside>
    </div>
  );
}
