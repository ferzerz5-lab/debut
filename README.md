# Debut

Debut lists new Hyperliquid listings, newest first, and shows how earlier listings did after day one and week one. It also shows whether a coin's early big buyers are already selling, when trade history with buyer and seller addresses is available.

Users type nothing. New listings show up on their own. Debut covers both Hyperliquid perpetuals and spot pairs quoted in USDC, with an All / Perps / Spot switch on the listings desk (`/app`).

## Pages

- `/` overview
- `/app` listings desk, with the list and the detail view. `/app?id=perp:XTEN` opens one listing.
- `/privacy` and `/terms`

## Data sources

The server picks the source:

- **With `QUICKNODE_SQL_API_KEY` set:** reads Quicknode SQL Explorer, cluster `hyperliquid-core-mainnet`, through `POST https://api.quicknode.com/sql/rest/v1/query` with the `x-api-key` header. Tables used: `hyperliquid_market_volume_hourly` for first trading hours and hourly prices, and `hyperliquid_trades` for buyer and seller addresses. The market names come from Hyperliquid's public `meta` and `spotMeta` endpoints, which cost no SQL credits. If SQL Explorer fails, the site falls back to the public API and says so.
- **Without the key:** reads Hyperliquid's free public info API (`https://api.hyperliquid.xyz/info`: `meta`, `spotMeta`, `metaAndAssetCtxs`, `spotMetaAndAssetCtxs`, `candleSnapshot`).

Each page shows a small source label: `SOURCE: QUICKNODE SQL EXPLORER` or `SOURCE: HYPERLIQUID PUBLIC API`. Public API data is never labeled as Quicknode.

The key is read only on the server. It is never sent to the browser.

### Early big buyers

This needs trades with buyer and seller addresses. The public API only returns the latest trades of a coin, not the trades from its first hours, so without a SQL Explorer key the early buyer section says it is unavailable. With the key, it is computed from `hyperliquid_trades`.

## Definitions

- **New listing:** a Hyperliquid mainnet perpetual market, or a spot pair quoted in USDC. Builder-deployed perp markets (names with `:`) and outcome markets are not included. Debut keeps the 30 most recent listings of each kind, newest first.
- **Listing time:** the start of the first candle with trades. Hourly candles are used when available. The public API keeps about 5000 candles per interval, so for listings older than about 7 months Debut uses 2 hour or 4 hour candles, and the listing time is then accurate to that candle.
- **First price:** the open of that first candle.
- **Day one:** the change from the first price to the close of the last traded candle that ends at or before listing time plus 24 hours.
- **Week one:** the same, with 7 days. If the listing is younger than that, the value shows "Not yet".
- **Since listing / Now:** the change from the first price to the current mark price.
- **Past listings:** earlier listings of the same kind (perp or spot) that already have a day one or week one result. Debut shows the median, how many were lower or higher, and each listing in a table.
- **Early big buyers:** the 10 addresses that bought the most, in USD, in the first 6 hours after listing. For each one, Debut adds up all of that address's buys and sells of the same coin since listing.
  - Sold most: sold at least half of what it bought.
  - Sold some: sold some, but less than half.
  - No sells seen: no sells of that coin on record.

### Limits

- A first trade can be an outlier. For example, the spot token CIGAR opened its first hour at 0.0206 and closed it far higher, so its day one and week one changes are very large. The numbers are real, but read them with that in mind.
- Buyer status is based on trades only. An address that moved tokens to another wallet is not counted as selling. On perps, a buy can also be an address closing a short position.
- Thin spot markets can go days without trades. The horizon price is then the last traded price before that point.
- Spot pairs that are not quoted in USDC are left out.

## Credits and caching

Quicknode says SQL Explorer credits depend on query execution time, data scanned and a base fee per query, and are returned in the `X-Credits` response header. Debut keeps queries small: it filters by coin and time, limits rows, and caches results in server memory. The listings are cached for 15 minutes on the SQL path and 10 minutes on the public path. Detail charts and buyer results are cached for 5 to 10 minutes.

On a cold start, the public path makes roughly 120 requests to the public API, so the first load can take about 20 seconds. Later loads use the cache.

## Environment variable

```
QUICKNODE_SQL_API_KEY=your_quicknode_api_key
```

Optional. Leave it empty to use the Hyperliquid public API.

## Run locally

```
npm install
npm run build
npm start
```

## Deploy on Vercel

1. Upload this folder to a GitHub repository.
2. In Vercel, import the repository. The framework is detected as Next.js.
3. Under Settings, Environment Variables, add `QUICKNODE_SQL_API_KEY` if you have a key.
4. Deploy.

The listings routes can take longer than the default on a cold start, so they set `maxDuration` to 60 seconds.
