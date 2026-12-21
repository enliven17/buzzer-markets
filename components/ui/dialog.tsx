"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

// Native <dialog>: focus trap, Escape and an inert page for free. DESIGN §5.8: the modal
// fades and settles; the sheet rises from the bottom (§5.9, no bounce). Both animate out too:
// [data-closing] plays the exit, then the dialog closes (app/globals.css).

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  /** id of the element that names the dialog. */
  labelledBy: string;
  variant?: "modal" | "sheet";
  className?: string;
  children: ReactNode;
}

export function Dialog({ open, onClose, labelledBy, variant = "modal", className, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  // Children stay mounted through the exit animation, then unmount on the native close event.
  const [rendered, setRendered] = useState(open);
  if (open && !rendered) setRendered(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      delete el.dataset.closing;
      el.showModal();
    }
    if (!open && el.open) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return el.close();
      el.dataset.closing = "";
      const done = () => {
        window.clearTimeout(timer);
        el.removeEventListener("animationend", onEnd);
        if (el.dataset.closing === undefined) return;
        delete el.dataset.closing;
        el.close();
      };
      const timer = window.setTimeout(done, 450);
      // Only the dialog's own exit counts, not animations finishing inside it.
      const onEnd = (e: AnimationEvent) => e.target === el && done();
      el.addEventListener("animationend", onEnd);
      return () => {
        window.clearTimeout(timer);
        el.removeEventListener("animationend", onEnd);
      };
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={() => {
        setRendered(false);
        onClose();
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={cn(
        "buzzer-dialog bg-primary-background text-primary-label",
        variant === "modal"
          ? "buzzer-modal w-[350px] max-w-[calc(100vw-32px)] rounded-20 p-24 text-center shadow-2xl sm:w-[390px]"
          : "buzzer-sheet mb-0 mt-auto max-h-[90vh] w-full max-w-none rounded-t-32 px-20 pb-[calc(24px+env(safe-area-inset-bottom))] pt-12 shadow-popover",
        className,
      )}
    >
      {(open || rendered) && children}
    </dialog>
  );
}
