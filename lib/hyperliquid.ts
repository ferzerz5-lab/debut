import type { Candle } from "./types";

const INFO = "https://api.hyperliquid.xyz/info";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function hlInfo<T>(body: unknown): Promise<T> {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const res = await fetch(INFO, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
      if (res.status === 429 || res.status >= 500) {
        lastErr = new Error("Hyperliquid API status " + res.status);
        await sleep(700 * (attempt + 1) + Math.random() * 300);
        continue;
      }
      if (!res.ok) throw new Error("Hyperliquid API status " + res.status);
      return (await res.json()) as T;
    } catch (e) {
      lastErr = e;
      await sleep(500 * (attempt + 1));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("Hyperliquid API failed");
}

// Runs tasks with limited concurrency to stay under the public API rate limit.
export async function mapLimit<A, B>(items: A[], limit: number, fn: (a: A) => Promise<B>): Promise<B[]> {
  const out: B[] = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      out[idx] = await fn(items[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

type RawCandle = { t: number; o: string; h: string; l: string; c: string; v: string; n: number };

export async function hlCandles(coin: string, interval: "1h" | "2h" | "4h" | "1d", startTime: number, endTime: number): Promise<Candle[]> {
  const raw = await hlInfo<RawCandle[] | null>({ type: "candleSnapshot", req: { coin, interval, startTime, endTime } });
  if (!Array.isArray(raw)) return [];
  return raw.map((r) => ({ t: r.t, o: +r.o, h: +r.h, l: +r.l, c: +r.c, v: +r.v, n: r.n }));
}

export type PerpMeta = { universe: { name: string; isDelisted?: boolean }[] };
export type SpotMeta = {
  tokens: { name: string; index: number; fullName?: string | null }[];
  universe: { name: string; index: number; tokens: [number, number] }[];
};
export type AssetCtx = { markPx?: string | null; midPx?: string | null };

export const traded = (c: Candle) => c.n > 0 || c.v > 0;
