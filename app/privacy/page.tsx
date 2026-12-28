import { Footer, Header } from "@/components/SiteChrome";

export const metadata = { title: "Privacy | Debut" };

export default function Page() {
  return (
    <>
      <Header />
      <main className="wrap py-16 md:py-24">
        <h1 className="serif text-[42px] md:text-[54px] leading-[1.05]">Privacy</h1>
        <div className="mt-10 max-w-2xl space-y-8 text-[16px] leading-relaxed">
          <section>
            <h2 className="text-[19px] font-medium mb-2">What Debut collects</h2>
            <p style={{ color: "var(--muted)" }}>Debut does not ask you to sign in, connect a wallet, or enter personal details. It does not use advertising trackers.</p>
          </section>
          <section>
            <h2 className="text-[19px] font-medium mb-2">Server logs</h2>
            <p style={{ color: "var(--muted)" }}>Like most websites, the hosting provider may keep standard technical logs, such as IP address, browser type and the pages requested, to run and protect the site.</p>
          </section>
          <section>
            <h2 className="text-[19px] font-medium mb-2">Market data</h2>
            <p style={{ color: "var(--muted)" }}>Debut reads public Hyperliquid market data from Quicknode SQL Explorer or from Hyperliquid's public API. These requests are made by the server, not by your browser, and do not include information about you.</p>
          </section>
          <section>
            <h2 className="text-[19px] font-medium mb-2">Wallet addresses</h2>
            <p style={{ color: "var(--muted)" }}>Debut can show public blockchain addresses of traders who bought a newly listed coin early. These addresses are public on-chain data. Debut does not try to link them to any person.</p>
          </section>
          <section>
            <h2 className="text-[19px] font-medium mb-2">Contact</h2>
            <p style={{ color: "var(--muted)" }}>Questions about this page can be raised through the channel where you found Debut.</p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
