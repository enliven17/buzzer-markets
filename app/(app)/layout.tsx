import type { ReactNode } from "react";

import { AppHeader } from "@/components/app/app-header";
import { TabBar } from "@/components/app/tab-bar";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader />
      <main id="main" className="mx-auto w-full max-w-page px-16 pb-[calc(96px+env(safe-area-inset-bottom))] xs:px-24 sm:px-64 sm:pb-112">
        {children}
      </main>
      <TabBar />
    </>
  );
}
