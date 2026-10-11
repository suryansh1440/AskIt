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
    <section id="comparison" className="py-20 px-6 max-w-6xl mx-auto w-full border-t border-[#e6e8e7] dark:border-[#20252b]">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f1f3f2] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-[#5f6663] dark:text-[#9ca5af] text-xs font-medium">
          <Scale className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
          <span>Platform Comparison</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-semibold text-[#17191c] dark:text-[#f2f4f6] tracking-tight">
          Why data-driven teams choose AskIt.
        </h2>
        <p className="text-sm sm:text-base text-[#5f6663] dark:text-[#9ca5af] leading-relaxed">
          Traditional BI is too rigid. Generalist chatbots are too unreliable. AskIt bridges the gap with deterministic analytical execution.
        </p>
      </div>

      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-2xl border border-[#e6e8e7] dark:border-[#20252b] bg-white dark:bg-[#121518] shadow-xs">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f]">
              <th className="py-4 px-5 font-semibold text-[#17191c] dark:text-[#f2f4f6] w-1/4">
                Capability
              </th>
              <th className="py-4 px-5 font-medium text-[#5f6663] dark:text-[#9ca5af] w-1/4">
                Traditional BI (Tableau, PowerBI)
              </th>
              <th className="py-4 px-5 font-medium text-[#5f6663] dark:text-[#9ca5af] w-1/4">
                Generic AI (ChatGPT, Copilot)
              </th>
              <th className="py-4 px-5 font-semibold text-[#10a37f] dark:text-[#34d399] bg-[#e7f7f1]/50 dark:bg-[#0d2820]/50 w-1/4">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
                  <span>AskIt Platform</span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e6e8e7] dark:divide-[#20252b]">
            {comparisonData.map((row) => (
              <tr key={row.feature} className="hover:bg-[#fafafa] dark:hover:bg-[#161a1f] transition-colors">
                <td className="py-4 px-5 font-semibold text-[#17191c] dark:text-[#f2f4f6] align-top">
                  {row.feature}
                </td>

                <td className="py-4 px-5 text-[#5f6663] dark:text-[#9ca5af] align-top">
                  <div className="flex items-start gap-2">
                    {row.legacyStatus === "bad" ? (
                      <XCircle className="w-4 h-4 text-[#c63b43] dark:text-[#f87171] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#b35c00] dark:text-[#f5a742] shrink-0 mt-0.5" />
                    )}
                    <span>{row.legacy}</span>
                  </div>
                </td>

                <td className="py-4 px-5 text-[#5f6663] dark:text-[#9ca5af] align-top">
                  <div className="flex items-start gap-2">
                    {row.genericAiStatus === "bad" ? (
                      <XCircle className="w-4 h-4 text-[#c63b43] dark:text-[#f87171] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-[#b35c00] dark:text-[#f5a742] shrink-0 mt-0.5" />
                    )}
                    <span>{row.genericAi}</span>
                  </div>
                </td>

                <td className="py-4 px-5 text-[#17191c] dark:text-[#f2f4f6] bg-[#e7f7f1]/20 dark:bg-[#0d2820]/20 font-medium align-top">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#10a37f] dark:text-[#34d399] shrink-0 mt-0.5" />
                    <span className="text-[#0e775d] dark:text-[#34d399]">{row.askit}</span>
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
