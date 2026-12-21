"use client";

import { Bell, BellRinging } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { useFeedback } from "@/hooks/use-feedback";
import { useKickoff } from "@/hooks/use-kickoff";
import { cn } from "@/lib/utils";

import { Button } from "./button";

const NOTE = { on: "Alert set for kickoff", off: "Alert off", denied: "Allow notifications in your browser settings", error: "Could not set the alert" } as const;

/** Push alert when this market's game kicks off. Render only for games not yet started. */
export function KickoffBell({ marketId, className }: { marketId: string; className?: string }) {
  const { supported, on, toggle } = useKickoff(marketId);
  const { success } = useFeedback();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 2600);
    return () => window.clearTimeout(t);
  }, [note]);

  if (!supported) return null;

  const click = async () => {
    setBusy(true);
    try {
      const r = await toggle();
      if (r === "on" || r === "off") success();
      if (r !== "dismissed") setNote(NOTE[r]);
    } catch {
      // Push service, permission or Convex failure; the toast is the only useful signal here.
      setNote(NOTE.error);
    } finally {
      setBusy(false);
    }
  };

  const Icon = on ? BellRinging : Bell;
  return (
    <>
      <Button variant="ghost" size="icon-small" aria-label="Notify at kickoff" aria-pressed={on} disabled={busy} onClick={click} className={cn(on && "text-primary-label", className)}>
        <Icon size={18} weight={on ? "fill" : "regular"} aria-hidden />
      </Button>
      {note &&
        createPortal(
          <div role="status" className="subhead-semibold fixed left-1/2 top-[calc(16px+env(safe-area-inset-top))] z-[60] -translate-x-1/2 rounded-16 bg-button-primary px-16 py-10 text-button-label-primary shadow-lg">
            {note}
          </div>,
          document.body,
        )}
    </>
  );
}
