import { NextRequest, NextResponse } from "next/server";
import { getOptionChainData } from "@/lib/option-chain";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  try {
    const data = await getOptionChainData({
      expiry: searchParams.get("expiry") ?? undefined,
      symbol: searchParams.get("symbol") ?? undefined,
      type: searchParams.get("type") ?? undefined,
    });

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to load option chain data.";

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
