"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ChevronDown,
  ChevronUp,
  Database,
  Code2,
  Calculator,
  Calendar,
  Layers,
  Copy,
  Check,
} from "lucide-react";

export interface MetricDef {
  label: string;
  formula: string;
  column: string;
}

export interface Evidence {
  source_name: string;
  source_type: string;
  dataset_id: string;
  table_name: string;
  sql_query: string;
  metric_definitions: MetricDef[];
  rows_scanned: number;
  rows_returned: number;
  data_uploaded_at: string | null;
  confidence: "verified" | "warning" | "unverified";
  warnings: string[];
}

interface EvidencePanelProps {
  evidence: Evidence | null;
  className?: string;
}

const CONFIDENCE_CONFIG = {
  verified: {
    label: "Verified Calculation",
    badgeBg: "bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399] border-[#bfe7cf] dark:border-[#134230]",
    icon: CheckCircle2,
  },
  warning: {
    label: "Calculated with Warnings",
    badgeBg: "bg-[#fff4df] dark:bg-[#2e2307] text-[#a96800] dark:text-[#fbbf24] border-[#fde1b0] dark:border-[#4d3a0c]",
    icon: AlertTriangle,
  },
  unverified: {
    label: "Unverified Query",
    badgeBg: "bg-[#fdebed] dark:bg-[#2e0e11] text-[#c63b43] dark:text-[#f87171] border-[#fbd5d9] dark:border-[#4d161a]",
    icon: XCircle,
  },
};

export default function EvidencePanel({
  evidence,
  className = "",
}: EvidencePanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedSQL, setCopiedSQL] = useState(false);

  if (!evidence || !evidence.sql_query) return null;

  const cfg = CONFIDENCE_CONFIG[evidence.confidence] || CONFIDENCE_CONFIG.verified;
  const StatusIcon = cfg.icon;

  const handleCopySQL = () => {
    if (!evidence.sql_query) return;
    navigator.clipboard.writeText(evidence.sql_query);
    setCopiedSQL(true);
    setTimeout(() => setCopiedSQL(false), 2000);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "N/A";
    try {
      return new Date(dateStr).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div
      className={`rounded-xl border border-[#e6e8e7] dark:border-[#20252b] bg-white dark:bg-[#121518] overflow-hidden transition-all shadow-2xs ${className}`}
    >
      {/* Header Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-2.5 flex items-center justify-between text-left text-xs hover:bg-[#fcfdfd] dark:hover:bg-[#161a1f] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2 overflow-hidden">
          <Database className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77] shrink-0" />
          <span className="font-medium text-[#17191c] dark:text-[#f2f4f6] truncate">
            Source: <span className="font-mono text-[#5f6663] dark:text-[#9ca5af]">{evidence.source_name}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border flex items-center gap-1 ${cfg.badgeBg}`}
          >
            <StatusIcon className="w-3 h-3" />
            <span>{cfg.label}</span>
          </span>
          <span className="text-[#858c89] dark:text-[#656e77]">
            {isOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </span>
        </div>
      </button>

      {/* Collapsible Content */}
      {isOpen && (
        <div className="px-4 py-3.5 border-t border-[#f1f3f2] dark:border-[#20252b] bg-[#fcfdfd] dark:bg-[#121518] space-y-3.5 text-xs">
          {/* Quality Warnings */}
          {evidence.warnings && evidence.warnings.length > 0 && (
            <div className="p-3 rounded-lg bg-[#fff4df] dark:bg-[#2e2307] border border-[#fde1b0] dark:border-[#4d3a0c] space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#a96800] dark:text-[#fbbf24] text-[11px]">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Audit Observations</span>
              </div>
              <ul className="text-[#824f00] dark:text-[#fcd34d] text-[11px] space-y-0.5 pl-5 list-disc">
                {evidence.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Metric Formulas */}
          {evidence.metric_definitions && evidence.metric_definitions.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-[#17191c] dark:text-[#f2f4f6] mb-1.5">
                <Calculator className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
                <span>Metric Definitions</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {evidence.metric_definitions.map((m, i) => (
                  <div
                    key={i}
                    className="bg-white dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] px-2.5 py-1 rounded-md text-[11px] flex items-center gap-1.5"
                  >
                    <span className="font-semibold text-[#17191c] dark:text-[#f2f4f6]">{m.label}</span>
                    <span className="text-[#858c89] dark:text-[#656e77]">=</span>
                    <code className="font-mono text-[#3568c8] dark:text-[#60a5fa] font-semibold">
                      {m.formula}
                    </code>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <div className="p-2 rounded-lg bg-white dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b]">
              <span className="text-[10px] text-[#858c89] dark:text-[#656e77] block">Source Format</span>
              <span className="font-medium text-[#17191c] dark:text-[#f2f4f6] uppercase text-[11px]">
                {evidence.source_type.replace("_file", "")}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b]">
              <span className="text-[10px] text-[#858c89] dark:text-[#656e77] block">Rows Returned</span>
              <span className="font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                {evidence.rows_returned.toLocaleString()}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b]">
              <span className="text-[10px] text-[#858c89] dark:text-[#656e77] block">Rows Scanned</span>
              <span className="font-medium text-[#17191c] dark:text-[#f2f4f6]">
                {evidence.rows_scanned.toLocaleString()}
              </span>
            </div>
            <div className="p-2 rounded-lg bg-white dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b]">
              <span className="text-[10px] text-[#858c89] dark:text-[#656e77] block">Data Uploaded</span>
              <span className="font-medium text-[#17191c] dark:text-[#f2f4f6] text-[11px]">
                {formatDate(evidence.data_uploaded_at)}
              </span>
            </div>
          </div>

          {/* Executed SQL Query */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                <Code2 className="w-3.5 h-3.5 text-[#3568c8] dark:text-[#60a5fa]" />
                <span>Executed SQL Statement</span>
              </div>
              <button
                type="button"
                onClick={handleCopySQL}
                className="flex items-center gap-1 text-[11px] text-[#858c89] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition-colors cursor-pointer"
              >
                {copiedSQL ? (
                  <>
                    <Check className="w-3 h-3 text-[#18864b] dark:text-[#34d399]" />
                    <span className="text-[#18864b] dark:text-[#34d399]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy SQL</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-3 rounded-lg bg-[#0c0e10] text-[#34d399] border border-[#20252b] font-mono text-[11px] overflow-x-auto leading-relaxed">
              {evidence.sql_query || "/* No SQL statement */"}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
