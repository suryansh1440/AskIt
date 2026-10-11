"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, Check, ChevronDown } from "lucide-react";

export interface ProgressTrackerProps {
  currentStage: string;
  currentMessage?: string;
  isDone?: boolean;
  error?: string | null;
}

const stageOrder = [
  "supervisor",
  "schema",
  "sql_gen",
  "execute",
  "analysis",
  "visualize",
  "evidence",
  "done",
];

const stageLabels: Record<string, string> = {
  supervisor: "Understanding question",
  schema: "Finding columns",
  sql_gen: "Generating SQL",
  execute: "Running query",
  analysis: "Analyzing results",
  visualize: "Building chart",
  evidence: "Verifying answer",
  done: "Done",
};

const steps = stageOrder.slice(0, -1);

function formatElapsed(ms: number) {
  const s = Math.floor(ms / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

/** Orbital loader: gradient arc + counter-rotating dotted ring + pulsing core. */
function OrbitLoader({ size = 32 }: { size?: number }) {
  const gid = "pt" + useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
      className="shrink-0"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="32" y2="32">
          <stop offset="0" stopColor="#10a37f" stopOpacity="0" />
          <stop offset="0.6" stopColor="#10a37f" />
          <stop offset="1" stopColor="#5eead4" />
        </linearGradient>
      </defs>
      <circle
        className="pt-rev"
        cx="16"
        cy="16"
        r="14"
        stroke="#10a37f"
        strokeOpacity="0.35"
        strokeWidth="1.2"
        strokeDasharray="1.5 4.5"
        strokeLinecap="round"
      />
      <circle
        className="pt-spin"
        cx="16"
        cy="16"
        r="10"
        stroke={`url(#${gid})`}
        strokeWidth="2.4"
        strokeDasharray="38 25"
        strokeLinecap="round"
      />
      <circle className="pt-core" cx="16" cy="16" r="3" fill="#10a37f" />
    </svg>
  );
}

export default function ProgressTracker({
  currentStage,
  currentMessage,
  isDone = false,
  error = null,
}: ProgressTrackerProps) {
  const hasError = !!error;
  const finished = isDone || hasError;
  const currentIndex = stageOrder.indexOf(currentStage);

  const startRef = useRef<number>(Date.now());
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (finished) {
      setElapsed(Date.now() - startRef.current);
      return;
    }
    const id = setInterval(() => setElapsed(Date.now() - startRef.current), 500);
    return () => clearInterval(id);
  }, [finished]);

  const [open, setOpen] = useState(false);

  const activeLabel = stageLabels[currentStage] ?? "Working";
  const title = hasError
    ? "Something went wrong"
    : isDone
    ? "Analysis complete"
    : activeLabel;
  const subtitle = hasError
    ? error
    : isDone
    ? `Finished in ${formatElapsed(elapsed)}`
    : currentMessage;

  return (
    <div className="w-full max-w-xl overflow-hidden rounded-xl border border-[#e6e8e7] dark:border-[#20252b] bg-white dark:bg-[#121518] shadow-[0_1px_2px_rgba(16,24,20,0.04)]">
      <style>{`
        @keyframes pt-spin { to { transform: rotate(360deg); } }
        @keyframes pt-rev { to { transform: rotate(-360deg); } }
        @keyframes pt-core { 0%,100% { transform: scale(.7); opacity:.7; } 50% { transform: scale(1.15); opacity:1; } }
        @keyframes pt-slide { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
        .pt-spin, .pt-rev, .pt-core { transform-origin: 16px 16px; }
        .pt-spin { animation: pt-spin 1.1s linear infinite; }
        .pt-rev { animation: pt-rev 6s linear infinite; }
        .pt-core { animation: pt-core 1.4s ease-in-out infinite; }
        .pt-slide { animation: pt-slide 1.3s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .pt-spin, .pt-rev, .pt-core, .pt-slide { animation: none; }
        }
      `}</style>

      {/* Compact row */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        role="status"
        aria-live="polite"
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#10a37f]"
      >
        {hasError ? (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#fdebed] dark:bg-[#381418] text-[#c63b43] dark:text-[#f87171]">
            <AlertCircle className="h-4 w-4" />
          </span>
        ) : isDone ? (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399]">
            <Check className="h-4 w-4" strokeWidth={2.5} />
          </span>
        ) : (
          <OrbitLoader />
        )}

        <div className="min-w-0 flex-1">
          <p
            className={`truncate text-[13px] font-semibold leading-tight ${
              hasError
                ? "text-[#c63b43] dark:text-[#f87171]"
                : "text-[#17191c] dark:text-[#f2f4f6]"
            }`}
          >
            {title}
          </p>
          {subtitle && (
            <p className="mt-0.5 truncate text-xs leading-tight text-[#5f6663] dark:text-[#9ca5af]">
              {subtitle}
            </p>
          )}
        </div>

        {!isDone && (
          <span className="font-mono text-[11px] tabular-nums text-[#858c89] dark:text-[#656e77]">
            {formatElapsed(elapsed)}
          </span>
        )}
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#858c89] dark:text-[#656e77] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Segmented progress */}
      <div className="flex gap-1 px-3 pb-2.5">
        {steps.map((stage, i) => {
          const isPast = (currentIndex > i && currentIndex !== -1) || isDone;
          const isActive = currentIndex === i && !finished;
          const isFailed = currentIndex === i && hasError;
          return (
            <span
              key={stage}
              className={`relative h-[3px] flex-1 overflow-hidden rounded-full transition-colors duration-500 ${
                isPast
                  ? "bg-[#18864b] dark:bg-[#10a37f]"
                  : isFailed
                  ? "bg-[#c63b43] dark:bg-[#ef4444]"
                  : isActive
                  ? "bg-[#bfe7cf] dark:bg-[#0d3b2e]"
                  : "bg-[#eceeed] dark:bg-[#20252b]"
              }`}
            >
              {isActive && (
                <span className="pt-slide absolute inset-0 bg-gradient-to-r from-transparent via-[#10a37f] to-transparent" />
              )}
            </span>
          );
        })}
      </div>

      {/* Expandable step list */}
      <div
        className={`grid transition-[grid-template-rows] duration-200 ease-out ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="overflow-hidden">
          <ul className="flex flex-wrap gap-1.5 border-t border-[#f1f3f2] dark:border-[#20252b] px-3 py-2.5">
            {steps.map((stage, i) => {
              const isPast = (currentIndex > i && currentIndex !== -1) || isDone;
              const isActive = currentIndex === i && !finished;
              const isFailed = currentIndex === i && hasError;
              return (
                <li
                  key={stage}
                  aria-current={isActive ? "step" : undefined}
                  className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                    isPast
                      ? "border-[#bfe7cf] dark:border-[#134230] bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399]"
                      : isActive
                      ? "border-[#bfe7cf] dark:border-[#10a37f]/40 bg-[#e7f7f1] dark:bg-[#0a2f24] text-[#0c8466] dark:text-[#34d399]"
                      : isFailed
                      ? "border-[#fbd5d9] dark:border-[#5a1a20] bg-[#fdebed] dark:bg-[#381418] text-[#c63b43] dark:text-[#f87171]"
                      : "border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] text-[#858c89] dark:text-[#88929b]"
                  }`}
                >
                  {isPast && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                  {isActive && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10a37f] motion-safe:animate-pulse" />
                  )}
                  {stageLabels[stage]}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}