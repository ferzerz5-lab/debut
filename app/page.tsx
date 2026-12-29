import Link from "next/link";
import { getListings } from "@/lib/data";
import { fmtPct, fmtDate } from "@/lib/format";
import { summarize } from "@/lib/metrics";
import { Button, Footer, Header } from "@/components/SiteChrome";
import { Preview } from "@/components/Preview";
import { Faq } from "@/components/Faq";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const steps: [string, string, string][] = [
  ["1", "A new coin gets listed", "A new perpetual market or spot pair opens on Hyperliquid. Debut notices it from its first trades and adds it to the list, newest first."],
  ["2", "People rush in", "The first hours are busy. A small group of large buyers often takes a big share of the early trading."],
  ["3", "See how earlier listings did", "Open a listing to see how earlier listings of the same kind moved after day one and after week one."],
  ["4", "See if early big buyers are selling", "Debut checks the later trades of those early buyers and shows who has sold most, who sold some, and who has not sold."],
];

const how: [string, string, string][] = [
  ["1", "Open the list", "New listings are already there, newest first. Switch between perps and spot. You do not type anything."],
  ["2", "Tap a listing", "You see its first price, where it stood after day one and week one, and a chart since listing."],
  ["3", "Compare with the past", "Below that, earlier listings show their own day one and week one results, with the median."],
  ["4", "Check the early buyers", "The early big buyers of that coin are listed with how much they bought and whether they have sold since."],
  ["5", "Get the next one on Telegram", "Join the alerts channel and Debut posts each new listing there. Message the bot any time for the newest listings."],
];

