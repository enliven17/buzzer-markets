// Guards from 0b19c92 against a compiled program in LiteSVM: session fill band,
// two-sided liquidation health, pass stacking cap.
// Run from program/: tsx tests/guards.test.ts
// BUZZER_SO picks the binary (relative to tests/). To test what devnet runs:
//   solana program dump yZUKaoPTHCX2MZmdrUim2EcoYjQJukz8YoWNAmnZ7Q9 target/devnet/buzzer.so -u devnet
//   solana program dump KeyspM2ssCJbqUhQ4k7sveSiY4WjnYsrXkC8oDbwde5 target/devnet/session-keys.so -u devnet
//   BUZZER_SO=../target/devnet/buzzer.so tsx tests/guards.test.ts

import { strict as assert } from "node:assert";
import { Svm } from "./svm";
import { Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, TransactionInstruction } from "@solana/web3.js";
import {
  MINT_SIZE,
  createAssociatedTokenAccountInstruction,
  createInitializeMint2Instruction,
  createMintToInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { PROGRAM_ID, SESSION_PROGRAM_ID, SIDE, activePositions, decodeMarket, decodeUser, ix, marketPda, sessionTokenPda, userPda } from "../../lib/buzzer/client";
import { sessionInstruction } from "../../lib/session";
import * as amm from "../../lib/buzzer/math";

const USDC = 1_000_000n;
const svm = new Svm();
await svm.addProgram(PROGRAM_ID, process.env.BUZZER_SO ?? "../target/deploy/buzzer.so");
await svm.addProgram(SESSION_PROGRAM_ID, process.env.SESSION_SO ?? "../target/devnet/session-keys.so");

const [admin, creator, oracle, auditor, alice, whale, keeper, mintKp, sessionKp] = Array.from({ length: 9 }, () => Keypair.generate());
await svm.setTime(1_767_000_000n); // a real clock: mark_t == 0 means "unset"
for (const k of [admin, creator, oracle, auditor, alice, whale, keeper]) await svm.airdrop(k.publicKey, 10 * LAMPORTS_PER_SOL);
const send = (payer: Keypair, ixs: TransactionInstruction[], signers: Keypair[] = []) => svm.send(payer, ixs, signers);

let passed = 0;
async function fails(label: string, f: () => Promise<unknown>, needle: string) {
  try {
    await f();
  } catch (e) {
    assert.ok(String(e).includes(needle), `${label}: expected "${needle}" in ${String(e).slice(0, 1500)}`);
    console.log(`ok ${label} (${needle})`);
    passed++;
    return;
  }
  assert.fail(`${label}: expected failure`);
}
async function succeeds(label: string, f: () => Promise<unknown>) {
  await f();
  console.log(`ok ${label}`);
  passed++;
}
const market = async (id: bigint) => decodeMarket(await svm.account(marketPda(id)));
const user = async (k: Keypair) => decodeUser(await svm.account(userPda(k.publicKey)));
const yes = async (id: bigint) => amm.priceOf((await market(id)).z, 0);
const markYes = async (id: bigint) => amm.priceOf((await market(id)).mark_z, 0);

// ── Mint, protocol, funded users ─────────────────────────────────────────
const mint = mintKp.publicKey;
await send(
  admin,
  [
    SystemProgram.createAccount({ fromPubkey: admin.publicKey, newAccountPubkey: mint, lamports: await svm.rent(MINT_SIZE), space: MINT_SIZE, programId: new PublicKey("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA") }),
    createInitializeMint2Instruction(mint, 6, admin.publicKey, null),
  ],
  [mintKp],
);
const ata = (k: Keypair) => getAssociatedTokenAddressSync(mint, k.publicKey);
for (const k of [admin, alice, whale]) {
  await send(admin, [createAssociatedTokenAccountInstruction(admin.publicKey, ata(k), k.publicKey, mint), createMintToInstruction(mint, ata(k), admin.publicKey, 1_000_000n * USDC)]);
}
await send(admin, [ix.initialize({ admin: admin.publicKey, usdcMint: mint, creator: creator.publicKey, oracle: oracle.publicKey, auditor: auditor.publicKey })]);
await send(admin, [ix.houseDeposit({ admin: admin.publicKey, adminToken: ata(admin), amount: 100_000n * USDC })]);
for (const k of [alice, whale]) await send(k, [ix.initUser(k.publicKey), ix.deposit({ owner: k.publicKey, ownerToken: ata(k), amount: 100_000n * USDC })]);

const qh = new Uint8Array(32).fill(7);
const createMarket = async (id: bigint, z0: number, subsidy: bigint, lend: bigint) =>
  send(creator, [ix.createMarket({ creator: creator.publicKey, marketId: id, category: 0, questionHash: qh, rulesHash: qh, closeTime: (await svm.now()) + 3n * 86_400n, z0, subsidy, lend })]);
const open = (signer: Keypair, owner: Keypair, id: bigint, side: number, margin: bigint, levBps = 10_000n, sessionToken?: PublicKey) =>
  send(signer, [ix.openPosition({ signer: signer.publicKey, authority: owner.publicKey, marketId: id, side, margin, levBps, minShares: 0n, sessionToken })]);

// ── 1. Session fills must land within 30 points of the mark ──────────────
await createMarket(1n, 0, 500n * USDC, 0n);
await send(alice, [sessionInstruction(alice.publicKey, sessionKp.publicKey, Number(await svm.now()) + 3600)], [sessionKp]);
const token = sessionTokenPda(sessionKp.publicKey, alice.publicKey);
await succeeds("session buy near the mark fills", () => open(sessionKp, alice, 1n, SIDE.YES, USDC, 10_000n, token));
for (let i = 0; i < 30 && (await yes(1n)) < 0.9; i++) await open(whale, whale, 1n, SIDE.YES, 500n * USDC);
console.log(`   market 1 after push: YES ${(await yes(1n)).toFixed(3)}, mark ${(await markYes(1n)).toFixed(3)}`);
assert.ok((await yes(1n)) - (await markYes(1n)) > 0.3, "push must open a >30 point gap");
await fails("session buy >30 points above the mark", () => open(sessionKp, alice, 1n, SIDE.YES, USDC, 10_000n, token), "Slippage");
await succeeds("wallet-signed buy at the same price still fills", () => open(alice, alice, 1n, SIDE.YES, USDC));

// ── 2. Liquidation needs both the mark and the current price underwater ──
await createMarket(2n, 0.3, 2_000n * USDC, 5_000n * USDC);
await open(alice, alice, 2n, SIDE.YES, 50n * USDC, 40_000n);
const alicePos = async () => activePositions(await user(alice)).find((p) => p.market_id === 2n)!;
for (let i = 0; i < 20; i++) {
  const p = await alicePos();
  if (amm.isLiquidatableAtMark((await market(2n)).z, 500, 0, Number(p.shares), Number(p.debt))) break;
  await open(whale, whale, 2n, SIDE.NO, 150n * USDC);
}
await svm.setTime((await svm.now()) + 1800n); // the mark catches up with the dump
// The whale sells back at once: the current price recovers, the 5-minute mark has not.
await send(whale, [ix.closePosition({ signer: whale.publicKey, authority: whale.publicKey, marketId: 2n, side: SIDE.NO, fractionBps: 10_000n, minOut: 0n })]);
const m2 = await market(2n);
const p2 = await alicePos();
const pool2 = { z: m2.z, l: m2.l, feeBps: m2.params.fee_bps, mmBps: m2.params.mm_bps };
const atMark = amm.isLiquidatableAtMark(m2.mark_z, m2.params.mm_bps, 0, Number(p2.shares), Number(p2.debt), Number(p2.accrued));
const atPrice = amm.isLiquidatable(pool2, 0, Number(p2.shares), Number(p2.debt), Number(p2.accrued));
console.log(`   market 2 after swing back: YES ${amm.priceOf(m2.z, 0).toFixed(3)}, mark ${amm.priceOf(m2.mark_z, 0).toFixed(3)}, underwater at mark=${atMark} at price=${atPrice}`);
assert.ok(atMark && !atPrice, "scenario needs mark underwater and price healthy");
await fails("liquidate with mark underwater but price healthy", () => send(keeper, [ix.liquidate({ payer: keeper.publicKey, owner: alice.publicKey, marketId: 2n, side: SIDE.YES })]), "Healthy");

// ── 3. A pass cannot be extended past 12 periods ahead ───────────────────
await send(admin, [ix.setPass({ admin: admin.publicKey, price: 0n, secs: 30n * 86_400n })]);
await succeeds("free pass for 12 periods", () => send(alice, [ix.buyPass({ owner: alice.publicKey, ownerToken: ata(alice), periods: 12 })]));
await fails("extending a 12-period pass by 1", () => send(alice, [ix.buyPass({ owner: alice.publicKey, ownerToken: ata(alice), periods: 1 })]), "InvalidParams");
await fails("fresh pass for 13 periods", () => send(whale, [ix.buyPass({ owner: whale.publicKey, ownerToken: ata(whale), periods: 13 })]), "InvalidParams");

console.log(`ok: ${passed} guard checks passed`);
svm.close();
