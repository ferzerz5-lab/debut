import { fmtDate, fmtPct, fmtPrice } from "./format";
import type { Listing, Source } from "./types";

// Debut Telegram bot helpers. The bot token is read only on the server and
// is never sent to the browser. Set TELEGRAM_BOT_TOKEN in Vercel.

export function siteUrl(): string {
  return (process.env.DEBUT_SITE_URL || "https://debutlistings.vercel.app").replace(/\/$/, "");
}

export function listingUrl(l: Listing): string {
  return `${siteUrl()}/app?id=${encodeURIComponent(l.id)}`;
}

export function botTokenSet(): boolean {
  return !!process.env.TELEGRAM_BOT_TOKEN;
}

type InlineButton = { text: string; url: string };

export async function telegramApi(method: string, body: Record<string, unknown>): Promise<unknown> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) throw new Error("TELEGRAM_BOT_TOKEN is not set");
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string; result?: unknown };
  if (!res.ok || !json.ok) throw new Error(`Telegram ${method} failed: ${json.description || res.status}`);
  return json.result;
}

export async function sendMessage(chatId: string | number, text: string, buttons?: InlineButton[]): Promise<void> {
  await telegramApi("sendMessage", {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
    ...(buttons && buttons.length
      ? { reply_markup: { inline_keyboard: [buttons] } }
      : {}),
  });
}

function sourceLine(source: Source): string {
  return source === "quicknode"
    ? "data from quicknode sql explorer"
    : "data from the hyperliquid public api";
}

function marketLabel(l: Listing): string {
  return l.market === "perp" ? "perp" : "spot";
}

// One listing, written the way it goes out in the channel and in the bot.
export function formatListing(l: Listing, source: Source): string {
  const lines = [
    `new hyperliquid listing: ${l.name} (${marketLabel(l)})`,
    "",
    `first price: ${fmtPrice(l.firstPrice)} ${l.quote}`,
  ];
  if (l.priceNow !== null) {
    lines.push(`now: ${fmtPrice(l.priceNow)} ${l.quote} (${fmtPct(l.nowPct)} since listing)`);
  }
  lines.push(`listed: ${fmtDate(l.listedAt)}`);
  lines.push("");
  lines.push("before you rush in, see how it did after day one and week one, how earlier listings of the same kind did, and whether the early big buyers are already selling:");
  lines.push(listingUrl(l));
  lines.push("");
  lines.push(sourceLine(source));
  return lines.join("\n");
}

// A short list for /latest, /perps and /spot. Newest first.
export function formatList(listings: Listing[], source: Source, heading: string): string {
  const rows = [...listings]
    .sort((a, b) => b.listedAt - a.listedAt)
    .slice(0, 8)
    .map((l) => {
      const now = l.priceNow !== null ? `, now ${fmtPct(l.nowPct)}` : "";
      return `${l.name} (${marketLabel(l)}), listed ${fmtDate(l.listedAt)}${now}\n${listingUrl(l)}`;
    });
  return [heading, "", ...rows, "", sourceLine(source)].join("\n\n");
}

export function welcomeText(): string {
  const lines = [
    "this is debut. it watches new hyperliquid listings so you do not have to.",
    "",
    "/latest - the newest listings, newest first",
    "/perps - newest perp listings",
    "/spot - newest spot listings",
    "",
    "tap a listing on debut to see the first price, day one, week one, now, how earlier listings of the same kind did, and whether the early big buyers are already selling.",
    "",
    siteUrl(),
  ];
  const channel = process.env.TELEGRAM_CHANNEL_URL;
  if (channel) {
    lines.push("", `for a ping when a new listing lands, join the alerts channel: ${channel}`);
  }
  return lines.join("\n");
}

export function channelButtons(): InlineButton[] {
  const buttons: InlineButton[] = [{ text: "open debut", url: siteUrl() }];
  const channel = process.env.TELEGRAM_CHANNEL_URL;
  if (channel) buttons.push({ text: "get listing alerts", url: channel });
  return buttons;
}
