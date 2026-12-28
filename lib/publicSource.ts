import { cached } from "./cache";
import { hlCandles, hlInfo, mapLimit, traded, type AssetCtx, type PerpMeta, type SpotMeta } from "./hyperliquid";
import { computeFromCandles, DAY } from "./metrics";
import type { Candle, Listing, Market } from "./types";

const PERP_CANDIDATES = 26;
const SPOT_CANDIDATES = 40;
const KEEP_PER_MARKET = 30;

type Candidate = { market: Market; coin: string; name: string; quote: string; delisted: boolean };

async function candidates(): Promise<Candidate[]> {
  const [meta, spot] = await Promise.all([
    hlInfo<PerpMeta>({ type: "meta" }),
    hlInfo<SpotMeta>({ type: "spotMeta" }),
  ]);
  const perps: Candidate[] = meta.universe
    .filter((u) => !u.name.includes(":") && !u.name.startsWith("#"))
    .slice(-PERP_CANDIDATES)
    .map((u) => ({ market: "perp" as const, coin: u.name, name: u.name, quote: "USD", delisted: !!u.isDelisted }));
  const tok = new Map(spot.tokens.map((t) => [t.index, t.name]));
  const spots: Candidate[] = spot.universe
    .filter((p) => tok.get(p.tokens[1]) === "USDC")
    .sort((a, b) => b.index - a.index)
    .slice(0, SPOT_CANDIDATES)
    .map((p) => ({ market: "spot" as const, coin: p.name, name: tok.get(p.tokens[0]) || p.name, quote: "USDC", delisted: false }));
  return [...perps, ...spots];
}

async function currentPrices(): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  try {
    const [pm, sm] = await Promise.all([
      hlInfo<[PerpMeta, AssetCtx[]]>({ type: "metaAndAssetCtxs" }),
      hlInfo<[SpotMeta, (AssetCtx & { coin?: string })[]]>({ type: "spotMetaAndAssetCtxs" }),
    ]);
    pm[0].universe.forEach((u, i) => {
      const px = pm[1][i]?.markPx ?? pm[1][i]?.midPx;
      if (px && +px > 0) out.set("perp:" + u.name, +px);
    });
    // Spot contexts are matched by their coin field. The array holds extra entries, so positions do not line up.
    for (const c of sm[1]) {
      const px = c.markPx ?? c.midPx;
      if (c.coin && px && +px > 0) out.set("spot:" + c.coin, +px);
    }
  } catch {
    // Current price stays unavailable.
  }
  return out;
}

const STEPS = [
  { iv: "1h" as const, ms: 3600_000 },
  { iv: "2h" as const, ms: 2 * 3600_000 },
  { iv: "4h" as const, ms: 4 * 3600_000 },
];

// The public API keeps about 5000 candles per interval, so 1h history only reaches back about 7 months.
// Older listings fall back to 2h or 4h candles.
export async function listingCandles(coin: string, firstDay: number): Promise<{ candles: Candle[]; step: number } | null> {
  const now = Date.now();
  for (const s of STEPS) {
    const candles = await hlCandles(coin, s.iv, firstDay - DAY, Math.min(now, firstDay + 16 * DAY));
    if (candles.some(traded)) return { candles, step: s.ms };
  }
  return null;
}

export async function publicListings(): Promise<Listing[]> {
  return cached("public-listings", 10 * 60_000, async () => {
    const cands = await candidates();
    const now = Date.now();
    const withFirst = await mapLimit(cands, 3, async (c) => {
      try {
        const daily = await hlCandles(c.coin, "1d", 0, now);
        const firstDay = daily.filter(traded)[0];
        return firstDay ? { c, firstDay: firstDay.t } : null;
      } catch {
        return null;
      }
    });
    const ok = withFirst.filter((x): x is { c: Candidate; firstDay: number } => !!x);
    const picked: { c: Candidate; firstDay: number }[] = [];
    for (const m of ["perp", "spot"] as Market[]) {
      picked.push(...ok.filter((x) => x.c.market === m).sort((a, b) => b.firstDay - a.firstDay).slice(0, KEEP_PER_MARKET));
    }
    const prices = await currentPrices();
    const listings = await mapLimit(picked, 3, async ({ c, firstDay }) => {
      try {
        const got = await listingCandles(c.coin, firstDay);
        if (!got) return null;
        const m = computeFromCandles(got.candles, Date.now(), got.step);
        if (!m) return null;
        // Guard: the first candle found must fall on the first trading day from daily candles.
        if (m.listedAt >= firstDay + DAY + got.step) return null;
        const id = c.market + ":" + c.coin;
        const priceNow = prices.get(id) ?? null;
        const l: Listing = {
          id,
          market: c.market,
          coin: c.coin,
          name: c.name,
          quote: c.quote,
          listedAt: m.listedAt,
          firstPrice: m.firstPrice,
          priceNow,
          nowPct: priceNow ? ((priceNow - m.firstPrice) / m.firstPrice) * 100 : null,
          dayOne: m.dayOne,
          weekOne: m.weekOne,
          delisted: c.delisted,
          listingTimeSource: "first-trade-hour",
        };
        return l;
      } catch {
        return null;
      }
    });
    return listings.filter((l): l is Listing => !!l).sort((a, b) => b.listedAt - a.listedAt);
  });
}

export async function publicChart(coin: string, listedAt: number): Promise<{ t: number; c: number }[]> {
  return cached("public-chart:" + coin, 5 * 60_000, async () => {
    const now = Date.now();
    const span = now - listedAt;
    const order: ("1h" | "2h" | "4h" | "1d")[] = span > 200 * DAY ? ["4h", "1d"] : ["1h", "2h", "4h", "1d"];
    for (const iv of order) {
      const cs = await hlCandles(coin, iv, listedAt - 4 * 3600_000, now);
      const t = cs.filter(traded);
      if (t.length && t[0].t <= listedAt + DAY) return t.map((c) => ({ t: c.t, c: c.c }));
    }
    return [];
  });
}
