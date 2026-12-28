"use client";

import { useEffect, useMemo, useState } from "react";
import type { DetailPayload, Listing, ListingsPayload, Market } from "@/lib/types";
import { ageLabel, fmtDate, fmtDateTime, fmtPct, fmtPrice, fmtUsd, shortAddr } from "@/lib/format";

type Filter = "all" | Market;

function Pct({ v, missing = "Not yet" }: { v: number | null | undefined; missing?: string }) {
  if (v === null || v === undefined) return <span style={{ color: "var(--muted)" }}>{missing}</span>;
  return <span className={v < 0 ? "neg" : "pos"}>{fmtPct(v)}</span>;
}

function Chart({ points, listedAt, firstPrice }: { points: { t: number; c: number }[]; listedAt: number; firstPrice: number }) {
  if (points.length < 2) return <p className="text-[14px]" style={{ color: "var(--muted)" }}>Chart unavailable.</p>;
  const w = 640, h = 220, pad = 8;
  const ts = points.map((p) => p.t);
  const minT = Math.min(...ts), maxT = Math.max(...ts);
  const vals = points.map((p) => p.c).concat(firstPrice);
  const minV = Math.min(...vals), maxV = Math.max(...vals);
  const x = (t: number) => pad + ((t - minT) / Math.max(1, maxT - minT)) * (w - pad * 2);
  const y = (v: number) => h - pad - ((v - minV) / Math.max(1e-12, maxV - minV)) * (h - pad * 2);
  const d = points.map((p, i) => (i ? "L" : "M") + x(p.t).toFixed(1) + " " + y(p.c).toFixed(1)).join(" ");
  const marks = [
    { t: listedAt + 86400_000, label: "24h" },
    { t: listedAt + 7 * 86400_000, label: "7d" },
  ].filter((m) => m.t <= maxT);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto block" role="img" aria-label="Price since listing">
      <line x1={pad} x2={w - pad} y1={y(firstPrice)} y2={y(firstPrice)} stroke="#3a3a3a" strokeDasharray="3 4" />
      {marks.map((m) => (
        <g key={m.label}>
          <line x1={x(m.t)} x2={x(m.t)} y1={pad} y2={h - pad} stroke="#3a3a3a" />
          <text x={x(m.t) + 4} y={pad + 12} fill="#9a958b" fontSize="11" fontFamily="monospace">{m.label}</text>
        </g>
      ))}
      <path d={d} fill="none" stroke="#6cff75" strokeWidth="1.8" />
    </svg>
  );
}

