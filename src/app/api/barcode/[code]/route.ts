import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { OFF_FIELDS, isValidBarcode, mapOffResponse } from "@/lib/openfoodfacts";

// Open Food Facts asks every app to identify itself with a User-Agent.
const USER_AGENT = process.env.OFF_USER_AGENT ?? "FridgeRezepte/0.1";

export async function GET(_request: Request, { params }: RouteContext<"/api/barcode/[code]">) {
  const { code } = await params;
  if (!isValidBarcode(code)) return NextResponse.json({ error: "invalid" }, { status: 400 });

  // Only signed-in users may use the lookup, so it is not an open proxy.
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${OFF_FIELDS}`,
      { headers: { "User-Agent": USER_AGENT }, next: { revalidate: 60 * 60 * 24 } },
    );
    if (res.status === 404) return NextResponse.json({ product: null });
    if (!res.ok) return NextResponse.json({ error: "upstream" }, { status: 502 });
    const product = mapOffResponse(code, await res.json(), await getLocale());
    return NextResponse.json({ product });
  } catch {
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  }
}
