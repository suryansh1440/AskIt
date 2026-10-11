"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  BarChart3,
  LineChart as LineChartIcon,
  PieChart as PieChartIcon,
  ScatterChart as ScatterChartIcon,
  Terminal,
  TrendingUp,
  Send,
  Loader2,
  CheckCircle2,
} from "lucide-react";

interface Scenario {
  id: string;
  type: "bar" | "line" | "pie" | "scatter";
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  kpi: string;
  question: string;
  footerText: string;
}

const SCENARIOS: Scenario[] = [
  // 1. VERTICAL BAR CHART
  {
    id: "bar",
    type: "bar",
    icon: BarChart3,
    title: "Quarterly Revenue by Category",
    kpi: "$13.43M Total (+24.8% YoY)",
    question: "What are the top 5 product categories by revenue this quarter?",
    footerText: "5,420 rows aggregated • Top 5 categories",
  },
  // 2. LINE CHART
  {
    id: "line",
    type: "line",
    icon: LineChartIcon,
    title: "Active Users Monthly Growth Trend",
    kpi: "248.5K MAU (+38.2% Growth)",
    question: "How did monthly active users grow over the past 6 months?",
    footerText: "6 months continuous telemetry data",
  },
  // 3. PIE / DONUT CHART
  {
    id: "pie",
    type: "pie",
    icon: PieChartIcon,
    title: "Customer Acquisition Breakdown",
    kpi: "100% Channel Attribution",
    question: "Break down customer acquisitions by marketing channel this year",
    footerText: "18,920 new user signups segmented",
  },
  // 4. SCATTER PLOT
  {
    id: "scatter",
    type: "scatter",
    icon: ScatterChartIcon,
    title: "Order Value vs Session Frequency",
    kpi: "R² = 0.84 Strong Correlation",
    question: "Show customer lifetime order value vs app engagement frequency",
    footerText: "Cluster analysis across 1,200 enterprise accounts",
  },
];

// Data for Bar Chart
const BAR_DATA = [
  { name: "Electronics", val: "$4.82M", heightPercent: 96, growth: "+34%" },
  { name: "Software", val: "$3.15M", heightPercent: 63, growth: "+18%" },
  { name: "Cloud", val: "$2.45M", heightPercent: 49, growth: "+26%" },
  { name: "Hardware", val: "$1.89M", heightPercent: 38, growth: "+12%" },
  { name: "Services", val: "$1.12M", heightPercent: 22, growth: "+8%" },
];

// Data for Line Chart (6 points)
const LINE_POINTS = [
  { month: "Jan", val: "110K", x: 25, y: 140 },
  { month: "Feb", val: "135K", x: 85, y: 120 },
  { month: "Mar", val: "168K", x: 145, y: 95 },
  { month: "Apr", val: "192K", x: 205, y: 70 },
  { month: "May", val: "220K", x: 265, y: 48 },
  { month: "Jun", val: "248K", x: 325, y: 22 },
];

// Data for Donut/Pie Chart
const PIE_SEGMENTS = [
  { label: "Organic Search", pct: "42%", color: "#10a37f", offset: 0, dash: "264 365" },
  { label: "Direct Referral", pct: "28%", color: "#2ecb9d", offset: -153, dash: "176 453" },
  { label: "Product Viral", pct: "18%", color: "#48e3b5", offset: -255, dash: "113 516" },
  { label: "Paid Media", pct: "12%", color: "#74f0cb", offset: -320, dash: "75 554" },
];

// Data for Scatter Plot Points
const SCATTER_POINTS = [
  { x: 40, y: 130, size: 7, label: "Starter Tier", color: "#10a37f" },
  { x: 75, y: 110, size: 9, label: "Growth Tier", color: "#2ecb9d" },
  { x: 110, y: 125, size: 6, label: "Starter Tier", color: "#10a37f" },
  { x: 140, y: 85, size: 11, label: "Pro Account", color: "#38dbab" },
  { x: 180, y: 70, size: 10, label: "Pro Account", color: "#38dbab" },
  { x: 210, y: 95, size: 8, label: "Growth Tier", color: "#2ecb9d" },
  { x: 245, y: 45, size: 14, label: "Enterprise Plus", color: "#5ee7be" },
  { x: 280, y: 35, size: 16, label: "Enterprise Scale", color: "#7af2cc" },
  { x: 310, y: 55, size: 12, label: "Enterprise Tier", color: "#5ee7be" },
];

