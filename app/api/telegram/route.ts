import { NextRequest, NextResponse } from "next/server";
import { getListings } from "@/lib/data";
import { channelButtons, formatList, sendMessage, welcomeText } from "@/lib/telegram";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Telegram webhook. Telegram posts every message the bot receives here.
// If TELEGRAM_WEBHOOK_SECRET is set, only requests carrying that secret
// in the X-Telegram-Bot-Api-Secret-Token header are handled.
export async function POST(req: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret && req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const update = (await req.json().catch(() => null)) as {
    message?: { chat?: { id?: number }; text?: string };
  } | null;
  const chatId = update?.message?.chat?.id;
  const text = (update?.message?.text || "").trim().toLowerCase();
  if (!chatId) return NextResponse.json({ ok: true });

  try {
    if (text.startsWith("/latest") || text.startsWith("/new")) {
      const data = await getListings();
      await sendMessage(chatId, formatList(data.listings, data.source, "newest hyperliquid listings:"), channelButtons());
    } else if (text.startsWith("/perps")) {
      const data = await getListings();
      await sendMessage(
        chatId,
        formatList(data.listings.filter((l) => l.market === "perp"), data.source, "newest perp listings:"),
        channelButtons(),
      );
    } else if (text.startsWith("/spot")) {
      const data = await getListings();
      await sendMessage(
        chatId,
        formatList(data.listings.filter((l) => l.market === "spot"), data.source, "newest spot listings:"),
        channelButtons(),
      );
    } else {
      // /start, /help, and anything else gets the welcome message.
      await sendMessage(chatId, welcomeText(), channelButtons());
    }
  } catch {
    try {
      await sendMessage(chatId, "listings are unavailable right now. try again in a bit.");
    } catch {
      // Nothing else to do if Telegram itself is unreachable.
    }
  }

  // Always answer 200 so Telegram does not retry the same update.
  return NextResponse.json({ ok: true });
}
