"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import {
  ArrowRight,
  Database,
  FileSpreadsheet,
  LineChart,
  ShieldCheck,
  CheckCircle2,
  Code2,
  Sparkles,
} from "lucide-react";
import AskItLogo from "@/components/common/AskItLogo";

export default function Home() {
  const { user, isLoading } = useAuth();

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#17191c] flex flex-col">
      {/* Top Header */}
      <header className="border-b border-[#e6e8e7] bg-[#ffffff]/90 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AskItLogo height={28} className="h-7 w-auto" />
            <span className="text-xs text-[#858c89] hidden sm:inline-block border-l border-[#e6e8e7] pl-3 ml-0.5">
              Analytics Platform
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            {!isLoading && user ? (
              <Link
                href="/dashboard"
                className="py-1.5 px-3 rounded-md bg-[#10a37f] hover:bg-[#0b8f70] text-white font-medium transition-colors shadow-xs"
              >
                Open Workspace
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="py-1.5 px-3 rounded-md text-[#5f6663] hover:text-[#17191c] font-medium transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  className="py-1.5 px-3 rounded-md bg-[#10a37f] hover:bg-[#0b8f70] text-white font-medium transition-colors shadow-xs"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f1f3f2] border border-[#e6e8e7] text-[#5f6663] text-xs font-medium mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10a37f]" />
          <span>AI-Native Data Analytics Platform</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#17191c] leading-[1.15] max-w-3xl">
          Turn complex data into verified answers and interactive visualizations.
        </h1>

        <p className="mt-5 text-base sm:text-lg text-[#5f6663] max-w-2xl leading-relaxed">
          Upload spreadsheets or connect databases. Ask questions in natural language, watch verified SQL generate in real time, and inspect complete data evidence.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          {!isLoading && user ? (
            <Link
              href="/dashboard"
              className="w-full sm:w-auto py-2.5 px-6 rounded-lg bg-[#10a37f] hover:bg-[#0b8f70] text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 shadow-xs"
            >
              <span>Open Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/register"
                className="w-full sm:w-auto py-2.5 px-5 rounded-lg bg-[#10a37f] hover:bg-[#0b8f70] text-white font-medium text-sm transition-colors flex items-center justify-center gap-2 shadow-xs"
              >
                <span>Start Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/login"
                className="w-full sm:w-auto py-2.5 px-5 rounded-lg bg-[#ffffff] hover:bg-[#f7f8f8] border border-[#d4d8d6] text-[#17191c] font-medium text-sm transition-colors flex items-center justify-center"
              >
                Sign in
              </Link>
            </>
          )}
        </div>

        {/* Feature Highlights Grid */}
        <div id="features" className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6 w-full text-left">
          <div className="p-5 rounded-xl bg-[#ffffff] border border-[#e6e8e7]">
            <div className="w-8 h-8 rounded-lg bg-[#f1f3f2] flex items-center justify-center text-[#17191c] mb-3">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-[#17191c]">Spreadsheets & CSVs</h3>
            <p className="text-xs text-[#5f6663] mt-1.5 leading-relaxed">
              Automated ingestion converts Excel (.xlsx, .xls) and CSV files into optimized columnar tables for fast analytical execution.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#ffffff] border border-[#e6e8e7]">
            <div className="w-8 h-8 rounded-lg bg-[#f1f3f2] flex items-center justify-center text-[#17191c] mb-3">
              <Database className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-[#17191c]">Database Connectors</h3>
            <p className="text-xs text-[#5f6663] mt-1.5 leading-relaxed">
              Connect external PostgreSQL and MySQL databases with read-only permission isolation and schema indexing.
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#ffffff] border border-[#e6e8e7]">
            <div className="w-8 h-8 rounded-lg bg-[#f1f3f2] flex items-center justify-center text-[#17191c] mb-3">
              <LineChart className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-semibold text-[#17191c]">Charts & Statistical Evidence</h3>
            <p className="text-xs text-[#5f6663] mt-1.5 leading-relaxed">
              Every insight is accompanied by verified SQL queries, calculation formulas, confidence ratings, and interactive charts.
            </p>
          </div>
        </div>

        {/* Architectural Pillars Section */}
        <div id="security" className="mt-12 p-6 rounded-xl bg-[#f7f8f8] border border-[#e6e8e7] w-full text-left">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-4 h-4 text-[#10a37f]" />
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#17191c]">
              Enterprise Data Reliability & Security
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#10a37f] shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-[#17191c]">Deterministic SQL Execution</p>
                <p className="text-[#5f6663] mt-0.5">
                  Queries are generated, linted against schema catalogs, and executed in isolated sandboxes.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Code2 className="w-4 h-4 text-[#10a37f] shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-[#17191c]">Full Calculation Transparency</p>
                <p className="text-[#5f6663] mt-0.5">
                  Inspect every aggregation formula, row count, and dataset version behind every answer.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#e6e8e7] py-6 text-xs text-[#858c89]">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 AskIt. Professional AI Data Analytics Platform.</p>
          <div className="flex items-center gap-4 text-[#5f6663]">
            <span>Privacy</span>
            <span>•</span>
            <span>Terms of Service</span>
            <span>•</span>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#18864b]" />
              <span className="text-[#18864b] font-medium">All Systems Operational</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
