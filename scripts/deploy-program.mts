// Deploys (or upgrades) the program through the upgradeable loader directly.
// Older solana CLIs can't parse SBPF v3 ELFs, and devnet only accepts v3 since SIMD-0500,
// so this only talks to the chain and lets the loader verify the ELF.
//
// Run:  npx tsx scripts/deploy-program.mts program/target/deploy/buzzer.so [--program .keys/program.json] [--keypair .keys/admin.json]

import { readFileSync } from "node:fs";
import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  PublicKey,
  SYSVAR_CLOCK_PUBKEY,
  SYSVAR_RENT_PUBKEY,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";

const LOADER = new PublicKey("BPFLoaderUpgradeab1e11111111111111111111111");
const CHUNK = 900;

const arg = (k: string, d?: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const load = (p: string) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(readFileSync(p, "utf8"))));

const elf = readFileSync(process.argv[2]);
const payer = load(arg("keypair", ".keys/admin.json")!);
const program = load(arg("program", ".keys/program.json")!);
const conn = new Connection(arg("url", "https://api.devnet.solana.com")!, "confirmed");
const [programData] = PublicKey.findProgramAddressSync([program.publicKey.toBuffer()], LOADER);
const priority = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 20_000 });

const u32 = (n: number) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};
const u64 = (n: number) => {
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(BigInt(n));
  return b;
};

let hash = { value: "", at: 0 };
async function blockhash() {
  if (Date.now() - hash.at > 20_000) hash = { value: (await conn.getLatestBlockhash()).blockhash, at: Date.now() };
  return hash.value;
}

async function send(ixs: TransactionInstruction[], signers: Keypair[]) {
  const tx = new Transaction().add(priority, ...ixs);
  tx.feePayer = payer.publicKey;
  for (let attempt = 0; ; attempt++) {
    try {
      tx.recentBlockhash = await blockhash();
      tx.signatures = [];
      tx.sign(payer, ...signers);
      const sig = await conn.sendRawTransaction(tx.serialize());
      await conn.confirmTransaction(sig, "confirmed");
      return sig;
    } catch (e) {
      if (attempt >= 8) throw e;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** Math.min(attempt, 4)));
    }
  }
}

// Buffer: UpgradeableLoaderState::Buffer header is 37 bytes (tag u32, Option<Pubkey>).
const buffer = Keypair.generate();
const bufferSize = 37 + elf.length;
await send(
  [
    SystemProgram.createAccount({
      fromPubkey: payer.publicKey,
      newAccountPubkey: buffer.publicKey,
      space: bufferSize,
      lamports: await conn.getMinimumBalanceForRentExemption(bufferSize),
      programId: LOADER,
    }),
    new TransactionInstruction({
      programId: LOADER,
      keys: [
        { pubkey: buffer.publicKey, isSigner: false, isWritable: true },
        { pubkey: payer.publicKey, isSigner: false, isWritable: false },
      ],
      data: u32(0),
    }),
  ],
  [buffer],
);
console.log(`buffer ${buffer.publicKey.toBase58()} (${elf.length} bytes)`);

const offsets = Array.from({ length: Math.ceil(elf.length / CHUNK) }, (_, i) => i * CHUNK);
const write = (off: number) =>
  send(
    [
      new TransactionInstruction({
        programId: LOADER,
        keys: [
          { pubkey: buffer.publicKey, isSigner: false, isWritable: true },
          { pubkey: payer.publicKey, isSigner: true, isWritable: false },
        ],
        data: Buffer.concat([u32(1), u32(off), u64(Math.min(CHUNK, elf.length - off)), elf.subarray(off, off + CHUNK)]),
      }),
    ],
    [],
  );
for (let i = 0; i < offsets.length; i += 6) {
  await Promise.all(offsets.slice(i, i + 6).map(write));
  process.stdout.write(`\rwritten ${Math.min(i + 6, offsets.length)}/${offsets.length}`);
}
console.log();

const existing = await conn.getAccountInfo(program.publicKey);
if (!existing) {
  const sig = await send(
    [
      SystemProgram.createAccount({
        fromPubkey: payer.publicKey,
        newAccountPubkey: program.publicKey,
        space: 36,
        lamports: await conn.getMinimumBalanceForRentExemption(36),
        programId: LOADER,
      }),
      new TransactionInstruction({
        programId: LOADER,
        keys: [
          { pubkey: payer.publicKey, isSigner: true, isWritable: true },
          { pubkey: programData, isSigner: false, isWritable: true },
          { pubkey: program.publicKey, isSigner: false, isWritable: true },
          { pubkey: buffer.publicKey, isSigner: false, isWritable: true },
          { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false },
          { pubkey: SYSVAR_CLOCK_PUBKEY, isSigner: false, isWritable: false },
          { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
          { pubkey: payer.publicKey, isSigner: true, isWritable: false },
        ],
        data: Buffer.concat([u32(2), u64(elf.length)]),
      }),
    ],
    [program],
  );
  console.log(`deployed ${program.publicKey.toBase58()} ${sig}`);
} else {
  const sig = await send(
    [
      new TransactionInstruction({
        programId: LOADER,
        keys: [
          { pubkey: programData, isSigner: false, isWritable: true },
          { pubkey: program.publicKey, isSigner: false, isWritable: true },
          { pubkey: buffer.publicKey, isSigner: false, isWritable: true },
          { pubkey: payer.publicKey, isSigner: false, isWritable: true },
          { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false },
          { pubkey: SYSVAR_CLOCK_PUBKEY, isSigner: false, isWritable: false },
          { pubkey: payer.publicKey, isSigner: true, isWritable: false },
        ],
        data: u32(3),
      }),
    ],
    [],
  );
  console.log(`upgraded ${program.publicKey.toBase58()} ${sig}`);
}
