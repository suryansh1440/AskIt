"use client";

import React, { useState } from "react";
import {
  FileSpreadsheet,
  Database,
  ShieldCheck,
  Cpu,
  Layers,
  CheckCircle2,
  Lock,
  Zap,
  Sparkles,
  Search,
  Calculator,
} from "lucide-react";

export default function BentoGrid() {
  const [activeTab, setActiveTab] = useState<"database" | "spreadsheet">("database");

  return (
    <section id="features" className="py-12 sm:py-16 px-6 max-w-6xl mx-auto w-full">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-10 space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f1f3f2] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-[#5f6663] dark:text-[#9ca5af] text-xs font-medium">
          <Layers className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
          <span>Why AskIt?</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#17191c] dark:text-[#f2f4f6] tracking-tight">
          Built for accuracy, speed, and safety.
        </h2>
        <p className="text-xs sm:text-sm text-[#5f6663] dark:text-[#9ca5af] max-w-xl mx-auto leading-relaxed">
          Everything you need to turn raw business data into trustworthy answers—no coding or complicated setup required.
        </p>
      </div>

      {/* Compact Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* ============================================================== */}
        {/* CARD 1 (Col-Span 2): Universal Data Connection                */}
        {/* ============================================================== */}
        <div className="md:col-span-2 p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] hover:border-[#10a37f]/40 dark:hover:border-[#10a37f]/40 hover:shadow-[0_4px_20px_rgb(0,0,0,0.03)] transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] flex items-center justify-center">
                <Database className="w-4 h-4" />
              </div>
              <div className="flex items-center bg-[#f1f3f2] dark:bg-[#1a1f26] p-0.5 rounded-lg text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setActiveTab("database")}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer flex items-center gap-1.5 text-xs ${
                    activeTab === "database"
                      ? "bg-white dark:bg-[#121518] text-[#17191c] dark:text-[#f2f4f6] shadow-2xs font-semibold"
                      : "text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
                  }`}
                >
                  <Database className="w-3.5 h-3.5 text-[#3568c8] dark:text-[#60a5fa]" />
                  <span>Live Database</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("spreadsheet")}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer flex items-center gap-1.5 text-xs ${
                    activeTab === "spreadsheet"
                      ? "bg-white dark:bg-[#121518] text-[#17191c] dark:text-[#f2f4f6] shadow-2xs font-semibold"
                      : "text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#18864b] dark:text-[#34d399]" />
                  <span>Spreadsheets</span>
                </button>
              </div>
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-[#17191c] dark:text-[#f2f4f6]">
              Connect Any Database or Spreadsheet
            </h3>
            <p className="text-xs sm:text-sm text-[#5f6663] dark:text-[#9ca5af] mt-1 leading-relaxed max-w-xl">
              Drop in Excel and CSV files, or connect your company PostgreSQL and MySQL databases. AskIt reads your data in seconds without any complicated engineering.
            </p>
          </div>

          {/* Compact Visual Preview */}
          <div className="mt-4 p-3 rounded-xl bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b]">
            {activeTab === "database" ? (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#edf3ff] dark:bg-[#132238] text-[#3568c8] dark:text-[#60a5fa] flex items-center justify-center shrink-0 border border-[#c6daf8] dark:border-[#1e3a5f]">
                    <Database className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#17191c] dark:text-[#f2f4f6]">production_database</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#edf3ff] dark:bg-[#132238] text-[#3568c8] dark:text-[#60a5fa] font-medium border border-[#c6daf8] dark:border-[#1e3a5f]">
                        PostgreSQL
                      </span>
                    </div>
                    <span className="text-[11px] text-[#858c89] dark:text-[#9ca5af]">
                      11 tables ready • Real-time live queries
                    </span>
                  </div>
                </div>

                <span className="flex items-center gap-1.5 text-[11px] text-[#18864b] dark:text-[#34d399] font-medium bg-[#eaf7ef] dark:bg-[#0d2820] px-2.5 py-1 rounded-full border border-[#bfe7cf] dark:border-[#134230]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#18864b] dark:bg-[#34d399] animate-pulse" />
                  <span>Connected & Ready</span>
                </span>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399] flex items-center justify-center shrink-0 border border-[#bfe7cf] dark:border-[#134230]">
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#17191c] dark:text-[#f2f4f6]">quarterly_sales_report.xlsx</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399] font-medium border border-[#bfe7cf] dark:border-[#134230]">
                        Excel
                      </span>
                    </div>
                    <span className="text-[11px] text-[#858c89] dark:text-[#9ca5af]">
                      42,850 rows loaded • Fast instant search
                    </span>
                  </div>
                </div>

                <span className="flex items-center gap-1 text-[11px] text-[#10a37f] dark:text-[#34d399] font-medium bg-[#e7f7f1] dark:bg-[#0d2820] px-2.5 py-1 rounded-full border border-[#bfe7cf] dark:border-[#134230]">
                  <Zap className="w-3 h-3" />
                  <span>Loaded in 0.01s</span>
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ============================================================== */}
        {/* CARD 2 (Col-Span 1): Multi-Step AI Thinking                   */}
        {/* ============================================================== */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] hover:border-[#10a37f]/40 dark:hover:border-[#10a37f]/40 hover:shadow-[0_4px_20px_rgb(0,0,0,0.03)] transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-[#edf3ff] dark:bg-[#132238] text-[#3568c8] dark:text-[#60a5fa] flex items-center justify-center mb-3">
              <Cpu className="w-4 h-4" />
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-[#17191c] dark:text-[#f2f4f6]">
              Step-by-Step AI Thinking
            </h3>
            <p className="text-xs sm:text-sm text-[#5f6663] dark:text-[#9ca5af] mt-1 leading-relaxed">
              Instead of guessing, the AI breaks questions down into clear logical steps before calculating.
            </p>
          </div>

          {/* Simple 3-Step Process Graphic */}
          <div className="mt-4 p-3 rounded-xl bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] font-bold text-[10px] flex items-center justify-center shrink-0">
                1
              </span>
              <span className="text-[#17191c] dark:text-[#f2f4f6] font-medium">Understands your intent</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#edf3ff] dark:bg-[#132238] text-[#3568c8] dark:text-[#60a5fa] font-bold text-[10px] flex items-center justify-center shrink-0">
                2
              </span>
              <span className="text-[#17191c] dark:text-[#f2f4f6] font-medium">Finds the right columns</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399] font-bold text-[10px] flex items-center justify-center shrink-0">
                3
              </span>
              <span className="text-[#17191c] dark:text-[#f2f4f6] font-medium">Calculates exact numbers</span>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* CARD 3 (Col-Span 1): 100% Read-Only & Safe                     */}
        {/* ============================================================== */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] hover:border-[#10a37f]/40 dark:hover:border-[#10a37f]/40 hover:shadow-[0_4px_20px_rgb(0,0,0,0.03)] transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-[#fdf2f4] dark:bg-[#2c1416] text-[#c63b43] dark:text-[#f87171] flex items-center justify-center mb-3">
              <Lock className="w-4 h-4 text-[#c63b43] dark:text-[#f87171]" />
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-[#17191c] dark:text-[#f2f4f6]">
              100% Safe & Read-Only
            </h3>
            <p className="text-xs sm:text-sm text-[#5f6663] dark:text-[#9ca5af] mt-1 leading-relaxed">
              Your company data is completely safe. AskIt can only view data—it can never change or delete anything.
            </p>
          </div>

          {/* Simple Safety Checks */}
          <div className="mt-4 p-3 rounded-xl bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] space-y-1.5 text-xs">
            <div className="flex items-center gap-2 text-[#18864b] dark:text-[#34d399]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="font-medium text-[#17191c] dark:text-[#f2f4f6]">Read-only access</span>
            </div>
            <div className="flex items-center gap-2 text-[#18864b] dark:text-[#34d399]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="font-medium text-[#17191c] dark:text-[#f2f4f6]">No delete or edit permission</span>
            </div>
            <div className="flex items-center gap-2 text-[#18864b] dark:text-[#34d399]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="font-medium text-[#17191c] dark:text-[#f2f4f6]">Zero data modifications</span>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* CARD 4 (Col-Span 2): Zero Math Hallucinations                  */}
        {/* ============================================================== */}
        <div className="md:col-span-2 p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] hover:border-[#10a37f]/40 dark:hover:border-[#10a37f]/40 hover:shadow-[0_4px_20px_rgb(0,0,0,0.03)] transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-[#18864b] dark:text-[#34d399]" />
              </div>
              <span className="text-[11px] font-medium text-[#18864b] dark:text-[#34d399] bg-[#eaf7ef] dark:bg-[#0d2820] px-2.5 py-0.5 rounded-full border border-[#bfe7cf] dark:border-[#134230]">
                100% Real Calculations
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-[#17191c] dark:text-[#f2f4f6]">
              Real Calculations. No Made-Up Numbers.
            </h3>
            <p className="text-xs sm:text-sm text-[#5f6663] dark:text-[#9ca5af] mt-1 leading-relaxed max-w-xl">
              Generic chatbots guess math and hallucinate figures. AskIt runs real database calculations on your actual data, so every number is 100% accurate and verifiable.
            </p>
          </div>

          {/* 4 Clean Metric Pills */}
          <div className="mt-4 p-3 rounded-xl bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-2 rounded-lg bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b]">
              <span className="text-[10px] text-[#858c89] dark:text-[#9ca5af] block font-medium">Math Accuracy</span>
              <span className="text-xs font-semibold text-[#18864b] dark:text-[#34d399] flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="w-3 h-3" />
                <span>100% Real</span>
              </span>
            </div>

            <div className="p-2 rounded-lg bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b]">
              <span className="text-[10px] text-[#858c89] dark:text-[#9ca5af] block font-medium">Query Speed</span>
              <span className="text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6] font-mono mt-0.5 block">
                0.03s Instant
              </span>
            </div>

            <div className="p-2 rounded-lg bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b]">
              <span className="text-[10px] text-[#858c89] dark:text-[#9ca5af] block font-medium">Data Verified</span>
              <span className="text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6] mt-0.5 block">
                14,250 records
              </span>
            </div>

            <div className="p-2 rounded-lg bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b]">
              <span className="text-[10px] text-[#858c89] dark:text-[#9ca5af] block font-medium">Transparency</span>
              <span className="text-xs font-semibold text-[#10a37f] dark:text-[#34d399] mt-0.5 block">
                Full Audit Trail
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
