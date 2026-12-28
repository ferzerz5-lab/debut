import type { Candle, Horizon, Listing, Market, PastSummary } from "./types";
import { traded } from "./hyperliquid";

export const HOUR = 3600_000;
export const DAY = 24 * HOUR;

export function pct(from: number, to: number) {
  return ((to - from) / from) * 100;
}

// First price: open of the first candle with trades.
// Day one: close of the last traded candle that ends at or before listing time + 24h.
// Week one: same, with 7 days.
// stepMs is the candle length (1h, 2h or 4h).
export function computeFromCandles(candles: Candle[], now: number, stepMs = HOUR) {
  const cs = candles.filter(traded).sort((a, b) => a.t - b.t);
  if (!cs.length) return null;
  const first = cs[0];
  const listedAt = first.t;
  const firstPrice = first.o;
  if (!(firstPrice > 0)) return null;
  const horizon = (span: number): Horizon => {
    if (now < listedAt + span) return null;
    const inWindow = cs.filter((c) => c.t + stepMs <= listedAt + span);
    if (!inWindow.length) return null;
    const last = inWindow[inWindow.length - 1];
    const hi = Math.max(...inWindow.map((c) => c.h));
    const lo = Math.min(...inWindow.map((c) => c.l));
    return { price: last.c, changePct: pct(firstPrice, last.c), highPct: pct(firstPrice, hi), lowPct: pct(firstPrice, lo) };
  };
  const last = cs[cs.length - 1];
  return {
    listedAt,
    firstPrice,
    dayOne: horizon(DAY),
    weekOne: horizon(7 * DAY),
    lastClose: last.c,
    candles: cs,
  };
}

export function summarize(values: (number | null)[]): PastSummary {
  const v = values.filter((x): x is number => x !== null && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  const median = v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2;
  return {
    count: v.length,
    medianPct: median,
    lowerCount: v.filter((x) => x < 0).length,
    higherCount: v.filter((x) => x > 0).length,
  };
}

export function pastFor(listing: Listing, all: Listing[]) {
  const earlier = all
    .filter((l) => l.market === listing.market && l.listedAt < listing.listedAt && l.id !== listing.id)
    .sort((a, b) => b.listedAt - a.listedAt);
  const withHistory = earlier.filter((l) => l.dayOne || l.weekOne);
  return {
    market: listing.market as Market,
    dayOne: summarize(earlier.map((l) => l.dayOne?.changePct ?? null)),
    weekOne: summarize(earlier.map((l) => l.weekOne?.changePct ?? null)),
    rows: withHistory.slice(0, 40).map((l) => ({
      id: l.id,
      name: l.name,
      listedAt: l.listedAt,
      dayOne: l.dayOne?.changePct ?? null,
      weekOne: l.weekOne?.changePct ?? null,
    })),
  };
}
