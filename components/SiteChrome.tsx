import Link from "next/link";

export function Mark({ dark = false }: { dark?: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" fill={dark ? "#f3efe6" : "#131313"} />
      <path d="M14 11h11c8 0 13 5.4 13 13s-5 13-13 13H14V11zm6.5 6v14h4.3c4.2 0 6.7-2.7 6.7-7s-2.5-7-6.7-7h-4.3z" fill={dark ? "#131313" : "#F3EFE6"} />
      <rect x="33" y="8" width="6" height="6" fill="#6CFF75" />
    </svg>
  );
}

export function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function Button({ href, children, light = false }: { href: string; children: React.ReactNode; light?: boolean }) {
  return (
    <Link href={href} className={light ? "btn btn-light" : "btn"}>
      <span>{children}</span>
      <span className="dot">
        <Arrow />
      </span>
    </Link>
  );
}

export function PoweredBy({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex flex-col items-start gap-2">
      <span className="eyebrow" style={{ color: "#b9b3a6", fontSize: 10 }}>Powered by</span>
      <span className="inline-flex items-center bg-[#131313] px-3 py-2" style={{ border: "1px solid #2a2a2a" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/quicknode-logo.svg" alt="Quicknode" width={compact ? 96 : 118} height={compact ? 15 : 19} />
      </span>
    </div>
  );
}

export function Header({ desk = false }: { desk?: boolean }) {
  return (
    <header className="border-b" style={{ borderColor: "var(--line)" }}>
      <div className="wrap flex items-center justify-between h-[68px]">
        <Link href="/" className="flex items-center gap-2.5">
          <Mark />
          <span className="serif text-[24px] leading-none">Debut</span>
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-[14px]" style={{ color: "var(--muted)" }}>
          <Link href="/#how">How it works</Link>
          <Link href="/#listings">Listings</Link>
          <Link href="/#quicknode">Quicknode</Link>
          <Link href="/#faq">FAQ</Link>
          <a href="https://t.me/debutlistings_bot" target="_blank" rel="noreferrer">Telegram bot</a>
          <Link href="/privacy">Privacy</Link>
        </nav>
        {desk ? (
          <Link href="/" className="text-[14px] border-b" style={{ borderColor: "var(--ink)" }}>Back to overview</Link>
        ) : (
          <Button href="/app">Open listings</Button>
        )}
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t" style={{ borderColor: "var(--line)" }}>
      <div className="wrap py-14 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <Mark />
            <span className="serif text-[24px] leading-none">Debut</span>
          </div>
          <p className="mt-4 text-[15px] max-w-sm" style={{ color: "var(--muted)" }}>
            New Hyperliquid listings, and how earlier ones did after day one and week one.
          </p>
          <div className="mt-6">
            <PoweredBy />
          </div>
        </div>
        <div className="text-[14px] flex flex-col gap-3">
          <span className="eyebrow" style={{ color: "var(--muted)" }}>Pages</span>
          <Link href="/app">Listings desk</Link>
          <a href="https://t.me/debutlistings_bot" target="_blank" rel="noreferrer">Telegram bot</a>
          <a href="https://t.me/debutlistings" target="_blank" rel="noreferrer">Listing alerts channel</a>
          <Link href="/#how">How it works</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
        <div className="text-[14px] flex flex-col gap-3" style={{ color: "var(--muted)" }}>
          <span className="eyebrow">Data</span>
          <p>Hyperliquid mainnet perpetuals and USDC spot pairs.</p>
          <p>Reads public market data only. No wallet connection.</p>
        </div>
      </div>
      <div className="wrap pb-10 text-[12px] mono" style={{ color: "var(--muted)" }}>
        Debut is for information only and is not financial advice. Past listings do not predict new ones.
      </div>
    </footer>
  );
}
