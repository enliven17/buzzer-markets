"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { useEffect, useRef, useState } from "react";

import { buttonClass } from "@/components/ui/button";
import { useBuzzerAccount } from "@/hooks/use-buzzer-account";
import { useMounted } from "@/hooks/use-sports";
import { formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";

import { loadWallet } from "./wallet-loader";

const warm = () => void loadWallet().catch(() => undefined);
// Micro USD to whole USD without importing the program client into the header bundle.
const usd = (micro: bigint) => Number(micro) / 1e6;
const short = (a: string) => `${a.slice(0, 4)}...${a.slice(-4)}`;

/** Connect pill, or short address plus trading balance with a small menu. */
export function WalletButton({ className, label = "Connect" }: { className?: string; label?: string }) {
  const mounted = useMounted();
  const { publicKey, connecting, disconnect } = useWallet();
  const { setVisible } = useWalletModal();
  const { snap } = useBuzzerAccount();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  if (!mounted || !publicKey) {
    return (
      <button
        type="button"
        onPointerEnter={warm}
        onFocus={warm}
        onClick={() => setVisible(true)}
        disabled={mounted && connecting}
        className={buttonClass({ size: "default", className: cn("w-[150px] max-sm:h-36 max-sm:w-auto max-sm:px-12", className) })}
      >
        {mounted && connecting ? "Connecting" : label}
      </button>
    );
  }

  const address = publicKey.toBase58();
  const balance = snap?.user ? usd(snap.user.balance) : snap ? usd(snap.usdc) : null;
  const item = "subhead w-full rounded-12 px-12 py-10 text-left transition-colors hover:bg-shading focus-visible:bg-shading focus-visible:outline-none";

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Wallet ${short(address)}`}
        onClick={() => setOpen((v) => !v)}
        className={buttonClass({ variant: "secondary", size: "default", className: cn("max-sm:h-36 max-sm:px-12", className) })}
      >
        <span className="note-mono">{short(address)}</span>
        {balance !== null && <span className="tabular text-secondary-label-aa max-xs:hidden">{formatUsd(balance)}</span>}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-10 mt-8 w-[200px] animate-fade-up-in rounded-20 bg-primary-background p-6 shadow-popover">
          <button
            role="menuitem"
            type="button"
            className={item}
            onClick={() => {
              void navigator.clipboard?.writeText(address);
              setOpen(false);
            }}
          >
            Copy address
          </button>
          <button
            role="menuitem"
            type="button"
            className={item}
            onClick={() => {
              setOpen(false);
              setVisible(true);
            }}
          >
            Change wallet
          </button>
          <button
            role="menuitem"
            type="button"
            className={cn(item, "text-down-text")}
            onClick={() => {
              setOpen(false);
              void disconnect();
            }}
          >
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
