import Link from "next/link";
import type { Listing } from "@/lib/types";
import { fmtDate, fmtPct } from "@/lib/format";

function Pct({ v }: { v: number | null | undefined }) {
  if (v === null || v === undefined) return <span style={{ color: "#8d887e" }}>Not yet</span>;
  return <span className={v < 0 ? "neg" : "pos"}>{fmtPct(v)}</span>;
}

export function Preview({ listings, sourceLabel }: { listings: Listing[]; sourceLabel: string }) {
  const rows = listings.slice(0, 6);
  return (
    <div className="panel-dark grid-dark max-w-full overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: "#262626" }}>
        <span className="eyebrow eyebrow-light">New listings, newest first</span>
        <span className="eyebrow hidden sm:inline" style={{ color: "#9a958b" }}>Hyperliquid</span>
      </div>
      {rows.length === 0 ? (
        <p className="px-5 py-8 text-[14px]" style={{ color: "#9a958b" }}>Listings are unavailable right now.</p>
      ) : (
        <table className="w-full text-[12px] sm:text-[13px]">
          <thead>
            <tr className="eyebrow" style={{ color: "#8d887e" }}>
              <th className="text-left font-normal px-3 sm:px-5 py-3">Coin</th>
              <th className="text-left font-normal py-3">Listed</th>
              <th className="text-right font-normal py-3">Day one</th>
              <th className="text-right font-normal px-3 sm:px-5 py-3">Week one</th>
            </tr>
          </thead>
          <tbody className="mono">
            {rows.map((l) => (
              <tr key={l.id} className="border-t" style={{ borderColor: "#222" }}>
                <td className="px-3 sm:px-5 py-3">
                  <Link href={`/app?id=${encodeURIComponent(l.id)}`} className="flex items-center gap-2">
                    <span className="text-[14px]" style={{ fontFamily: "var(--font-outfit)" }}>{l.name}</span>
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 border" style={{ borderColor: "#333", color: "#b9b3a6" }}>
                      {l.market === "perp" ? "Perp" : "Spot"}
                    </span>
                  </Link>
                </td>
                <td className="py-3" style={{ color: "#b9b3a6" }}>{fmtDate(l.listedAt)}</td>
                <td className="py-3 text-right"><Pct v={l.dayOne?.changePct} /></td>
                <td className="px-3 sm:px-5 py-3 text-right"><Pct v={l.weekOne?.changePct} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="flex items-center justify-between px-5 py-3 border-t text-[11px] mono uppercase tracking-wider" style={{ borderColor: "#262626", color: "#8d887e" }}>
        <span>Source: {sourceLabel}</span>
        <Link href="/app" style={{ color: "var(--green)" }}>Open desk</Link>
      </div>
    </div>
  );
}
