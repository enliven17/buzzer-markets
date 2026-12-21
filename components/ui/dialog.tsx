"use client";

import { type ReactNode, useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

// Native <dialog>: focus trap, Escape and an inert page for free. DESIGN §5.8: the modal
// fades only; the sheet variant rises from the bottom (§5.9, no bounce).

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

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onClose={onClose}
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
      {open && children}
    </dialog>
  );
}
