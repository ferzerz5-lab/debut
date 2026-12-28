export function fmtPct(x: number | null | undefined, digits = 1): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return "Unavailable";
  const s = x > 0 ? "+" : x < 0 ? "-" : "";
  return s + Math.abs(x).toFixed(digits) + "%";
}

export function fmtPrice(x: number | null | undefined): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return "Unavailable";
  if (x >= 1000) return x.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (x >= 1) return x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return x.toPrecision(4);
}

export function fmtUsd(x: number | null | undefined): string {
  if (x === null || x === undefined || !Number.isFinite(x)) return "Unavailable";
  if (x >= 1_000_000) return "$" + (x / 1_000_000).toFixed(2) + "M";
  if (x >= 10_000) return "$" + (x / 1000).toFixed(1) + "K";
  return "$" + x.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

export function fmtDate(ms: number): string {
  return new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function fmtDateTime(ms: number): string {
  return (
    new Date(ms).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC"
  );
}

export function ageLabel(ms: number, now = Date.now()): string {
  const h = Math.max(0, (now - ms) / 3600_000);
  if (h < 1) return "under 1 hour ago";
  if (h < 48) return Math.floor(h) + (Math.floor(h) === 1 ? " hour ago" : " hours ago");
  const d = Math.floor(h / 24);
  return d + " days ago";
}

export function shortAddr(a: string): string {
  return a.length > 12 ? a.slice(0, 6) + "..." + a.slice(-4) : a;
}
