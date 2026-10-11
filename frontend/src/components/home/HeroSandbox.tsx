"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  Sparkles,
  BarChart3,
  Table as TableIcon,
  Code2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Server,
  Layers,
  PieChart as PieChartIcon,
  ScatterChart as ScatterChartIcon,
  LineChart as LineChartIcon,
} from "lucide-react";

// Dynamically import ECharts to avoid SSR hydration mismatch
const ReactECharts = dynamic(() => import("echarts-for-react"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-56 flex items-center justify-center text-xs text-[#858c89] animate-pulse">
      Loading interactive visualization...
    </div>
  ),
});

interface DemoScenario {
  id: string;
  badge: string;
  engine: "DuckDB" | "PostgreSQL" | "MySQL";
  categoryLabel: string;
  chartTypeName: "Bar Chart" | "Line Chart" | "Donut Chart" | "Scatter Plot";
  question: string;
  sql: string;
  latency: string;
  rowsScanned: string;
  answer: string;
  chartType: "bar" | "line" | "pie" | "scatter";
  chartOption: any;
  tableData: Record<string, any>[];
  followUps: string[];
}

const DEMO_SCENARIOS: DemoScenario[] = [
  // 1. BAR CHART
  {
    id: "revenue",
    badge: "Sales Analytics • CSV / DuckDB",
    engine: "DuckDB",
    categoryLabel: "Spreadsheet Analytics",
    chartTypeName: "Bar Chart",
    question: "What are the top 5 product categories by revenue this quarter?",
    sql: `SELECT \n  category,\n  ROUND(SUM(revenue), 2) AS total_revenue,\n  COUNT(*) AS total_orders\nFROM sales_q3\nGROUP BY category\nORDER BY total_revenue DESC\nLIMIT 5;`,
    latency: "34ms",
    rowsScanned: "14,250 rows",
    answer:
      "**Electronics** leads revenue at **$4.82M** (38% of total volume), followed by **Enterprise Software** at **$3.15M**. Hardware peripherals had the highest order volume at 4,120 transactions.",
    chartType: "bar",
    tableData: [
      { category: "Electronics", total_revenue: "$4,820,000", total_orders: 2840 },
      { category: "Enterprise Software", total_revenue: "$3,150,000", total_orders: 1420 },
      { category: "Cloud Services", total_revenue: "$2,450,000", total_orders: 1980 },
      { category: "Hardware & Peripherals", total_revenue: "$1,890,000", total_orders: 4120 },
      { category: "Professional Services", total_revenue: "$1,120,000", total_orders: 650 },
    ],
    chartOption: {
      color: ["#10a37f"],
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: "{b}: <b>${c}M</b>",
      },
      grid: { left: "3%", right: "4%", bottom: "8%", top: "14%", containLabel: true },
      xAxis: {
        type: "category",
        data: ["Electronics", "Enterprise SW", "Cloud Services", "Hardware", "Services"],
        axisLine: { lineStyle: { color: "#e6e8e7" } },
        axisLabel: { color: "#5f6663", fontSize: 10 },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: "#858c89", fontSize: 10, formatter: "${value}M" },
        splitLine: { lineStyle: { color: "#f1f3f2" } },
      },
      series: [
        {
          name: "Revenue ($M)",
          type: "bar",
          data: [4.82, 3.15, 2.45, 1.89, 1.12],
          barMaxWidth: 32,
          itemStyle: {
            borderRadius: [4, 4, 0, 0],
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
    },
    followUps: ["Show profit margin breakdown", "Software revenue by region"],
  },

  // 2. LINE CHART
  {
    id: "growth",
    badge: "User Growth • PostgreSQL",
    engine: "PostgreSQL",
    categoryLabel: "Live Relational DB",
    chartTypeName: "Line Chart",
    question: "Show monthly active user growth and registrations over the last 6 months",
    sql: `SELECT \n  TO_CHAR(created_at, 'Mon YYYY') AS month,\n  COUNT(*) AS new_users,\n  ROUND(COUNT(*) * 100.0 / LAG(COUNT(*)) OVER (ORDER BY DATE_TRUNC('month', created_at)) - 100, 1) AS mom_growth_pct\nFROM users\nWHERE created_at >= NOW() - INTERVAL '6 months'\nGROUP BY DATE_TRUNC('month', created_at), TO_CHAR(created_at, 'Mon YYYY')\nORDER BY DATE_TRUNC('month', created_at);`,
    latency: "42ms",
    rowsScanned: "48,900 rows",
    answer:
      "Registrations surged **+28.4% month-over-month**, peaking at **4,850 new signups** in September following the API v2 launch in August.",
    chartType: "line",
    tableData: [
      { month: "Apr", new_users: 2420, mom_growth: "+12.1%" },
      { month: "May", new_users: 2780, mom_growth: "+14.8%" },
      { month: "Jun", new_users: 3150, mom_growth: "+13.3%" },
      { month: "Jul", new_users: 3620, mom_growth: "+14.9%" },
      { month: "Aug", new_users: 4180, mom_growth: "+15.5%" },
      { month: "Sep", new_users: 4850, mom_growth: "+16.0%" },
    ],
    chartOption: {
      color: ["#10a37f"],
      tooltip: {
        trigger: "axis",
        formatter: "{b}: <b>{c} users</b>",
      },
      grid: { left: "3%", right: "4%", bottom: "8%", top: "14%", containLabel: true },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: ["Apr", "May", "Jun", "Jul", "Aug", "Sep"],
        axisLine: { lineStyle: { color: "#e6e8e7" } },
        axisLabel: { color: "#5f6663", fontSize: 10 },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: "#858c89", fontSize: 10 },
        splitLine: { lineStyle: { color: "#f1f3f2" } },
      },
      series: [
        {
          name: "New Signups",
          type: "line",
          smooth: true,
          symbolSize: 6,
          data: [2420, 2780, 3150, 3620, 4180, 4850],
          lineStyle: { width: 2.5, color: "#10a37f" },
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
    },
    followUps: ["Compare churn across tiers", "Show organic vs paid acquisition"],
  },

  // 3. PIE / DONUT CHART
  {
    id: "segments",
    badge: "Revenue Share • MySQL",
    engine: "MySQL",
    categoryLabel: "Customer Segmentation",
    chartTypeName: "Donut Chart",
    question: "What is the breakdown of quarterly revenue across customer subscription tiers?",
    sql: `SELECT \n  subscription_tier,\n  ROUND(SUM(arr_amount) / 1000000.0, 2) AS arr_millions,\n  ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER (), 1) AS customer_pct\nFROM subscriptions\nWHERE status = 'active'\nGROUP BY subscription_tier\nORDER BY arr_millions DESC;`,
    latency: "31ms",
    rowsScanned: "18,400 accounts",
    answer:
      "**Enterprise tiers** contribute **$4.20M (42%)** of total ARR, with **Mid-Market** generating **$2.80M (28%)**. Starter tiers account for 11% ($1.10M) with low churn.",
    chartType: "pie",
    tableData: [
      { tier: "Enterprise", arr: "$4,200,000", share_pct: "42.0%", accounts: 410 },
      { tier: "Mid-Market", arr: "$2,800,000", share_pct: "28.0%", accounts: 1120 },
      { tier: "Growth", arr: "$1,900,000", share_pct: "19.0%", accounts: 3450 },
      { tier: "Starter", arr: "$1,100,000", share_pct: "11.0%", accounts: 13420 },
    ],
    chartOption: {
      tooltip: {
        trigger: "item",
        formatter: "{b}: <b>${c}M ({d}%)</b>",
      },
      legend: {
        bottom: "0%",
        left: "center",
        textStyle: { color: "#5f6663", fontSize: 10 },
        icon: "circle",
        itemWidth: 8,
        itemHeight: 8,
      },
      series: [
        {
          name: "ARR Contribution",
          type: "pie",
          radius: ["40%", "70%"],
          center: ["50%", "45%"],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 5,
            borderColor: "#ffffff",
            borderWidth: 2,
          },
          label: {
            show: false,
          },
          data: [
            { value: 4.2, name: "Enterprise", itemStyle: { color: "#10a37f" } },
            { value: 2.8, name: "Mid-Market", itemStyle: { color: "#3568c8" } },
            { value: 1.9, name: "Growth", itemStyle: { color: "#06b6d4" } },
            { value: 1.1, name: "Starter", itemStyle: { color: "#f59e0b" } },
          ],
        },
      ],
    },
    followUps: ["Net dollar retention by tier", "Upgrade velocity from Starter"],
  },

  // 4. SCATTER PLOT
  {
    id: "cac_ltv",
    badge: "Unit Economics • DuckDB OLAP",
    engine: "DuckDB",
    categoryLabel: "Marketing Efficiency",
    chartTypeName: "Scatter Plot",
    question: "Analyze the correlation between customer acquisition cost (CAC) and lifetime value (LTV)",
    sql: `SELECT \n  acquisition_channel,\n  ROUND(AVG(cac_usd), 2) AS avg_cac,\n  ROUND(AVG(ltv_usd), 2) AS avg_ltv,\n  ROUND(AVG(ltv_usd) / NULLIF(AVG(cac_usd), 0), 1) AS ltv_cac_ratio\nFROM cohort_economics\nGROUP BY acquisition_channel\nORDER BY avg_ltv DESC;`,
    latency: "26ms",
    rowsScanned: "36,200 cohorts",
    answer:
      "All channels exhibit healthy unit economics with an overall **13.5x average LTV:CAC ratio**. Enterprise direct sales generated the highest lifetime returns ($2,850 LTV at $210 CAC).",
    chartType: "scatter",
    tableData: [
      { cohort: "Direct Outbound", avg_cac: "$210", avg_ltv: "$2,850", ratio: "13.6x" },
      { cohort: "Partner Referral", avg_cac: "$150", avg_ltv: "$1,950", ratio: "13.0x" },
      { cohort: "Content SEO", avg_cac: "$60", avg_ltv: "$890", ratio: "14.8x" },
      { cohort: "Product-Led", avg_cac: "$25", avg_ltv: "$340", ratio: "13.6x" },
    ],
    chartOption: {
      tooltip: {
        trigger: "item",
        formatter: (params: any) =>
          `CAC: <b>$${params.value[0]}</b><br/>LTV: <b>$${params.value[1]}</b>`,
      },
      grid: { left: "3%", right: "4%", bottom: "8%", top: "14%", containLabel: true },
      xAxis: {
        type: "value",
        name: "CAC ($)",
        nameTextStyle: { color: "#858c89", fontSize: 10 },
        axisLine: { lineStyle: { color: "#e6e8e7" } },
        axisLabel: { color: "#5f6663", fontSize: 10, formatter: "${value}" },
        splitLine: { lineStyle: { color: "#f1f3f2" } },
      },
      yAxis: {
        type: "value",
        name: "LTV ($)",
        nameTextStyle: { color: "#858c89", fontSize: 10 },
        axisLabel: { color: "#858c89", fontSize: 10, formatter: "${value}" },
        splitLine: { lineStyle: { color: "#f1f3f2" } },
      },
      series: [
        {
          name: "Cohort LTV vs CAC",
          type: "scatter",
          symbolSize: 14,
          itemStyle: {
            color: "#10a37f",
            shadowBlur: 6,
            shadowColor: "rgba(16, 163, 127, 0.4)",
          },
          data: [
            [25, 340],
            [45, 520],
            [60, 780],
            [75, 890],
            [90, 1150],
            [110, 1420],
            [130, 1680],
            [150, 1950],
            [180, 2400],
            [210, 2850],
          ],
        },
      ],
    },
    followUps: ["Payback period by channel", "Organic referral viral coefficient"],
  },
];

