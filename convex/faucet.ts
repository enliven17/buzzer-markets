"use node";
// Devnet faucet: mints test USD (the program's collateral mint) to a wallet and
// tops it up with a little SOL for base-layer fees. Rate limited per wallet and per hour overall.

import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { LAMPORTS_PER_SOL, PublicKey, SystemProgram } from "@solana/web3.js";
import { createAssociatedTokenAccountIdempotentInstruction, createMintToInstruction, getAssociatedTokenAddressSync } from "@solana/spl-token";
import { baseConnection, fetchConfig, keypairFromEnv, sendIxs } from "../lib/buzzer/server";

const DRIP = BigInt(Number(process.env.FAUCET_USD ?? 100) * 1e6);
const SOL_FLOOR = 0.01 * LAMPORTS_PER_SOL;
const SOL_DRIP = 0.02 * LAMPORTS_PER_SOL;
// shortcut: apiAgents.cleanup drops rate rows after 10 min, so the window cannot be longer; add a faucet table if abuse shows up.
const WINDOW_MS = 10 * 60_000;
/** Drips per hour across all wallets. */
const PER_HOUR = Number(process.env.FAUCET_PER_HOUR ?? 100);
/** The authority keeps this much SOL for its own fees; below it the faucet is shut. */
const AUTHORITY_FLOOR = 1 * LAMPORTS_PER_SOL;

export const drip = internalAction({
  args: { owner: v.string() },
  handler: async (ctx, { owner }) => {
    if (!process.env.FAUCET_SECRET) throw new Error("faucet not configured");
    const to = new PublicKey(owner);
    const authority = keypairFromEnv("FAUCET_SECRET");
    const conn = baseConnection();
    if ((await conn.getBalance(authority.publicKey)) < AUTHORITY_FLOOR) throw new Error("faucet is empty, try again later");
    const limited = await ctx.runMutation(internal.apiAgents.faucetHit, { key: `faucet:${owner}`, windowMs: WINDOW_MS, perHour: PER_HOUR });
    if (limited === "wallet") throw new Error("faucet: one drip per 10 minutes per wallet");
    if (limited === "global") throw new Error("faucet: hourly limit reached, try again later");
    const cfg = await fetchConfig(conn);
    if (!cfg) throw new Error("program not initialized");
    const ata = getAssociatedTokenAddressSync(cfg.usdc_mint, to);
    const ixs = [
      createAssociatedTokenAccountIdempotentInstruction(authority.publicKey, ata, to, cfg.usdc_mint),
      createMintToInstruction(cfg.usdc_mint, ata, authority.publicKey, DRIP),
    ];
    const sol = await conn.getBalance(to);
    if (sol < SOL_FLOOR) ixs.push(SystemProgram.transfer({ fromPubkey: authority.publicKey, toPubkey: to, lamports: SOL_DRIP }));
    const sig = await sendIxs(conn, authority, ixs);
    return { sig, usd: Number(DRIP) / 1e6, sol: sol < SOL_FLOOR ? SOL_DRIP / LAMPORTS_PER_SOL : 0 };
  },
});
