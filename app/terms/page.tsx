import { Footer, Header } from "@/components/SiteChrome";

export const metadata = { title: "Terms | Debut" };

export default function Page() {
  return (
    <>
      <Header />
      <main className="wrap py-16 md:py-24">
        <h1 className="serif text-[42px] md:text-[54px] leading-[1.05]">Terms</h1>
        <div className="mt-10 max-w-2xl space-y-8 text-[16px] leading-relaxed">
          <section>
            <h2 className="text-[19px] font-medium mb-2">Information only</h2>
            <p style={{ color: "var(--muted)" }}>Debut shows public market data about Hyperliquid listings. It is not financial advice, and it does not recommend buying or selling any coin.</p>
          </section>
          <section>
            <h2 className="text-[19px] font-medium mb-2">Accuracy</h2>
            <p style={{ color: "var(--muted)" }}>Numbers come from Quicknode SQL Explorer or Hyperliquid's public API. Data can be delayed, incomplete or wrong. If a value cannot be computed, Debut marks it as unavailable.</p>
          </section>
          <section>
            <h2 className="text-[19px] font-medium mb-2">Limits of the buyer view</h2>
            <p style={{ color: "var(--muted)" }}>Early buyer activity is based on trades. An address that moved tokens to another wallet is not counted as selling, so the buyer view may not show everything an address did.</p>
          </section>
          <section>
            <h2 className="text-[19px] font-medium mb-2">No custody</h2>
            <p style={{ color: "var(--muted)" }}>Debut never connects to a wallet, holds funds, or places trades.</p>
          </section>
          <section>
            <h2 className="text-[19px] font-medium mb-2">Past results</h2>
            <p style={{ color: "var(--muted)" }}>How earlier listings did does not predict how a new listing will do.</p>
          </section>
          <section>
            <h2 className="text-[19px] font-medium mb-2">Changes</h2>
            <p style={{ color: "var(--muted)" }}>These terms may change as Debut changes.</p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
