import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

const capsule = "rounded-full bg-shading";
const item = "body-semibold rounded-full px-12 py-12 transition-opacity hover:opacity-80";

/** Static link row plus the floating capsule bar (desktop), one stacked footer on mobile. */
export function SiteFooter() {
  return (
    <>
      <footer className="border-t border-black/5 px-24 pb-40 pt-32 dark:border-white/5 sm:px-64 sm:pb-128">
        <div className="mb-24 flex flex-col gap-12 sm:hidden">
          <Link href="/welcome" className="body-semibold self-start rounded-full bg-primary-label px-24 py-12 text-primary-background">
            Get started
          </Link>
          <nav aria-label="Footer" className="subhead-semibold flex gap-12">
            <Link href="/live">Live</Link>
            <Link href="/portfolio">Portfolio</Link>
            <Link href="/membership">Membership</Link>
          </nav>
        </div>
        <p className="subhead text-secondary-label-aa">Use of [buzzer] is subject to its terms. Test funds only: Solana devnet, no real money.</p>
      </footer>
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[6] hidden grid-cols-3 items-center px-64 py-24 sm:grid">
        <div className="pointer-events-auto flex items-center gap-12 justify-self-start">
          <nav aria-label="Quick links" className={`${capsule} flex items-center p-0`}>
            <span className="body-semibold px-24">[buzzer]</span>
            <Link href="/live" className={item}>
              Live
            </Link>
            <Link href="/portfolio" className={`${item} pr-24`}>
              Portfolio
            </Link>
          </nav>
          <Link href="/welcome" className="body-semibold rounded-full bg-primary-label px-24 py-12 text-primary-background transition-opacity hover:opacity-80">
            Get started
          </Link>
        </div>
        <a href="#features" className={`${capsule} body-semibold pointer-events-auto flex items-center gap-8 justify-self-center px-20 py-12 transition-opacity hover:opacity-80`}>
          Learn more <CaretDown size={16} aria-hidden />
        </a>
        <span className={`${capsule} body-semibold pointer-events-auto justify-self-end px-20 py-12 max-md:hidden`}>Solana devnet</span>
      </div>
    </>
  );
}
