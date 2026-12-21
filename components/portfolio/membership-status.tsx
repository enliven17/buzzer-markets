import Link from "next/link";

import { buttonClass } from "@/components/ui/button";

const date = (t: number) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(new Date(t * 1000));

/** Pass status: active until a date, expired, or never bought. */
export function MembershipStatus({ expires, now }: { expires: number | null; now: number }) {
  const active = expires !== null && expires > now;
  return (
    <section aria-labelledby="pass-title" className="flex items-center gap-16 rounded-20 bg-secondary-background-dark p-24">
      <div className="min-w-0 flex-1">
        <h2 id="pass-title" className="body-semibold">
          [membership]
        </h2>
        <p className="subhead text-secondary-label-aa">
          {active ? `Active until ${date(expires)}` : expires ? `Ended ${date(expires)}` : "Watch only. A membership opens trading on every league."}
        </p>
      </div>
      <Link href="/membership" className={buttonClass({ variant: active ? "secondary" : "primary", size: "small" })}>
        {active ? "Extend" : "Start"}
      </Link>
    </section>
  );
}