export function Desk({ initialId }: { initialId: string | null }) {
  const [data, setData] = useState<ListingsPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<string | null>(initialId);
  const [detail, setDetail] = useState<DetailPayload | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/listings")
      .then(async (r) => {
        if (!r.ok) throw new Error("bad");
        return (await r.json()) as ListingsPayload;
      })
      .then((d) => {
        if (!alive) return;
        setData(d);
        if (!selected && d.listings[0]) setSelected(d.listings[0].id);
      })
      .catch(() => alive && setError("Listings are unavailable right now. Try again in a minute."));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selected) return;
    let alive = true;
    setLoadingDetail(true);
    setDetailError(null);
    fetch("/api/listing?id=" + encodeURIComponent(selected))
      .then(async (r) => {
        if (!r.ok) throw new Error("bad");
        return (await r.json()) as DetailPayload;
      })
      .then((d) => alive && setDetail(d))
      .catch(() => alive && setDetailError("This listing could not be loaded."))
      .finally(() => alive && setLoadingDetail(false));
    const url = new URL(window.location.href);
    url.searchParams.set("id", selected);
    window.history.replaceState(null, "", url.toString());
    return () => {
      alive = false;
    };
  }, [selected]);

  const list = useMemo(() => {
    const all = data?.listings ?? [];
    return filter === "all" ? all : all.filter((l) => l.market === filter);
  }, [data, filter]);

  function choose(l: Listing) {
    setSelected(l.id);
    if (window.innerWidth < 900) {
      setTimeout(() => document.getElementById("detail")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }
  }

  const counts = {
    all: data?.listings.length ?? 0,
    perp: data?.listings.filter((l) => l.market === "perp").length ?? 0,
    spot: data?.listings.filter((l) => l.market === "spot").length ?? 0,
  };

  return (
    <div className="wrap py-8 md:py-12">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <p className="eyebrow eyebrow-dark mb-3">Listings desk</p>
          <h1 className="serif text-[38px] md:text-[50px] leading-[1.05]">New listings</h1>
          <p className="mt-3 text-[15px]" style={{ color: "var(--muted)" }}>Newest first. Tap a listing to see its history.</p>
        </div>
        <p className="mono text-[11px] uppercase tracking-wider" style={{ color: "var(--muted)" }}>
          Source: {data ? data.sourceLabel : "Loading"}
        </p>
      </div>
      {data?.notes.map((n) => (
        <p key={n} className="mt-3 text-[13px]" style={{ color: "var(--muted)" }}>{n}</p>
      ))}

      <div className="mt-8 grid gap-6 lg:grid-cols-[380px_1fr] items-start [&>*]:min-w-0">
        <div className="card order-2 lg:order-1 max-h-[560px] overflow-y-auto lg:max-h-[calc(100vh-40px)] lg:sticky lg:top-5">
          <div className="flex items-center justify-between gap-3 p-3 border-b" style={{ borderColor: "var(--line)" }}>
            <div className="seg" role="group" aria-label="Market">
              {(["all", "perp", "spot"] as Filter[]).map((f) => (
                <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {f === "all" ? "All" : f === "perp" ? "Perps" : "Spot"} {data ? counts[f] : ""}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="p-5 text-[14px]">{error}</p>}
          {!data && !error && <p className="p-5 text-[14px]" style={{ color: "var(--muted)" }}>Loading listings from live market data...</p>}
          <ul>
            {list.map((l) => (
              <li key={l.id} className="border-b last:border-b-0" style={{ borderColor: "var(--line)" }}>
                <button
                  onClick={() => choose(l)}
                  className="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3"
                  style={{ background: selected === l.id ? "var(--paper-2)" : "transparent" }}
                  aria-current={selected === l.id}
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="text-[16px] font-medium truncate">{l.name}</span>
                      <span className="mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 border" style={{ borderColor: "var(--line)", color: "var(--muted)" }}>
                        {l.market === "perp" ? "Perp" : "Spot"}
                      </span>
                    </span>
                    <span className="block mt-1 text-[12px] mono" style={{ color: "var(--muted)" }}>
                      {fmtDate(l.listedAt)}, {ageLabel(l.listedAt)}
                    </span>
                  </span>
                  <span className="text-right mono text-[13px] shrink-0">
                    <span className="block"><Pct v={l.weekOne?.changePct} /></span>
                    <span className="block text-[11px]" style={{ color: "var(--muted)" }}>week one</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div id="detail" className="min-w-0 scroll-mt-4 order-1 lg:order-2">
          {detailError && <div className="card p-6 text-[14px]">{detailError}</div>}
          {!detail && !detailError && <div className="card p-6 text-[14px]" style={{ color: "var(--muted)" }}>{loadingDetail || !data ? "Loading listing..." : "Pick a listing."}</div>}
          {detail && <Detail d={detail} loading={loadingDetail} />}
        </div>
      </div>
    </div>
  );
}

function Detail({ d, loading }: { d: DetailPayload; loading: boolean }) {
  const l = d.listing;
  const b = d.buyers;
  return (
    <div className="grid gap-6" style={{ opacity: loading ? 0.6 : 1 }}>
      <div className="panel-dark">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 md:px-7 pt-6">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="serif text-[34px] leading-none">{l.name}</h2>
              <span className="mono text-[10px] uppercase tracking-wider px-1.5 py-0.5 border" style={{ borderColor: "#333", color: "#b9b3a6" }}>
                {l.market === "perp" ? "Perp" : "Spot / " + l.quote}
              </span>
              {l.delisted && <span className="mono text-[10px] uppercase tracking-wider" style={{ color: "#ff8a70" }}>Delisted</span>}
            </div>
            <p className="mt-3 text-[13px] mono" style={{ color: "#9a958b" }}>
              First traded {fmtDateTime(l.listedAt)}, {ageLabel(l.listedAt)}
            </p>
          </div>
          <p className="mono text-[11px] uppercase tracking-wider" style={{ color: "#9a958b" }}>Source: {d.sourceLabel}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-px mt-6" style={{ background: "#262626", borderTop: "1px solid #262626", borderBottom: "1px solid #262626" }}>
          <Stat label="First price" value={fmtPrice(l.firstPrice)} />
          <Stat label="Day one" value={<Pct v={l.dayOne?.changePct} />} sub={l.dayOne ? fmtPrice(l.dayOne.price) : "Under 24h old"} />
          <Stat label="Week one" value={<Pct v={l.weekOne?.changePct} />} sub={l.weekOne ? fmtPrice(l.weekOne.price) : "Under 7 days old"} />
          <Stat label="Now" value={<Pct v={l.nowPct} missing="Unavailable" />} sub={l.priceNow ? fmtPrice(l.priceNow) : ""} />
        </div>
        <div className="px-3 md:px-5 py-4">
          <Chart points={d.candles} listedAt={l.listedAt} firstPrice={l.firstPrice} />
          <p className="px-2 text-[11px] mono uppercase tracking-wider" style={{ color: "#8d887e" }}>Price since listing. Dashed line is the first price.</p>
        </div>
      </div>

      <div className="card p-5 md:p-7">
        <p className="eyebrow eyebrow-dark mb-3">Past {l.market === "perp" ? "perp" : "spot"} listings</p>
        <h3 className="serif text-[26px] leading-tight">How earlier listings did</h3>
        <div className="mt-5 grid gap-px sm:grid-cols-2" style={{ background: "var(--line)", border: "1px solid var(--line)" }}>
          <PastBox title="After day one" s={d.past.dayOne} />
          <PastBox title="After week one" s={d.past.weekOne} />
        </div>
        {d.past.rows.length > 0 ? (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="eyebrow" style={{ color: "var(--muted)" }}>
                  <th className="text-left font-normal py-2">Listing</th>
                  <th className="text-left font-normal py-2">Listed</th>
                  <th className="text-right font-normal py-2">Day one</th>
                  <th className="text-right font-normal py-2">Week one</th>
                </tr>
              </thead>
              <tbody className="mono">
                {d.past.rows.map((r) => (
                  <tr key={r.id} className="border-t" style={{ borderColor: "var(--line)" }}>
                    <td className="py-2.5" style={{ fontFamily: "var(--font-outfit)", fontSize: 14 }}>{r.name}</td>
                    <td className="py-2.5" style={{ color: "var(--muted)" }}>{fmtDate(r.listedAt)}</td>
                    <td className="py-2.5 text-right"><Pct v={r.dayOne} missing="Unavailable" /></td>
                    <td className="py-2.5 text-right"><Pct v={r.weekOne} missing="Unavailable" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-5 text-[14px]" style={{ color: "var(--muted)" }}>No earlier listings with history are tracked for this market.</p>
        )}
      </div>

      <div className="card p-5 md:p-7">
        <p className="eyebrow eyebrow-dark mb-3">Early big buyers</p>
        <h3 className="serif text-[26px] leading-tight">Are the early big buyers selling?</h3>
        {!b.available ? (
          <p className="mt-4 text-[15px] leading-relaxed" style={{ color: "var(--muted)" }}>Unavailable. {b.reason}</p>
        ) : (
          <>
            {b.summary && (
              <p className="mt-4 text-[15px] leading-relaxed">
                Of the {b.summary.tracked} largest buyers in the first {b.windowHours} hours, {b.summary.soldMost} sold at least half of what they bought,{" "}
                {b.summary.soldSome} sold some, and {b.summary.noSellsSeen} have no sells on record.
              </p>
            )}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="eyebrow" style={{ color: "var(--muted)" }}>
                    <th className="text-left font-normal py-2">Address</th>
                    <th className="text-right font-normal py-2">Bought early</th>
                    <th className="text-right font-normal py-2">Sold since</th>
                    <th className="text-right font-normal py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="mono">
                  {b.rows.map((r) => (
                    <tr key={r.address} className="border-t" style={{ borderColor: "var(--line)" }}>
                      <td className="py-2.5">{shortAddr(r.address)}</td>
                      <td className="py-2.5 text-right">{fmtUsd(r.earlyBoughtUsd)}</td>
                      <td className="py-2.5 text-right">{Math.min(999, r.soldShare * 100).toFixed(0)}%</td>
                      <td className="py-2.5 text-right">{r.status === "sold-most" ? "Sold most" : r.status === "sold-some" ? "Sold some" : "No sells seen"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-[13px] leading-relaxed" style={{ color: "var(--muted)" }}>
              Based on trades only. An address that moved tokens to another wallet is not counted as selling, and a buyer may also have bought more later.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="bg-[#161616] px-5 md:px-6 py-4">
      <p className="eyebrow" style={{ color: "#9a958b" }}>{label}</p>
      <p className="mono text-[22px] mt-2">{value}</p>
      {sub && <p className="mono text-[12px] mt-1" style={{ color: "#8d887e" }}>{sub}</p>}
    </div>
  );
}

function PastBox({ title, s }: { title: string; s: DetailPayload["past"]["dayOne"] }) {
  return (
    <div className="bg-[var(--cream)] p-5" style={{ background: "var(--cream)" }}>
      <p className="eyebrow" style={{ color: "var(--muted)" }}>{title}</p>
      {s ? (
        <>
          <p className={"mono text-[28px] mt-2 " + ((s.medianPct ?? 0) < 0 ? "neg" : "pos")}>{fmtPct(s.medianPct)}</p>
          <p className="text-[13px] mt-1" style={{ color: "var(--muted)" }}>
            Median of {s.count} earlier listings. {s.lowerCount} were lower, {s.higherCount} were higher.
          </p>
        </>
      ) : (
        <p className="mt-2 text-[14px]" style={{ color: "var(--muted)" }}>Unavailable</p>
      )}
    </div>
  );
}
