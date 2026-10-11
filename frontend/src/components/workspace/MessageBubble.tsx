"use client";

import React, { useState } from "react";
import { Message } from "@/types/workspace";
import ProgressTracker from "@/components/chat/ProgressTracker";
import ChartRenderer from "@/components/charts/ChartRenderer";
import EvidencePanel from "@/components/evidence/EvidencePanel";
import {
  User,
  Bot,
  AlertCircle,
  Copy,
  Check,
  Code2,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import AskItLogo from "@/components/common/AskItLogo";
import MarkdownText from "./MarkdownText";

interface MessageBubbleProps {
  message: Message;
  datasetName?: string;
  onAskQuestion?: (question: string) => void;
}

export default function MessageBubble({
  message,
  datasetName,
  onAskQuestion,
}: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const [showSql, setShowSql] = useState(false);

  const handleCopyContent = () => {
    const textToCopy = message.analysis_summary || message.content || message.sql || "";
    if (!textToCopy) return;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // User Message
  if (message.role === "user") {
    return (
      <div className="flex justify-end gap-3 max-w-3xl xl:max-w-4xl mx-auto w-full px-2 pt-2">
        <div className="flex items-start gap-2.5 max-w-2xl">
          <div className="bg-[#17191c] dark:bg-[#1a1f26] text-[#ffffff] dark:text-[#f2f4f6] border border-[#2d3230] dark:border-[#2c333b] rounded-2xl rounded-tr-xs px-4.5 py-3 shadow-sm">
            <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">
              {message.content}
            </p>
          </div>
          <div className="w-7 h-7 rounded-full bg-[#202523] dark:bg-[#121518] border border-[#37413d] dark:border-[#20252b] flex items-center justify-center text-[#34d399] shrink-0 mt-0.5 shadow-2xs">
            <User className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>
    );
  }

  // Assistant Message
  return (
    <div className="flex justify-start gap-3 max-w-3xl xl:max-w-4xl mx-auto w-full px-2">
      <div className="w-7 h-7 rounded-full overflow-hidden shrink-0 mt-0.5 border border-[#bfe7cf] dark:border-[#134230] shadow-2xs">
        <AskItLogo variant="icon" size={28} className="w-full h-full object-cover" />
      </div>

      <div className="flex-1 min-w-0 w-full space-y-3">
        {/* Loading State with ProgressTracker */}
        {message.status === "loading" && (
          <ProgressTracker
            currentStage={message.current_stage || "supervisor"}
            currentMessage={message.current_message || "Understanding question & generating SQL..."}
            isDone={false}
          />
        )}

        {/* Done / Answer State */}
        {message.status === "done" && (
          <div className="bg-[#ffffff] dark:bg-[#121518] border border-[#e4e7e5] dark:border-[#20252b] rounded-2xl p-6 space-y-4.5 shadow-xs text-[#17191c] dark:text-[#f2f4f6] transition-colors">
            {/* Top Toolbar */}
            <div className="flex items-center justify-between pb-3 border-b border-[#f1f3f2] dark:border-[#20252b] text-xs text-[#5f6663] dark:text-[#9ca5af]">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#10a37f] dark:text-[#34d399] flex items-center gap-1.5 text-xs">
                  <span>{message.sql ? "AskIt Analysis" : "AskIt Copilot"}</span>
                </span>
                {datasetName && (
                  <span className="text-[11px] text-[#5f6663] dark:text-[#9ca5af] bg-[#f4f5f5] dark:bg-[#161a1f] px-2 py-0.5 rounded-md font-medium border border-[#e6e8e7] dark:border-[#20252b]">
                    {datasetName}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {message.sql && (
                  <button
                    onClick={() => setShowSql(!showSql)}
                    className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#f7f8f8] dark:bg-[#161a1f] hover:bg-[#f1f3f2] dark:hover:bg-[#1d2228] border border-[#e6e8e7] dark:border-[#20252b] text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition cursor-pointer"
                    title="Toggle raw SQL view"
                  >
                    <Code2 className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
                    <span>SQL</span>
                    {showSql ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                  </button>
                )}

                <button
                  onClick={handleCopyContent}
                  className="flex items-center gap-1 px-2 py-1 rounded-md bg-[#f7f8f8] dark:bg-[#161a1f] hover:bg-[#f1f3f2] dark:hover:bg-[#1d2228] border border-[#e6e8e7] dark:border-[#20252b] text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition cursor-pointer"
                  title="Copy analysis"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            {/* Follow-up Context Resolution Badge (Step 4) */}
            {message.is_followup && message.resolved_question && (
              <div className="flex items-center gap-2 text-xs text-[#2c4035] dark:text-[#6ee7b7] bg-[#f0f7f3] dark:bg-[#0d2820] border border-[#cde5d7] dark:border-[#134230] px-3 py-2 rounded-xl">
                <Sparkles className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399] shrink-0" />
                <span>
                  Interpreted as: <strong className="font-semibold text-[#17191c] dark:text-[#f2f4f6]">&ldquo;{message.resolved_question}&rdquo;</strong>
                </span>
              </div>
            )}

            {/* Collapsible SQL Query View */}
            {showSql && message.sql && (
              <div className="bg-[#f7f8f8] dark:bg-[#0c0e10] border border-[#e6e8e7] dark:border-[#20252b] p-3.5 rounded-lg font-mono text-xs text-[#17191c] dark:text-[#f2f4f6] overflow-x-auto">
                <div className="text-[10px] text-[#858c89] dark:text-[#656e77] uppercase tracking-wider mb-1 font-sans font-medium">
                  {message.evidence?.source_type?.toLowerCase().includes("postgres")
                    ? "PostgreSQL Query"
                    : message.evidence?.source_type?.toLowerCase().includes("mysql")
                    ? "MySQL Query"
                    : "SQL Query"}
                </div>
                <pre className="whitespace-pre-wrap">{message.sql}</pre>
              </div>
            )}

            {/* Analysis Summary with Markdown formatting & suggested prompts */}
            {message.analysis_summary && (
              <div className="text-sm leading-relaxed text-[#17191c] dark:text-[#f2f4f6]">
                <MarkdownText content={message.analysis_summary} onSelectPrompt={onAskQuestion} />
              </div>
            )}

            {/* Fallback content if no summary */}
            {!message.analysis_summary && message.content && (
              <div className="text-sm leading-relaxed text-[#17191c] dark:text-[#f2f4f6]">
                <MarkdownText content={message.content} onSelectPrompt={onAskQuestion} />
              </div>
            )}

            {/* Interactive Chart & Data Table */}
            {message.rows && message.rows.length > 0 && (
              <div className="pt-1">
                <ChartRenderer
                  spec={message.chart_spec || null}
                  rows={message.rows}
                  columns={message.columns}
                />
              </div>
            )}

            {/* Audit & Confidence Evidence Panel (only for dataset/SQL queries) */}
            {message.sql && message.evidence && (
              <div className="pt-1">
                <EvidencePanel evidence={message.evidence} />
              </div>
            )}
          </div>
        )}

        {/* Error State */}
        {message.status === "error" && (
          <div className="bg-[#fdebed] dark:bg-[#2e0e11] border border-[#fbd5d9] dark:border-[#4d161a] rounded-xl p-4 text-sm text-[#c63b43] dark:text-[#f87171] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#c63b43] dark:text-[#f87171] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-[#c63b43] dark:text-[#f87171]">Unable to complete query</p>
              <p className="text-xs text-[#c63b43]/90 dark:text-[#f87171]/90 leading-relaxed">
                {message.content || "An unexpected error occurred during execution. Please check your question and try again."}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
