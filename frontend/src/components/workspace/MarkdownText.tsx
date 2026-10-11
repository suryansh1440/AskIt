"use client";

import React from "react";
import { Sparkles, ArrowRight } from "lucide-react";

interface MarkdownTextProps {
  content: string;
  onSelectPrompt?: (prompt: string) => void;
}

export default function MarkdownText({
  content,
  onSelectPrompt,
}: MarkdownTextProps) {
  if (!content) return null;

  // Split into lines
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];

  let inSuggestedSection = false;
  let currentList: { text: string; isQuestion: boolean }[] = [];

  const flushList = (keyPrefix: string) => {
    if (currentList.length === 0) return;

    elements.push(
      <ul key={`${keyPrefix}-list`} className="space-y-1.5 my-2 pl-1">
        {currentList.map((item, idx) => {
          if (item.isQuestion && onSelectPrompt) {
            return (
              <li key={idx} className="list-none pt-0.5">
                <button
                  type="button"
                  onClick={() => onSelectPrompt(item.text)}
                  className="group inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#f0f9f5] dark:bg-[#0d2820] hover:bg-[#e7f7f1] dark:hover:bg-[#134230] border border-[#bfe7cf] dark:border-[#1e5842] text-xs font-medium text-[#10a37f] dark:text-[#34d399] transition shadow-2xs cursor-pointer text-left"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399] shrink-0" />
                  <span className="group-hover:underline">{item.text}</span>
                  <ArrowRight className="w-3 h-3 text-[#10a37f] dark:text-[#34d399] opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              </li>
            );
          }

          return (
            <li key={idx} className="flex items-start gap-2 text-xs text-[#2e3338] dark:text-[#c4cbd4] leading-relaxed">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10a37f] shrink-0 mt-1.5" />
              <div>{renderFormattedInline(item.text)}</div>
            </li>
          );
        })}
      </ul>
    );
    currentList = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();

    if (!line) {
      flushList(`flush-${index}`);
      return;
    }

    // Check if entering suggested questions section
    if (
      line.toLowerCase().includes("suggested question") ||
      line.toLowerCase().includes("sample question") ||
      line.toLowerCase().includes("questions to explore")
    ) {
      flushList(`section-before-${index}`);
      inSuggestedSection = true;
      elements.push(
        <div key={index} className="pt-2 pb-1 text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
          <span>{cleanHeading(line)}</span>
        </div>
      );
      return;
    }

    // Headings (###, ##, #)
    if (line.startsWith("#")) {
      flushList(`heading-${index}`);
      inSuggestedSection = false;
      const headingText = line.replace(/^#+\s*/, "");
      elements.push(
        <h4 key={index} className="text-xs font-bold text-[#17191c] dark:text-[#f2f4f6] uppercase tracking-wide mt-3 mb-1.5">
          {headingText}
        </h4>
      );
      return;
    }

    // Bullet points (- or * or numbered 1., 2.)
    const bulletMatch = line.match(/^([*\-•]|\d+\.)\s+(.+)$/);
    if (bulletMatch) {
      const itemText = bulletMatch[2];
      const isQuestion =
        inSuggestedSection ||
        itemText.trim().endsWith("?") ||
        itemText.toLowerCase().startsWith("what ") ||
        itemText.toLowerCase().startsWith("how ") ||
        itemText.toLowerCase().startsWith("which ");

      currentList.push({ text: itemText, isQuestion });
      return;
    }

    // Regular paragraph line
    flushList(`p-before-${index}`);
    elements.push(
      <p key={index} className="text-xs text-[#2e3338] dark:text-[#c4cbd4] leading-relaxed mb-2">
        {renderFormattedInline(line)}
      </p>
    );
  });

  flushList("final-flush");

  return <div className="space-y-1 text-xs">{elements}</div>;
}

function cleanHeading(text: string): string {
  return text.replace(/^#+\s*/, "").replace(/\*\*/g, "").replace(/:$/, "").trim();
}

/**
 * Parses inline bolding (**text**) and code chips (`code`).
 */
function renderFormattedInline(text: string): React.ReactNode {
  // Regex to split by bold or inline code
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);

  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[#17191c] dark:text-[#f2f4f6]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded bg-[#f1f3f2] dark:bg-[#1c2127] text-[#17191c] dark:text-[#e4e7eb] font-mono text-[11px] font-medium border border-[#e6e8e7] dark:border-[#2c333b]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}
