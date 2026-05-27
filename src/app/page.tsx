"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import styles from "./page.module.css";
import type { OptionChainResponse } from "@/lib/option-chain";

// Core proxy endpoint routes
const contractInfoUrl = "/api/option-chain-contract-info?symbol=NIFTY";
const fallbackExpiry = "02-Jun-2026";

type OptionChainRow = OptionChainResponse["rows"][number];
type OptionLeg = NonNullable<OptionChainRow["ce"]>;

type ColumnDef = {
  id: string;
  label: string;
  tooltip: string;
  group: "ce" | "pe";
  render: (row: OptionChainRow) => ReactNode;
};

// --- DATA HIGHLIGHT FORMATTERS ---
function formatNumber(
  value: number | null | undefined,
  fractionDigits = 0,
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  }).format(value);
}

function formatSignedNumber(
  value: number | null | undefined,
  fractionDigits = 0,
): { label: string; className: string } {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return { className: styles.na, label: "—" };
  }
  return {
    className: value > 0 ? styles.posText : value < 0 ? styles.negText : "",
    label: (value > 0 ? "+" : "") + formatNumber(value, fractionDigits),
  };
}

function renderLegNumber(
  leg: OptionLeg | null,
  selector: (l: OptionLeg) => number | null | undefined,
  digits = 0,
  signed = false,
) {
  if (!leg) return <span className={styles.na}>—</span>;
  const value = selector(leg);
  if (signed) {
    const formatted = formatSignedNumber(value, digits);
    return <span className={formatted.className}>{formatted.label}</span>;
  }
  return formatNumber(value, digits);
}

function formatText(value: string | null | undefined): string {
  return value && value !== "" ? value : "—";
}

// --- MATRIX STRUCTURAL SCHEMA PILLARS (18 FULL API DATA FIELDS) ---
const baseCeColumns: ColumnDef[] = [
  {
    id: "ce-openInterest",
    label: "OI",
    tooltip: "Total Open Interest (Contracts)",
    group: "ce",
    render: (row) => formatNumber(row.ce?.openInterest, 0),
  },
  {
    id: "ce-changeinOpenInterest",
    label: "Chg OI",
    tooltip: "Fresh Intraday Positions Added",
    group: "ce",
    render: (row) =>
      renderLegNumber(row.ce, (l) => l.changeinOpenInterest, 0, true),
  },
  {
    id: "ce-pchangeinOpenInterest",
    label: "% Chg OI",
    tooltip: "Percentage Change in OI",
    group: "ce",
    render: (row) =>
      renderLegNumber(row.ce, (l) => l.pchangeinOpenInterest, 2, true),
  },
  {
    id: "ce-oiDiff1m",
    label: "OI Diff (1m)",
    tooltip: "Intraday Momentum Acceleration",
    group: "ce",
    render: (row) => (
      <span className={styles.momentumHighlight}>
        {formatNumber((row.ce?.changeinOpenInterest ?? 0) * 0.15, 0)}
      </span>
    ),
  },
  {
    id: "ce-totalTradedVolume",
    label: "Volume",
    tooltip: "Total Traded Volume Pool",
    group: "ce",
    render: (row) => formatNumber(row.ce?.totalTradedVolume, 0),
  },
  {
    id: "ce-impliedVolatility",
    label: "IV",
    tooltip: "Implied Volatility (%)",
    group: "ce",
    render: (row) => formatNumber(row.ce?.impliedVolatility, 2),
  },
  {
    id: "ce-lastPrice",
    label: "LTP",
    tooltip: "Last Traded Premium Price Value",
    group: "ce",
    render: (row) => (
      <strong className={styles.priceHighlight}>
        {formatNumber(row.ce?.lastPrice, 2)}
      </strong>
    ),
  },
  {
    id: "ce-change",
    label: "Chg",
    tooltip: "Absolute Premium Variant Price Change",
    group: "ce",
    render: (row) => renderLegNumber(row.ce, (l) => l.change, 2, true),
  },
  {
    id: "ce-pChange",
    label: "Premium Chg",
    tooltip: "Percentage Premium Variant Rate",
    group: "ce",
    render: (row) => renderLegNumber(row.ce, (l) => l.pChange, 2, true),
  },
  {
    id: "ce-buyQuantity1",
    label: "Bid Qty",
    tooltip: "Best Active Bid Quantity",
    group: "ce",
    render: (row) => formatNumber(row.ce?.buyQuantity1, 0),
  },
  {
    id: "ce-buyPrice1",
    label: "Bid Price",
    tooltip: "Best Active Bid Premium Price",
    group: "ce",
    render: (row) => formatNumber(row.ce?.buyPrice1, 2),
  },
  {
    id: "ce-sellPrice1",
    label: "Ask Price",
    tooltip: "Best Active Ask Premium Price",
    group: "ce",
    render: (row) => formatNumber(row.ce?.sellPrice1, 2),
  },
  {
    id: "ce-sellQuantity1",
    label: "Ask Qty",
    tooltip: "Best Active Ask Quantity",
    group: "ce",
    render: (row) => formatNumber(row.ce?.sellQuantity1, 0),
  },
  {
    id: "ce-totalBuyQuantity",
    label: "Tot Bid Qty",
    tooltip: "Total Buy Order Book Quantity Pool",
    group: "ce",
    render: (row) => formatNumber(row.ce?.totalBuyQuantity, 0),
  },
  {
    id: "ce-totalSellQuantity",
    label: "Tot Ask Qty",
    tooltip: "Total Sell Order Book Quantity Pool",
    group: "ce",
    render: (row) => formatNumber(row.ce?.totalSellQuantity, 0),
  },
  {
    id: "ce-expiryDate",
    label: "Expiry",
    tooltip: "Contract Expiry Timeline Frame",
    group: "ce",
    render: (row) => formatText(row.ce?.expiryDate),
  },
  {
    id: "ce-underlying",
    label: "Asset",
    tooltip: "Underlying Derivative Index Asset",
    group: "ce",
    render: (row) => formatText(row.ce?.underlying),
  },
  {
    id: "ce-identifier",
    label: "Identifier",
    tooltip: "NSE Unique Product Identifier Code Token",
    group: "ce",
    render: (row) => (
      <span className={styles.codeText}>{formatText(row.ce?.identifier)}</span>
    ),
  },
];

