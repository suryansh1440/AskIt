"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  BarChart3,
  Terminal,
  TrendingUp,
  Send,
  Loader2,
  CheckCircle2,
} from "lucide-react";

const FULL_QUESTION = "What are the top 5 product categories by revenue this quarter?";

const VERTICAL_CHART_DATA = [
  { name: "Electronics", shortName: "Electronics", val: "$4.82M", heightPercent: 96, growth: "+34%" },
  { name: "Enterprise SW", shortName: "Software", val: "$3.15M", heightPercent: 63, growth: "+18%" },
  { name: "Cloud Services", shortName: "Cloud", val: "$2.45M", heightPercent: 49, growth: "+26%" },
  { name: "Hardware", shortName: "Hardware", val: "$1.89M", heightPercent: 38, growth: "+12%" },
  { name: "Services", shortName: "Services", val: "$1.12M", heightPercent: 22, growth: "+8%" },
];

export default function AuthShowcase() {
  const [phase, setPhase] = useState<"idle" | "typing" | "clicking" | "executing" | "chart">("idle");
  const [typedText, setTypedText] = useState("");
  const [cursorVisible, setCursorVisible] = useState(true);
  const [chartBarsAnimated, setChartBarsAnimated] = useState(false);

  // Blinking cursor effect
  useEffect(() => {
    const cursorInterval = setInterval(() => {
      setCursorVisible((prev) => !prev);
    }, 500);
    return () => clearInterval(cursorInterval);
  }, []);

  // Main Animation Orchestrator Loop
  useEffect(() => {
    let isCancelled = false;
    let timeoutId: NodeJS.Timeout;

    const runAnimationCycle = () => {
      if (isCancelled) return;

      // 1. Start Phase: Empty input appears
      setPhase("idle");
      setTypedText("");
      setChartBarsAnimated(false);

      timeoutId = setTimeout(() => {
        if (isCancelled) return;
        setPhase("typing");

        // 2. Typing animation letter by letter
        let charIndex = 0;
        const typingInterval = setInterval(() => {
          if (isCancelled) {
            clearInterval(typingInterval);
            return;
          }
          if (charIndex <= FULL_QUESTION.length) {
            setTypedText(FULL_QUESTION.slice(0, charIndex));
            charIndex++;
          } else {
            clearInterval(typingInterval);

            // 3. Simulated button hover and click
            timeoutId = setTimeout(() => {
              if (isCancelled) return;
              setPhase("clicking");

              // 4. Executing / compiling state
              timeoutId = setTimeout(() => {
                if (isCancelled) return;
                setPhase("executing");

                // 5. Big box with graph building
                timeoutId = setTimeout(() => {
                  if (isCancelled) return;
                  setPhase("chart");

                  // Trigger vertical bars rising animation shortly after card mounts
                  timeoutId = setTimeout(() => {
                    if (isCancelled) return;
                    setChartBarsAnimated(true);

                    // 6. Hold & restart cycle
                    timeoutId = setTimeout(() => {
                      if (isCancelled) return;
                      runAnimationCycle();
                    }, 6500);
                  }, 200);
                }, 1000);
              }, 800);
            }, 600);
          }
        }, 45);
      }, 800);
    };

    runAnimationCycle();

    return () => {
      isCancelled = true;
      clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div className="hidden lg:flex flex-col justify-start w-full h-full p-10 xl:p-14 pt-16 xl:pt-20 bg-[#0a100d] text-white relative overflow-hidden border-l border-[#1b2b23] select-none">
      {/* Ambient Glows */}
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-[#10a37f]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-[#10a37f]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#1c2d24_1px,transparent_1px)] [background-size:24px_24px] opacity-30 pointer-events-none" />

      <div className="w-full max-w-xl mx-auto space-y-8 relative z-10">
        {/* Top Header Section - Pinned at top */}
        <div className="space-y-3.5 text-left">
          <h2 className="text-3xl xl:text-4xl font-semibold tracking-tight leading-[1.2] text-white">
            Turn natural language into{" "}
            <span className="text-[#38dbab] underline decoration-[#10a37f]/40 decoration-wavy decoration-2 underline-offset-4">
              verified SQL
            </span>{" "}
            and real-time charts.
          </h2>

          <p className="text-sm text-[#859c90] leading-relaxed max-w-lg">
            Connect live PostgreSQL, MySQL, or upload spreadsheets. Ask in plain English and inspect instant verified answers.
          </p>
        </div>

        {/* Dynamic Animated Interactive Area - Anchored top so text never shifts */}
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
                  <span className="text-[10px] text-[#506b5e] uppercase tracking-wider font-mono">Live Session</span>
                </div>

                {/* Typing Input Area */}
                <div className="relative bg-[#0d1612] border border-[#21382b] rounded-xl p-4 min-h-[80px] flex items-start justify-between gap-3 shadow-inner">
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
                      ? "Compiling SQL & scanning DuckDB..."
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
          {/* STAGE B: REALISTIC VERTICAL BAR CHART VISUALIZATION          */}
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
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-[#10a37f]" />
                    <h3 className="text-sm font-semibold text-[#e6f2ec]">
                      Quarterly Revenue by Category
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#38dbab]">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>$13.43M Total (+24.8% YoY)</span>
                  </div>
                </div>

                {/* Real Vertical Bar Graph Component */}
                <div className="relative bg-[#0c1410] border border-[#1b2b22] rounded-xl p-4 pt-6">
                  {/* Horizontal Gridlines & Y-Axis Scale */}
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

                  {/* Vertical Bars Container */}
                  <div className="relative z-10 flex items-end justify-between gap-3 sm:gap-6 h-52 pl-9 pr-2 pb-8">
                    {VERTICAL_CHART_DATA.map((item, idx) => (
                      <div key={item.name} className="flex-1 flex flex-col items-center h-full justify-end group">
                        {/* Floating Top Value Label */}
                        <div
                          className={`mb-1.5 transition-all duration-700 text-center ${
                            chartBarsAnimated ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                          }`}
                          style={{ transitionDelay: `${idx * 120 + 400}ms` }}
                        >
                          <span className="text-[11px] font-mono font-bold text-white block">
                            {item.val}
                          </span>
                        </div>

                        {/* Animated Vertical Bar */}
                        <div className="w-full max-w-[42px] flex items-end justify-center h-full">
                          <div
                            className="w-full rounded-t-lg bg-gradient-to-t from-[#0e5c46] via-[#10a37f] to-[#38dbab] border-t border-x border-[#5be3ba]/40 shadow-lg shadow-[#10a37f]/20 transition-all duration-1000 ease-out"
                            style={{
                              height: chartBarsAnimated ? `${item.heightPercent}%` : "0%",
                              transitionDelay: `${idx * 120}ms`,
                            }}
                          />
                        </div>

                        {/* X-Axis Category Label below the baseline */}
                        <div className="absolute bottom-1 flex flex-col items-center text-center">
                          <span className="text-[10px] sm:text-[11px] font-medium text-[#a1b8ac] truncate max-w-[64px]">
                            {item.shortName}
                          </span>
                          <span className="text-[9px] font-mono text-[#38dbab]">
                            {item.growth}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer status summary */}
                <div className="flex items-center justify-between text-[11px] text-[#6c8779] pt-1">
                  <span>5,420 rows aggregated • Top 5 breakdown</span>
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
