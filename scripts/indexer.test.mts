// Indexer cursor walk (convex/indexer.ts newEvents): more than 100 signatures between ticks must not lose trades.
import { test } from "node:test";
import { strict as assert } from "node:assert";
import type { Connection } from "@solana/web3.js";
import { newEvents } from "../convex/indexer";

type Sig = { signature: string; err: unknown };

/** getSignaturesForAddress semantics: newest first, `before`/`until` exclusive, at most `limit`. */
function fakeChain(missOnce = new Set<string>()) {
  const sigs: Sig[] = []; // oldest first
  let n = 0;
  const conn = {
    async getSignaturesForAddress(_pk: unknown, o: { limit: number; before?: string; until?: string }) {
      const newest = [...sigs].reverse();
      let start = 0;
      if (o.before) start = newest.findIndex((s) => s.signature === o.before) + 1;
      const out: Sig[] = [];
      for (const s of newest.slice(start)) {
        if (s.signature === o.until || out.length === o.limit) break;
        out.push(s);
      }
      return out;
    },
    async getTransaction(sig: string) {
      if (missOnce.delete(sig)) return null;
      return { meta: { logMessages: [] } };
    },
  } as unknown as Connection;
  const land = (k: number, err = false) => {
    for (let i = 0; i < k; i++) sigs.push({ signature: `s${n++}`, err: err ? { fail: 1 } : null });
  };
  return { conn, land, sigs };
}

async function drain(conn: Connection, cursor: string | null, between = (_tick: number) => {}) {
  let gap: { before: string; head: string } | null = null;
  const seen = new Set<string>();
  for (let tick = 0; tick < 50; tick++) {
    const r = await newEvents(conn, 1, cursor, gap);
    r.out.forEach((o) => seen.add(o.sig));
    const idle = !r.gap && !gap && r.cursor === cursor && !r.out.length;
    cursor = r.cursor;
    gap = r.gap;
    if (idle) return { seen, cursor, ticks: tick };
    between(tick);
  }
  throw new Error("walk never settled");
}

test("250 signatures in one gap plus more landing mid-walk are all read once the walk settles", async () => {
  const c = fakeChain();
  c.land(5);
  const cursor = c.sigs[4].signature;
  c.land(250);
  const r = await drain(c.conn, cursor, (t) => t < 3 && c.land(30));
  const expected = c.sigs.slice(5).map((s) => s.signature);
  assert.deepEqual([...expected].filter((s) => !r.seen.has(s)), []);
  assert.equal(r.cursor, c.sigs[c.sigs.length - 1].signature);
});

test("a fresh market with over 100 signatures pages back to the first one", async () => {
  const c = fakeChain();
  c.land(160);
  const r = await drain(c.conn, null);
  assert.equal(r.seen.size, 160);
  assert.equal(r.cursor, "s159");
});

test("a transient getTransaction miss mid-walk retries instead of skipping", async () => {
  const c = fakeChain(new Set(["s40", "s130"]));
  c.land(1);
  c.land(180);
  const r = await drain(c.conn, "s0");
  assert.equal(r.seen.size, 180);
  assert.ok(r.seen.has("s40") && r.seen.has("s130"));
});

test("failed transactions advance the cursor without events", async () => {
  const c = fakeChain();
  c.land(1);
  c.land(120, true);
  c.land(10);
  const r = await drain(c.conn, "s0");
  assert.equal(r.seen.size, 10);
  assert.equal(r.cursor, "s130");
});
