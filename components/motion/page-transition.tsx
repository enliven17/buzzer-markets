import { type ReactNode, ViewTransition } from "react";

/**
 * Route enter/exit for one page: the old page lifts away, the new one rises in (≤ 410ms).
 * Lives in each page.tsx because layouts persist across navigations and never enter or exit.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
