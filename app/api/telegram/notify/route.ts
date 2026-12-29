import { NextRequest, NextResponse } from "next/server";
import { getListings } from "@/lib/data";
import { formatListing, listingUrl, sendMessage } from "@/lib/telegram";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Posts new listing alerts to the Telegram channel.
// Called by the GitHub Actions schedule in .github/workflows/debut-alerts.yml,
// which works out which listing ids are new. Protected by CRON_SECRET so
// nobody else can make the bot post.
//
// Body: { "ids": ["perp:XTEN", "spot:@1311"] }
//   or: { "test": true } to post the newest listing once, labeled as a test.
export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const channelId = process.env.TELEGRAM_CHANNEL_ID;
  if (!channelId) {
    return NextResponse.json({ error: "TELEGRAM_CHANNEL_ID is not set" }, { status: 500 });
  }

  const body = (await req.json().catch(() => ({}))) as { ids?: unknown; test?: unknown };
  const data = await getListings();

  let targets = data.listings.filter(
    (l) => Array.isArray(body.ids) && (body.ids as unknown[]).includes(l.id),
  );
  const isTest = body.test === true;
  if (isTest) {
    targets = [...data.listings].sort((a, b) => b.listedAt - a.listedAt).slice(0, 1);
  }
  targets.sort((a, b) => a.listedAt - b.listedAt);

  const posted: string[] = [];
  for (const listing of targets) {
    const text = (isTest ? "test alert, ignore this one\n\n" : "") + formatListing(listing, data.source);
    await sendMessage(channelId, text, [{ text: `see ${listing.name} on debut`, url: listingUrl(listing) }]);
    posted.push(listing.id);
  }

  return NextResponse.json({ ok: true, posted, source: data.source });
}
