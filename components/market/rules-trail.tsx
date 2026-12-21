import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";

import { formatDateTime, shortHash } from "@/lib/format";
import type { Market, OracleEvent } from "@/lib/types";

const KIND: Record<OracleEvent["kind"], string> = {
  created: "Opened",
  closed: "Closed",
  proposed: "Result proposed",
  audited: "Audited",
  challenged: "Challenged",
  finalized: "Finalized",
  ruled: "Ruled",
};

/** Resolution rules, the source, and the oracle's evidence trail. */
export function RulesTrail({ market }: { market: Market }) {
  return (
    <section aria-labelledby="rules-title" className="flex flex-col gap-20">
      <div className="flex flex-col gap-12">
        <h2 id="rules-title" className="title">
          Rules
        </h2>
        <ul className="flex flex-col gap-8">
          {market.rules.map((r) => (
            <li key={r} className="subhead">
              {r}
            </li>
          ))}
        </ul>
        <p className="footnote text-secondary-label-aa">
          Source{" "}
          <a href={market.resolution.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-primary-label underline underline-offset-4 hover:opacity-80">
            {market.resolution.name}
            <ArrowUpRight size={12} aria-hidden />
          </a>{" "}
          · {market.resolution.field} · closes {formatDateTime(market.closeTime)}
        </p>
      </div>
      <div className="flex flex-col gap-12">
        <h3 className="body-semibold">Oracle trail</h3>
        {market.oracleTrail.length === 0 ? (
          <p className="subhead text-secondary-label-aa">Each oracle step lands here with a hash of its evidence.</p>
        ) : (
          <ol className="flex flex-col gap-12 border-l border-shading pl-16">
            {market.oracleTrail.map((e) => (
              <li key={`${e.t}-${e.kind}`} className="flex flex-col gap-2">
                <p className="subhead-semibold">
                  {KIND[e.kind]} <span className="footnote text-secondary-label-aa">· {e.agent} · {formatDateTime(e.t)}</span>
                </p>
                <p className="subhead text-secondary-label-aa">{e.note}</p>
                {e.evidenceHash && <p className="note-mono text-secondary-label-aa">evidence {shortHash(e.evidenceHash, 6)}</p>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