export default function HeroSandbox() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [viewMode, setViewMode] = useState<"chart" | "table">("chart");
  const [showSql, setShowSql] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const scenario = DEMO_SCENARIOS[currentIndex];

  // Always-On 5-Second Automatic Rotation (seamless infinite loop)
  useEffect(() => {
    const interval = setInterval(() => {
      setIsTransitioning(true);
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % DEMO_SCENARIOS.length);
        setIsTransitioning(false);
      }, 150);
    }, 5000);

    return () => clearInterval(interval);
  }, [currentIndex]);

  const handleSelectScenario = (index: number) => {
    if (index === currentIndex) return;
    setIsTransitioning(true);
    setCurrentIndex(index);
    setShowSql(false);
    setTimeout(() => {
      setIsTransitioning(false);
    }, 150);
  };

  const getChartIcon = (type: string) => {
    switch (type) {
      case "bar":
        return <BarChart3 className="w-3.5 h-3.5 text-[#10a37f]" />;
      case "line":
        return <LineChartIcon className="w-3.5 h-3.5 text-[#3568c8]" />;
      case "pie":
        return <PieChartIcon className="w-3.5 h-3.5 text-[#06b6d4]" />;
      case "scatter":
        return <ScatterChartIcon className="w-3.5 h-3.5 text-[#f59e0b]" />;
      default:
        return <BarChart3 className="w-3.5 h-3.5 text-[#10a37f]" />;
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto mt-10 text-left">
      {/* Container: 2-Column Responsive Layout (Questions on Left, Graph on Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ============================================================== */}
        {/* LEFT SIDE: Auto-Rotating Questions List (Col-Span 5)           */}
        {/* ============================================================== */}
        <div className="lg:col-span-5 space-y-3 order-2 lg:order-1">
          {/* Header */}
          <div className="flex items-center justify-between px-1 text-xs">
            <span className="font-semibold text-[#17191c] dark:text-[#f2f4f6] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
              <span>Live Query Scenarios</span>
            </span>
          </div>

          {/* List of 4 Interactive Scenario Cards */}
          <div className="space-y-2.5">
            {DEMO_SCENARIOS.map((item, idx) => {
              const isSelected = idx === currentIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelectScenario(idx)}
                  className={`p-4 rounded-xl border transition-all duration-300 cursor-pointer relative overflow-hidden flex flex-col justify-between ${
                    isSelected
                      ? "bg-white dark:bg-[#121518] border-[#10a37f] dark:border-[#10a37f] shadow-md ring-1 ring-[#10a37f]/20"
                      : "bg-[#fcfdfd] dark:bg-[#161a1f] border-[#e6e8e7] dark:border-[#20252b] hover:border-[#bfe7cf] dark:hover:border-[#2c333b] hover:bg-white dark:hover:bg-[#1a1f26] text-[#5f6663] dark:text-[#9ca5af]"
                  }`}
                >
                  <div>
                    {/* Top Row: Engine Icon + Category + Chart Type Badge */}
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-medium">
                        {item.engine === "DuckDB" ? (
                          <FileSpreadsheet className={`w-3.5 h-3.5 ${isSelected ? "text-[#10a37f] dark:text-[#34d399]" : "text-[#18864b] dark:text-[#34d399]"}`} />
                        ) : item.engine === "PostgreSQL" ? (
                          <Database className={`w-3.5 h-3.5 ${isSelected ? "text-[#3568c8] dark:text-[#60a5fa]" : "text-[#3568c8] dark:text-[#60a5fa]"}`} />
                        ) : (
                          <Server className={`w-3.5 h-3.5 ${isSelected ? "text-[#06b6d4] dark:text-[#22d3ee]" : "text-[#06b6d4] dark:text-[#22d3ee]"}`} />
                        )}
                        <span className={isSelected ? "text-[#17191c] dark:text-[#f2f4f6] font-semibold" : "text-[#858c89] dark:text-[#9ca5af]"}>
                          {item.categoryLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-md bg-[#f1f3f2] dark:bg-[#20252b] text-[#5f6663] dark:text-[#9ca5af] border border-[#e6e8e7] dark:border-[#2c333b]">
                          {getChartIcon(item.chartType)}
                          <span>{item.chartTypeName}</span>
                        </span>
                      </div>
                    </div>

                    {/* Question Headline */}
                    <h4
                      className={`text-xs sm:text-sm leading-snug ${
                        isSelected ? "font-semibold text-[#17191c] dark:text-[#f2f4f6]" : "font-medium text-[#5f6663] dark:text-[#9ca5af]"
                      }`}
                    >
                      {item.question}
                    </h4>

                    {/* Latency & Rows metadata */}
                    <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#858c89] dark:text-[#9ca5af]">
                      <span>{item.rowsScanned}</span>
                      <span className="font-mono text-[#18864b] dark:text-[#34d399] font-medium">{item.latency}</span>
                    </div>
                  </div>

                  {/* 5-Second Progress Bar indicator on the active card */}
                  {isSelected && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#e7f7f1] dark:bg-[#0d2820]">
                      <div
                        key={`progress-${currentIndex}`}
                        className="h-full bg-[#10a37f] dark:bg-[#34d399]"
                        style={{
                          animation: "progress 5s linear forwards",
                        }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ============================================================== */}
        {/* RIGHT SIDE: Medium-Sized Graph Box (Col-Span 7)                */}
        {/* ============================================================== */}
        <div className="lg:col-span-7 bg-white dark:bg-[#121518] rounded-2xl border border-[#e6e8e7] dark:border-[#20252b] shadow-xl overflow-hidden flex flex-col justify-between transition-all duration-300 order-1 lg:order-2">
          {/* 1. Window Chrome Header */}
          <div className="px-4 py-3 border-b border-[#e6e8e7] dark:border-[#20252b] bg-[#fcfdfd] dark:bg-[#161a1f] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 mr-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#f87171] inline-block opacity-80" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#fbbf24] inline-block opacity-80" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#34d399] inline-block opacity-80" />
              </div>
              <span className="text-xs font-mono font-medium text-[#17191c] dark:text-[#f2f4f6] flex items-center gap-1.5 truncate">
                <span className="text-[#858c89] dark:text-[#9ca5af]">AskIt /</span>
                <span className="truncate">{scenario.badge}</span>
              </span>
            </div>
          </div>

          {/* 2. Question & Controls Bar */}
          <div className="px-4 py-3 border-b border-[#f1f3f2] dark:border-[#20252b] bg-white dark:bg-[#121518] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-full bg-[#edf3f0] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6] truncate">
                {scenario.question}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowSql(!showSql)}
                className="px-2.5 py-1 rounded-md text-xs font-medium text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] transition flex items-center gap-1 cursor-pointer"
                title="Inspect verified SQL query"
              >
                <Code2 className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
                <span className="hidden sm:inline">SQL</span>
                {showSql ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>

              <div className="flex items-center bg-[#f1f3f2] dark:bg-[#1a1f26] p-0.5 rounded-md text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode("chart")}
                  className={`px-2 py-0.5 rounded transition cursor-pointer ${
                    viewMode === "chart" ? "bg-white dark:bg-[#121518] text-[#17191c] dark:text-[#f2f4f6] shadow-2xs font-medium" : "text-[#5f6663] dark:text-[#9ca5af]"
                  }`}
                  title="Chart View"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`px-2 py-0.5 rounded transition cursor-pointer ${
                    viewMode === "table" ? "bg-white dark:bg-[#121518] text-[#17191c] dark:text-[#f2f4f6] shadow-2xs font-medium" : "text-[#5f6663] dark:text-[#9ca5af]"
                  }`}
                  title="Table View"
                >
                  <TableIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* 3. Collapsible SQL Drawer */}
          {showSql && (
            <div className="p-3.5 bg-[#f7f8f8] dark:bg-[#0c0e10] border-b border-[#e6e8e7] dark:border-[#20252b] font-mono text-xs text-[#17191c] dark:text-[#f2f4f6] animate-in fade-in duration-150">
              <div className="text-[10px] text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider mb-1 font-sans font-medium flex items-center justify-between">
                <span>{scenario.engine} Synthesized Query</span>
                <span>Latency: {scenario.latency}</span>
              </div>
              <pre className="whitespace-pre-wrap overflow-x-auto text-[11px] leading-relaxed text-[#0f523f] dark:text-[#34d399]">
                {scenario.sql}
              </pre>
            </div>
          )}

          {/* 4. Medium-Sized Graph Area */}
          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
            <div
              className={`bg-white dark:bg-[#0c0e10] rounded-xl border border-[#e6e8e7] dark:border-[#20252b] p-2 min-h-[240px] flex items-center justify-center transition-opacity duration-200 ${
                isTransitioning ? "opacity-30" : "opacity-100"
              }`}
            >
              {viewMode === "chart" ? (
                <div className="w-full">
                  <ReactECharts
                    option={scenario.chartOption}
                    notMerge={true}
                    style={{ height: 230, width: "100%" }}
                    opts={{ renderer: "svg" }}
                  />
                </div>
              ) : (
                <div className="w-full overflow-x-auto max-h-[230px]">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f]">
                        {Object.keys(scenario.tableData[0]).map((key) => (
                          <th key={key} className="py-2 px-3 font-semibold text-[#5f6663] dark:text-[#9ca5af] uppercase tracking-wider text-[10px]">
                            {key.replace(/_/g, " ")}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f1f3f2] dark:divide-[#20252b]">
                      {scenario.tableData.map((row, i) => (
                        <tr key={i} className="hover:bg-[#fcfdfd] dark:hover:bg-[#161a1f]">
                          {Object.values(row).map((val: any, j) => (
                            <td key={j} className="py-2 px-3 text-[#17191c] dark:text-[#f2f4f6] font-mono text-[11px]">
                              {String(val)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 5. Executive Insight Narrative */}
            <div className="mt-3 p-3.5 rounded-xl bg-[#fcfdfd] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-xs text-[#17191c] dark:text-[#f2f4f6] leading-relaxed">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-[#10a37f] dark:text-[#34d399] uppercase tracking-wider mb-1">
                <Sparkles className="w-3 h-3" />
                <span>Executive Answer</span>
              </div>
              <p
                dangerouslySetInnerHTML={{
                  __html: scenario.answer.replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-[#17191c] dark:text-[#f2f4f6]">$1</strong>'),
                }}
              />
            </div>

            {/* 6. Provenance Tag Line */}
            <div className="mt-3 pt-2.5 border-t border-[#f1f3f2] dark:border-[#20252b] flex items-center justify-between text-[11px] text-[#858c89] dark:text-[#9ca5af]">
              <div className="flex items-center gap-2">
                <span>Engine: <strong className="text-[#17191c] dark:text-[#f2f4f6] font-mono">{scenario.engine}</strong></span>
                <span>•</span>
                <span>Scanned: <strong className="text-[#17191c] dark:text-[#f2f4f6]">{scenario.rowsScanned}</strong></span>
              </div>
              <span className="text-[#18864b] dark:text-[#34d399] font-medium hidden sm:inline">100% Deterministic</span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress animation keyframe */}
      <style jsx>{`
        @keyframes progress {
          0% {
            width: 0%;
          }
          100% {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}
