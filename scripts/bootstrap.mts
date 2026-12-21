// One-time devnet setup after `solana program deploy`:
//   1. creates role keypairs in .keys/ (creator, oracle, auditor, crank) if missing
//   2. funds them with SOL from the admin wallet
//   3. initializes Config with those roles and the pinned ER validator
//   4. creates the test USD mint (admin = mint authority, also the faucet key) unless --mint is given
//   5. sets the membership pass price and mints + deposits House liquidity
//
// Run:  npx tsx scripts/bootstrap.mts --house 100000 --pass 5
// Admin = the Solana CLI wallet (ADMIN_KEYPAIR or ~/.config/solana/id.json).

import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import {
  MINT_SIZE,
  TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountIdempotentInstruction,
  createInitializeMint2Instruction,
  createMintToInstruction,
  getAssociatedTokenAddressSync,
  getMinimumBalanceForRentExemptMint,
} from "@solana/spl-token";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { DEFAULT_PARAMS, ENDPOINTS, ER_VALIDATOR, configPda, decodeConfig, ix } from "../lib/buzzer/client";

const arg = (k: string, d?: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const conn = new Connection(process.env.SOLANA_RPC ?? ENDPOINTS.base, "confirmed");
const load = (p: string) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(p, "utf8"))));
const adminPath = process.env.ADMIN_KEYPAIR ?? join(".keys", "admin.json");
const admin = load(adminPath);

mkdirSync(".keys", { recursive: true });
function role(name: string): Keypair {
  const p = join(".keys", `${name}.json`);
  if (!existsSync(p)) writeFileSync(p, JSON.stringify([...Keypair.generate().secretKey]), { mode: 0o600 });
  return load(p);
}
const roles = { creator: role("creator"), oracle: role("oracle"), auditor: role("auditor"), crank: role("crank") };

async function send(tx: Transaction, signers: Keypair[]) {
  tx.feePayer = admin.publicKey;
  tx.recentBlockhash = (await conn.getLatestBlockhash()).blockhash;
  tx.sign(admin, ...signers);
  const sig = await conn.sendRawTransaction(tx.serialize());
  await conn.confirmTransaction(sig, "confirmed");
  return sig;
}

console.log(`admin ${admin.publicKey.toBase58()}`);
for (const [name, kp] of Object.entries(roles)) {
  const bal = await conn.getBalance(kp.publicKey);
  console.log(`${name.padEnd(8)} ${kp.publicKey.toBase58()} ${(bal / LAMPORTS_PER_SOL).toFixed(3)} SOL`);
  if (bal < 0.3 * LAMPORTS_PER_SOL) {
    await send(new Transaction().add(SystemProgram.transfer({ fromPubkey: admin.publicKey, toPubkey: kp.publicKey, lamports: 0.5 * LAMPORTS_PER_SOL })), []);
  }
}

const existing = await conn.getAccountInfo(configPda());
let usdcMint: PublicKey;
if (existing) usdcMint = decodeConfig(existing.data).usdc_mint;
else if (arg("mint")) usdcMint = new PublicKey(arg("mint")!);
else {
  const mintKp = Keypair.generate();
  await send(
    new Transaction().add(
      SystemProgram.createAccount({
        fromPubkey: admin.publicKey,
        newAccountPubkey: mintKp.publicKey,
        space: MINT_SIZE,
        lamports: await getMinimumBalanceForRentExemptMint(conn),
        programId: TOKEN_PROGRAM_ID,
      }),
      createInitializeMint2Instruction(mintKp.publicKey, 6, admin.publicKey, null),
    ),
    [mintKp],
  );
  usdcMint = mintKp.publicKey;
  console.log(`test USD mint ${usdcMint.toBase58()} (set NEXT_PUBLIC_USD_MINT and USD_MINT to this)`);
}
if (!existing) {
  const sig = await send(
    new Transaction().add(
      ix.initialize({
        admin: admin.publicKey,
        usdcMint,
        creator: roles.creator.publicKey,
        oracle: roles.oracle.publicKey,
        auditor: roles.auditor.publicKey,
        validator: ER_VALIDATOR,
        params: { ...DEFAULT_PARAMS, min_trade: BigInt(Math.round(Number(arg("min-trade", "0.1")) * 1e6)) },
      }),
    ),
    [],
  );
  console.log(`initialized ${sig}`);
} else {
  console.log("config exists, skipping initialize");
}

const house = Number(arg("house", "0"));
if (house > 0) {
  const adminToken = getAssociatedTokenAddressSync(usdcMint, admin.publicKey);
  const micro = BigInt(Math.round(house * 1e6));
  await send(
    new Transaction().add(
      createAssociatedTokenAccountIdempotentInstruction(admin.publicKey, adminToken, admin.publicKey, usdcMint),
      createMintToInstruction(usdcMint, adminToken, admin.publicKey, micro),
    ),
    [],
  );
  const sig = await send(new Transaction().add(ix.houseDeposit({ admin: admin.publicKey, adminToken, amount: BigInt(Math.round(house * 1e6)) })), []);
  console.log(`house +${house} USDC ${sig}`);
}

const pass = arg("pass");
if (pass !== undefined) {
  const price = BigInt(Math.round(Number(pass) * 1e6));
  const sig = await send(new Transaction().add(ix.setPass({ admin: admin.publicKey, price, secs: BigInt(Number(arg("pass-days", "30")) * 86_400) })), []);
  console.log(`pass ${pass} USD / ${arg("pass-days", "30")} days ${sig}`);
}

const cfg = decodeConfig((await conn.getAccountInfo(configPda()))!.data);
console.log(`house free ${Number(cfg.house_free) / 1e6} USDC, next market ${cfg.next_market_id}`);
