const DEFAULT_BASE_URL = "https://www.nseindia.com";
const DEFAULT_ENDPOINT = "https://www.nseindia.com/api/option-chain-v3";

export type OptionChainQuery = {
  type?: string;
  symbol?: string;
  expiry?: string;
};

export type OptionLeg = {
  PChange: number;
  buyPrice1: number;
  buyQuantity1: number;
  change: number;
  changeinOpenInterest: number;
  expiryDate: string;
  identifier: string;
  impliedVolatility: number;
  lastPrice: number;
  openInterest: number;
  optionType: string | null;
  pChange: number;
  pchangeinOpenInterest: number;
  sellPrice1: number;
  sellQuantity1: number;
  strikePrice: number;
  totalBuyQuantity: number;
  totalSellQuantity: number;
  totalTradedVolume: number;
  underlying: string;
  underlyingValue: number;
};

export type OptionChainRow = {
  strikePrice: number;
  ce: OptionLeg | null;
  pe: OptionLeg | null;
};

export type OptionChainResponse = {
  meta: {
    expiry: string;
    fetchedAt: string;
    symbol: string;
    type: string;
    underlying: string | null;
    underlyingValue: number | null;
    rowCount: number;
  };
  rows: OptionChainRow[];
};

export type OptionChainContractInfoResponse = {
  expiryDates: string[];
  symbol: string;
  type: string;
  underlying: string | null;
  underlyingValue: number | null;
};

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function toOptionLeg(value: unknown): OptionLeg | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;
  const strikePrice = toNumber(record.strikePrice);

  if (strikePrice === null) {
    return null;
  }

  return {
    PChange: toNumber(record.PChange) ?? 0,
    buyPrice1: toNumber(record.buyPrice1) ?? 0,
    buyQuantity1: toNumber(record.buyQuantity1) ?? 0,
    change: toNumber(record.change) ?? 0,
    changeinOpenInterest: toNumber(record.changeinOpenInterest) ?? 0,
    expiryDate: typeof record.expiryDate === "string" ? record.expiryDate : "",
    identifier: typeof record.identifier === "string" ? record.identifier : "",
    impliedVolatility: toNumber(record.impliedVolatility) ?? 0,
    lastPrice: toNumber(record.lastPrice) ?? 0,
    openInterest: toNumber(record.openInterest) ?? 0,
    optionType:
      typeof record.optionType === "string" || record.optionType === null
        ? (record.optionType as string | null)
        : null,
    pChange: toNumber(record.pChange) ?? 0,
    pchangeinOpenInterest: toNumber(record.pchangeinOpenInterest) ?? 0,
    sellPrice1: toNumber(record.sellPrice1) ?? 0,
    sellQuantity1: toNumber(record.sellQuantity1) ?? 0,
    strikePrice,
    totalBuyQuantity: toNumber(record.totalBuyQuantity) ?? 0,
    totalSellQuantity: toNumber(record.totalSellQuantity) ?? 0,
    totalTradedVolume: toNumber(record.totalTradedVolume) ?? 0,
    underlying: typeof record.underlying === "string" ? record.underlying : "",
    underlyingValue: toNumber(record.underlyingValue) ?? 0,
  };
}

function sortRows(left: OptionChainRow, right: OptionChainRow): number {
  return left.strikePrice - right.strikePrice;
}

function extractExpiryDates(
  payload: Record<string, unknown>,
  rows: OptionChainRow[],
): string[] {
  const records = payload.records as Record<string, unknown> | undefined;
  const rawExpiryDates = Array.isArray(records?.expiryDates)
    ? records?.expiryDates
    : [];

  const expiryDates = rawExpiryDates
    .filter(
      (value): value is string =>
        typeof value === "string" && value.trim() !== "",
    )
    .map((value) => value.trim());

  if (expiryDates.length > 0) {
    return Array.from(new Set(expiryDates));
  }

  const fallbackDates = new Set<string>();

  for (const row of rows) {
    if (row.ce?.expiryDate) {
      fallbackDates.add(row.ce.expiryDate);
    }

    if (row.pe?.expiryDate) {
      fallbackDates.add(row.pe.expiryDate);
    }
  }

  return Array.from(fallbackDates)
    .filter((value) => value.trim() !== "")
    .sort();
}

