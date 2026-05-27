import { NextRequest, NextResponse } from "next/server";
import { getOptionChainContractInfo } from "@/lib/option-chain";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;

  try {
    const data = await getOptionChainContractInfo({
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
      error instanceof Error ? error.message : "Failed to load contract info.";

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
