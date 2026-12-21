import Link from "next/link";

import { Wordmark } from "@/components/app/wordmark";
import { buttonClass } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const link =
  "body-semibold rounded-8 transition-opacity duration-300 ease-in-out hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current focus-visible:ring-offset-2";

/** Marketing header: wordmark, bracket links, theme, and the one primary pill. */
export function SiteHeader({ cta = { href: "/live", label: "Enter app" } }: { cta?: { href: string; label: string } }) {
  return (
    <header className="sticky top-0 z-[5] flex items-center justify-between gap-16 px-24 py-20 sm:px-64 sm:py-32">
      <div aria-hidden className="header-fade pointer-events-none absolute -top-20 left-1/2 -z-10 h-[calc(100%+20px)] w-[100vw] -translate-x-1/2 blur-sm" />
      <Wordmark />
      <div className="flex items-center gap-24">
        <nav aria-label="Main" className="flex items-center gap-24 max-sm:hidden">
          <Link href="/live" className={link}>
            [live]
          </Link>
          <Link href="/membership" className={link}>
            [membership]
          </Link>
        </nav>
        <ThemeToggle />
        <Link
          href={cta.href}
          className={buttonClass({
            className: "w-[150px] max-sm:h-36 max-sm:w-auto max-sm:px-12",
          })}
        >
          {cta.label}
        </Link>
      </div>
    </header>
  );
}
