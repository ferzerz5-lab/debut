const faqs: [string, string][] = [
  ["Do I need to type a coin name?", "No. Debut lists new Hyperliquid listings on its own, newest first. Tap one to open it."],
  ["What counts as a new listing?", "A perpetual market or USDC spot pair on Hyperliquid mainnet. Its listing time is the first hour in which it traded. Debut keeps the most recent listings of each kind."],
  ["What do day one and week one mean?", "The price change from the first traded price to 24 hours later, and to 7 days later. If a listing is younger than that, Debut says it has not reached that point yet."],
  ["What are past listings?", "Earlier listings of the same kind that already have a day one or week one result. Debut shows the median, how many were lower, and each listing in a table."],
  ["Who are the early big buyers?", "The ten addresses that bought the most, in USD, during the first six hours after listing. Debut then checks their later trades in that coin to see whether they have sold. Selling is judged from trades only. An address that moved tokens elsewhere is not counted as a seller."],
  ["Where does the data come from?", "When a Quicknode SQL Explorer key is set, Debut reads Hyperliquid trades and hourly prices from Quicknode SQL Explorer. Without a key, it reads prices from Hyperliquid's free public API, and the early buyer section says it is unavailable. The source label on each page says which one is in use."],
  ["Does Debut cover perps, spot, or both?", "Both. Use the Perps and Spot switch on the listings desk. Spot covers pairs quoted in USDC."],
  ["Does Debut connect to my wallet?", "No. It never asks for a wallet, a signature or a key."],
];

export function Faq() {
  return (
    <div className="border-t" style={{ borderColor: "var(--line)" }}>
      {faqs.map(([q, a]) => (
        <details key={q} className="border-b group" style={{ borderColor: "var(--line)" }}>
          <summary className="flex items-center justify-between gap-6 py-5 text-[17px]">
            <span>{q}</span>
            <span className="mono text-[18px]" style={{ color: "var(--muted)" }}>
              <span className="group-open:hidden">+</span>
              <span className="hidden group-open:inline">-</span>
            </span>
          </summary>
          <p className="pb-6 pr-10 text-[15px] leading-relaxed max-w-2xl" style={{ color: "var(--muted)" }}>{a}</p>
        </details>
      ))}
    </div>
  );
}
