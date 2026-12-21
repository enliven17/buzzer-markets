// Devnet faucet (Convex HTTP action): 100 test USD plus a little SOL, one drip per 10 minutes per wallet.

const SITE = process.env.NEXT_PUBLIC_CONVEX_SITE_URL;

export const FAUCET_ENABLED = Boolean(SITE);

export type FaucetResult = { ok: true; usd: number; sol: number } | { ok: false; error: string };

export async function requestFaucet(owner: string): Promise<FaucetResult> {
  if (!SITE) return { ok: false, error: "The faucet is not configured here." };
  try {
    const res = await fetch(`${SITE.replace(/\/$/, "")}/api/agent/v1/faucet`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ owner }),
    });
    const body = (await res.json().catch(() => null)) as { ok?: boolean; usd?: number; sol?: number; error?: string } | null;
    if (!res.ok || !body?.ok) {
      const error = body?.error ?? "";
      if (/per 10 minutes|rate limited/i.test(error)) return { ok: false, error: "You already got test funds. Try again in 10 minutes." };
      return { ok: false, error: "The faucet is busy. Try again in a minute." };
    }
    return { ok: true, usd: Number(body.usd ?? 0), sol: Number(body.sol ?? 0) };
  } catch {
    return { ok: false, error: "Could not reach the faucet. Check your connection." };
  }
}
