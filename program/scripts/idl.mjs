// Assembles the IDL from `cargo test --features idl-build __anchor_private_print_idl`
// output (what `anchor idl build` does), so the IDL builds without anchor's toolchain switch.
import { readFileSync, writeFileSync } from "node:fs";

const [, , input, output] = process.argv;
const text = readFileSync(input, "utf8");
const blocks = [...text.matchAll(/--- IDL begin (\w+) ---\r?\n([\s\S]*?)\r?\n--- IDL end \1 ---/g)].map((m) => ({ kind: m[1], body: m[2] }));
const get = (k) => blocks.filter((b) => b.kind === k).map((b) => JSON.parse(b.body));
const [program] = get("program");
if (!program) throw new Error("no program block");
const rawAddress = JSON.parse(blocks.find((b) => b.kind === "address")?.body ?? "null");
const address = typeof rawAddress === "string" && rawAddress.startsWith("\"") ? JSON.parse(rawAddress) : rawAddress;
const types = new Map((program.types ?? []).map((t) => [t.name, t]));
const events = [];
for (const e of get("event")) {
  events.push(e.event);
  for (const t of e.types ?? []) types.set(t.name, t);
}
const errors = get("errors")[0] ?? [];
const idl = {
  address,
  metadata: program.metadata,
  instructions: program.instructions,
  accounts: program.accounts ?? [],
  events: events.sort((a, b) => a.name.localeCompare(b.name)),
  errors,
  types: [...types.values()].sort((a, b) => a.name.localeCompare(b.name)),
  constants: get("constants")[0] ?? program.constants ?? [],
};
// Like the anchor CLI: `crate::module::Type` -> `Type` (names here are unique).
const out = JSON.stringify(idl, null, 2).replace(/"(?:[a-z_][a-z0-9_]*::)+([A-Za-z0-9_]+)"/g, '"$1"');
writeFileSync(output, out + "\n");
console.log(`idl: ${idl.instructions.length} ix, ${idl.accounts.length} accounts, ${idl.events.length} events, ${idl.errors.length} errors`);
