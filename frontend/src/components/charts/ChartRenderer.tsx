"use client";

import React, { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useTheme } from "@/store/useThemeStore";
import {
  BarChart3,
  Table as TableIcon,
  Sparkles,
  TrendingUp,
  PieChart as PieIcon,
  Activity,
  Download,
  FileSpreadsheet,
  Image as ImageIcon,
  FileCode,
  Copy,
  Check,
  ChevronDown,
} from "lucide-react";

// Dynamically import ReactECharts with SSR disabled
const ReactECharts = dynamic(() => import("echarts-for-react"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-72 flex items-center justify-center text-xs text-[#858c89] dark:text-[#9ca5af] animate-pulse">
      Rendering interactive visualization...
    </div>
  ),
});

export interface ChartSpec {
  type: "bar" | "line" | "pie" | "scatter" | "table" | "none";
  x?: string | null;
  y?: string | string[] | null;
  series?: string | null;
  title?: string;
  description?: string;
  x_label?: string | null;
  y_label?: string | null;
}

interface ChartRendererProps {
  spec: ChartSpec | null;
  rows: Record<string, unknown>[];
  columns?: string[];
  className?: string;
}

const MODERN_PALETTE = [
  "#10a37f", // AskIt Emerald
  "#3b82f6", // Blue
  "#8b5cf6", // Purple
  "#f59e0b", // Amber
  "#ec4899", // Pink
  "#06b6d4", // Cyan
  "#14b8a6", // Teal
  "#6366f1", // Indigo
];

