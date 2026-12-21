import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";

import type { TxLink as TxLinkData } from "@/lib/trade";

/** Explorer link for a confirmed or failed transaction. */
export function TxLink({ tx }: { tx: TxLinkData }) {
  return (
    <a href={tx.explorer} target="_blank" rel="noopener noreferrer" className="note-mono inline-flex items-center gap-4 text-secondary-label-aa underline-offset-4 hover:underline">
      {tx.signature.slice(0, 8)}...{tx.layer === "er" ? " on the rollup" : " on Solana"}
      <ArrowUpRight size={12} aria-hidden />
    </a>
  );
}
