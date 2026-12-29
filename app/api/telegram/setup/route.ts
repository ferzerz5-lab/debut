import { NextRequest, NextResponse } from "next/server";
import { siteUrl, telegramApi } from "@/lib/telegram";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// One time setup, so it can be done from a phone browser with no terminal.
// Open: /api/telegram/setup?key=YOUR_CRON_SECRET
// It points the bot webhook at this site and sets the command list.
// The key must match CRON_SECRET. Do not share the link.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.nextUrl.searchParams.get("key") !== secret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    return NextResponse.json({ error: "TELEGRAM_BOT_TOKEN is not set in Vercel yet" }, { status: 500 });
  }

  const webhookUrl = `${siteUrl()}/api/telegram`;
  await telegramApi("setWebhook", {
    url: webhookUrl,
    allowed_updates: ["message"],
    ...(process.env.TELEGRAM_WEBHOOK_SECRET
      ? { secret_token: process.env.TELEGRAM_WEBHOOK_SECRET }
      : {}),
  });
  await telegramApi("setMyCommands", {
    commands: [
      { command: "setkey", description: "add your own quicknode api key" },
      { command: "latest", description: "newest listings, with your code" },
      { command: "perps", description: "newest perp listings, with your code" },
      { command: "spot", description: "newest spot listings, with your code" },
      { command: "help", description: "what debut does" },
    ],
  });
  const me = (await telegramApi("getMe", {})) as { username?: string };

  return NextResponse.json({
    ok: true,
    bot: me.username ? `@${me.username}` : "unknown",
    webhook: webhookUrl,
    next: "open the bot in telegram and send /start, then check the alerts channel is set as TELEGRAM_CHANNEL_ID",
  });
}
