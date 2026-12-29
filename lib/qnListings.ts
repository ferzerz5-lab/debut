import { cached } from "./cache";
import { hlInfo, mapLimit, type PerpMeta, type SpotMeta } from "./hyperliquid";
import { computeFromCandles, DAY } from "./metrics";
import { parseChTime, qnHourly, safeCoin, sql } from "./quicknode";
import type { Listing, Market } from "./types";

type Cat = { market: Market; coin: string; name: string; quote: string; delisted: boolean };

// Market catalog: names and coin ids. Read from the public meta endpoints, which cost no SQL credits.
async function catalog(): Promise<Cat[]> {
  const [meta, spot] = await Promise.all([
    hlInfo<PerpMeta>({ type: "meta" }),
    hlInfo<SpotMeta>({ type: "spotMeta" }),
  ]);
  const tok = new Map(spot.tokens.map((t) => [t.index, t.name]));
  const perps = meta.universe
    .filter((u) => !u.name.includes(":") && !u.name.startsWith("#"))
    .map((u) => ({ market: "perp" as const, coin: u.name, name: u.name, quote: "USD", delisted: !!u.isDelisted }));
  const spots = spot.universe
    .filter((p) => tok.get(p.tokens[1]) === "USDC")
    .map((p) => ({ market: "spot" as const, coin: p.name, name: tok.get(p.tokens[0]) || p.name, quote: "USDC", delisted: false }));
  return [...perps, ...spots];
}

export async function qnListings(apiKey?: string): Promise<Listing[]> {
  const run = async (): Promise<Listing[]> => {
    const cat = await catalog();
    const ids = cat.map((c) => "'" + safeCoin(c.coin) + "'").join(",");
    // One grouped query: first traded hour and latest close per coin. coin is the first sort key.
    const firsts = await sql<{ coin: string; first_hour: string; last_close: string }>(
      `SELECT coin, min(hour) AS first_hour, toFloat64(argMax(close, hour)) AS last_close
       FROM hyperliquid_market_volume_hourly
       WHERE coin IN (${ids}) AND trade_count > 0
       GROUP BY coin
       LIMIT 1000`,
      apiKey,
    );
    const firstMap = new Map(firsts.map((r) => [String(r.coin), { first: parseChTime(r.first_hour), last: +r.last_close }]));
    const picked: { c: Cat; first: number; last: number }[] = [];
    for (const m of ["perp", "spot"] as Market[]) {
      picked.push(
        ...cat
          .filter((c) => c.market === m && firstMap.has(c.coin))
          .map((c) => ({ c, ...firstMap.get(c.coin)! }))
          .sort((a, b) => b.first - a.first)
          .slice(0, 30),
      );
    }
    if (!picked.length) throw new Error("Quicknode SQL Explorer returned no listing hours");

    const out = await mapLimit(picked, 4, async (p) => {
      // Hourly candles for the first 16 days after listing, filtered on coin and hour.
      const cs = await qnHourly(p.c.coin, p.first - DAY, p.first + 16 * DAY, apiKey);
      const m = computeFromCandles(cs, Date.now());
      if (!m) return null;
      const priceNow = Number.isFinite(p.last) && p.last > 0 ? p.last : m.lastClose;
      const l: Listing = {
        id: p.c.market + ":" + p.c.coin,
        market: p.c.market,
        coin: p.c.coin,
        name: p.c.name,
        quote: p.c.quote,
        listedAt: m.listedAt,
        firstPrice: m.firstPrice,
        priceNow,
        nowPct: priceNow ? ((priceNow - m.firstPrice) / m.firstPrice) * 100 : null,
        dayOne: m.dayOne,
        weekOne: m.weekOne,
        delisted: p.c.delisted,
        listingTimeSource: "first-trade-hour",
      };
      return l;
    });
    return out.filter((l): l is Listing => !!l).sort((a, b) => b.listedAt - a.listedAt);
  };
  if (apiKey) return run();
  return cached("qn-listings", 15 * 60_000, run);
}

export async function qnChart(coin: string, listedAt: number): Promise<{ t: number; c: number }[]> {
  const cs = await qnHourly(coin, listedAt - 3600_000, Math.min(Date.now(), listedAt + 40 * DAY));
  return cs.filter((c) => c.n > 0 || c.v > 0).map((c) => ({ t: c.t, c: c.c }));
}
