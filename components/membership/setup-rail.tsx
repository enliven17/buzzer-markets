"use client";

import { Check, Drop, Lightning, Ticket, Vault, Wallet } from "@phosphor-icons/react";
import { motion } from "motion/react";

import { type AccountSnapshot, hasPass } from "@/lib/account";
import { cn } from "@/lib/utils";

const MIN_SOL_LAMPORTS = 15_000_000; // same floor as components/onboarding/setup-trading.tsx

/** Test funds, deposit, pass, rollup as icon tiles, each checked off from the live on-chain snapshot. withWallet adds a leading connect tile. */
export function SetupRail({ snap, withWallet = false }: { snap: AccountSnapshot | null; withWallet?: boolean }) {
  const steps = [
    ...(withWallet ? [{ label: "Wallet", icon: Wallet, done: Boolean(snap) }] : []),
    { label: "Funds", icon: Drop, done: !!snap && snap.lamports >= MIN_SOL_LAMPORTS && (snap.usdc > 0n || (snap.user?.balance ?? 0n) > 0n) },
    { label: "Deposit", icon: Vault, done: Boolean(snap?.user && snap.user.balance > 0n) },
    { label: "Pass", icon: Ticket, done: hasPass(snap) },
    { label: "Rollup", icon: Lightning, done: Boolean(snap?.delegated && snap.session) },
  ];
  return (
    <ol aria-label="Setup" className={cn("grid w-full gap-8", withWallet ? "grid-cols-5" : "grid-cols-4")}>
      {steps.map(({ label, icon: I, done }, i) => (
        <motion.li
          key={label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 220, damping: 22, delay: i * 0.06 }}
          className={cn("flex flex-col items-center gap-6 rounded-16 py-12 transition-colors duration-300", done ? "bg-up-tint text-up-text" : "bg-shading text-secondary-label-aa")}
        >
          <motion.span initial={false} animate={{ scale: done ? [1, 1.25, 1] : 1 }} transition={{ duration: 0.45 }}>
            {done ? <Check size={18} weight="bold" aria-hidden /> : <I size={18} aria-hidden />}
          </motion.span>
          <span className="footnote-semibold">
            {label}
            <span className="sr-only">{done ? ", done" : ", to do"}</span>
          </span>
        </motion.li>
      ))}
    </ol>
  );
}