export default function ChartRenderer({
  spec,
  rows,
  columns,
  className = "",
}: ChartRendererProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const [viewMode, setViewMode] = useState<"chart" | "table">("chart");
  const [isMounted, setIsMounted] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [copiedTable, setCopiedTable] = useState(false);

  const echartInstanceRef = useRef<any>(null);
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Close export dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setExportOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!rows || rows.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-[#858c89] dark:text-[#9ca5af] bg-[#f7f8f8] dark:bg-[#121518] rounded-xl border border-[#e6e8e7] dark:border-[#20252b]">
        No query rows returned to visualize.
      </div>
    );
  }

  const tableCols = columns && columns.length > 0 ? columns : Object.keys(rows[0]);
  const hasChart =
    spec &&
    spec.type !== "none" &&
    spec.type !== "table" &&
    spec.x &&
    spec.y;

  const currentView = hasChart ? viewMode : "table";

  // ── Export Handlers (Feature 6.7) ──────────────────────────────────────────
  const handleExportCSV = () => {
    const filename = `${(spec?.title || "query_results").toLowerCase().replace(/[^a-z0-9_-]/g, "_")}.csv`;
    const header = tableCols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",");
    const body = rows
      .map((row) =>
        tableCols
          .map((c) => {
            const val = row[c];
            if (val === null || val === undefined) return '""';
            return `"${String(val).replace(/"/g, '""')}"`;
          })
          .join(",")
      )
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + `${header}\r\n${body}`], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportOpen(false);
  };

  const handleExportImage = (format: "png" | "svg") => {
    const filename = `${(spec?.title || "chart").toLowerCase().replace(/[^a-z0-9_-]/g, "_")}.${format}`;
    setExportOpen(false);

    if (format === "svg") {
      const svgElem = chartContainerRef.current?.querySelector("svg");
      if (svgElem) {
        const serializer = new XMLSerializer();
        let svgStr = serializer.serializeToString(svgElem);
        if (!svgStr.includes('xmlns="http://www.w3.org/2000/svg"')) {
          svgStr = svgStr.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
        }
        const blob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        return;
      }
    }

    // PNG via ECharts instance
    try {
      const instance = echartInstanceRef.current;
      if (instance) {
        const dataUrl = instance.getDataURL({
          type: format,
          pixelRatio: 2,
          backgroundColor: "#ffffff",
          excludeComponents: ["toolbox"],
        });
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch (err) {
      console.error(`Error exporting chart ${format}:`, err);
    }
  };

  const handleCopyTable = () => {
    const header = tableCols.join("\t");
    const body = rows
      .map((row) =>
        tableCols
          .map((c) => {
            const val = row[c];
            return val === null || val === undefined ? "" : String(val);
          })
          .join("\t")
      )
      .join("\n");
    navigator.clipboard.writeText(`${header}\n${body}`);
    setCopiedTable(true);
    setTimeout(() => {
      setCopiedTable(false);
      setExportOpen(false);
    }, 1500);
  };

  return (
    <div
      className={`bg-white dark:bg-[#121518] rounded-2xl border border-[#e6e8e7] dark:border-[#20252b] overflow-hidden shadow-xs transition-all ${className}`}
    >
      {/* Header & Controls */}
      <div className="px-5 py-3.5 border-b border-[#f1f3f2] dark:border-[#20252b] flex items-center justify-between gap-3 flex-wrap bg-[#fcfdfd] dark:bg-[#121518]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] flex items-center justify-center shrink-0">
            {spec?.type === "line" ? (
              <TrendingUp className="w-4 h-4" />
            ) : spec?.type === "pie" ? (
              <PieIcon className="w-4 h-4" />
            ) : spec?.type === "scatter" ? (
              <Activity className="w-4 h-4" />
            ) : (
              <BarChart3 className="w-4 h-4" />
            )}
          </div>
          <div>
            <h4 className="text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6]">
              {spec?.title || "Query Results"}
            </h4>
            <span className="text-[11px] text-[#858c89] dark:text-[#656e77]">
              {rows.length} {rows.length === 1 ? "row" : "rows"} • {tableCols.length} {tableCols.length === 1 ? "column" : "columns"}
            </span>
          </div>
        </div>

        {/* Action Controls: View Mode & Export */}
        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          {hasChart && (
            <div className="flex items-center bg-[#f1f3f2] dark:bg-[#161a1f] p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setViewMode("chart")}
                className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "chart"
                    ? "bg-white dark:bg-[#1d2228] text-[#17191c] dark:text-[#f2f4f6] shadow-2xs"
                    : "text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Chart</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white dark:bg-[#1d2228] text-[#17191c] dark:text-[#f2f4f6] shadow-2xs"
                    : "text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span>Table</span>
              </button>
            </div>
          )}

          {/* Export Dropdown (Feature 6.7) */}
          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setExportOpen(!exportOpen)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-white dark:bg-[#161a1f] hover:bg-[#f7f8f8] dark:hover:bg-[#1d2228] text-xs font-medium text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition-all shadow-2xs cursor-pointer"
              title="Export chart or data"
            >
              <Download className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
              <span>Export</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${exportOpen ? "rotate-180" : ""}`} />
            </button>

            {exportOpen && (
              <div className="absolute right-0 mt-1.5 w-48 bg-white dark:bg-[#161a1f] border border-[#e4e7e5] dark:border-[#2c333b] rounded-xl shadow-lg py-1.5 z-30 text-xs">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="w-full px-3 py-2 text-left hover:bg-[#f7f8f8] dark:hover:bg-[#1d2228] flex items-center gap-2.5 text-[#17191c] dark:text-[#f2f4f6] cursor-pointer transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399] shrink-0" />
                  <div>
                    <div className="font-medium">Export CSV</div>
                    <div className="text-[10.5px] text-[#858c89] dark:text-[#656e77]">Data table (.csv)</div>
                  </div>
                </button>

                {hasChart && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleExportImage("png")}
                      className="w-full px-3 py-2 text-left hover:bg-[#f7f8f8] dark:hover:bg-[#1d2228] flex items-center gap-2.5 text-[#17191c] dark:text-[#f2f4f6] cursor-pointer transition-colors"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-[#3b82f6] shrink-0" />
                      <div>
                        <div className="font-medium">Download PNG</div>
                        <div className="text-[10.5px] text-[#858c89] dark:text-[#656e77]">High-res image (.png)</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleExportImage("svg")}
                      className="w-full px-3 py-2 text-left hover:bg-[#f7f8f8] dark:hover:bg-[#1d2228] flex items-center gap-2.5 text-[#17191c] dark:text-[#f2f4f6] cursor-pointer transition-colors"
                    >
                      <FileCode className="w-3.5 h-3.5 text-[#8b5cf6] shrink-0" />
                      <div>
                        <div className="font-medium">Download SVG</div>
                        <div className="text-[10.5px] text-[#858c89] dark:text-[#656e77]">Vector graphic (.svg)</div>
                      </div>
                    </button>
                  </>
                )}

                <div className="border-t border-[#f1f3f2] dark:border-[#20252b] my-1" />

                <button
                  type="button"
                  onClick={handleCopyTable}
                  className="w-full px-3 py-2 text-left hover:bg-[#f7f8f8] dark:hover:bg-[#1d2228] flex items-center gap-2.5 text-[#17191c] dark:text-[#f2f4f6] cursor-pointer transition-colors"
                >
                  {copiedTable ? (
                    <Check className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399] shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#5f6663] dark:text-[#9ca5af] shrink-0" />
                  )}
                  <div>
                    <div className="font-medium">{copiedTable ? "Copied to Clipboard!" : "Copy Table Data"}</div>
                    <div className="text-[10.5px] text-[#858c89] dark:text-[#656e77]">TSV format for Excel/Sheets</div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* AI Key Insight Banner */}
      {spec?.description && (
        <div className="px-5 py-2.5 bg-[#f0f9f5] dark:bg-[#0d2820] border-b border-[#ddede4] dark:border-[#134230] flex items-center gap-2 text-xs text-[#0d6e53] dark:text-[#6ee7b7]">
          <Sparkles className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399] shrink-0" />
          <span className="font-medium">{spec.description}</span>
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-5">
        {currentView === "chart" && isMounted && spec ? (
          <div className="w-full" ref={chartContainerRef}>
            <ReactECharts
              onChartReady={(instance: any) => {
                echartInstanceRef.current = instance;
              }}
              option={buildEChartsOption(spec, rows, isDark)}
              style={{ height: spec.type === "pie" ? 320 : 340, width: "100%" }}
              opts={{ renderer: "svg" }}
            />
          </div>
        ) : (
          <DataTable rows={rows} cols={tableCols} onExportCSV={handleExportCSV} />
        )}
      </div>
    </div>
  );
}

/**
 * Smart formatting for dates, times, Excel timestamps, numbers, and composite labels
 */
export function formatDataLabel(val: unknown, isFull = false): string {
  if (val === null || val === undefined) return "—";
  const str = String(val).trim();
  if (!str) return "—";

  // 1. Detect Excel epoch time (1899-12-30, 1899-12-31, 1900-01-01)
  // Matches "1899-12-31T07:30:00", "1899-12-31 07:30:00", "1899-12-31T07:30:00.000Z"
  const excelEpochMatch = str.match(/^(?:1899-12-3[01]|1900-01-0[01])[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?/i);
  if (excelEpochMatch) {
    const hours = parseInt(excelEpochMatch[1], 10);
    const mins = excelEpochMatch[2];
    const ampm = hours >= 12 ? "PM" : "AM";
    const h12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${h12}:${mins} ${ampm}`;
  }

  // 2. Pure Time string (e.g., "07:30:00", "07:30", "15:45:00")
  const pureTimeMatch = str.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (pureTimeMatch) {
    const hours = parseInt(pureTimeMatch[1], 10);
    const mins = pureTimeMatch[2];
    const ampm = hours >= 12 ? "PM" : "AM";
    const h12 = hours % 12 === 0 ? 12 : hours % 12;
    return `${h12}:${mins} ${ampm}`;
  }

  // 3. ISO Date / Datetime string (e.g., "2026-10-08", "2026-10-08T07:30:00", "2026-10-08 15:30:00")
  const isoDateMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{1,2}):(\d{2})(?::(\d{2}))?)?/i);
  if (isoDateMatch) {
    const year = parseInt(isoDateMatch[1], 10);
    if (year > 1950 && year < 2100) {
      const month = parseInt(isoDateMatch[2], 10) - 1;
      const day = parseInt(isoDateMatch[3], 10);
      const hasTime = isoDateMatch[4] !== undefined;

      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const monthStr = monthNames[month] || `M${month + 1}`;

      if (hasTime) {
        const hours = parseInt(isoDateMatch[4], 10);
        const mins = isoDateMatch[5];
        const ampm = hours >= 12 ? "PM" : "AM";
        const h12 = hours % 12 === 0 ? 12 : hours % 12;
        // If midnight or 00:00:00, show only date
        if (hours === 0 && parseInt(mins, 10) === 0 && (!isoDateMatch[6] || parseInt(isoDateMatch[6], 10) === 0)) {
          return isFull ? `${monthStr} ${day}, ${year}` : `${monthStr} ${day}`;
        }
        return isFull
          ? `${monthStr} ${day}, ${year} • ${h12}:${mins} ${ampm}`
          : `${monthStr} ${day} • ${h12}:${mins} ${ampm}`;
      }

      return isFull ? `${monthStr} ${day}, ${year}` : `${monthStr} ${day}`;
    }
  }

  // 4. Default string formatting: avoid slicing in the middle of short words
  if (!isFull && str.length > 22) {
    return `${str.slice(0, 19)}…`;
  }
  return str;
}

