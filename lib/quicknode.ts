import { cached } from "./cache";
import type { Buyers, BuyerRow, Candle } from "./types";

const ENDPOINT = "https://api.quicknode.com/sql/rest/v1/query";
const CLUSTER = "hyperliquid-core-mainnet";

export function sqlKeySet(): boolean {
  return !!process.env.QUICKNODE_SQL_API_KEY;
}

type SqlResponse = { data?: Record<string, unknown>[]; rows?: number };

export async function sql<T = Record<string, unknown>>(query: string, apiKey?: string): Promise<T[]> {
  const key = apiKey || process.env.QUICKNODE_SQL_API_KEY;
  if (!key) throw new Error("QUICKNODE_SQL_API_KEY is not set");
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json", "x-api-key": key },
    body: JSON.stringify({ query, clusterId: CLUSTER }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Quicknode SQL Explorer status " + res.status);
  const json = (await res.json()) as SqlResponse;
  return (json.data || []) as T[];
}

// Check a user's own key with one tiny query. Never logs the key.
export async function validateSqlKey(apiKey: string): Promise<boolean> {
  try {
    await sql("SELECT coin FROM hyperliquid_market_volume_hourly LIMIT 1", apiKey);
    return true;
  } catch {
    return false;
  }
}

// Only letters, digits and a few symbols used by Hyperliquid coin ids are allowed into SQL.
export function safeCoin(coin: string): string {
  if (!/^[@A-Za-z0-9:_\-\/\.]{1,40}$/.test(coin)) throw new Error("Bad coin id");
  return coin;
}

export function chTime(ms: number): string {
  return new Date(ms).toISOString().slice(0, 19).replace("T", " ");
}

export function parseChTime(v: unknown): number {
  if (typeof v === "number") return v < 1e12 ? v * 1000 : v;
  const s = String(v);
  const iso = s.includes("T") ? s : s.replace(" ", "T");
  return Date.parse(iso.endsWith("Z") ? iso : iso + "Z");
}

export async function qnHourly(coin: string, fromMs: number, toMs: number, apiKey?: string): Promise<Candle[]> {
  const c = safeCoin(coin);
  const run = async () => {
    const rows = await sql<{ hour: string; open: string; high: string; low: string; close: string; volume: string; trade_count: string }>(
      `SELECT hour, toFloat64(open) AS open, toFloat64(high) AS high, toFloat64(low) AS low, toFloat64(close) AS close, toFloat64(volume) AS volume, trade_count
       FROM hyperliquid_market_volume_hourly
       WHERE coin = '${c}' AND hour >= toDateTime('${chTime(fromMs)}') AND hour < toDateTime('${chTime(toMs)}')
       ORDER BY hour ASC
       LIMIT 1000`,
      apiKey,
    );
    return rows.map((r) => ({ t: parseChTime(r.hour), o: +r.open, h: +r.high, l: +r.low, c: +r.close, v: +r.volume, n: +r.trade_count }));
  };
  // A user's own key is never cached under the app's cache.
  if (apiKey) return run();
  return cached(`qn-hourly:${c}:${fromMs}:${toMs}`, 5 * 60_000, run);
}

const EARLY_HOURS = 6;
const TOP_BUYERS = 10;

// Early big buyers: the largest buyers by USD bought in the first EARLY_HOURS after listing.
// Then, for those addresses, all buys and sells of the same coin since listing, to see whether they have sold.
export async function qnBuyers(coin: string, listedAt: number): Promise<Buyers> {
  const c = safeCoin(coin);
  return cached(`qn-buyers:${c}:${listedAt}`, 10 * 60_000, async () => {
    const start = chTime(listedAt);
    const earlyEnd = chTime(listedAt + EARLY_HOURS * 3600_000);
    const top = await sql<{ buyer_address: string; usd: string; sz: string; trades: string }>(
      `SELECT buyer_address, sum(toFloat64(price) * toFloat64(size)) AS usd, sum(toFloat64(size)) AS sz, count() AS trades
       FROM hyperliquid_trades
       WHERE coin = '${c}' AND block_time >= toDateTime('${start}') AND block_time < toDateTime('${earlyEnd}')
       GROUP BY buyer_address
       ORDER BY usd DESC
       LIMIT ${TOP_BUYERS}`,
    );
    const windowTrades = top.reduce((a, r) => a + (+r.trades || 0), 0);
    if (!top.length) {
      return { available: false, reason: "No trades found in the first hours after listing.", windowHours: EARLY_HOURS, windowTrades: 0, rows: [], summary: null };
    }
    const addrs = top.map((r) => r.buyer_address.trim()).filter((a) => /^0x[0-9a-fA-F]{40}$/.test(a));
    const list = addrs.map((a) => `'${a}'`).join(",");
    const flows = await sql<{ addr: string; bought: string; sold: string }>(
      `SELECT addr, sum(bought) AS bought, sum(sold) AS sold FROM (
         SELECT buyer_address AS addr, toFloat64(size) AS bought, 0 AS sold
         FROM hyperliquid_trades
         WHERE coin = '${c}' AND block_time >= toDateTime('${start}') AND buyer_address IN (${list})
         UNION ALL
         SELECT seller_address AS addr, 0 AS bought, toFloat64(size) AS sold
         FROM hyperliquid_trades
         WHERE coin = '${c}' AND block_time >= toDateTime('${start}') AND seller_address IN (${list})
       ) GROUP BY addr LIMIT 50`,
    );
    const flowMap = new Map(flows.map((f) => [f.addr.trim().toLowerCase(), f]));
    const rows: BuyerRow[] = top.map((r) => {
      const addr = r.buyer_address.trim();
      const f = flowMap.get(addr.toLowerCase());
      const totalBoughtSize = f ? +f.bought : +r.sz;
      const totalSoldSize = f ? +f.sold : 0;
      const share = totalBoughtSize > 0 ? totalSoldSize / totalBoughtSize : 0;
      const status: BuyerRow["status"] = totalSoldSize <= 0 ? "no-sells-seen" : share >= 0.5 ? "sold-most" : "sold-some";
      return {
        address: addr,
        earlyBoughtUsd: +r.usd,
        earlyBoughtSize: +r.sz,
        totalBoughtSize,
        totalSoldSize,
        soldShare: share,
        status,
      };
    });
    return {
      available: true,
      windowHours: EARLY_HOURS,
      windowTrades,
      rows,
      summary: {
        tracked: rows.length,
        soldMost: rows.filter((r) => r.status === "sold-most").length,
        soldSome: rows.filter((r) => r.status === "sold-some").length,
        noSellsSeen: rows.filter((r) => r.status === "no-sells-seen").length,
      },
    };
  });
}
