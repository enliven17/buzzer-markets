"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import { WalletButton } from "@/components/app/wallet-button";
import { SetupTrading } from "@/components/onboarding/setup-trading";
import { buttonClass } from "@/components/ui/button";
import { NumberTicker } from "@/components/ui/number-ticker";
import { TxLink } from "@/components/ui/tx-link";
import { useBuzzerAccount } from "@/hooks/use-buzzer-account";
import { useLiveMarketList } from "@/hooks/use-convex-live";
import { useLiveMarkets } from "@/hooks/use-live-market";
import { useNow } from "@/hooks/use-now";
import { useMounted } from "@/hooks/use-sports";
import { activePositions } from "@/lib/buzzer";
import type { BoardItem } from "@/lib/data";
import { formatUsd } from "@/lib/format";
import type { Game } from "@/lib/games";
import { type PositionRow as Row, toPosition, toRow } from "@/lib/positions";
import type { TradeResult, TxLink as TxLinkData } from "@/lib/trade";
import { claimPosition, closePosition } from "@/lib/trade-lazy";
import type { Market, Position } from "@/lib/types";

import { FundsCard } from "./funds-card";
import { MembershipStatus } from "./membership-status";
import { PositionRow } from "./position-row";

const usd = (micro: bigint) => Number(micro) / 1e6;
const cents = (c: number) => formatUsd(c / 100);

export function PortfolioView({ markets: seed, demoPositions, board, serverNow }: { markets: Market[]; demoPositions: Position[]; board: BoardItem[]; serverNow: number }) {
  const mounted = useMounted();
  const { snap, wallet, ready, reload, connected, error: readError } = useBuzzerAccount();
  const now = useNow(30_000) ?? serverNow;
  const markets = useLiveMarketList(seed);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; error: boolean; tx?: TxLinkData } | null>(null);

  // Board rows join each game with its market, whose id is the chain id positions use.
  const games = useMemo(() => new Map<string, Game>(board.flatMap((b) => (b.market ? [[b.market.id, b.game] as const] : []))), [board]);
  const known = useMemo(() => new Map(markets.map((m) => [m.id, m])), [markets]);
  const chain = useMemo(() => (snap?.user ? activePositions(snap.user) : []), [snap]);
  const lives = useLiveMarkets(useMemo(() => chain.map((p) => String(p.market_id)), [chain]));

  const demo = mounted && !connected && demoPositions.length > 0;
  // shortcut: positions in markets outside markets.list (old settled ones) are not shown; fetch them by id if that matters.
  const rows = useMemo<Row[]>(() => {
    if (demo) return demoPositions.flatMap((p) => (known.has(p.marketId) ? [toRow(p, known.get(p.marketId)!, undefined, true)] : []));
    return chain.flatMap((p) => {
      const id = String(p.market_id);
      const m = known.get(id);
      const live = lives[id];
      return m ? [toRow(toPosition(p, live?.account.params.fee_bps ?? 50), m, live, false)] : [];
    });
  }, [demo, demoPositions, chain, known, lives]);

  const balance = usd(snap?.user?.balance ?? 0n);
  const inPositions = rows.reduce((s, r) => s + (r.claimable ?? Math.max(0, r.view.equity)), 0);
  const total = (demo ? 0 : balance) + inPositions;

  const act = async (row: Row, kind: "close" | "claim") => {
    if (!wallet || !snap || row.demo) return;
    setBusyKey(row.key);
    setMsg(null);
    const live = lives[row.position.marketId];
    const data = chain.find((p) => String(p.market_id) === row.position.marketId && (p.side === 0 ? "yes" : "no") === row.position.side);
    const r: TradeResult =
      kind === "claim"
        ? await claimPosition({ wallet, snap, marketId: BigInt(row.position.marketId) })
        : live && data
          ? await closePosition({ wallet, snap, live, position: data })
          : { ok: false, error: "The pool is still loading. Try again in a moment." };
    setBusyKey(null);
    void reload();
    if (!r.ok) return setMsg({ text: r.error, error: true, tx: r.tx });
    setMsg({ text: kind === "claim" ? `Claimed ${formatUsd(row.claimable ?? 0)}.` : `Sold for about ${formatUsd(Math.max(0, row.view.equity))}.`, error: false, tx: r.tx });
  };

  return (
    <div className="mx-auto flex max-w-feed flex-col gap-32">
      <section aria-labelledby="balance-title" className="flex flex-col gap-8">
        <h1 id="balance-title" className="super-title">
          [portfolio]
        </h1>
        <NumberTicker value={Math.round(total * 100)} format={cents} className="display" />
        <p className="subhead tabular text-secondary-label-aa">
          {demo ? "Sample positions. Connect a wallet to see yours." : `Trading balance ${formatUsd(balance)}, in positions ${formatUsd(inPositions)}`}
        </p>
        {readError && <p className="footnote text-down-text">{readError}</p>}
        {mounted && !connected && <WalletButton className="mt-8 self-start" label="Connect wallet" />}
      </section>

      <section aria-labelledby="positions-title" className="flex flex-col gap-12">
        <h2 id="positions-title" className="title flex items-baseline gap-8">
          Positions <span className="footnote tabular text-secondary-label-aa">{rows.length}</span>
        </h2>
        <div aria-live="polite" className={msg ? "flex flex-col gap-4" : "sr-only"}>
          {msg && <p className={msg.error ? "footnote text-down-text" : "footnote text-up-text"}>{msg.text}</p>}
          {msg?.tx && <TxLink tx={msg.tx} />}
        </div>
        {rows.length === 0 ? (
          <Empty reading={connected && !snap} />
        ) : (
          <ul className="flex flex-col gap-8">
            {rows.map((r) => (
              <PositionRow key={r.key} row={r} game={games.get(r.market.id)} busy={busyKey === r.key} onClose={() => act(r, "close")} onClaim={() => act(r, "claim")} />
            ))}
          </ul>
        )}
      </section>

      {connected &&
        snap &&
        (ready ? (
          <FundsCard snap={snap} wallet={wallet} onDone={() => void reload()} />
        ) : (
          <div className="rounded-20 bg-secondary-background-dark p-24">
            <SetupTrading key={snap.owner.toBase58()} snap={snap} wallet={wallet} onDone={() => void reload()} />
          </div>
        ))}
      {connected && snap && <MembershipStatus expires={snap.passExpires} now={now} />}
    </div>
  );
}

function Empty({ reading }: { reading: boolean }) {
  return (
    <div className="flex flex-col items-center gap-12 rounded-24 border border-shading px-24 py-48 text-center">
      <span aria-hidden className="h-[84px] w-[84px] rounded-12 border-2 border-dashed border-border" />
      <p className="title">{reading ? "Reading your account" : "No positions yet"}</p>
      <p className="subhead text-secondary-label-aa">Pick a market and make your first call.</p>
      <Link href="/live" className={buttonClass({ className: "mt-8" })}>
        Browse markets
      </Link>
    </div>
  );
}
