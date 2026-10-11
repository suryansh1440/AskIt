"use client";

import React, { useState } from "react";
import {
  UploadCloud,
  MessageSquare,
  BarChart3,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Code2,
} from "lucide-react";

export default function WorkflowStepper() {
  const [activeStep, setActiveStep] = useState<number>(0);

  const steps = [
    {
      step: "01",
      title: "Connect & Ingest",
      subtitle: "Instant schema indexing",
      desc: "Upload spreadsheets (.xlsx, .csv) or connect PostgreSQL / MySQL with read-only credentials. AskIt indexes tables and schemas automatically in under 5 seconds.",
      icon: UploadCloud,
      color: "text-[#3568c8]",
      bg: "bg-[#edf3ff]",
      border: "border-[#c6daf8]",
      badge: "Zero ETL Required",
    },
    {
      step: "02",
      title: "Inquire in Natural Language",
      subtitle: "Conversational analytical rigor",
      desc: "Ask high-level questions, trend aggregations, or multi-table joins. The LangGraph agent supervises intent, retrieves relevant schema vectors, and generates dialect-safe SQL.",
      icon: MessageSquare,
      color: "text-[#10a37f]",
      bg: "bg-[#e7f7f1]",
      border: "border-[#bfe7cf]",
      badge: "Dialect SQL Synthesis",
    },
    {
      step: "03",
      title: "Inspect, Visualize & Act",
      subtitle: "Deterministic results with full proof",
      desc: "Interact with responsive Apache ECharts, switch to tabular views, inspect exact SQL queries, and verify statistical confidence scores with complete audit provenance.",
      icon: BarChart3,
      color: "text-[#18864b]",
      bg: "bg-[#eaf7ef]",
      border: "border-[#bfe7cf]",
      badge: "100% Verifiable Evidence",
    },
  ];

  return (
    <section id="how-it-works" className="py-20 px-6 max-w-6xl mx-auto w-full border-t border-[#e6e8e7] dark:border-[#20252b]">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f1f3f2] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-[#5f6663] dark:text-[#9ca5af] text-xs font-medium">
          <Sparkles className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
          <span>Workflow Pipeline</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-semibold text-[#17191c] dark:text-[#f2f4f6] tracking-tight">
          From raw data to verified decisions in three steps.
        </h2>
        <p className="text-sm sm:text-base text-[#5f6663] dark:text-[#9ca5af] leading-relaxed">
          Skip weeks of dashboard wireframing and ETL maintenance. Ingest, question, and verify in seconds.
        </p>
      </div>

      {/* 3-Step Stepper Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          const isActive = activeStep === idx;
          return (
            <button
              key={s.step}
              type="button"
              onClick={() => setActiveStep(idx)}
              className={`text-left p-6 rounded-2xl border transition-all duration-300 cursor-pointer flex flex-col justify-between ${
                isActive
                  ? "bg-white dark:bg-[#121518] border-[#10a37f] dark:border-[#10a37f] shadow-[0_8px_30px_rgb(0,0,0,0.06)] ring-1 ring-[#10a37f]/20"
                  : "bg-white dark:bg-[#121518] border-[#e6e8e7] dark:border-[#20252b] hover:border-[#bfe7cf] dark:hover:border-[#2c333b] hover:bg-[#fafafa] dark:hover:bg-[#161a1f]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-9 h-9 rounded-xl ${s.bg} ${s.color} flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-mono font-semibold text-[#858c89] dark:text-[#9ca5af]">
                    STEP {s.step}
                  </span>
                </div>

                <h3 className="text-base font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                  {s.title}
                </h3>
                <p className="text-xs font-medium text-[#10a37f] dark:text-[#34d399] mt-0.5">
                  {s.subtitle}
                </p>
                <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] mt-2.5 leading-relaxed">
                  {s.desc}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-[#f1f3f2] dark:border-[#20252b] flex items-center justify-between">
                <span className="text-[11px] font-mono text-[#858c89] dark:text-[#9ca5af]">{s.badge}</span>
                <span
                  className={`text-xs font-medium flex items-center gap-1 ${
                    isActive ? "text-[#10a37f] dark:text-[#34d399]" : "text-[#858c89] dark:text-[#9ca5af]"
                  }`}
                >
                  <span>{isActive ? "Viewing Stage" : "Inspect"}</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Stage Preview Box */}
      <div className="p-6 sm:p-8 rounded-2xl bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b]">
        {activeStep === 0 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-[#e6e8e7] dark:border-[#20252b]">
              <div>
                <h4 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">Stage 01: Universal Data Connection</h4>
                <p className="text-xs text-[#5f6663] dark:text-[#9ca5af]">Automatic schema introspector provisions isolated read-only memory spaces</p>
              </div>
              <span className="text-[11px] font-mono text-[#18864b] dark:text-[#34d399] bg-[#eaf7ef] dark:bg-[#0d2820] px-2.5 py-1 rounded-full border border-[#bfe7cf] dark:border-[#134230] flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Ready for Ingestion</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] space-y-2">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-[#18864b] dark:text-[#34d399]" />
                  <span className="font-semibold text-[#17191c] dark:text-[#f2f4f6]">File Upload (CSV, XLSX, XLS)</span>
                </div>
                <p className="text-[#5f6663] dark:text-[#9ca5af] text-[11px]">
                  Files are converted into Apache Parquet columnar storage and indexed directly into in-memory DuckDB for sub-second analytical execution.
                </p>
                <div className="flex items-center gap-2 pt-2">
                  <span className="px-2 py-0.5 rounded bg-[#f1f3f2] dark:bg-[#1a1f26] text-[10px] font-mono text-[#5f6663] dark:text-[#9ca5af]">100K+ rows</span>
                  <span className="px-2 py-0.5 rounded bg-[#eaf7ef] dark:bg-[#0d2820] text-[10px] font-mono text-[#18864b] dark:text-[#34d399] font-semibold border border-[#bfe7cf] dark:border-[#134230]">Parquet Columnar</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] space-y-2">
                <div className="flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#3568c8] dark:text-[#60a5fa]" />
                  <span className="font-semibold text-[#17191c] dark:text-[#f2f4f6]">Direct Database Connectors</span>
                </div>
                <p className="text-[#5f6663] dark:text-[#9ca5af] text-[11px]">
                  Connect external PostgreSQL or MySQL instances. AskIt retrieves table schemas and relationships without reading raw data into storage.
                </p>
                <div className="flex items-center gap-2 pt-2">
                  <span className="px-2 py-0.5 rounded bg-[#edf3ff] dark:bg-[#132238] text-[10px] font-mono text-[#3568c8] dark:text-[#60a5fa] font-semibold border border-[#c6daf8] dark:border-[#1e3a5f]">PostgreSQL</span>
                  <span className="px-2 py-0.5 rounded bg-[#fff4df] dark:bg-[#2b1f0c] text-[10px] font-mono text-[#b35c00] dark:text-[#f5a742] font-semibold border border-[#fde1b0] dark:border-[#523d14]">MySQL</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeStep === 1 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-[#e6e8e7] dark:border-[#20252b]">
              <div>
                <h4 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">Stage 02: Multi-Agent Analytical Triage</h4>
                <p className="text-xs text-[#5f6663] dark:text-[#9ca5af]">Supervisor routes queries through intent classification and deterministic SQL generation</p>
              </div>
              <span className="text-[11px] font-mono text-[#3568c8] dark:text-[#60a5fa] bg-[#edf3ff] dark:bg-[#132238] px-2.5 py-1 rounded-full border border-[#c6daf8] dark:border-[#1e3a5f] flex items-center gap-1.5 font-medium">
                <Code2 className="w-3.5 h-3.5" />
                <span>AST Verified Generation</span>
              </span>
            </div>

            <div className="p-4 rounded-xl bg-[#17191c] dark:bg-[#0c0e10] border border-transparent dark:border-[#20252b] text-[#f7f8f8] font-mono text-xs space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-[#858c89] dark:text-[#9ca5af] border-b border-[#2b3036] pb-2">
                <span className="text-[#38bdf8]">USER INPUT: &ldquo;Compare average monthly sales across north and south regions for 2024&rdquo;</span>
                <span className="text-[#34d399]">TRIAGED</span>
              </div>
              <div className="text-[11px] leading-relaxed text-[#a3e635]">
                -- Synthesized dialect SQL with automatic time-grouping and regional aggregations:
              </div>
              <pre className="text-[11px] text-[#e2e8f0] overflow-x-auto whitespace-pre font-mono">
{`SELECT 
    region, 
    DATE_TRUNC('month', order_date) AS month, 
    ROUND(AVG(total_amount)::numeric, 2) AS avg_sales
FROM sales_orders
WHERE EXTRACT(YEAR FROM order_date) = 2024
  AND region IN ('North', 'South')
GROUP BY region, DATE_TRUNC('month', order_date)
ORDER BY month ASC, region;`}
              </pre>
            </div>
          </div>
        )}

        {activeStep === 2 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-[#e6e8e7] dark:border-[#20252b]">
              <div>
                <h4 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">Stage 03: Interactive Visualization & Statistical Evidence</h4>
                <p className="text-xs text-[#5f6663] dark:text-[#9ca5af]">Deterministic figures rendered into responsive Apache ECharts with audit logs</p>
              </div>
              <span className="text-[11px] font-mono text-[#18864b] dark:text-[#34d399] bg-[#eaf7ef] dark:bg-[#0d2820] px-2.5 py-1 rounded-full border border-[#bfe7cf] dark:border-[#134230] flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Zero Hallucination Guarantee</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b]">
                <span className="text-[10px] text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider block font-medium">Interactive Charting</span>
                <p className="text-xs text-[#17191c] dark:text-[#f2f4f6] font-medium mt-1">Apache ECharts 5.5 Engine</p>
                <p className="text-[11px] text-[#5f6663] dark:text-[#9ca5af] mt-1">Multi-series Bar, Area Trend, Composition Donut, and Scatter Distribution.</p>
              </div>

              <div className="p-3.5 rounded-xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b]">
                <span className="text-[10px] text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider block font-medium">Data Transparency</span>
                <p className="text-xs text-[#17191c] dark:text-[#f2f4f6] font-medium mt-1">Dual Chart ↔ Table View</p>
                <p className="text-[11px] text-[#5f6663] dark:text-[#9ca5af] mt-1">Toggle instantly to raw query rows with column sort, filter, and CSV/JSON export.</p>
              </div>

              <div className="p-3.5 rounded-xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b]">
                <span className="text-[10px] text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider block font-medium">Audit Proof</span>
                <p className="text-xs text-[#17191c] dark:text-[#f2f4f6] font-medium mt-1">Expandable Evidence Drawer</p>
                <p className="text-[11px] text-[#5f6663] dark:text-[#9ca5af] mt-1">View the exact mathematical formula, scanned rows count, and query execution time.</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
