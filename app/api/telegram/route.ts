import { NextRequest, NextResponse } from "next/server";
import { getListings } from "@/lib/data";
import { validateSqlKey } from "@/lib/quicknode";
import { channelButtons, deleteMessage, formatList, sendMessage, setKeyText, welcomeText } from "@/lib/telegram";
import { decryptUserKey, encryptUserKey } from "@/lib/userKey";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Telegram webhook. If TELEGRAM_WEBHOOK_SECRET is set, only requests
// carrying that secret in X-Telegram-Bot-Api-Secret-Token are handled.
// Bot replies run on the user's own Quicknode API key, never the app key.
// /setkey YOUR_KEY validates the key, deletes that message, and replies
// with a personal code (the key, encrypted). /latest YOUR_CODE decrypts
// the code for that one reply. Nothing is stored, nothing logged.
export async function POST(req: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret && req.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const update = (await req.json().catch(() => null)) as {
    message?: { message_id?: number; chat?: { id?: number; type?: string }; text?: string };
  } | null;
  const chatId = update?.message?.chat?.id;
  const rawText = (update?.message?.text || "").trim();
  if (!chatId) return NextResponse.json({ ok: true });
  const parts = rawText.split(/\s+/);
  const command = (parts[0] || "").toLowerCase().split("@")[0];
  const arg = parts.slice(1).join(" ").trim();
  try {
    if (command === "/setkey") {
      if (update?.message?.chat?.type && update.message.chat.type !== "private") {
        await sendMessage(chatId, "send your key in a private chat with me, not in a group.");
      } else if (!arg) {
        await sendMessage(chatId, setKeyText());
      } else {
        if (update?.message?.message_id) await deleteMessage(chatId, update.message.message_id);
        const ok = await validateSqlKey(arg);
        if (!ok) {
          await sendMessage(chatId, "that key did not work. check you copied the whole key and that sql explorer is enabled on it, then send /setkey YOUR_KEY again.");
        } else {
          const code = encryptUserKey(arg);
          await sendMessage(chatId, [
            "done, your key works and i deleted the message with it.",
            "",
            "your personal code:",
            code,
            "",
            "keep it private and use it like this:",
            `/latest ${code}`,
            "",
            "same code works for /perps and /spot. you paste it each time, the bot stores nothing.",
          ].join("\n"), channelButtons());
        }
      }
    } else if (command === "/latest" || command === "/new" || command === "/perps" || command === "/spot") {
      if (!arg) {
        await sendMessage(chatId, setKeyText());
      } else {
        const userKey = decryptUserKey(arg);
        if (!userKey) {
          await sendMessage(chatId, "that code does not look right. send /setkey YOUR_KEY to get a fresh code, then use /latest with that code.");
        } else {
          const data = await getListings(userKey);
          const listings = command === "/perps" ? data.listings.filter((l) => l.market === "perp")
            : command === "/spot" ? data.listings.filter((l) => l.market === "spot") : data.listings;
          const heading = command === "/perps" ? "newest perp listings:" : command === "/spot" ? "newest spot listings:" : "newest hyperliquid listings:";
          await sendMessage(chatId, formatList(listings, data.source, heading), channelButtons());
        }
      }
    } else {
      await sendMessage(chatId, welcomeText(), channelButtons());
    }
  } catch {
    try {
      await sendMessage(chatId, "that did not work. if you used your code, check your key still has sql explorer enabled, or send /setkey YOUR_KEY for a fresh code.");
    } catch {}
  }
  return NextResponse.json({ ok: true });
}