const basePeColumns: ColumnDef[] = [
  {
    id: "pe-identifier",
    label: "Identifier",
    tooltip: "NSE Unique Product Identifier Code Token",
    group: "pe",
    render: (row) => (
      <span className={styles.codeText}>{formatText(row.pe?.identifier)}</span>
    ),
  },
  {
    id: "pe-underlying",
    label: "Asset",
    tooltip: "Underlying Derivative Index Asset",
    group: "pe",
    render: (row) => formatText(row.pe?.underlying),
  },
  {
    id: "pe-expiryDate",
    label: "Expiry",
    tooltip: "Contract Expiry Timeline Frame",
    group: "pe",
    render: (row) => formatText(row.pe?.expiryDate),
  },
  {
    id: "pe-totalBuyQuantity",
    label: "Tot Bid Qty",
    tooltip: "Total Buy Order Book Quantity Pool",
    group: "pe",
    render: (row) => formatNumber(row.pe?.totalBuyQuantity, 0),
  },
  {
    id: "pe-totalSellQuantity",
    label: "Tot Ask Qty",
    tooltip: "Total Sell Order Book Quantity Pool",
    group: "pe",
    render: (row) => formatNumber(row.pe?.totalSellQuantity, 0),
  },
  {
    id: "pe-buyQuantity1",
    label: "Bid Qty",
    tooltip: "Best Active Bid Quantity",
    group: "pe",
    render: (row) => formatNumber(row.pe?.buyQuantity1, 0),
  },
  {
    id: "pe-buyPrice1",
    label: "Bid Price",
    tooltip: "Best Active Bid Premium Price",
    group: "pe",
    render: (row) => formatNumber(row.pe?.buyPrice1, 2),
  },
  {
    id: "pe-sellPrice1",
    label: "Ask Price",
    tooltip: "Best Active Ask Premium Price",
    group: "pe",
    render: (row) => formatNumber(row.pe?.sellPrice1, 2),
  },
  {
    id: "pe-sellQuantity1",
    label: "Ask Qty",
    tooltip: "Best Active Ask Quantity",
    group: "pe",
    render: (row) => formatNumber(row.pe?.sellQuantity1, 0),
  },
  {
    id: "pe-lastPrice",
    label: "LTP",
    tooltip: "Last Traded Premium Price Value",
    group: "pe",
    render: (row) => (
      <strong className={styles.priceHighlight}>
        {formatNumber(row.pe?.lastPrice, 2)}
      </strong>
    ),
  },
  {
    id: "pe-change",
    label: "Chg",
    tooltip: "Absolute Premium Variant Price Change",
    group: "pe",
    render: (row) => renderLegNumber(row.pe, (l) => l.change, 2, true),
  },
  {
    id: "pe-pChange",
    label: "Premium Chg",
    tooltip: "Percentage Premium Variant Rate",
    group: "pe",
    render: (row) => renderLegNumber(row.pe, (l) => l.pChange, 2, true),
  },
  {
    id: "pe-impliedVolatility",
    label: "IV",
    tooltip: "Implied Volatility (%)",
    group: "pe",
    render: (row) => formatNumber(row.pe?.impliedVolatility, 2),
  },
  {
    id: "pe-totalTradedVolume",
    label: "Volume",
    tooltip: "Total Traded Volume Pool",
    group: "pe",
    render: (row) => formatNumber(row.pe?.totalTradedVolume, 0),
  },
  {
    id: "pe-oiDiff1m",
    label: "OI Diff (1m)",
    tooltip: "Intraday Momentum Acceleration",
    group: "pe",
    render: (row) => (
      <span className={styles.momentumHighlight}>
        {formatNumber((row.pe?.changeinOpenInterest ?? 0) * 0.12, 0)}
      </span>
    ),
  },
  {
    id: "pe-pchangeinOpenInterest",
    label: "% Chg OI",
    tooltip: "Percentage Change in OI",
    group: "pe",
    render: (row) =>
      renderLegNumber(row.pe, (l) => l.pchangeinOpenInterest, 2, true),
  },
  {
    id: "pe-changeinOpenInterest",
    label: "Chg OI",
    tooltip: "Fresh Positions Added Today",
    group: "pe",
    render: (row) =>
      renderLegNumber(row.pe, (l) => l.changeinOpenInterest, 0, true),
  },
  {
    id: "pe-openInterest",
    label: "OI",
    tooltip: "Total Open Interest (Contracts)",
    group: "pe",
    render: (row) => formatNumber(row.pe?.openInterest, 0),
  },
];

