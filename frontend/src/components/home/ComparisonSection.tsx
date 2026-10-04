"use client";

import React from "react";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Scale,
  Sparkles,
} from "lucide-react";

export default function ComparisonSection() {
  const comparisonData = [
    {
      feature: "Setup & Data Ingestion",
      legacy: "Weeks of ETL engineering, pipeline setup, and cube modeling.",
      legacyStatus: "bad",
      genericAi: "File upload supported, but strict file size caps and context limits.",
      genericAiStatus: "warn",
      askit: "Instant drag-and-drop CSV/XLSX to DuckDB or live DB credentials in seconds.",
      askitStatus: "good",
    },
    {
      feature: "Query & Analysis Flexibility",
      legacy: "Restricted to pre-built widgets; complex questions require DAX/SQL requests.",
      legacyStatus: "bad",
      genericAi: "Freeform questions, but high risk of hallucinated metrics and logic gaps.",
      genericAiStatus: "bad",
      askit: "Natural language compiled into deterministic, dialect-tuned SQL queries.",
      askitStatus: "good",
    },
    {
      feature: "Calculation Accuracy",
      legacy: "Deterministic, but rigid and brittle to changing schema definitions.",
      legacyStatus: "warn",
      genericAi: "Untrustworthy: frequently invents numbers or extrapolates without executing code.",
      genericAiStatus: "bad",
      askit: "100% Deterministic: executes verifiable SQL on columnar engines without guessing.",
      askitStatus: "good",
    },
    {
      feature: "Data Visualizations",
      legacy: "Standard dashboard widgets; manual report maintenance required.",
      legacyStatus: "warn",
      genericAi: "Static generated PNG images or plain unformatted Markdown text.",
      genericAiStatus: "bad",
      askit: "Dynamic Apache ECharts with interactive zooming, tooltips, and Chart ↔ Table view.",
      askitStatus: "good",
    },
    {
      feature: "Security & Audit Provenance",
      legacy: "Heavy role administration; difficult to track specific query lineage.",
      legacyStatus: "warn",
      genericAi: "Black-box outputs with zero verification or query execution logs.",
      genericAiStatus: "bad",
      askit: "Immutable audit provenance, AST guardrails, and full execution evidence drawer.",
      askitStatus: "good",
    },
  ];

  return (
    <section id="comparison" className="py-20 px-6 max-w-6xl mx-auto w-full border-t border-[#e6e8e7]">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f1f3f2] border border-[#e6e8e7] text-[#5f6663] text-xs font-medium">
          <Scale className="w-3.5 h-3.5 text-[#10a37f]" />
          <span>Platform Comparison</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-semibold text-[#17191c] tracking-tight">
          Why data-driven teams choose AskIt.
        </h2>
        <p className="text-sm sm:text-base text-[#5f6663] leading-relaxed">
          Traditional BI is too rigid. Generalist chatbots are too unreliable. AskIt bridges the gap with deterministic analytical execution.
        </p>
      </div>

      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#e6e8e7] bg-white shadow-xs">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#e6e8e7] bg-[#f7f8f8]">
              <th className="py-4 px-5 font-semibold text-[#17191c] w-1/4">
                Capability
              </th>
              <th className="py-4 px-5 font-medium text-[#5f6663] w-1/4">
                Traditional BI (Tableau, PowerBI)
              </th>
              <th className="py-4 px-5 font-medium text-[#5f6663] w-1/4">
                Generic AI (ChatGPT, Copilot)
              </th>
              <th className="py-4 px-5 font-semibold text-[#10a37f] bg-[#e7f7f1]/50 w-1/4">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#10a37f]" />
                  <span>AskIt Platform</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e6e8e7]">
            {comparisonData.map((row) => (
              <tr key={row.feature} className="hover:bg-[#fafafa] transition-colors">
                <td className="py-4 px-5 font-semibold text-[#17191c] align-top">
                  {row.feature}
                </td>

                <td className="py-4 px-5 text-[#5f6663] align-top">
                  <div className="flex items-start gap-2">
                    {row.legacyStatus === "bad" ? (
                      <XCircle className="w-4 h-4 text-[#c63b43] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#b35c00] shrink-0 mt-0.5" />
                    )}
                    <span>{row.legacy}</span>
                  </div>
                </td>

                <td className="py-4 px-5 text-[#5f6663] align-top">
                  <div className="flex items-start gap-2">
                    {row.genericAiStatus === "bad" ? (
                      <XCircle className="w-4 h-4 text-[#c63b43] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#b35c00] shrink-0 mt-0.5" />
                    )}
                    <span>{row.genericAi}</span>
                  </div>
                </td>

                <td className="py-4 px-5 text-[#17191c] bg-[#e7f7f1]/20 font-medium align-top">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#10a37f] shrink-0 mt-0.5" />
                    <span className="text-[#0e775d]">{row.askit}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