export async function getOptionChainData(
  query: OptionChainQuery,
): Promise<OptionChainResponse> {
  const type = query.type?.trim() || "Indices";
  const symbol = query.symbol?.trim() || "NIFTY";
  const expiry = query.expiry?.trim() || "06-Dec-2027";
  const url = new URL(DEFAULT_ENDPOINT);

  url.searchParams.set("type", type);
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("expiry", expiry);

  const response = await fetch(url.toString(), {
    cache: "no-store",
    headers: {
      accept: "application/json,text/plain,*/*",
      origin: DEFAULT_BASE_URL,
      referer: `${DEFAULT_BASE_URL}/option-chain`,
      "user-agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    },
  });

  if (!response.ok) {
    throw new Error(
      `NSE responded with ${response.status} ${response.statusText}`,
    );
  }

  const payload = (await response.json()) as Record<string, unknown>;
  const records = payload.records as Record<string, unknown> | undefined;
  const sourceRows = Array.isArray(records?.data) ? records?.data : [];
  const rowMap = new Map<number, OptionChainRow>();
  let underlying: string | null = null;
  let underlyingValue: number | null = null;

  for (const item of sourceRows) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const record = item as Record<string, unknown>;
    const strikePrice = toNumber(record.strikePrice);

    if (strikePrice === null) {
      continue;
    }

    const ce = toOptionLeg(record.CE);
    const pe = toOptionLeg(record.PE);
    const existing = rowMap.get(strikePrice) ?? {
      strikePrice,
      ce: null,
      pe: null,
    };

    if (ce) {
      existing.ce = ce;
      underlying ??= ce.underlying || null;
      underlyingValue ??= ce.underlyingValue || null;
    }

    if (pe) {
      existing.pe = pe;
      underlying ??= pe.underlying || null;
      underlyingValue ??= pe.underlyingValue || null;
    }

    rowMap.set(strikePrice, existing);
  }

  const rows = Array.from(rowMap.values()).sort(sortRows);

  return {
    meta: {
      expiry,
      fetchedAt: new Date().toISOString(),
      symbol,
      type,
      underlying,
      underlyingValue,
      rowCount: rows.length,
    },
    rows,
  };
}

export async function getOptionChainContractInfo(
  query: OptionChainQuery,
): Promise<OptionChainContractInfoResponse> {
  const type = query.type?.trim() || "Indices";
  const symbol = query.symbol?.trim() || "NIFTY";
  const url = new URL(DEFAULT_ENDPOINT);

  url.searchParams.set("type", type);
  url.searchParams.set("symbol", symbol);

  const response = await fetch(url.toString(), {
    cache: "no-store",
    headers: {
      accept: "application/json,text/plain,*/*",
      origin: DEFAULT_BASE_URL,
      referer: `${DEFAULT_BASE_URL}/option-chain`,
      "user-agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    },
  });

  if (!response.ok) {
    throw new Error(
      `NSE responded with ${response.status} ${response.statusText}`,
    );
  }

  const payload = (await response.json()) as Record<string, unknown>;
  const records = payload.records as Record<string, unknown> | undefined;
  const sourceRows = Array.isArray(records?.data) ? records?.data : [];

  const expirySet = new Set<string>();
  let underlying: string | null = null;
  let underlyingValue: number | null = null;

  for (const item of sourceRows) {
    if (!item || typeof item !== "object") {
      continue;
    }

    const record = item as Record<string, unknown>;
    const ce = record.CE as Record<string, unknown> | undefined;
    const pe = record.PE as Record<string, unknown> | undefined;

    if (ce && typeof ce.expiryDate === "string" && ce.expiryDate.trim()) {
      expirySet.add(ce.expiryDate.trim());
      underlying ??= typeof ce.underlying === "string" ? ce.underlying : null;
      underlyingValue ??= toNumber(ce.underlyingValue);
    }

    if (pe && typeof pe.expiryDate === "string" && pe.expiryDate.trim()) {
      expirySet.add(pe.expiryDate.trim());
      underlying ??= typeof pe.underlying === "string" ? pe.underlying : null;
      underlyingValue ??= toNumber(pe.underlyingValue);
    }
  }

  const expiryDates = Array.from(expirySet).sort((a, b) => {
    const dateA = new Date(a).getTime();
    const dateB = new Date(b).getTime();
    return dateA - dateB;
  });

  return {
    expiryDates,
    symbol,
    type,
    underlying,
    underlyingValue,
  };
}
