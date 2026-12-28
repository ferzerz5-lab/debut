export type Market = "perp" | "spot";
export type Source = "quicknode" | "public";

export type Candle = { t: number; o: number; h: number; l: number; c: number; v: number; n: number };

export type Horizon = {
  // Price at the horizon, and change from the first price, in percent.
  price: number;
  changePct: number;
  highPct: number;
  lowPct: number;
} | null;

export type Listing = {
  id: string; // "perp:XTEN" or "spot:@1311"
  market: Market;
  coin: string; // coin id used by the data source
  name: string; // display name, e.g. XTEN or ZXMR
  quote: string; // USDC for spot, USD for perps
  listedAt: number; // ms, start of the first hour with trades
  firstPrice: number;
  priceNow: number | null;
  nowPct: number | null;
  dayOne: Horizon;
  weekOne: Horizon;
  delisted: boolean;
  listingTimeSource: "first-trade-hour" | "deploy-time";
};

export type BuyerRow = {
  address: string;
  earlyBoughtUsd: number;
  earlyBoughtSize: number;
  totalBoughtSize: number;
  totalSoldSize: number;
  soldShare: number; // totalSoldSize / totalBoughtSize, capped display
  status: "sold-most" | "sold-some" | "no-sells-seen";
};

export type Buyers = {
  available: boolean;
  reason?: string;
  windowHours: number;
  windowTrades: number;
  rows: BuyerRow[];
  summary: { tracked: number; soldMost: number; soldSome: number; noSellsSeen: number } | null;
};

export type ListingsPayload = {
  source: Source;
  sourceLabel: string;
  generatedAt: number;
  listings: Listing[];
  notes: string[];
};

export type DetailPayload = {
  source: Source;
  sourceLabel: string;
  generatedAt: number;
  listing: Listing;
  candles: { t: number; c: number }[];
  past: {
    market: Market;
    dayOne: PastSummary;
    weekOne: PastSummary;
    rows: { id: string; name: string; listedAt: number; dayOne: number | null; weekOne: number | null }[];
  };
  buyers: Buyers;
};

export type PastSummary = {
  count: number;
  medianPct: number | null;
  lowerCount: number;
  higherCount: number;
} | null;
