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
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f1f3f2] border border-[#e6e8e7] text-[#5f6663] text-xs font-medium">
          <Layers className="w-3.5 h-3.5 text-[#10a37f]" />
          <span>Why AskIt?</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-semibold text-[#17191c] tracking-tight">
          Built for accuracy, speed, and safety.
        </h2>
        <p className="text-xs sm:text-sm text-[#5f6663] max-w-xl mx-auto leading-relaxed">
          Everything you need to turn raw business data into trustworthy answers—no coding or complicated setup required.
        </p>
      </div>

      {/* Compact Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* ============================================================== */}
        {/* CARD 1 (Col-Span 2): Universal Data Connection                */}
        {/* ============================================================== */}
        <div className="md:col-span-2 p-5 sm:p-6 rounded-2xl bg-white border border-[#e6e8e7] hover:border-[#10a37f]/40 hover:shadow-[0_4px_20px_rgb(0,0,0,0.03)] transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#e7f7f1] text-[#10a37f] flex items-center justify-center">
                <Database className="w-4 h-4" />
              </div>
              <div className="flex items-center bg-[#f1f3f2] p-0.5 rounded-lg text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setActiveTab("database")}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer flex items-center gap-1.5 text-xs ${
                    activeTab === "database"
                      ? "bg-white text-[#17191c] shadow-2xs font-semibold"
                      : "text-[#5f6663] hover:text-[#17191c]"
                  }`}
                >
                  <Database className="w-3.5 h-3.5 text-[#3568c8]" />
                  <span>Live Database</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("spreadsheet")}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer flex items-center gap-1.5 text-xs ${
                    activeTab === "spreadsheet"
                      ? "bg-white text-[#17191c] shadow-2xs font-semibold"
                      : "text-[#5f6663] hover:text-[#17191c]"
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#18864b]" />
                  <span>Spreadsheets</span>
                </button>
              </div>
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-[#17191c]">
              Connect Any Database or Spreadsheet
            </h3>
            <p className="text-xs sm:text-sm text-[#5f6663] mt-1 leading-relaxed max-w-xl">
              Drop in Excel and CSV files, or connect your company PostgreSQL and MySQL databases. AskIt reads your data in seconds without any complicated engineering.
            </p>
          </div>

          {/* Compact Visual Preview */}
          <div className="mt-4 p-3 rounded-xl bg-[#f7f8f8] border border-[#e6e8e7]">
            {activeTab === "database" ? (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#edf3ff] text-[#3568c8] flex items-center justify-center shrink-0 border border-[#c6daf8]">
                    <Database className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#17191c]">production_database</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#edf3ff] text-[#3568c8] font-medium">
                        PostgreSQL
                      </span>
                    </div>
                    <span className="text-[11px] text-[#858c89]">
                      11 tables ready • Real-time live queries
                    </span>
                  </div>
                </div>

                <span className="flex items-center gap-1.5 text-[11px] text-[#18864b] font-medium bg-[#eaf7ef] px-2.5 py-1 rounded-full border border-[#bfe7cf]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#18864b] animate-pulse" />
                  <span>Connected & Ready</span>
                </span>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[#eaf7ef] text-[#18864b] flex items-center justify-center shrink-0 border border-[#bfe7cf]">
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-[#17191c]">quarterly_sales_report.xlsx</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#eaf7ef] text-[#18864b] font-medium">
                        Excel
                      </span>
                    </div>
                    <span className="text-[11px] text-[#858c89]">
                      42,850 rows loaded • Fast instant search
                    </span>
                  </div>
                </div>

                <span className="flex items-center gap-1 text-[11px] text-[#10a37f] font-medium bg-[#e7f7f1] px-2.5 py-1 rounded-full border border-[#bfe7cf]">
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
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#e6e8e7] hover:border-[#10a37f]/40 hover:shadow-[0_4px_20px_rgb(0,0,0,0.03)] transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-[#edf3ff] text-[#3568c8] flex items-center justify-center mb-3">
              <Cpu className="w-4 h-4" />
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-[#17191c]">
              Step-by-Step AI Thinking
            </h3>
            <p className="text-xs sm:text-sm text-[#5f6663] mt-1 leading-relaxed">
              Instead of guessing, the AI breaks questions down into clear logical steps before calculating.
            </p>
          </div>

          {/* Simple 3-Step Process Graphic */}
          <div className="mt-4 p-3 rounded-xl bg-[#f7f8f8] border border-[#e6e8e7] space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#e7f7f1] text-[#10a37f] font-bold text-[10px] flex items-center justify-center shrink-0">
                1
              </span>
              <span className="text-[#17191c] font-medium">Understands your intent</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#edf3ff] text-[#3568c8] font-bold text-[10px] flex items-center justify-center shrink-0">
                2
              </span>
              <span className="text-[#17191c] font-medium">Finds the right columns</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#eaf7ef] text-[#18864b] font-bold text-[10px] flex items-center justify-center shrink-0">
                3
              </span>
              <span className="text-[#17191c] font-medium">Calculates exact numbers</span>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* CARD 3 (Col-Span 1): 100% Read-Only & Safe                     */}
        {/* ============================================================== */}
        <div className="p-5 sm:p-6 rounded-2xl bg-white border border-[#e6e8e7] hover:border-[#10a37f]/40 hover:shadow-[0_4px_20px_rgb(0,0,0,0.03)] transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="w-8 h-8 rounded-lg bg-[#fdf2f4] text-[#c63b43] flex items-center justify-center mb-3">
              <Lock className="w-4 h-4 text-[#c63b43]" />
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-[#17191c]">
              100% Safe & Read-Only
            </h3>
            <p className="text-xs sm:text-sm text-[#5f6663] mt-1 leading-relaxed">
              Your company data is completely safe. AskIt can only view data—it can never change or delete anything.
            </p>
          </div>

          {/* Simple Safety Checks */}
          <div className="mt-4 p-3 rounded-xl bg-[#f7f8f8] border border-[#e6e8e7] space-y-1.5 text-xs">
            <div className="flex items-center gap-2 text-[#18864b]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="font-medium text-[#17191c]">Read-only access</span>
            </div>
            <div className="flex items-center gap-2 text-[#18864b]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="font-medium text-[#17191c]">No delete or edit permission</span>
            </div>
            <div className="flex items-center gap-2 text-[#18864b]">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="font-medium text-[#17191c]">Zero data modifications</span>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* CARD 4 (Col-Span 2): Zero Math Hallucinations                  */}
        {/* ============================================================== */}
        <div className="md:col-span-2 p-5 sm:p-6 rounded-2xl bg-white border border-[#e6e8e7] hover:border-[#10a37f]/40 hover:shadow-[0_4px_20px_rgb(0,0,0,0.03)] transition-all duration-200 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#eaf7ef] text-[#18864b] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-[#18864b]" />
              </div>
              <span className="text-[11px] font-medium text-[#18864b] bg-[#eaf7ef] px-2.5 py-0.5 rounded-full border border-[#bfe7cf]">
                100% Real Calculations
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-[#17191c]">
              Real Calculations. No Made-Up Numbers.
            </h3>
            <p className="text-xs sm:text-sm text-[#5f6663] mt-1 leading-relaxed max-w-xl">
              Generic chatbots guess math and hallucinate figures. AskIt runs real database calculations on your actual data, so every number is 100% accurate and verifiable.
            </p>
          </div>

          {/* 4 Clean Metric Pills */}
          <div className="mt-4 p-3 rounded-xl bg-[#f7f8f8] border border-[#e6e8e7] grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="p-2 rounded-lg bg-white border border-[#e6e8e7]">
              <span className="text-[10px] text-[#858c89] block font-medium">Math Accuracy</span>
              <span className="text-xs font-semibold text-[#18864b] flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="w-3 h-3" />
                <span>100% Real</span>
              </span>
            </div>

            <div className="p-2 rounded-lg bg-white border border-[#e6e8e7]">
              <span className="text-[10px] text-[#858c89] block font-medium">Query Speed</span>
              <span className="text-xs font-semibold text-[#17191c] font-mono mt-0.5 block">
                0.03s Instant
              </span>
            </div>

            <div className="p-2 rounded-lg bg-white border border-[#e6e8e7]">
              <span className="text-[10px] text-[#858c89] block font-medium">Data Verified</span>
              <span className="text-xs font-semibold text-[#17191c] mt-0.5 block">
                14,250 records
              </span>
            </div>

            <div className="p-2 rounded-lg bg-white border border-[#e6e8e7]">
              <span className="text-[10px] text-[#858c89] block font-medium">Transparency</span>
              <span className="text-xs font-semibold text-[#10a37f] mt-0.5 block">
                Full Audit Trail
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
