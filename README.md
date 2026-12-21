# [buzzer]

Live in-game prediction markets. Prices move with every play, trades settle in milliseconds, and an AI oracle settles the result with on-chain evidence.

- **Live prices from the game itself.** A live oracle reads the game feed (score, clock, red cards, sets and games, the feed's own win probability) every few seconds, turns it into a fair price, and re-anchors the market maker inside an Ephemeral Rollup. Traders still move the price; the model pulls it back toward what the game says.
- **No wallet popups while you trade.** Accounts are delegated to a MagicBlock Ephemeral Rollup on Solana devnet. A 24 hour session key signs trades, so a bet lands in one tap.
- **AI-settled.** When the final whistle goes the oracle halts trading on-chain, resolves from the official result, and an independent auditor can challenge inside a dispute window. Evidence is hashed into the market.
- **Membership.** Opening positions needs an active pass, bought on-chain with test USD. Watching is free.
- **Replays.** When nothing is in play, finished NBA and NFL games play back over 25 minutes from their real play-by-play, so there is always something live to trade.

Football (Premier League, LaLiga, Serie A, Bundesliga, Super Lig, Champions League), NBA, NFL and tennis (ATP, WTA).

## How a price moves

```
ESPN scoreboard / play-by-play ──► live model ──► fair P(home wins)
                                                     │  blended 70/30 with the market price
                                                     ▼
                         reanchor(z, seq, halt) on the Ephemeral Rollup  (oracle key, zero fee)
                                                     │
                     pm-AMM price Φ(z) ◄── traders buy / sell with session keys
```

- Basketball and American football: final margin ~ Normal(lead + pre-game edge × time left, σ² × time left), blended with the feed's win probability.
- Football: remaining goals ~ Poisson, goal split calibrated so a 0-0 kickoff matches the bookmaker price; red cards shift the rates; a draw resolves NO.
- Tennis: set win probability from the pre-game price, current set from the game lead, then the best-of-3/5 recursion.

`agents/live/model.ts` holds all of it, with tests next to it.

## Repo

| Path | What |
|---|---|
| `program/` | Anchor program: pm-AMM markets, leverage, membership pass, live `reanchor`, rollup delegation, session keys |
| `lib/buzzer/` | Typed program client (PDAs, instruction builders, AMM math mirror) |
| `agents/` | Oracle, council and auditor agents; `agents/live/` live models, ESPN feed, replays, ticker |
| `convex/` | Backend: live oracle loop, market creator, indexer, crank, resolution, faucet, public API |
| `app/`, `components/` | Web app (Next.js) |
| `android/` | Native Android app (Kotlin, Jetpack Compose, Mobile Wallet Adapter) |

## Run

```bash
npm install
npm test                         # live model, feed and replay tests
cd program && npm test           # program unit tests + end-to-end flow in LiteSVM
npm run dev                      # web app
npx convex dev                   # backend
```

Program build without anchor's toolchain switch: `cd program && npm run build && npm run idl`.

Devnet setup (once): devnet only deploys SBPF v3, so build with the `program` workflow (agave 4.5) and run `npx tsx scripts/deploy-program.mts buzzer.so --url <rpc>`, then `npx tsx scripts/bootstrap.mts --house 100000 --pass 5`, then `node scripts/convex-env.mjs`.

Live: https://buzzer-markets.vercel.app and Android: [latest APK](https://github.com/enliven17/buzzer-markets/releases/latest) and program `yZUKaoPTHCX2MZmdrUim2EcoYjQJukz8YoWNAmnZ7Q9` on devnet.

Public API (no key): `GET /api/agent/v1/live`, `/markets`, `/market?id=`, `/account?owner=`; `POST /quote`, `/tx` (unsigned transactions for any wallet), `/faucet`.