export default async function Home() {
  let data: Awaited<ReturnType<typeof getListings>> | null = null;
  try {
    data = await getListings();
  } catch {
    data = null;
  }
  const listings = data?.listings ?? [];
  const sourceLabel = data?.sourceLabel ?? "Unavailable";
  const ticker = listings.slice(0, 14);
  const week = summarize(listings.map((l) => l.weekOne?.changePct ?? null));

  return (
    <>
      <Header />
      <main>
        <section className="grid-paper">
          <div className="wrap grid gap-12 md:grid-cols-[1fr_1.05fr] items-center [&>*]:min-w-0 pt-14 pb-16 md:pt-24 md:pb-24">
            <div>
              <p className="eyebrow eyebrow-dark mb-6">Hyperliquid listings, perps and spot</p>
              <h1 className="serif text-[46px] leading-[1.02] md:text-[68px]">
                See how new coins did after listing.
              </h1>
              <p className="mt-6 text-[18px] leading-relaxed max-w-md" style={{ color: "var(--muted)" }}>
                Debut lists new Hyperliquid listings and shows how earlier ones moved after day one and week one.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-6">
                <Button href="/app">Open listings</Button>
                <Link href="#how" className="btn-ghost">How it works</Link>
              </div>
              <p className="mt-8 text-[14px]" style={{ color: "var(--muted)" }}>
                Nothing to type. No wallet connection.
              </p>
              <p className="mt-4 text-[14px]" style={{ color: "var(--muted)" }}>
                On Telegram:{" "}
                <a href="https://t.me/debutlistings_bot" target="_blank" rel="noreferrer" className="border-b" style={{ borderColor: "var(--ink)", color: "var(--ink)" }}>
                  open the bot
                </a>{" "}
                or{" "}
                <a href="https://t.me/debutlistings" target="_blank" rel="noreferrer" className="border-b" style={{ borderColor: "var(--ink)", color: "var(--ink)" }}>
                  get new listing alerts
                </a>
                .
              </p>
            </div>
            <Preview listings={listings} sourceLabel={sourceLabel} />
          </div>
        </section>

        {ticker.length > 0 && (
          <div className="border-y ticker" style={{ borderColor: "var(--line)", background: "var(--cream)" }}>
            <div className="ticker-track py-3 mono text-[12px]">
              {[0, 1].map((k) => (
                <div key={k} className="flex" aria-hidden={k === 1}>
                  {ticker.map((l) => (
                    <span key={k + l.id} className="flex items-center gap-3 px-6 border-r" style={{ borderColor: "var(--line)" }}>
                      <span style={{ fontFamily: "var(--font-outfit)", fontWeight: 500 }}>{l.name}</span>
                      <span style={{ color: "var(--muted)" }}>{l.market === "perp" ? "PERP" : "SPOT"}</span>
                      <span style={{ color: "var(--muted)" }}>{fmtDate(l.listedAt)}</span>
                      <span className={l.weekOne ? (l.weekOne.changePct < 0 ? "neg" : "pos") : ""}>
                        {l.weekOne ? "week one " + fmtPct(l.weekOne.changePct) : "week one not yet"}
                      </span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        <section className="wrap py-20 md:py-28 grid gap-12 md:grid-cols-[0.8fr_1.2fr] [&>*]:min-w-0">
          <div>
            <p className="eyebrow eyebrow-dark mb-5">After the first day</p>
            <h2 className="serif text-[36px] leading-[1.08] md:text-[46px]">What happens when a new coin gets listed.</h2>
            <p className="mt-5 text-[16px] leading-relaxed max-w-sm" style={{ color: "var(--muted)" }}>
              A new listing draws a crowd, and the price often falls after the first rush. Debut puts the record of earlier listings next to the new one.
            </p>
          </div>
          <ol className="border-t" style={{ borderColor: "var(--line)" }}>
            {steps.map(([n, t, d]) => (
              <li key={n} className="grid grid-cols-[40px_1fr] gap-4 py-6 border-b" style={{ borderColor: "var(--line)" }}>
                <span className="mono text-[13px] pt-1.5" style={{ color: "var(--muted)" }}>0{n}</span>
                <div>
                  <h3 className="text-[19px] font-medium">{t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed" style={{ color: "var(--muted)" }}>{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="listings" className="relative bg-[#131313] text-[#ece8df] grid-dark overflow-hidden">
          <div className="word-pattern" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i}>DEBUT &nbsp; LISTINGS &nbsp; DEBUT &nbsp; LISTINGS &nbsp; DEBUT</div>
            ))}
          </div>
          <div className="wrap relative py-20 md:py-28">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
              <div>
                <p className="eyebrow eyebrow-light mb-5">Live listings</p>
                <h2 className="serif text-[36px] leading-[1.08] md:text-[46px]">Recent listings, read from live market data.</h2>
              </div>
              <p className="mono text-[11px] uppercase tracking-wider" style={{ color: "#9a958b" }}>Source: {sourceLabel}</p>
            </div>

            <div className="mt-12 grid gap-px md:grid-cols-3" style={{ background: "#2a2a2a", border: "1px solid #2a2a2a" }}>
              <div className="bg-[#161616] p-6">
                <p className="eyebrow" style={{ color: "#9a958b" }}>Listings tracked</p>
                <p className="mono text-[34px] mt-3">{listings.length || "Unavailable"}</p>
                <p className="text-[13px] mt-2" style={{ color: "#9a958b" }}>
                  {listings.filter((l) => l.market === "perp").length} perps and {listings.filter((l) => l.market === "spot").length} spot pairs
                </p>
              </div>
              <div className="bg-[#161616] p-6">
                <p className="eyebrow" style={{ color: "#9a958b" }}>Median week one</p>
                <p className={"mono text-[34px] mt-3 " + (week?.medianPct != null ? (week.medianPct < 0 ? "neg" : "pos") : "")}>
                  {week?.medianPct != null ? fmtPct(week.medianPct) : "Unavailable"}
                </p>
                <p className="text-[13px] mt-2" style={{ color: "#9a958b" }}>
                  {week ? week.lowerCount + " of " + week.count + " were lower after week one" : "No week one results yet"}
                </p>
              </div>
              <div className="bg-[#161616] p-6">
                <p className="eyebrow" style={{ color: "#9a958b" }}>Newest listing</p>
                <p className="serif text-[34px] mt-3">{listings[0]?.name ?? "Unavailable"}</p>
                <p className="text-[13px] mt-2" style={{ color: "#9a958b" }}>
                  {listings[0] ? (listings[0].market === "perp" ? "Perp" : "Spot") + ", listed " + fmtDate(listings[0].listedAt) : ""}
                </p>
              </div>
            </div>

            <div className="mt-8 border overflow-x-auto" style={{ borderColor: "#2a2a2a" }}>
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="eyebrow" style={{ color: "#8d887e" }}>
                    <th className="text-left font-normal px-4 md:px-6 py-3">Coin</th>
                    <th className="text-left font-normal py-3 hidden sm:table-cell">Market</th>
                    <th className="text-left font-normal py-3">Listed</th>
                    <th className="text-right font-normal py-3">Day one</th>
                    <th className="text-right font-normal py-3">Week one</th>
                    <th className="text-right font-normal px-4 md:px-6 py-3 whitespace-nowrap hidden sm:table-cell">Since listing</th>
                  </tr>
                </thead>
                <tbody className="mono">
                  {listings.slice(0, 10).map((l) => (
                    <tr key={l.id} className="border-t" style={{ borderColor: "#222" }}>
                      <td className="px-4 md:px-6 py-3">
                        <Link href={`/app?id=${encodeURIComponent(l.id)}`} style={{ fontFamily: "var(--font-outfit)", fontSize: 14 }}>{l.name}</Link>
                      </td>
                      <td className="py-3 hidden sm:table-cell" style={{ color: "#b9b3a6" }}>{l.market === "perp" ? "Perp" : "Spot"}</td>
                      <td className="py-3" style={{ color: "#b9b3a6" }}>{fmtDate(l.listedAt)}</td>
                      <td className={"py-3 text-right " + (l.dayOne ? (l.dayOne.changePct < 0 ? "neg" : "pos") : "")} style={l.dayOne ? {} : { color: "#8d887e" }}>
                        {l.dayOne ? fmtPct(l.dayOne.changePct) : "Not yet"}
                      </td>
                      <td className={"py-3 text-right " + (l.weekOne ? (l.weekOne.changePct < 0 ? "neg" : "pos") : "")} style={l.weekOne ? {} : { color: "#8d887e" }}>
                        {l.weekOne ? fmtPct(l.weekOne.changePct) : "Not yet"}
                      </td>
                      <td className={"px-4 md:px-6 py-3 text-right hidden sm:table-cell " + (l.nowPct != null ? (l.nowPct < 0 ? "neg" : "pos") : "")}>
                        {l.nowPct != null ? fmtPct(l.nowPct) : "Unavailable"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-8">
              <Button href="/app" light>Open the listings desk</Button>
            </div>
          </div>
        </section>

        <section id="how" className="wrap py-20 md:py-28">
          <h2 className="serif text-center text-[38px] md:text-[46px]">How it works</h2>
          <ol className="mt-12 max-w-2xl mx-auto">
            {how.map(([n, t, d]) => (
              <li key={n} className="grid grid-cols-[36px_1fr] gap-4 py-6 border-t" style={{ borderColor: "var(--line)" }}>
                <span className="mono text-[13px] pt-1.5" style={{ color: "var(--muted)" }}>{n}</span>
                <div>
                  <h3 className="text-[18px] font-medium">{t}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed" style={{ color: "var(--muted)" }}>{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="quicknode" className="border-t" style={{ borderColor: "var(--line)" }}>
          <div className="wrap py-20 md:py-24 grid gap-10 md:grid-cols-[0.8fr_1.2fr] [&>*]:min-w-0">
            <h2 className="serif text-[36px] md:text-[44px] leading-[1.08]">What it uses from Quicknode</h2>
            <div>
              <div className="border-t" style={{ borderColor: "var(--line)" }}>
                <div className="grid gap-2 md:grid-cols-[260px_1fr] py-5 border-b" style={{ borderColor: "var(--line)" }}>
                  <p className="font-medium">Quicknode SQL Explorer</p>
                  <p className="text-[15px] leading-relaxed" style={{ color: "var(--muted)" }}>
                    Reads Hyperliquid hourly prices to find each listing's first trading hour and its price after day one and week one. Reads trades with buyer and seller addresses to find early big buyers and see whether they sold.
                  </p>
                </div>
                <div className="grid gap-2 md:grid-cols-[260px_1fr] py-5 border-b" style={{ borderColor: "var(--line)" }}>
                  <p className="font-medium">Without a SQL Explorer key</p>
                  <p className="text-[15px] leading-relaxed" style={{ color: "var(--muted)" }}>
                    Debut reads prices from Hyperliquid's free public API instead. The source label on the page says which one is in use.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t" style={{ borderColor: "var(--line)" }}>
          <div className="wrap py-20 md:py-24">
            <p className="eyebrow eyebrow-dark mb-5">Clear limits</p>
            <h2 className="serif text-[36px] md:text-[44px] leading-[1.08]">What Debut does, and what it never does.</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2 [&>*]:min-w-0">
              <div className="card p-7">
                <p className="eyebrow eyebrow-dark mb-5">Debut does</p>
                <ul className="space-y-4 text-[15px] leading-relaxed">
                  <li className="border-t pt-4" style={{ borderColor: "var(--line)" }}>List new Hyperliquid perp and spot listings, newest first.</li>
                  <li className="border-t pt-4" style={{ borderColor: "var(--line)" }}>Show day one and week one results for earlier listings.</li>
                  <li className="border-t pt-4" style={{ borderColor: "var(--line)" }}>Show whether early big buyers have sold, based on their trades.</li>
                </ul>
              </div>
              <div className="card p-7">
                <p className="eyebrow mb-5" style={{ color: "var(--down)" }}>Debut never does</p>
                <ul className="space-y-4 text-[15px] leading-relaxed">
                  <li className="border-t pt-4" style={{ borderColor: "var(--line)" }}>Connect to a wallet, ask for a signature, or place a trade.</li>
                  <li className="border-t pt-4" style={{ borderColor: "var(--line)" }}>Tell you to buy or sell a coin.</li>
                  <li className="border-t pt-4" style={{ borderColor: "var(--line)" }}>Show a number it could not read from market data.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="border-t" style={{ borderColor: "var(--line)" }}>
          <div className="wrap py-20 md:py-24 grid gap-10 md:grid-cols-[0.8fr_1.2fr] [&>*]:min-w-0">
            <div>
              <h2 className="serif text-[36px] md:text-[44px] leading-[1.08]">FAQ</h2>
              <p className="mt-4 text-[15px]" style={{ color: "var(--muted)" }}>Plain answers before you open the list.</p>
            </div>
            <Faq />
          </div>
        </section>

        <section className="border-t grid-paper" style={{ borderColor: "var(--line)" }}>
          <div className="wrap py-20 md:py-24 text-center">
            <h2 className="serif text-[36px] md:text-[48px] leading-[1.08]">Look before you rush into a new listing.</h2>
            <div className="mt-8 flex flex-wrap justify-center gap-6">
              <Button href="/app">Open listings</Button>
              <Button href="https://t.me/debutlistings">Get listing alerts</Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
