import { NextResponse } from "next/server";
import { getDetail } from "@/lib/data";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^(perp|spot):[@A-Za-z0-9:_\-\/\.]{1,40}$/.test(id)) {
    return NextResponse.json({ error: "Unknown listing." }, { status: 400 });
  }
  try {
    const data = await getDetail(id);
    if (!data) return NextResponse.json({ error: "Listing not found." }, { status: 404 });
    return NextResponse.json(data, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "This listing is unavailable right now." }, { status: 502 });
  }
}
