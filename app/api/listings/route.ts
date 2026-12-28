import { NextResponse } from "next/server";
import { getListings } from "@/lib/data";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  try {
    const data = await getListings();
    return NextResponse.json(data, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Listings are unavailable right now." }, { status: 502 });
  }
}