function buildEChartsOption(spec: ChartSpec, rows: Record<string, unknown>[], isDark = false) {
  const xKey = spec.x || Object.keys(rows[0])[0];
  const yKey = (Array.isArray(spec.y) ? spec.y[0] : spec.y) || Object.keys(rows[0])[1];

  // Base tooltip styling
  const tooltipStyle = {
    backgroundColor: isDark ? "rgba(22, 26, 31, 0.95)" : "rgba(255, 255, 255, 0.95)",
    borderColor: isDark ? "#2c333b" : "#e6e8e7",
    borderWidth: 1,
    textStyle: { color: isDark ? "#f2f4f6" : "#17191c", fontSize: 12 },
    padding: [10, 14],
    borderRadius: 8,
    shadowBlur: 10,
    shadowColor: isDark ? "rgba(0, 0, 0, 0.4)" : "rgba(0, 0, 0, 0.08)",
  };

  // 1. Pie / Donut Chart
  if (spec.type === "pie") {
    const pieData = rows.map((r) => ({
      name: formatDataLabel(r[xKey], true),
      value: Number(r[yKey] ?? 0),
    }));

    return {
      color: MODERN_PALETTE,
      tooltip: {
        trigger: "item",
        formatter: "{b}: <b>{c}</b> ({d}%)",
        ...tooltipStyle,
      },
      legend: {
        orient: "vertical",
        type: "scroll",
        right: "6%",
        top: "middle",
        icon: "circle",
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 12,
        textStyle: { color: isDark ? "#9ca5af" : "#4b5563", fontSize: 11 },
        formatter: (name: string) => {
          const item = pieData.find((d) => d.name === name);
          const valStr = item ? Number(item.value).toLocaleString() : "";
          const displayName = name.length > 20 ? `${name.slice(0, 18)}…` : name;
          return item ? `${displayName}  (${valStr})` : displayName;
        },
      },
      series: [
        {
          name: spec.title || "Distribution",
          type: "pie",
          radius: ["46%", "76%"],
          center: ["36%", "50%"],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: isDark ? "#121518" : "#fff",
            borderWidth: 2,
          },
          label: { show: false },
          emphasis: {
            label: {
              show: true,
              fontSize: 12,
              fontWeight: "bold",
              formatter: "{b}\n{d}%",
            },
          },
          data: pieData,
        },
      ],
    };
  }

  // 2. Line / Trend Chart
  if (spec.type === "line") {
    const rawX = rows.map((r) => String(r[xKey] ?? ""));
    const xData = rows.map((r) => formatDataLabel(r[xKey]));
    const yData = rows.map((r) => {
      const val = r[yKey];
      const num = Number(val);
      return isNaN(num) ? 0 : num;
    });

    const isLargeLine = rows.length > 25;
    const lineZoomEnd = Math.min(100, Math.max(10, Math.round((25 / rows.length) * 100)));

    return {
      color: ["#10a37f"],
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "line", lineStyle: { color: isDark ? "#2c333b" : "#d4d8d6", type: "dashed" } },
        ...tooltipStyle,
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params];
          const item = list[0] as any;
          if (!item) return "";
          const titleColor = isDark ? "#f2f4f6" : "#17191c";
          const subtitleColor = isDark ? "#9ca5af" : "#5f6663";
          const rowIndex = item.dataIndex;
          const fullLabel = formatDataLabel(rawX[rowIndex], true);
          return `<div style="font-weight:600;font-size:12px;color:${titleColor};margin-bottom:4px;">${fullLabel}</div>
                  <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:${subtitleColor};">
                    <span style="width:8px;height:8px;border-radius:50%;background:#10a37f;display:inline-block;"></span>
                    <span>${spec.y_label || yKey.replace(/_/g, " ")}: <b style="color:${titleColor};">${Number(item.value).toLocaleString()}</b></span>
                  </div>`;
        },
      },
      grid: {
        left: "3%",
        right: "3%",
        bottom: isLargeLine ? 54 : 44,
        top: 36,
        containLabel: true,
      },
      dataZoom: isLargeLine
        ? [
            { type: "inside", start: 0, end: lineZoomEnd },
            {
              type: "slider",
              start: 0,
              end: lineZoomEnd,
              height: 18,
              bottom: 4,
              borderColor: isDark ? "#20252b" : "#e6e8e7",
              fillerColor: "rgba(16, 163, 127, 0.15)",
              handleStyle: { color: "#10a37f" },
              textStyle: { color: isDark ? "#9ca5af" : "#858c89", fontSize: 10 },
              brushSelect: false,
            },
          ]
        : undefined,
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: xData,
        name: spec.x_label || xKey.replace(/_/g, " "),
        nameLocation: "middle",
        nameGap: 30,
        nameTextStyle: { color: isDark ? "#9ca5af" : "#5f6663", fontSize: 11, fontWeight: 500 },
        axisLine: { lineStyle: { color: isDark ? "#20252b" : "#e6e8e7" } },
        axisLabel: {
          color: isDark ? "#9ca5af" : "#858c89",
          fontSize: 11,
          rotate: isLargeLine ? 28 : 0,
        },
      },
      yAxis: {
        type: "value",
        name: spec.y_label || yKey.replace(/_/g, " "),
        nameLocation: "end",
        nameGap: 14,
        nameTextStyle: { align: "left", padding: [0, 0, 6, -6], color: isDark ? "#9ca5af" : "#5f6663", fontSize: 11, fontWeight: 500 },
        splitLine: { lineStyle: { color: isDark ? "#1c2127" : "#f1f3f2" } },
        axisLabel: { color: isDark ? "#9ca5af" : "#858c89", fontSize: 11 },
      },
      series: [
        {
          name: yKey,
          type: "line",
          smooth: true,
          showSymbol: rows.length < 25,
          symbolSize: 6,
          data: yData,
          lineStyle: { width: 3, color: "#10a37f" },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(16, 163, 127, 0.28)" },
                { offset: 1, color: "rgba(16, 163, 127, 0.0)" },
              ],
            },
          },
        },
      ],
    };
  }

  // 3. Scatter Plot
  if (spec.type === "scatter") {
    const scatterData = rows.map((r) => [Number(r[xKey] ?? 0), Number(r[yKey] ?? 0)]);
    return {
      color: ["#3b82f6"],
      tooltip: {
        trigger: "item",
        formatter: (params: { data: number[] }) =>
          `${spec.x_label || xKey.replace(/_/g, " ")}: <b>${params.data[0]}</b><br/>${spec.y_label || yKey.replace(/_/g, " ")}: <b>${params.data[1]}</b>`,
        ...tooltipStyle,
      },
      grid: {
        left: "3%",
        right: "3%",
        bottom: 44,
        top: 36,
        containLabel: true,
      },
      xAxis: {
        type: "value",
        name: spec.x_label || xKey.replace(/_/g, " "),
        nameLocation: "middle",
        nameGap: 28,
        nameTextStyle: { color: isDark ? "#9ca5af" : "#5f6663", fontSize: 11, fontWeight: 500 },
        splitLine: { lineStyle: { color: isDark ? "#1c2127" : "#f1f3f2" } },
        axisLabel: { color: isDark ? "#9ca5af" : "#858c89", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        name: spec.y_label || yKey.replace(/_/g, " "),
        nameLocation: "end",
        nameGap: 14,
        nameTextStyle: { align: "left", padding: [0, 0, 6, -6], color: isDark ? "#9ca5af" : "#5f6663", fontSize: 11, fontWeight: 500 },
        splitLine: { lineStyle: { color: isDark ? "#1c2127" : "#f1f3f2" } },
        axisLabel: { color: isDark ? "#9ca5af" : "#858c89", fontSize: 11 },
      },
      series: [
        {
          type: "scatter",
          symbolSize: 10,
          data: scatterData,
          itemStyle: { color: "#3b82f6", opacity: 0.8 },
        },
      ],
    };
  }

  // 4. Default / Bar Chart (Grouped Multi-Series or Clean Single-Series)
  const rawXValues = rows.map((r) => String(r[xKey] ?? ""));
  const hasDuplicateX = new Set(rawXValues).size < rows.length;

  // Auto-detect series grouping column if not explicitly given in spec
  let seriesKey = spec.series;
  if (!seriesKey && hasDuplicateX && rows.length > 0) {
    const candidateKeys = Object.keys(rows[0]).filter(
      (k) => k !== xKey && k !== yKey && typeof rows[0][k] === "string"
    );
    for (const cand of candidateKeys) {
      const distinctVals = new Set(rows.map((r) => String(r[cand] ?? "")));
      if (distinctVals.size > 1 && distinctVals.size <= 8) {
        seriesKey = cand;
        break;
      }
    }
  }

  const isGrouped = Boolean(
    seriesKey &&
    seriesKey !== xKey &&
    seriesKey !== yKey &&
    new Set(rows.map((r) => String(r[seriesKey!] ?? ""))).size > 1
  );

  if (isGrouped && seriesKey) {
    // ── Grouped Multi-Series Bar Chart ───────────────────────────────────────
    const uniqueRawX = Array.from(new Set(rawXValues));
    const uniqueCategories = uniqueRawX.map((x) => formatDataLabel(x));
    const uniqueSeries = Array.from(
      new Set(rows.map((r) => String(r[seriesKey!] ?? "")))
    ).filter(Boolean);

    const isRotated = uniqueCategories.some((c) => c.length > 8) || uniqueCategories.length > 8;

    const seriesList = uniqueSeries.map((sName, sIdx) => {
      const color = MODERN_PALETTE[sIdx % MODERN_PALETTE.length];
      const data = uniqueRawX.map((xVal) => {
        const match = rows.find(
          (r) => String(r[xKey] ?? "") === xVal && String(r[seriesKey!] ?? "") === sName
        );
        if (!match) return 0;
        const num = Number(match[yKey]);
        return isNaN(num) ? 0 : num;
      });

      return {
        name: formatDataLabel(sName, true),
        type: "bar" as const,
        data,
        barMaxWidth: 30,
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color,
        },
      };
    });

    return {
      color: MODERN_PALETTE,
      legend: {
        show: true,
        top: 2,
        right: "3%",
        type: "scroll",
        icon: "circle",
        itemWidth: 8,
        itemHeight: 8,
        itemGap: 12,
        textStyle: { color: isDark ? "#9ca5af" : "#5f6663", fontSize: 11 },
      },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow", shadowStyle: { color: isDark ? "rgba(255,255,255,0.03)" : "rgba(16, 163, 127, 0.05)" } },
        ...tooltipStyle,
        formatter: (params: unknown) => {
          const list = Array.isArray(params) ? params : [params];
          if (list.length === 0) return "";
          const catIndex = (list[0] as any)?.dataIndex ?? 0;
          const fullCat = formatDataLabel(uniqueRawX[catIndex], true);
          const titleColor = isDark ? "#f2f4f6" : "#17191c";
          const subtitleColor = isDark ? "#9ca5af" : "#5f6663";

          const rowsHtml = list
            .filter((item: any) => item.value !== undefined && item.value !== null)
            .map((item: any) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:14px;font-size:12px;margin-top:3px;">
                <div style="display:flex;align-items:center;gap:6px;color:${subtitleColor};">
                  <span style="width:8px;height:8px;border-radius:50%;background:${item.color};display:inline-block;"></span>
                  <span>${item.seriesName}</span>
                </div>
                <b style="color:${titleColor};">${Number(item.value).toLocaleString()}</b>
              </div>
            `)
            .join("");

          return `
            <div style="font-weight:600;font-size:12px;color:${titleColor};margin-bottom:4px;padding-bottom:3px;border-bottom:1px solid ${isDark ? "#2c333b" : "#e6e8e7"};">
              ${fullCat}
            </div>
            ${rowsHtml}
          `;
        },
      },
      grid: {
        left: "2%",
        right: "3%",
        top: 44,
        bottom: isRotated ? 60 : 40,
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: uniqueCategories,
        axisLine: { lineStyle: { color: isDark ? "#20252b" : "#e6e8e7" } },
        axisTick: { alignWithLabel: true },
        axisLabel: {
          color: isDark ? "#9ca5af" : "#5f6663",
          fontSize: 11,
          rotate: isRotated ? 28 : 0,
          interval: 0,
          align: isRotated ? "right" : "center",
          verticalAlign: "top",
        },
        name: spec.x_label || xKey.replace(/_/g, " "),
        nameLocation: "middle",
        nameGap: isRotated ? 42 : 26,
        nameTextStyle: { color: isDark ? "#9ca5af" : "#5f6663", fontSize: 11, fontWeight: 500 },
      },
      yAxis: {
        type: "value",
        name: spec.y_label || yKey.replace(/_/g, " "),
        nameLocation: "end",
        nameGap: 14,
        nameTextStyle: { align: "left", padding: [0, 0, 6, -6], color: isDark ? "#9ca5af" : "#5f6663", fontSize: 11, fontWeight: 500 },
        splitLine: { lineStyle: { color: isDark ? "#1c2127" : "#f1f3f2" } },
        axisLabel: { color: isDark ? "#9ca5af" : "#858c89", fontSize: 11 },
      },
      series: seriesList,
    };
  }

  // ── Single-Series Bar Chart with Smart Disambiguation & Formatting ──────────
  const otherCols = Object.keys(rows[0]).filter((k) => k !== xKey && k !== yKey);
  const formattedX = rows.map((r) => {
    const mainVal = formatDataLabel(r[xKey]);
    if (hasDuplicateX && otherCols.length > 0) {
      const extraVal = formatDataLabel(r[otherCols[0]]);
      return `${extraVal} • ${mainVal}`;
    }
    return mainVal;
  });

  const yData = rows.map((r) => {
    const val = r[yKey];
    const num = Number(val);
    return isNaN(num) ? 0 : num;
  });

  const isLargeSet = rows.length > 14;
  const isRotated = isLargeSet || formattedX.some((x) => x.length > 8);
  const zoomEnd = Math.min(100, Math.max(10, Math.round((14 / rows.length) * 100)));

  return {
    color: ["#10a37f"],
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow", shadowStyle: { color: isDark ? "rgba(255,255,255,0.03)" : "rgba(16, 163, 127, 0.05)" } },
      ...tooltipStyle,
      formatter: (params: unknown) => {
        const list = Array.isArray(params) ? params : [params];
        const item = list[0] as any;
        if (!item) return "";
        const rowIndex = item.dataIndex ?? 0;
        const row = rows[rowIndex] || {};
        const titleColor = isDark ? "#f2f4f6" : "#17191c";
        const subtitleColor = isDark ? "#9ca5af" : "#5f6663";

        // Display all key dimensions in the tooltip
        const detailRows = Object.entries(row)
          .filter(([k]) => k !== yKey)
          .map(
            ([k, v]) => `
            <div style="display:flex;justify-content:space-between;gap:12px;font-size:11px;color:${subtitleColor};margin-top:2px;">
              <span>${k.replace(/_/g, " ")}:</span>
              <span style="color:${titleColor};font-weight:500;">${formatDataLabel(v, true)}</span>
            </div>
          `
          )
          .join("");

        return `
          <div style="font-weight:600;font-size:12px;color:${titleColor};margin-bottom:4px;padding-bottom:3px;border-bottom:1px solid ${isDark ? "#2c333b" : "#e6e8e7"};">
            ${item.name || ""}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:12px;color:${subtitleColor};margin-bottom:3px;">
            <span style="display:flex;align-items:center;gap:6px;">
              <span style="width:8px;height:8px;border-radius:50%;background:#10a37f;display:inline-block;"></span>
              <span>${spec.y_label || yKey.replace(/_/g, " ")}:</span>
            </span>
            <b style="color:${titleColor};">${Number(item.value).toLocaleString()}</b>
          </div>
          ${detailRows}
        `;
      },
    },
    grid: {
      left: "2%",
      right: "3%",
      bottom: isLargeSet ? 58 : isRotated ? 54 : 36,
      top: 38,
      containLabel: true,
    },
    dataZoom: isLargeSet
      ? [
          {
            type: "inside",
            start: 0,
            end: zoomEnd,
            zoomOnMouseWheel: "shift",
          },
          {
            type: "slider",
            start: 0,
            end: zoomEnd,
            height: 18,
            bottom: 4,
            borderColor: isDark ? "#20252b" : "#e6e8e7",
            fillerColor: "rgba(16, 163, 127, 0.15)",
            handleStyle: { color: "#10a37f", borderColor: "#0b8f70" },
            moveHandleStyle: { color: isDark ? "#2c333b" : "#d4d8d6" },
            textStyle: { color: isDark ? "#9ca5af" : "#858c89", fontSize: 10 },
            brushSelect: false,
          },
        ]
      : undefined,
    xAxis: {
      type: "category",
      data: formattedX,
      axisLine: { lineStyle: { color: isDark ? "#20252b" : "#e6e8e7" } },
      axisTick: { alignWithLabel: true },
      axisLabel: {
        color: isDark ? "#9ca5af" : "#5f6663",
        fontSize: 11,
        rotate: isRotated ? 28 : 0,
        interval: 0,
        align: isRotated ? "right" : "center",
        verticalAlign: "top",
      },
      name: spec.x_label || xKey.replace(/_/g, " "),
      nameLocation: "middle",
      nameGap: isRotated ? 42 : 26,
      nameTextStyle: { color: isDark ? "#9ca5af" : "#5f6663", fontSize: 11, fontWeight: 500 },
    },
    yAxis: {
      type: "value",
      name: spec.y_label || yKey.replace(/_/g, " "),
      nameLocation: "end",
      nameGap: 14,
      nameTextStyle: { align: "left", padding: [0, 0, 6, -6], color: isDark ? "#9ca5af" : "#5f6663", fontSize: 11, fontWeight: 500 },
      splitLine: { lineStyle: { color: isDark ? "#1c2127" : "#f1f3f2" } },
      axisLabel: { color: isDark ? "#9ca5af" : "#858c89", fontSize: 11 },
    },
    series: [
      {
        name: yKey,
        type: "bar",
        data: yData,
        barMaxWidth: 38,
        itemStyle: {
          borderRadius: [5, 5, 0, 0],
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: "#10a37f" },
              { offset: 1, color: isDark ? "#0d2820" : "#0b8f70" },
            ],
          },
        },
      },
    ],
  };
}

function DataTable({
  rows,
  cols,
  onExportCSV,
}: {
  rows: Record<string, unknown>[];
  cols: string[];
  onExportCSV?: () => void;
}) {
  return (
    <div className="border border-[#e6e8e7] dark:border-[#20252b] rounded-xl overflow-hidden bg-white dark:bg-[#121518] shadow-2xs">
      <div className="max-h-[460px] overflow-x-auto overflow-y-auto custom-scrollbar">
        <table className="min-w-full text-left text-xs divide-y divide-[#f1f3f2] dark:divide-[#20252b]">
          <thead className="bg-[#f7f8f8] dark:bg-[#161a1f] text-[#858c89] dark:text-[#9ca5af] uppercase text-[10.5px] tracking-wider font-semibold sticky top-0 z-10 shadow-2xs border-b border-[#e6e8e7] dark:border-[#20252b]">
            <tr>
              {cols.map((c) => (
                <th key={c} className="py-3 px-4 font-semibold whitespace-nowrap bg-[#f7f8f8] dark:bg-[#161a1f]">
                  {c.replace(/_/g, " ")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f1f3f2] dark:divide-[#20252b] bg-white dark:bg-[#121518]">
            {rows.map((row, i) => (
              <tr key={i} className="hover:bg-[#f7f8f8]/80 dark:hover:bg-[#1a1f26] transition-colors">
                {cols.map((c) => (
                  <td key={c} className="py-2.5 px-4 text-[#17191c] dark:text-[#f2f4f6] whitespace-nowrap">
                    {row[c] !== null && row[c] !== undefined
                      ? formatDataLabel(row[c], true)
                      : "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Table Footer with Summary and CSV Export Link */}
      <div className="px-4 py-2.5 bg-[#fcfdfd] dark:bg-[#14171a] border-t border-[#f1f3f2] dark:border-[#20252b] text-[11px] text-[#858c89] dark:text-[#9ca5af] flex items-center justify-between">
        <span>
          Showing all {rows.length} rows × {cols.length} columns
        </span>
        <div className="flex items-center gap-3">
          {cols.length > 6 && (
            <span className="text-[11px] text-[#858c89] dark:text-[#656e77] hidden sm:inline">
              Scroll horizontally to view all fields →
            </span>
          )}
          {onExportCSV && (
            <button
              type="button"
              onClick={onExportCSV}
              className="flex items-center gap-1 text-[11px] font-medium text-[#10a37f] dark:text-[#34d399] hover:underline cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Download CSV</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
