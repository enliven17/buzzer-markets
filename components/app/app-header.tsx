import { ThemeToggle } from "@/components/ui/theme-toggle";

import { NavLinks } from "./nav-links";
import { WalletButton } from "./wallet-button";
import { Wordmark } from "./wordmark";

/** Sticky header: wordmark left, bracket links and the wallet pill right. Content dissolves under the fade. */
export function AppHeader() {
  return (
    <header className="sticky top-0 z-[5] flex items-center justify-between gap-16 px-24 py-20 sm:px-64 sm:py-32">
      <div aria-hidden className="header-fade pointer-events-none absolute -top-20 left-1/2 -z-10 h-[calc(100%+20px)] w-[100vw] -translate-x-1/2 blur-sm" />
      <Wordmark />
      <div className="flex items-center gap-24">
        <NavLinks className="max-sm:hidden" />
        <div className="flex items-center gap-8">
          <ThemeToggle />
          <WalletButton />
        </div>
      </div>
    </header>
  );
}
