"use client";

import { useState } from "react";

import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { FAUCET_ENABLED, requestFaucet } from "@/lib/faucet";

/** "Get test funds": 100 test USD and a little SOL from the devnet faucet. */
export function FaucetButton({
  owner,
  onDone,
  variant = "secondary",
  size = "large",
  className,
}: {
  owner: string;
  onDone: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; error: boolean } | null>(null);

  const run = async () => {
    setBusy(true);
    setNote(null);
    const r = await requestFaucet(owner);
    setBusy(false);
    setNote(r.ok ? { text: `Added ${r.usd} test USD${r.sol ? " and a little SOL" : ""}.`, error: false } : { text: r.error, error: true });
    // Mint confirmation lands a moment after the response.
    if (r.ok) window.setTimeout(onDone, 1_500);
  };

  return (
    <div className="flex w-full flex-col gap-8">
      <Button variant={variant} size={size} className={className} onClick={run} loading={busy} loadingLabel="Minting" disabled={!FAUCET_ENABLED}>
        Get test funds
      </Button>
      <p aria-live="polite" className={note?.error ? "footnote text-down-text" : "footnote text-secondary-label-aa"}>
        {note?.text ?? (FAUCET_ENABLED ? "" : "The faucet is not configured for this deployment.")}
      </p>
    </div>
  );
}