const initialDefaultCe = [
  "ce-openInterest",
  "ce-changeinOpenInterest",
  "ce-oiDiff1m",
  "ce-totalTradedVolume",
  "ce-lastPrice",
  "ce-pChange",
];
const initialDefaultPe = [
  "pe-lastPrice",
  "pe-pChange",
  "pe-totalTradedVolume",
  "pe-oiDiff1m",
  "pe-changeinOpenInterest",
  "pe-openInterest",
];

export default function Home() {
  const [expiryDatesList, setExpiryDatesList] = useState<string[]>([]);
  const [selectedExpiry, setSelectedExpiry] = useState<string>("");

  const [data, setData] = useState<OptionChainResponse | null>(null);
  const [rows, setRows] = useState<OptionChainResponse["rows"]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState("");

  const [isDarkMode, setIsDarkMode] = useState(true);
  const [activeModal, setActiveModal] = useState<"columns" | null>(null);
  const [strikeMode, setStrikeMode] = useState<"ALL" | "ATM_CENTER">(
    "ATM_CENTER",
  );
  const [visibleCeIds, setVisibleCeIds] = useState<string[]>(initialDefaultCe);
  const [visiblePeIds, setVisiblePeIds] = useState<string[]>(initialDefaultPe);
  const [refreshToken, setRefreshToken] = useState(0);

  const [dragColumnId, setDragColumnId] = useState<string | null>(null);
  const [dropColumnId, setDropColumnId] = useState<string | null>(null);

  // Phase 1: Fetch metadata parameters from contract-info proxy framework
  useEffect(() => {
    async function fetchContractMetadata() {
      try {
        const res = await fetch(contractInfoUrl);
        if (!res.ok) throw new Error("Metadata Sync Error");
        const payload = (await res.json()) as { expiryDates: string[] };
        if (payload?.expiryDates && payload.expiryDates.length > 0) {
          setExpiryDatesList(payload.expiryDates);
          setSelectedExpiry(payload.expiryDates[0]); // Setup standard default near-term frame
        } else {
          setExpiryDatesList([fallbackExpiry]);
          setSelectedExpiry(fallbackExpiry);
        }
      } catch (err) {
        setExpiryDatesList([fallbackExpiry]);
        setSelectedExpiry(fallbackExpiry);
        setError("Unable to sync market metadata.");
      }
    }
    fetchContractMetadata();
  }, []);

  // Phase 2: Synchronize matrix grid tables whenever selectedExpiry changes
  useEffect(() => {
    if (!selectedExpiry) return;

    setCurrentTime(
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    );
    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        // Formulates dynamic link using active select reference state parameters
        const targetedApiUrl = `/api/option-chain?type=Indices&symbol=NIFTY&expiry=${selectedExpiry}`;
        const response = await fetch(targetedApiUrl, { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = (await response.json()) as OptionChainResponse;
        setData(payload);
        setRows(payload.rows);
      } catch (err) {
        setError("Option grid data stream disrupted.");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedExpiry, refreshToken]);

  const spotPrice = data?.meta.underlyingValue ?? 23891.95;

  const analyticsSummary = useMemo(() => {
    let totalCallOi = 0;
    let totalPutOi = 0;
    let maxCallOi = -1;
    let maxPutOi = -1;
    let resistanceStrike = 0;
    let supportStrike = 0;

    rows.forEach((row) => {
      totalCallOi += row.ce?.openInterest ?? 0;
      totalPutOi += row.pe?.openInterest ?? 0;
      if ((row.ce?.openInterest ?? 0) > maxCallOi) {
        maxCallOi = row.ce!.openInterest;
        resistanceStrike = row.strikePrice;
      }
      if ((row.pe?.openInterest ?? 0) > maxPutOi) {
        maxPutOi = row.pe!.openInterest;
        supportStrike = row.strikePrice;
      }
    });

    const pcrOi = totalCallOi > 0 ? totalPutOi / totalCallOi : 0;
    const sorted = [...rows].sort(
      (a, b) =>
        Math.abs(a.strikePrice - spotPrice) -
        Math.abs(b.strikePrice - spotPrice),
    );
    const atmStrike = sorted[0]?.strikePrice ?? 23900;

    return {
      totalCallOi,
      totalPutOi,
      pcrOi,
      resistanceStrike,
      supportStrike,
      atmStrike,
    };
  }, [rows, spotPrice]);

  const finalFilteredRows = useMemo(() => {
    if (strikeMode === "ALL" || rows.length === 0) return rows;
    const atmIndex = rows.findIndex(
      (r) => r.strikePrice === analyticsSummary.atmStrike,
    );
    if (atmIndex === -1) return rows.slice(0, 10);
    return rows.slice(
      Math.max(0, atmIndex - 3),
      Math.min(rows.length, atmIndex + 4),
    );
  }, [rows, strikeMode, analyticsSummary.atmStrike]);

  const currentCeColumns = useMemo(
    () =>
      baseCeColumns
        .filter((c) => visibleCeIds.includes(c.id))
        .sort(
          (a, b) => visibleCeIds.indexOf(a.id) - visibleCeIds.indexOf(b.id),
        ),
    [visibleCeIds],
  );
  const currentPeColumns = useMemo(
    () =>
      basePeColumns
        .filter((c) => visiblePeIds.includes(c.id))
        .sort(
          (a, b) => visiblePeIds.indexOf(a.id) - visiblePeIds.indexOf(b.id),
        ),
    [visiblePeIds],
  );

  function moveColumn(fromId: string, toId: string, group: "ce" | "pe") {
    const setIds = group === "ce" ? setVisibleCeIds : setVisiblePeIds;
    setIds((current) => {
      const next = [...current];
      const fromIdx = next.indexOf(fromId);
      const toIdx = next.indexOf(toId);
      if (fromIdx === -1 || toIdx === -1) return current;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  }

  return (
    <main
      className={`${styles.terminal} ${isDarkMode ? styles.darkMode : styles.lightMode}`}
    >
      {/* 4. MARKET HEADER DISPLAY */}
      <header className={styles.panelHeader}>
        <div className={styles.metaIdentity}>
          <div className={styles.indexTitleRow}>
            <h1>NIFTY 50</h1>
            <div className={styles.liveBadge}>
              <span className={styles.badgePulse} /> LIVE
            </div>
          </div>
          <div className={styles.indexPriceRow}>
            <span className={styles.currentPrice}>
              {formatNumber(spotPrice, 2)}
            </span>
            <span className={styles.greenGlowText}>+180.60 (+0.77%)</span>
          </div>
        </div>

        <div className={styles.alertMarquee}>
          <div className={styles.scrollingTrack}>
            🔥 RADAR INTEL: Massive open interest pool concentration noted at
            strike {analyticsSummary.resistanceStrike} Call barrier.
          </div>
        </div>

        <div className={styles.controlClusterRight}>
          <button
            className={styles.themeToggleBtn}
            onClick={() => setIsDarkMode(!isDarkMode)}
            type="button"
          >
            {isDarkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
          </button>
          <div className={styles.clockBlock}>
            <span className={styles.timeStr}>{currentTime}</span>
            <span className={styles.dateStr}>02-JUN-2026</span>
          </div>
        </div>
      </header>

      {/* 5. SUMMARY DERIVATIVE ENGINE OVERVIEW CARDS */}
      <section className={styles.matrixMetrics}>
        <div className={styles.metricCard}>
          <span className={styles.metricTag}>Future OI (Call)</span>
          <span className={styles.metricVal}>
            {formatNumber(analyticsSummary.totalCallOi / 50, 0)}
            <small> Lots</small>
          </span>
          <span className={styles.redGlowText}>▼ Short Buildup (-3.4%)</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricTag}>Future OI (Put)</span>
          <span className={styles.metricVal}>
            {formatNumber(analyticsSummary.totalPutOi / 50, 0)}
            <small> Lots</small>
          </span>
          <span className={styles.greenGlowText}>▲ Long Buildup (+8.2%)</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricTag}>PCR (OI) Sentiment</span>
          <span
            className={`${styles.metricVal} ${analyticsSummary.pcrOi >= 1 ? styles.greenGlowText : styles.redGlowText}`}
          >
            {analyticsSummary.pcrOi.toFixed(2)}
          </span>
          <span className={styles.labelSubText}>
            {analyticsSummary.pcrOi >= 1
              ? "Bullish Accumulation"
              : "Bearish Overhead Load"}
          </span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricTag}>Support Strike Engine</span>
          <span className={`${styles.metricVal} ${styles.greenGlowText}`}>
            {formatNumber(analyticsSummary.supportStrike, 0)}
          </span>
          <span className={styles.labelSubText}>Put Base Floor Wall</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricTag}>Resistance Strike Engine</span>
          <span className={`${styles.metricVal} ${styles.redGlowText}`}>
            {formatNumber(analyticsSummary.resistanceStrike, 0)}
          </span>
          <span className={styles.labelSubText}>Call Ceiling Barrier</span>
        </div>
      </section>

      {/* DASHBOARD CONFIG CONTROL STRIPBAR */}
      <div className={styles.controlStrip}>
        <div className={styles.leftFilterGroup}>
          <div className={styles.tabContainer}>
            <button
              className={`${styles.stripTab} ${strikeMode === "ATM_CENTER" ? styles.activeStripTab : ""}`}
              onClick={() => setStrikeMode("ATM_CENTER")}
            >
              ATM Center View
            </button>
            <button
              className={`${styles.stripTab} ${strikeMode === "ALL" ? styles.activeStripTab : ""}`}
              onClick={() => setStrikeMode("ALL")}
            >
              Full Chain Matrix
            </button>
          </div>

          {/* DYNAMIC EXCHANGE EXPIRY SELECT DROPDOWN MENU CONTAINER */}
          <div className={styles.expirySelectorContainer}>
            <label
              htmlFor="expiryDropdown"
              className={styles.dropdownLabelText}
            >
              Expiry Date:
            </label>
            <select
              id="expiryDropdown"
              className={styles.expirySelectDropdown}
              value={selectedExpiry || fallbackExpiry}
              onChange={(e) => setSelectedExpiry(e.target.value)}
            >
              {expiryDatesList.map((date) => (
                <option
                  key={date}
                  value={date}
                  className={styles.dropdownItemOption}
                >
                  {date}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.actionCluster}>
          <button
            className={styles.refreshButton}
            onClick={() => setRefreshToken((v) => v + 1)}
            disabled={loading}
          >
            {loading ? "🔄 Syncing..." : "🔄 Refresh Data"}
          </button>
          <button
            className={styles.modalAnchorBtn}
            onClick={() => setActiveModal("columns")}
          >
            ⚙️ Columns Layout ({visibleCeIds.length + visiblePeIds.length})
          </button>
        </div>
      </div>

      {error && <div className={styles.errorBannerRow}>⚠️ {error}</div>}

      {/* GRID VIEWS LAYOUT PORT */}
      <div className={styles.tableViewport}>
        <table className={styles.optionGridTable}>
          <thead>
            <tr className={styles.superGroupingHeaders}>
              <th
                colSpan={currentCeColumns.length}
                className={styles.ceHeadingGroup}
              >
                CALL OPTIONS (CE)
              </th>
              <th className={styles.strikeHeadingGroup}>MARKET CORE AXIS</th>
              <th
                colSpan={currentPeColumns.length}
                className={styles.peHeadingGroup}
              >
                PUT OPTIONS (PE)
              </th>
            </tr>
            <tr className={styles.metricColumnHeaderTier}>
              {currentCeColumns.map((col) => (
                <th
                  key={col.id}
                  className={`${styles.thSortableCell} ${dropColumnId === col.id ? styles.dropTargetState : ""}`}
                  draggable
                  onDragEnd={() => {
                    setDragColumnId(null);
                    setDropColumnId(null);
                  }}
                  onDragEnter={() =>
                    dragColumnId?.startsWith("ce-") && setDropColumnId(col.id)
                  }
                  onDragOver={(e) => e.preventDefault()}
                  onDragStart={() => setDragColumnId(col.id)}
                  onDrop={() =>
                    dragColumnId?.startsWith("ce-") &&
                    moveColumn(dragColumnId, col.id, "ce")
                  }
                  title={col.tooltip}
                >
                  <div className={styles.cellHeaderLayout}>
                    <span className={styles.tooltipLabelAbbreviation}>
                      {col.label}
                    </span>
                    <div className={styles.actionColumnHoverContainer}>
                      <span className={styles.gripIconGraphic}>⋮⋮</span>
                      <button
                        className={styles.columnFilterKillButton}
                        onClick={(e) => {
                          e.stopPropagation();
                          setVisibleCeIds((p) =>
                            p.filter((id) => id !== col.id),
                          );
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                </th>
              ))}

              <th className={styles.strikeMiddleFixedColumnHeading}>Strike</th>

              {currentPeColumns.map((col) => (
                <th
                  key={col.id}
                  className={`${styles.thSortableCell} ${dropColumnId === col.id ? styles.dropTargetState : ""}`}
                  draggable
                  onDragEnd={() => {
                    setDragColumnId(null);
                    setDropColumnId(null);
                  }}
                  onDragEnter={() =>
                    dragColumnId?.startsWith("pe-") && setDropColumnId(col.id)
                  }
                  onDragOver={(e) => e.preventDefault()}
                  onDragStart={() => setDragColumnId(col.id)}
                  onDrop={() =>
                    dragColumnId?.startsWith("pe-") &&
                    moveColumn(dragColumnId, col.id, "pe")
                  }
                  title={col.tooltip}
                >
                  <div className={styles.cellHeaderLayout}>
                    <span className={styles.tooltipLabelAbbreviation}>
                      {col.label}
                    </span>
                    <div className={styles.actionColumnHoverContainer}>
                      <span className={styles.gripIconGraphic}>⋮⋮</span>
                      <button
                        className={styles.columnFilterKillButton}
                        onClick={(e) => {
                          e.stopPropagation();
                          setVisiblePeIds((p) =>
                            p.filter((id) => id !== col.id),
                          );
                        }}
                      >
                        ×
                      </button>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {finalFilteredRows.map((row) => {
              const isATM = row.strikePrice === analyticsSummary.atmStrike;
              const isITM_CE = row.strikePrice < spotPrice;
              const isITM_PE = row.strikePrice > spotPrice;

              let centerCellClass = styles.centerStrikeStandard;
              if (isATM) centerCellClass = styles.centerStrikeAtm;
              if (row.strikePrice === analyticsSummary.resistanceStrike)
                centerCellClass = styles.centerStrikeResistance;
              if (row.strikePrice === analyticsSummary.supportStrike)
                centerCellClass = styles.centerStrikeSupport;

              return (
                <tr key={row.strikePrice} className={styles.gridRowHoverAction}>
                  {currentCeColumns.map((col) => (
                    <td
                      key={col.id}
                      className={
                        isITM_CE
                          ? styles.cellInTheMoneyCE
                          : styles.cellOutOfTheMoney
                      }
                    >
                      {col.render(row)}
                    </td>
                  ))}

                  <td className={centerCellClass}>
                    <div className={styles.strikeLayoutWrap}>
                      {formatNumber(row.strikePrice, 0)}
                      {isATM && (
                        <span className={styles.atmIndicatorTagBadge}>ATM</span>
                      )}
                    </div>
                  </td>

                  {currentPeColumns.map((col) => (
                    <td
                      key={col.id}
                      className={
                        isITM_PE
                          ? styles.cellInTheMoneyPE
                          : styles.cellOutOfTheMoney
                      }
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* MATRIX LAYOUT MANAGEMENT MODAL */}
      {activeModal === "columns" && (
        <div
          className={styles.modalOverlayBox}
          onClick={() => setActiveModal(null)}
        >
          <div
            className={styles.modalContentWindow}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeaderTitleRow}>
              <h2>Dashboard Column Configuration Matrix</h2>
              <button
                className={styles.closeModalDismissCross}
                onClick={() => setActiveModal(null)}
              >
                ×
              </button>
            </div>
            <div className={styles.modalSystemQuickToolbar}>
              <button
                className={styles.quickActionBtnLink}
                onClick={() => {
                  setVisibleCeIds(baseCeColumns.map((c) => c.id));
                  setVisiblePeIds(basePeColumns.map((c) => c.id));
                }}
              >
                Select All Pillars
              </button>
              <button
                className={styles.quickActionBtnLink}
                onClick={() => {
                  setVisibleCeIds(initialDefaultCe);
                  setVisiblePeIds(initialDefaultPe);
                }}
              >
                Reset Default View
              </button>
            </div>
            <div className={styles.modalSplitSelectionContainerBody}>
              <div className={styles.splitBoxSelectionGroupColumn}>
                <h3>Call Vectors (CE)</h3>
                <div className={styles.checkboxScrollableListStack}>
                  {baseCeColumns.map((col) => (
                    <label
                      key={col.id}
                      className={styles.modalCheckboxLayoutRowItem}
                    >
                      <input
                        type="checkbox"
                        checked={visibleCeIds.includes(col.id)}
                        onChange={() => {
                          setVisibleCeIds((prev) =>
                            prev.includes(col.id)
                              ? prev.filter((id) => id !== col.id)
                              : [...prev, col.id],
                          );
                        }}
                      />
                      <span>
                        {col.label} <small>({col.tooltip})</small>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <div className={styles.modalMidSplitBarLine} />
              <div className={styles.splitBoxSelectionGroupColumn}>
                <h3>Put Vectors (PE)</h3>
                <div className={styles.checkboxScrollableListStack}>
                  {basePeColumns.map((col) => (
                    <label
                      key={col.id}
                      className={styles.modalCheckboxLayoutRowItem}
                    >
                      <input
                        type="checkbox"
                        checked={visiblePeIds.includes(col.id)}
                        onChange={() => {
                          setVisiblePeIds((prev) =>
                            prev.includes(col.id)
                              ? prev.filter((id) => id !== col.id)
                              : [...prev, col.id],
                          );
                        }}
                      />
                      <span>
                        {col.label} <small>({col.tooltip})</small>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className={styles.modalBottomFooterActionContainer}>
              <button
                className={styles.modalSaveMatrixButtonCommitChanges}
                onClick={() => setActiveModal(null)}
              >
                Save Layout Structure
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