export default function AuthShowcase() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [phase, setPhase] = useState<"idle" | "typing" | "clicking" | "executing" | "chart">("idle");
  const [typedText, setTypedText] = useState("");
  const [cursorVisible, setCursorVisible] = useState(true);
  const [chartAnimated, setChartAnimated] = useState(false);

  const currentScenario = SCENARIOS[scenarioIdx];

  // Blinking cursor
  useEffect(() => {
    const cursorInterval = setInterval(() => {
      setCursorVisible((prev) => !prev);
    }, 500);
    return () => clearInterval(cursorInterval);
  }, []);

  // Multi-Scenario Animation Orchestrator Loop
  useEffect(() => {
    let isCancelled = false;
    let timeoutId: NodeJS.Timeout;

    const runScenario = (idx: number) => {
      if (isCancelled) return;

      const scenario = SCENARIOS[idx];
      setScenarioIdx(idx);

      // 1. Idle Reset
      setPhase("idle");
      setTypedText("");
      setChartAnimated(false);

      timeoutId = setTimeout(() => {
        if (isCancelled) return;
        setPhase("typing");

        // 2. Typing out question
        let charIndex = 0;
        const typingInterval = setInterval(() => {
          if (isCancelled) {
            clearInterval(typingInterval);
            return;
          }
          if (charIndex <= scenario.question.length) {
            setTypedText(scenario.question.slice(0, charIndex));
            charIndex++;
          } else {
            clearInterval(typingInterval);

            // 3. Simulated Click
            timeoutId = setTimeout(() => {
              if (isCancelled) return;
              setPhase("clicking");

              // 4. Executing / Compiling
              timeoutId = setTimeout(() => {
                if (isCancelled) return;
                setPhase("executing");

                // 5. Chart Reveal
                timeoutId = setTimeout(() => {
                  if (isCancelled) return;
                  setPhase("chart");

                  // Trigger internal chart animations
                  timeoutId = setTimeout(() => {
                    if (isCancelled) return;
                    setChartAnimated(true);

                    // 6. Hold current chart, then transition to next scenario
                    timeoutId = setTimeout(() => {
                      if (isCancelled) return;
                      const nextIdx = (idx + 1) % SCENARIOS.length;
                      runScenario(nextIdx);
                    }, 5000);
                  }, 200);
                }, 900);
              }, 700);
            }, 500);
          }
        }, 40);
      }, 600);
    };

    runScenario(0);

    return () => {
      isCancelled = true;
      clearTimeout(timeoutId);
    };
  }, []);

  const ChartIcon = currentScenario.icon;

  return (
    <div className="hidden lg:flex flex-col justify-start w-full h-full p-10 xl:p-14 pt-16 xl:pt-20 bg-[#0a100d] text-white relative overflow-hidden border-l border-[#1b2b23] select-none">
      {/* Ambient Glows */}
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-[#10a37f]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-[#10a37f]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#1c2d24_1px,transparent_1px)] [background-size:24px_24px] opacity-30 pointer-events-none" />

      <div className="w-full max-w-xl mx-auto space-y-8 relative z-10">
        {/* Top Header Section - Stationary at top */}
        <div className="space-y-3.5 text-left">
          <h2 className="text-3xl xl:text-4xl font-semibold tracking-tight leading-[1.2] text-white">
            Turn natural language into{" "}
            <span className="text-[#38dbab]">verified SQL</span> and real-time charts.
          </h2>

          <p className="text-sm text-[#859c90] leading-relaxed max-w-lg">
            Connect live PostgreSQL, MySQL, or upload spreadsheets. Ask in plain English and inspect instant verified answers.
          </p>
        </div>

        {/* Dynamic Animated Interactive Area */}
        <div className="h-[400px] w-full flex items-start justify-center">
          {/* ============================================================ */}
          {/* STAGE A: PROMPT INPUT BOX (Idle, Typing, Clicking, Executing) */}
          {/* ============================================================ */}
          {phase !== "chart" && (
            <div className="w-full transition-all duration-500 ease-out transform">
              <div className="p-6 rounded-2xl bg-[#111915]/95 border border-[#1f3328] shadow-2xl backdrop-blur-md space-y-4">
                {/* Header inside prompt box */}
                <div className="flex items-center justify-between text-xs text-[#7e9488] border-b border-[#1c2c23] pb-3">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]/70" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]/70" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f]/70" />
                    </div>
                    <span className="font-mono text-[11px] text-[#a1b8ac] ml-1 flex items-center gap-1.5">
                      <Terminal className="w-3 h-3 text-[#10a37f]" />
                      AskIt Natural Language Query
                    </span>
                  </div>
                  <span className="text-[10px] text-[#506b5e] uppercase tracking-wider font-mono">
                    Scenario {scenarioIdx + 1} of 4
                  </span>
                </div>

                {/* Typing Input Area */}
                <div className="relative bg-[#0d1612] border border-[#21382b] rounded-xl p-4 min-h-[84px] flex items-start justify-between gap-3 shadow-inner">
                  <p className="text-sm text-[#dcebe3] font-medium leading-relaxed">
                    {typedText}
                    {(phase === "idle" || phase === "typing" || phase === "clicking") && (
                      <span
                        className={`inline-block w-2 h-4.5 bg-[#10a37f] ml-1 translate-y-0.5 transition-opacity ${
                          cursorVisible ? "opacity-100" : "opacity-0"
                        }`}
                      />
                    )}
                    {phase === "idle" && !typedText && (
                      <span className="text-[#4e6b5d] text-sm">Ask a question about your revenue, users, or retention...</span>
                    )}
                  </p>

                  {/* Send Button Simulation */}
                  <div className="relative shrink-0">
                    <button
                      type="button"
                      className={`p-2.5 rounded-xl transition-all duration-300 flex items-center justify-center ${
                        phase === "clicking"
                          ? "bg-[#10a37f] text-white scale-90 shadow-lg shadow-[#10a37f]/50 ring-2 ring-white/50"
                          : phase === "typing" && typedText.length > 5
                          ? "bg-[#163325] text-[#38dbab] border border-[#234d37]"
                          : "bg-[#14231b] text-[#4d695b]"
                      }`}
                    >
                      {phase === "executing" ? (
                        <Loader2 className="w-4.5 h-4.5 animate-spin text-[#38dbab]" />
                      ) : (
                        <Send className="w-4.5 h-4.5" />
                      )}
                    </button>

                    {/* Simulated Click Pointer Ripple */}
                    {phase === "clicking" && (
                      <div className="absolute -top-1 -right-1 w-9 h-9 rounded-full bg-[#10a37f]/40 animate-ping pointer-events-none" />
                    )}
                  </div>
                </div>

                {/* Status bar */}
                <div className="flex items-center justify-between text-xs text-[#718a7c] pt-1">
                  <span className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${phase === "executing" ? "bg-[#ffbd2e] animate-pulse" : "bg-[#10a37f]"}`} />
                    {phase === "executing"
                      ? "Compiling SQL & generating chart..."
                      : phase === "clicking"
                      ? "Submitting prompt..."
                      : "Ready for natural language prompt"}
                  </span>
                  <span className="font-mono text-[10px] text-[#4e6659]">POSTGRESQL • DUCKDB • CSV</span>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================ */}
          {/* STAGE B: REALISTIC GRAPH VISUALIZATION (4 Diverse Charts)    */}
          {/* ============================================================ */}
          {phase === "chart" && (
            <div className="w-full animate-in fade-in zoom-in-95 duration-500">
              <div className="p-6 rounded-2xl bg-[#111915]/95 border border-[#1f3328] shadow-2xl backdrop-blur-md space-y-4">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-[#1c2c23] pb-3 text-xs text-[#7e9488]">
                  <div className="flex items-center gap-2">
                    <span className="flex h-2 w-2 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10a37f] opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10a37f]" />
                    </span>
                    <span className="font-semibold text-white">AskIt Visual Analytics</span>
                    <span className="text-[#4e6b5d]">•</span>
                    <span className="font-mono text-[11px] text-[#38dbab]">DuckDB Live</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-[10px] bg-[#16291f] text-[#38dbab] border border-[#214231] px-2 py-0.5 rounded font-mono">
                      24ms latency
                    </span>
                  </div>
                </div>

                {/* Chart Title & KPI */}
                <div className="flex items-center justify-between pt-0.5">
                  <div className="flex items-center gap-2">
                    <ChartIcon className="w-4 h-4 text-[#10a37f]" />
                    <h3 className="text-sm font-semibold text-[#e6f2ec]">
                      {currentScenario.title}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#38dbab]">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{currentScenario.kpi}</span>
                  </div>
                </div>

                {/* ===================================================== */}
                {/* 1. VERTICAL BAR CHART */}
                {/* ===================================================== */}
                {currentScenario.type === "bar" && (
                  <div className="relative bg-[#0c1410] border border-[#1b2b22] rounded-xl p-4 pt-6">
                    {/* Horizontal Gridlines */}
                    <div className="absolute inset-x-4 top-6 bottom-14 flex flex-col justify-between pointer-events-none">
                      <div className="border-b border-[#18271f] w-full flex items-center justify-between">
                        <span className="text-[9px] font-mono text-[#526b5d] -translate-y-2">$5.0M</span>
                      </div>
                      <div className="border-b border-[#18271f] w-full flex items-center justify-between">
                        <span className="text-[9px] font-mono text-[#526b5d] -translate-y-2">$3.75M</span>
                      </div>
                      <div className="border-b border-[#18271f] w-full flex items-center justify-between">
                        <span className="text-[9px] font-mono text-[#526b5d] -translate-y-2">$2.5M</span>
                      </div>
                      <div className="border-b border-[#18271f] w-full flex items-center justify-between">
                        <span className="text-[9px] font-mono text-[#526b5d] -translate-y-2">$1.25M</span>
                      </div>
                      <div className="border-b border-[#23382c] w-full flex items-center justify-between">
                        <span className="text-[9px] font-mono text-[#526b5d] -translate-y-2">$0</span>
                      </div>
                    </div>

                    {/* Vertical Bars */}
                    <div className="relative z-10 flex items-end justify-between gap-3 sm:gap-6 h-52 pl-9 pr-2 pb-8">
                      {BAR_DATA.map((item, idx) => (
                        <div key={item.name} className="flex-1 flex flex-col items-center h-full justify-end group">
                          <div
                            className={`mb-1.5 transition-all duration-700 text-center ${
                              chartAnimated ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                            }`}
                            style={{ transitionDelay: `${idx * 120 + 300}ms` }}
                          >
                            <span className="text-[11px] font-mono font-bold text-white block">
                              {item.val}
                            </span>
                          </div>

                          <div className="w-full max-w-[42px] flex items-end justify-center h-full">
                            <div
                              className="w-full rounded-t-lg bg-gradient-to-t from-[#0e5c46] via-[#10a37f] to-[#38dbab] border-t border-x border-[#5be3ba]/40 shadow-lg shadow-[#10a37f]/20 transition-all duration-1000 ease-out"
                              style={{
                                height: chartAnimated ? `${item.heightPercent}%` : "0%",
                                transitionDelay: `${idx * 120}ms`,
                              }}
                            />
                          </div>

                          <div className="absolute bottom-1 flex flex-col items-center text-center">
                            <span className="text-[10px] sm:text-[11px] font-medium text-[#a1b8ac] truncate max-w-[64px]">
                              {item.name}
                            </span>
                            <span className="text-[9px] font-mono text-[#38dbab]">
                              {item.growth}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ===================================================== */}
                {/* 2. SMOOTH AREA / LINE CHART */}
                {/* ===================================================== */}
                {currentScenario.type === "line" && (
                  <div className="relative bg-[#0c1410] border border-[#1b2b22] rounded-xl p-4 pt-6">
                    {/* SVG Line & Area Graph */}
                    <div className="relative h-52 w-full">
                      <svg viewBox="0 0 360 170" className="w-full h-full overflow-visible">
                        <defs>
                          <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10a37f" stopOpacity="0.45" />
                            <stop offset="100%" stopColor="#10a37f" stopOpacity="0.0" />
                          </linearGradient>
                          <linearGradient id="strokeGradient" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#10a37f" />
                            <stop offset="50%" stopColor="#38dbab" />
                            <stop offset="100%" stopColor="#74f0cb" />
                          </linearGradient>
                        </defs>

                        {/* Grid lines */}
                        <line x1="20" y1="25" x2="340" y2="25" stroke="#18271f" strokeDasharray="3 3" />
                        <line x1="20" y1="65" x2="340" y2="65" stroke="#18271f" strokeDasharray="3 3" />
                        <line x1="20" y1="105" x2="340" y2="105" stroke="#18271f" strokeDasharray="3 3" />
                        <line x1="20" y1="145" x2="340" y2="145" stroke="#23382c" />

                        {/* Area Fill */}
                        <path
                          d="M 25 140 Q 85 120, 145 95 T 265 48 T 325 22 L 325 145 L 25 145 Z"
                          fill="url(#areaGradient)"
                          className={`transition-opacity duration-1000 ${chartAnimated ? "opacity-100" : "opacity-0"}`}
                        />

                        {/* Line Stroke */}
                        <path
                          d="M 25 140 Q 85 120, 145 95 T 265 48 T 325 22"
                          fill="none"
                          stroke="url(#strokeGradient)"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          className={`transition-all duration-1000 ease-out ${
                            chartAnimated ? "stroke-dashoffset-0 opacity-100" : "opacity-30"
                          }`}
                        />

                        {/* Data Points and Floating Value Labels */}
                        {LINE_POINTS.map((pt, idx) => (
                          <g
                            key={pt.month}
                            className={`transition-all duration-700 ${
                              chartAnimated ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
                            }`}
                            style={{ transitionDelay: `${idx * 140 + 300}ms` }}
                          >
                            <circle cx={pt.x} cy={pt.y} r="4.5" fill="#38dbab" stroke="#0a100d" strokeWidth="2" />
                            <circle cx={pt.x} cy={pt.y} r="8" fill="#10a37f" fillOpacity="0.3" />
                            <text x={pt.x} y={pt.y - 10} fill="#ffffff" fontSize="10" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                              {pt.val}
                            </text>
                            <text x={pt.x} y="162" fill="#8ca89b" fontSize="10" textAnchor="middle">
                              {pt.month}
                            </text>
                          </g>
                        ))}
                      </svg>
                    </div>
                  </div>
                )}

                {/* ===================================================== */}
                {/* 3. DONUT / PIE CHART */}
                {/* ===================================================== */}
                {currentScenario.type === "pie" && (
                  <div className="relative bg-[#0c1410] border border-[#1b2b22] rounded-xl p-4 flex items-center justify-between gap-6 h-52">
                    {/* SVG Donut Circle */}
                    <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
                      <svg viewBox="0 0 140 140" className="w-full h-full transform -rotate-90">
                        <circle cx="70" cy="70" r="50" fill="none" stroke="#16241d" strokeWidth="18" />
                        {PIE_SEGMENTS.map((seg, idx) => (
                          <circle
                            key={seg.label}
                            cx="70"
                            cy="70"
                            r="50"
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="18"
                            strokeDasharray={seg.dash}
                            strokeDashoffset={seg.offset}
                            className={`transition-all duration-1000 ease-out ${
                              chartAnimated ? "opacity-100 stroke-dashoffset-0" : "opacity-0"
                            }`}
                            style={{ transitionDelay: `${idx * 160}ms` }}
                          />
                        ))}
                      </svg>
                      {/* Center Donut Hole Text */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-[10px] uppercase font-mono text-[#6c8779]">Total</span>
                        <span className="text-base font-bold text-white font-mono">18.9K</span>
                      </div>
                    </div>

                    {/* Donut Legend */}
                    <div className="flex-1 space-y-2.5 pr-2">
                      {PIE_SEGMENTS.map((seg, idx) => (
                        <div
                          key={seg.label}
                          className={`flex items-center justify-between text-xs transition-all duration-700 ${
                            chartAnimated ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4"
                          }`}
                          style={{ transitionDelay: `${idx * 140 + 200}ms` }}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: seg.color }} />
                            <span className="text-[#a1b8ac] font-medium text-[11px]">{seg.label}</span>
                          </div>
                          <span className="font-mono font-bold text-white text-[11px]">{seg.pct}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ===================================================== */}
                {/* 4. SCATTER PLOT */}
                {/* ===================================================== */}
                {currentScenario.type === "scatter" && (
                  <div className="relative bg-[#0c1410] border border-[#1b2b22] rounded-xl p-4 pt-6">
                    <div className="relative h-52 w-full">
                      <svg viewBox="0 0 360 170" className="w-full h-full overflow-visible">
                        {/* Grid lines */}
                        <line x1="25" y1="20" x2="340" y2="20" stroke="#18271f" strokeDasharray="3 3" />
                        <line x1="25" y1="60" x2="340" y2="60" stroke="#18271f" strokeDasharray="3 3" />
                        <line x1="25" y1="100" x2="340" y2="100" stroke="#18271f" strokeDasharray="3 3" />
                        <line x1="25" y1="140" x2="340" y2="140" stroke="#23382c" />
                        <line x1="25" y1="20" x2="25" y2="140" stroke="#23382c" />

                        {/* Trendline */}
                        <line
                          x1="35"
                          y1="135"
                          x2="325"
                          y2="30"
                          stroke="#10a37f"
                          strokeWidth="1.5"
                          strokeDasharray="4 4"
                          className={`transition-opacity duration-1000 ${chartAnimated ? "opacity-70" : "opacity-0"}`}
                        />

                        {/* Scatter Bubble Points */}
                        {SCATTER_POINTS.map((pt, idx) => (
                          <g
                            key={idx}
                            className={`transition-all duration-700 ${
                              chartAnimated ? "opacity-100 scale-100" : "opacity-0 scale-0"
                            }`}
                            style={{
                              transformOrigin: `${pt.x}px ${pt.y}px`,
                              transitionDelay: `${idx * 90 + 200}ms`,
                            }}
                          >
                            <circle cx={pt.x} cy={pt.y} r={pt.size + 4} fill={pt.color} fillOpacity="0.25" />
                            <circle cx={pt.x} cy={pt.y} r={pt.size} fill={pt.color} stroke="#0a100d" strokeWidth="1.5" />
                          </g>
                        ))}

                        {/* Axis Labels */}
                        <text x="180" y="160" fill="#6f8a7e" fontSize="10" textAnchor="middle">
                          Session Frequency (Logins / Mo) ➔
                        </text>
                        <text x="10" y="18" fill="#6f8a7e" fontSize="9" textAnchor="start">
                          ↑ LTV ($)
                        </text>
                      </svg>
                    </div>
                  </div>
                )}

                {/* Footer status summary */}
                <div className="flex items-center justify-between text-[11px] text-[#6c8779] pt-1">
                  <span>{currentScenario.footerText}</span>
                  <span className="font-mono text-[#38dbab] flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    Live Output Ready
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
