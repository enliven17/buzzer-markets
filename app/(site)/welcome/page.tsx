import type { Metadata } from "next";

import { Wordmark } from "@/components/app/wordmark";
import { WelcomeFlow } from "@/components/onboarding/welcome-flow";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { PageTransition } from "@/components/motion/page-transition";
import { PreconnectChain } from "@/lib/preconnect";

export const metadata: Metadata = { title: "Welcome" };

export default function WelcomePage() {
  return (
    <PageTransition>
      <PreconnectChain />
      <header className="flex items-center justify-between px-24 py-20 sm:px-64 sm:py-32">
        <Wordmark collapse={false} />
        <ThemeToggle />
      </header>
      <main id="main" className="px-24 pb-64 pt-24 sm:pt-48">
        <WelcomeFlow />
      </main>
    </PageTransition>
  );
}
