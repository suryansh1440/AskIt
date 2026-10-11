"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  BarChart3,
  Table as TableIcon,
  Sparkles,
  TrendingUp,
  PieChart as PieIcon,
  Activity,
} from "lucide-react";

// Dynamically import ReactECharts with SSR disabled
const ReactECharts = dynamic(() => import("echarts-for-react"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-72 flex items-center justify-center text-xs text-[#858c89] animate-pulse">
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
  const [viewMode, setViewMode] = useState<"chart" | "table">("chart");
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!rows || rows.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-[#858c89] bg-[#f7f8f8] rounded-xl border border-[#e6e8e7]">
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

  return (
    <div
      className={`bg-white rounded-2xl border border-[#e6e8e7] overflow-hidden shadow-xs transition-all ${className}`}
    >
      {/* Header & Controls */}
      <div className="px-5 py-3.5 border-b border-[#f1f3f2] flex items-center justify-between gap-3 flex-wrap bg-[#fcfdfd]">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#e7f7f1] text-[#10a37f] flex items-center justify-center shrink-0">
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
            <h4 className="text-xs font-semibold text-[#17191c]">
              {spec?.title || "Query Results"}
            </h4>
            <span className="text-[11px] text-[#858c89]">
              {rows.length} {rows.length === 1 ? "row" : "rows"} • {tableCols.length} {tableCols.length === 1 ? "column" : "columns"}
            </span>
          </div>
        </div>

        {/* View Mode Toggle */}
        {hasChart && (
          <div className="flex items-center bg-[#f1f3f2] p-0.5 rounded-lg text-xs">
            <button
              type="button"
              onClick={() => setViewMode("chart")}
              className={`px-2.5 py-1 rounded-md font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                viewMode === "chart"
                  ? "bg-white text-[#17191c] shadow-2xs"
                  : "text-[#5f6663] hover:text-[#17191c]"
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
                  ? "bg-white text-[#17191c] shadow-2xs"
                  : "text-[#5f6663] hover:text-[#17191c]"
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>
        )}
      </div>

      {/* AI Key Insight Banner */}
      {spec?.description && (
        <div className="px-5 py-2.5 bg-[#f0f9f5] border-b border-[#ddede4] flex items-center gap-2 text-xs text-[#0d6e53]">
          <Sparkles className="w-3.5 h-3.5 text-[#10a37f] shrink-0" />
          <span className="font-medium">{spec.description}</span>
        </div>
      )}

      {/* Main Content Area */}
      <div className="p-5">
        {currentView === "chart" && isMounted && spec ? (
          <div className="w-full">
            <ReactECharts
              option={buildEChartsOption(spec, rows)}
              style={{ height: spec.type === "pie" ? 320 : 340, width: "100%" }}
              opts={{ renderer: "svg" }}
            />
          </div>
        ) : (
          <DataTable rows={rows} cols={tableCols} />
        )}
      </div>
    </div>
  );
}

function buildEChartsOption(spec: ChartSpec, rows: Record<string, unknown>[]) {
  const xKey = spec.x || Object.keys(rows[0])[0];
  const yKey = (Array.isArray(spec.y) ? spec.y[0] : spec.y) || Object.keys(rows[0])[1];

  const xData = rows.map((r) => String(r[xKey] ?? ""));
  const yData = rows.map((r) => {
    const val = r[yKey];
    const num = Number(val);
    return isNaN(num) ? 0 : num;
  });

  // Base tooltip styling
  const tooltipStyle = {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderColor: "#e6e8e7",
    borderWidth: 1,
    textStyle: { color: "#17191c", fontSize: 12 },
    padding: [8, 12],
    borderRadius: 8,
    shadowBlur: 10,
    shadowColor: "rgba(0, 0, 0, 0.08)",
  };

  // 1. Pie / Donut Chart (Side-by-side layout: donut on left, ranked legend on right)
  if (spec.type === "pie") {
    const pieData = rows.map((r) => ({
      name: String(r[xKey] ?? ""),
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
        textStyle: { color: "#4b5563", fontSize: 11 },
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
            borderColor: "#fff",
            borderWidth: 2,
          },
          label: {
            show: false,
          },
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
    const isLargeLine = rows.length > 25;
    const lineZoomEnd = Math.min(100, Math.max(10, Math.round((25 / rows.length) * 100)));
    return {
      color: ["#10a37f"],
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "line", lineStyle: { color: "#d4d8d6", type: "dashed" } },
        ...tooltipStyle,
      },
      grid: {
        left: "3%",
        right: "4%",
        bottom: isLargeLine ? 48 : "8%",
        top: 24,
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
              borderColor: "#e6e8e7",
              fillerColor: "rgba(16, 163, 127, 0.15)",
              handleStyle: { color: "#10a37f" },
              textStyle: { color: "#858c89", fontSize: 10 },
              brushSelect: false,
            },
          ]
        : undefined,
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: xData,
        axisLine: { lineStyle: { color: "#e6e8e7" } },
        axisLabel: {
          color: "#858c89",
          fontSize: 11,
          formatter: (val: string) => (val && val.length > 15 ? `${val.slice(0, 13)}…` : val),
        },
        name: spec.x_label || undefined,
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "#f1f3f2" } },
        axisLabel: { color: "#858c89", fontSize: 11 },
        name: spec.y_label || undefined,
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
          `${spec.x_label || xKey}: <b>${params.data[0]}</b><br/>${spec.y_label || yKey}: <b>${params.data[1]}</b>`,
        ...tooltipStyle,
      },
      grid: {
        left: "3%",
        right: "4%",
        bottom: "6%",
        top: "8%",
        containLabel: true,
      },
      xAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "#f1f3f2" } },
        axisLabel: { color: "#858c89", fontSize: 11 },
        name: spec.x_label || xKey,
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "#f1f3f2" } },
        axisLabel: { color: "#858c89", fontSize: 11 },
        name: spec.y_label || yKey,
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

  // 4. Default: Bar Chart
  const isLargeSet = rows.length > 14;
  const zoomEnd = Math.min(100, Math.max(10, Math.round((14 / rows.length) * 100)));

  return {
    color: ["#10a37f"],
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow", shadowStyle: { color: "rgba(16, 163, 127, 0.05)" } },
      ...tooltipStyle,
      formatter: (params: unknown) => {
        const list = Array.isArray(params) ? params : [params];
        const item = list[0] as { name?: string; seriesName?: string; value?: unknown } | undefined;
        if (!item) return "";
        return `<div style="font-weight:600;font-size:12px;color:#17191c;margin-bottom:4px;">${item.name || ""}</div>
                <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:#5f6663;">
                  <span style="width:8px;height:8px;border-radius:50%;background:#10a37f;display:inline-block;"></span>
                  <span>${item.seriesName || yKey}: <b style="color:#17191c;">${Number(item.value).toLocaleString()}</b></span>
                </div>`;
      },
    },
    grid: {
      left: "3%",
      right: "4%",
      bottom: isLargeSet ? 52 : (xData.some((x) => x.length > 8) ? 40 : 20),
      top: 24,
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
            borderColor: "#e6e8e7",
            fillerColor: "rgba(16, 163, 127, 0.15)",
            handleStyle: { color: "#10a37f", borderColor: "#0b8f70" },
            moveHandleStyle: { color: "#d4d8d6" },
            textStyle: { color: "#858c89", fontSize: 10 },
            brushSelect: false,
          },
        ]
      : undefined,
    xAxis: {
      type: "category",
      data: xData,
      axisLine: { lineStyle: { color: "#e6e8e7" } },
      axisTick: { alignWithLabel: true },
      axisLabel: {
        color: "#5f6663",
        fontSize: 11,
        rotate: isLargeSet || xData.some((x) => x.length > 8) ? 32 : 0,
        interval: 0,
        formatter: (val: string) => {
          if (!val) return "";
          return val.length > 15 ? `${val.slice(0, 13)}…` : val;
        },
      },
      name: spec.x_label || undefined,
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { color: "#f1f3f2" } },
      axisLabel: { color: "#858c89", fontSize: 11 },
      name: spec.y_label || undefined,
    },
    series: [
      {
        name: yKey,
        type: "bar",
        data: yData,
        barMaxWidth: 40,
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
              { offset: 1, color: "#0b8f70" },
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
}: {
  rows: Record<string, unknown>[];
  cols: string[];
}) {
  return (
    <div className="border border-[#e6e8e7] rounded-xl overflow-hidden bg-white shadow-2xs">
      <div className="max-h-[460px] overflow-x-auto overflow-y-auto custom-scrollbar">
        <table className="min-w-full text-left text-xs divide-y divide-[#f1f3f2]">
          <thead className="bg-[#f7f8f8] text-[#858c89] uppercase text-[10.5px] tracking-wider font-semibold sticky top-0 z-10 shadow-2xs border-b border-[#e6e8e7]">
            <tr>
              {cols.map((c) => (
                <th key={c} className="py-3 px-4 font-semibold whitespace-nowrap bg-[#f7f8f8]">
                  {c.replace(/_/g, " ")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f1f3f2] bg-white">
            {rows.map((row, i) => (
              <tr key={i} className="hover:bg-[#f7f8f8]/80 transition-colors">
                {cols.map((c) => (
                  <td key={c} className="py-2.5 px-4 text-[#17191c] whitespace-nowrap">
                    {row[c] !== null && row[c] !== undefined
                      ? String(row[c])
                      : "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Horizontal Scroll Indicator if table has many columns */}
      {cols.length > 6 && (
        <div className="px-4 py-2 bg-[#fcfdfd] border-t border-[#f1f3f2] text-[11px] text-[#858c89] flex items-center justify-between">
          <span>
            Showing all {rows.length} rows × {cols.length} columns
          </span>
          <span className="text-[11px] text-[#10a37f] font-medium">
            Scroll horizontally to view all fields →
          </span>
        </div>
      )}
    </div>
  );
}
