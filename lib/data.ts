import { publicChart, publicListings } from "./publicSource";
import { qnChart, qnListings } from "./qnListings";
import { qnBuyers, sqlKeySet } from "./quicknode";
import { pastFor } from "./metrics";
import type { Buyers, DetailPayload, ListingsPayload, Listing, Source } from "./types";

export const SOURCE_LABEL: Record<Source, string> = {
  quicknode: "Quicknode SQL Explorer",
  public: "Hyperliquid public API",
};

async function loadListings(): Promise<{ source: Source; listings: Listing[]; notes: string[] }> {
  const notes: string[] = [];
  if (sqlKeySet()) {
    // One retry so a single Quicknode hiccup does not flip the page to the public API.
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const listings = await qnListings();
        if (listings.length) return { source: "quicknode", listings, notes };
      } catch {
        // fall through to the retry, then the honest public fallback below
      }
      if (attempt === 0) await new Promise((r) => setTimeout(r, 750));
    }
    notes.push("Quicknode SQL Explorer did not answer, so this page uses the Hyperliquid public API.");
  }
  const listings = await publicListings();
  return { source: "public", listings, notes };
}

export async function getListings(apiKey?: string): Promise<ListingsPayload> {
  if (apiKey) {
    // Bot replies for a user run on that user's own key only, no fallback.
    const listings = await qnListings(apiKey);
    return { source: "quicknode", sourceLabel: SOURCE_LABEL.quicknode, generatedAt: Date.now(), listings, notes: [] };
  }
  const { source, listings, notes } = await loadListings();
  return { source, sourceLabel: SOURCE_LABEL[source], generatedAt: Date.now(), listings, notes };
}

const PUBLIC_BUYERS: Buyers = {
  available: false,
  reason:
    "Early buyer activity needs trade history with buyer and seller addresses. Hyperliquid's public API only returns the latest trades for a coin, so this section fills in when a Quicknode SQL Explorer key is added.",
  windowHours: 6,
  windowTrades: 0,
  rows: [],
  summary: null,
};

export async function getDetail(id: string): Promise<DetailPayload | null> {
  const { source, listings } = await loadListings();
  const listing = listings.find((l) => l.id === id);
  if (!listing) return null;
  let candles: { t: number; c: number }[] = [];
  let buyers: Buyers = PUBLIC_BUYERS;
  if (source === "quicknode") {
    try {
      candles = await qnChart(listing.coin, listing.listedAt);
    } catch {
      candles = [];
    }
    try {
      buyers = await qnBuyers(listing.coin, listing.listedAt);
    } catch {
      buyers = { ...PUBLIC_BUYERS, reason: "Quicknode SQL Explorer did not return trades for this coin, so early buyer activity is unavailable." };
    }
  } else {
    try {
      candles = await publicChart(listing.coin, listing.listedAt);
    } catch {
      candles = [];
    }
  }
  return {
    source,
    sourceLabel: SOURCE_LABEL[source],
    generatedAt: Date.now(),
    listing,
    candles,
    past: pastFor(listing, listings),
    buyers,
  };
}
