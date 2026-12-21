// Membership pass terms from the on-chain Config (client). lib/buzzer/server.fetchConfig is server-only.

import { baseConnection } from "./chain";
import { configPda, decodeConfig } from "./buzzer";

export interface PassTerms {
  /** Price per period, micro USD. */
  price: bigint;
  /** Length of one period, seconds. */
  secs: number;
}

let cached: Promise<PassTerms | null> | null = null;

/** Read once per tab. Null when the program is not initialized or the RPC fails (retried on next call). */
export function readPassTerms(): Promise<PassTerms | null> {
  cached ??= baseConnection()
    .getAccountInfo(configPda(), "confirmed")
    .then((info) => {
      if (!info) return null;
      const c = decodeConfig(info.data);
      return { price: c.pass_price, secs: Number(c.pass_secs) };
    })
    .catch(() => {
      cached = null;
      return null;
    });
  return cached;
}

/** "month", "week" or "30 days": the period noun shown next to the price. */
export function periodNoun(secs: number): string {
  const days = Math.round(secs / 86_400);
  if (days >= 28 && days <= 31) return "month";
  if (days === 7) return "week";
  if (days === 1) return "day";
  return `${days} days`;
}
