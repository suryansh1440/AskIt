"use client";

import React, { useRef, useEffect } from "react";
import { Dataset, Message, ConversationSummary } from "@/types/workspace";
import MessageBubble from "./MessageBubble";
import QueryInput from "./QueryInput";
import {
  Sparkles,
  Database,
  ArrowRight,
  Loader2,
} from "lucide-react";
import AskItLogo from "@/components/common/AskItLogo";

interface ConversationPanelProps {
  dataset: Dataset | null;
  messages: Message[];
  isQuerying: boolean;
  onQuery: (question: string) => void;
  onNewChat?: () => void;
  threads?: ConversationSummary[];
  activeConversationId?: string | null;
  onSwitchThread?: (threadId: string) => void;
  onDeleteThread?: (threadId: string) => Promise<void>;
  isLoadingThreads?: boolean;
  goldenPrompts?: string[];
  loadingPrompts?: boolean;
  hasMore?: boolean;
  isLoadingOlder?: boolean;
  onLoadOlder?: () => void;
}

const STARTER_QUESTIONS = [
  {
    title: "Executive Summary",
    desc: "Calculate summary totals, averages, and key metrics",
    prompt: "Give me an executive summary with key totals and metrics across the dataset",
  },
  {
    title: "Top 5 Performers",
    desc: "Find the top 5 highest value categories or items",
    prompt: "What are the top 5 categories by highest value?",
  },
  {
    title: "Distribution & Segmentation",
    desc: "Examine categorical or regional distributions with a chart",
    prompt: "Show the distribution breakdown by category with an appropriate chart",
  },
  {
    title: "Driver & Anomaly Analysis",
    desc: "Diagnose trends, correlations, or anomalies in the data",
    prompt: "Analyze the key drivers and explain any notable patterns or distributions",
  },
];

