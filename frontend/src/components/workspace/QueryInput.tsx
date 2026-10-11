"use client";

import React, { useState, useRef, useEffect } from "react";
import { Plus, Mic, ArrowUp, Loader2 } from "lucide-react";

interface QueryInputProps {
  onSubmit: (question: string) => void;
  disabled: boolean;
  placeholder?: string;
  datasetName?: string;
}

export default function QueryInput({
  onSubmit,
  disabled,
  placeholder,
  datasetName,
}: QueryInputProps) {
  const [question, setQuestion] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [question]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!question.trim() || disabled) return;
    onSubmit(question.trim());
    setQuestion("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const hasText = question.trim().length > 0;

  return (
    <div className="w-full bg-[#ffffff] border-t border-[#e6e8e7] px-4 pt-3 pb-3">
      <div className="max-w-3xl xl:max-w-4xl mx-auto space-y-2">
        {/* ChatGPT Style Pill Container */}
        <form
          onSubmit={handleSubmit}
          className={`relative flex items-center gap-1.5 bg-[#f4f4f4] hover:bg-[#efefef] focus-within:bg-[#ffffff] focus-within:border-[#d4d8d6] focus-within:shadow-[0_2px_12px_rgba(0,0,0,0.06)] border border-[#e6e8e7] px-2.5 py-1.5 transition-all duration-200 ${
            question.includes("\n") || (textareaRef.current && textareaRef.current.scrollHeight > 50)
              ? "rounded-[24px]"
              : "rounded-full"
          }`}
        >
          {/* Left: Plus (+) Button */}
          <button
            type="button"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#5f6663] hover:text-[#17191c] hover:bg-[#e5e7eb] transition shrink-0 cursor-pointer"
            title="Attach or add context"
          >
            <Plus className="w-4 h-4" />
          </button>

          {/* Center: Textarea */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder={
              placeholder ||
              (datasetName
                ? `Ask anything about ${datasetName}...`
                : "Ask anything...")
            }
            className="flex-1 bg-transparent text-sm text-[#17191c] placeholder-[#858c89] resize-none px-2 py-1.5 focus:outline-none focus:ring-0 border-0 min-h-[36px] max-h-[140px] leading-relaxed"
          />

          {/* Right Action Buttons */}
          <div className="flex items-center gap-1 shrink-0">
            {/* Mic / Voice Icon */}
            <button
              type="button"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#5f6663] hover:text-[#17191c] hover:bg-[#e5e7eb] transition cursor-pointer"
              title="Voice input"
            >
              <Mic className="w-4 h-4" />
            </button>

            {/* Circular Send / ArrowUp Button */}
            <button
              type="submit"
              disabled={disabled || !hasText}
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-150 shrink-0 ${
                hasText && !disabled
                  ? "bg-[#17191c] hover:bg-[#000000] text-white shadow-xs cursor-pointer active:scale-95"
                  : "bg-[#e5e7eb] text-[#858c89] cursor-not-allowed opacity-60"
              }`}
              title="Send message"
            >
              {disabled ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#17191c]" />
              ) : (
                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
              )}
            </button>
          </div>
        </form>

        {/* ChatGPT Style Disclaimer */}
        <p className="text-center text-[11px] text-[#858c89]">
          AskIt can make mistakes. Check important info.
        </p>
      </div>
    </div>
  );
}
