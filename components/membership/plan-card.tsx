import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface Feature {
  icon: Icon;
  title: string;
  body: string;
}

/** DESIGN §5.5 pricing card: bracket name, description, price, then 32px-icon feature rows. */
export function PlanCard({
  name,
  description,
  price,
  lead,
  features,
  className,
  children,
  backdrop,
}: {
  name: string;
  description: string;
  price: ReactNode;
  lead: string;
  features: Feature[];
  className?: string;
  children?: ReactNode;
  backdrop?: ReactNode;
}) {
  return (
    <section aria-label={name} className={cn("relative isolate flex flex-col overflow-hidden rounded-20 bg-secondary-background-dark px-24 py-32", className)}>
      {backdrop}
      <h2 className="super-title">{name}</h2>
      <p className="footnote mt-8 min-h-48 text-secondary-label-aa">{description}</p>
      <p className="body-semibold tabular mt-12">{price}</p>
      <p className="body-semibold mt-40">{lead}</p>
      <ul className="mt-24 flex flex-col gap-32">
        {features.map(({ icon: I, title, body }) => (
          <li key={title} className="flex items-center gap-20">
            <I size={32} aria-hidden className="shrink-0" />
            <div>
              <p className="body-semibold">{title}</p>
              <p className="footnote text-secondary-label-aa">{body}</p>
            </div>
          </li>
        ))}
      </ul>
      {children && <div className="mt-40 flex flex-col gap-12">{children}</div>}
    </section>
  );
}

/** Slow team-colour blobs behind the paid card, masked into the card fill. */
export function PlanBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div className="absolute -left-1/4 top-0 h-[140%] w-[90%] animate-spin-slow rounded-12 opacity-60 blur-3xl motion-reduce:animate-none [background:conic-gradient(from_0deg,#552583,#007a33,#ef0107,#034694,#552583)] max-md:hidden" />
      <div className="absolute inset-0 bg-gradient-to-l from-secondary-background-dark via-secondary-background-dark via-50% to-transparent" />
    </div>
  );
}