export default function ConversationPanel({
  dataset,
  messages,
  isQuerying,
  onQuery,
  goldenPrompts,
  loadingPrompts,
  hasMore = false,
  isLoadingOlder = false,
  onLoadOlder,
}: ConversationPanelProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const prevScrollHeightRef = useRef<number>(0);
  const isPrependingRef = useRef<boolean>(false);
  const prevMessagesLengthRef = useRef<number>(messages.length);
  const prevFirstMsgIdRef = useRef<string | undefined>(messages[0]?.id);

  // Trigger loading older messages when scrolled near top
  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el || !hasMore || isLoadingOlder || !onLoadOlder) return;

    if (el.scrollTop <= 40) {
      prevScrollHeightRef.current = el.scrollHeight;
      isPrependingRef.current = true;
      onLoadOlder();
    }
  };

  const handleManualLoadOlder = () => {
    const el = scrollContainerRef.current;
    if (!el || !hasMore || isLoadingOlder || !onLoadOlder) return;
    prevScrollHeightRef.current = el.scrollHeight;
    isPrependingRef.current = true;
    onLoadOlder();
  };

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const firstMsgId = messages[0]?.id;
    const isPrepended =
      isPrependingRef.current ||
      (messages.length > prevMessagesLengthRef.current &&
        firstMsgId !== prevFirstMsgIdRef.current &&
        prevFirstMsgIdRef.current !== undefined);

    if (isPrepended && prevScrollHeightRef.current > 0) {
      // Adjust scrollTop so the user remains at the exact same message
      const heightDiff = el.scrollHeight - prevScrollHeightRef.current;
      el.scrollTop = el.scrollTop + heightDiff;
      isPrependingRef.current = false;
    } else {
      // When a new message is appended or initial view, scroll to bottom
      el.scrollTop = el.scrollHeight;
    }

    prevScrollHeightRef.current = el.scrollHeight;
    prevMessagesLengthRef.current = messages.length;
    prevFirstMsgIdRef.current = firstMsgId;
  }, [messages, isQuerying]);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#f7f8f8] dark:bg-[#0c0e10] overflow-hidden relative transition-colors">
      {/* Main Chat Scroll Container */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar"
      >
        {/* State 1: No dataset selected */}
        {!dataset && (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 max-w-md mx-auto">
            <div className="w-12 h-12 rounded-xl bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] flex items-center justify-center mb-3">
              <Database className="w-6 h-6" />
            </div>
            <h2 className="text-base font-semibold text-[#17191c] dark:text-[#f2f4f6] mb-1">
              Select a source to begin
            </h2>
            <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] leading-relaxed">
              Choose an uploaded spreadsheet or connected database from the left sidebar to start asking questions, or manage sources on your Dashboard.
            </p>
          </div>
        )}

        {/* State 2: Dataset selected, but empty message thread */}
        {dataset && messages.length === 0 && (
          <div className="max-w-4xl mx-auto py-8 space-y-6">
            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] text-xs font-medium mb-1 border border-[#bfe7cf] dark:border-[#134230]">
                <AskItLogo variant="icon" size={14} className="w-3.5 h-3.5 rounded-full" />
                <span>AI Data Copilot</span>
              </div>
              <h2 className="text-xl font-semibold text-[#17191c] dark:text-[#f2f4f6] tracking-tight">
                Ask anything about <span className="text-[#10a37f] dark:text-[#34d399]">{dataset.name}</span>
              </h2>
              <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] max-w-md mx-auto leading-relaxed">
                {dataset.file_type === "postgresql" || dataset.file_type === "mysql"
                  ? `Query in natural language. AskIt generates verified ${dataset.file_type.toUpperCase()} SQL, executes queries against your live database catalog, and renders charts and audit trails.`
                  : "Query in natural language. AskIt generates verified DuckDB SQL, executes calculations, and renders charts and audit trails."}
              </p>
            </div>

            {/* Golden Prompts / Recommended Questions Section */}
            {goldenPrompts && goldenPrompts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                {goldenPrompts.slice(0, 4).map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => onQuery(prompt)}
                    disabled={isQuerying}
                    className="group text-left p-3.5 rounded-xl bg-[#ffffff] dark:bg-[#121518] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] hover:border-[#10a37f] dark:hover:border-[#34d399] transition-all duration-150 shadow-xs cursor-pointer flex flex-col justify-between gap-2.5 min-h-[88px]"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#edf3ff] dark:bg-[#0d2038] text-[#3568c8] dark:text-[#60a5fa] text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#e7f7f1] dark:group-hover:bg-[#0d2820] group-hover:text-[#10a37f] dark:group-hover:text-[#34d399] transition-colors">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] group-hover:text-[#10a37f] dark:group-hover:text-[#34d399] transition leading-snug line-clamp-2">
                        {prompt}
                      </span>
                    </div>
                    <div className="flex items-center justify-end text-[11px] text-[#858c89] dark:text-[#656e77] group-hover:text-[#10a37f] dark:group-hover:text-[#34d399] font-medium transition">
                      <span>Run query</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-0.5 transition" />
                    </div>
                  </button>
                ))}
              </div>
            ) : loadingPrompts ? (
              <div className="p-8 rounded-xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] flex items-center justify-center gap-2 text-xs text-[#5f6663] dark:text-[#9ca5af]">
                <Sparkles className="w-4 h-4 animate-spin text-[#10a37f] dark:text-[#34d399]" />
                <span>Loading recommended golden questions...</span>
              </div>
            ) : (
              /* Fallback Starter Cards */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                {STARTER_QUESTIONS.map((q, idx) => (
                  <button
                    key={idx}
                    onClick={() => onQuery(q.prompt)}
                    disabled={isQuerying}
                    className="group text-left p-4 rounded-xl bg-[#ffffff] dark:bg-[#121518] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] hover:border-[#10a37f] dark:hover:border-[#34d399] transition-all duration-150 shadow-xs cursor-pointer"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] group-hover:text-[#10a37f] dark:group-hover:text-[#34d399] transition">
                        {q.title}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77] group-hover:text-[#10a37f] dark:group-hover:text-[#34d399] group-hover:translate-x-0.5 transition" />
                    </div>
                    <p className="text-[11px] text-[#5f6663] dark:text-[#9ca5af] line-clamp-2 leading-relaxed">
                      {q.desc}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* State 3: Active Conversation Messages */}
        {dataset && messages.length > 0 && (
          <>
            {isLoadingOlder && (
              <div className="flex items-center justify-center py-2 text-xs text-[#858c89] dark:text-[#656e77] gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10a37f] dark:text-[#34d399]" />
                <span>Loading older messages...</span>
              </div>
            )}
            {hasMore && !isLoadingOlder && (
              <div className="flex justify-center py-1">
                <button
                  type="button"
                  onClick={handleManualLoadOlder}
                  className="text-[11px] font-medium text-[#5f6663] dark:text-[#9ca5af] hover:text-[#10a37f] dark:hover:text-[#34d399] bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] hover:border-[#10a37f] dark:hover:border-[#34d399] px-3.5 py-1.5 rounded-full shadow-2xs transition cursor-pointer flex items-center gap-1.5"
                >
                  <span>↑ Scroll up or click to load older messages</span>
                </button>
              </div>
            )}
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                datasetName={dataset.name}
                onAskQuestion={onQuery}
              />
            ))}
          </>
        )}
      </div>

      {/* Query Input Box */}
      <QueryInput
        onSubmit={onQuery}
        disabled={!dataset || isQuerying}
        datasetName={dataset?.name}
      />
    </div>
  );
}
