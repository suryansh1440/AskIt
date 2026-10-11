"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import {
  ArrowRight,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Database,
  Sparkles,
  Lock,
} from "lucide-react";
import HeroSandbox from "./HeroSandbox";

export default function HeroSection() {
  const { user, isLoading } = useAuth();

  return (
    <section className="relative pt-20 sm:pt-28 pb-20 px-6 overflow-hidden bg-white dark:bg-[#0c0e10] border-b border-[#e6e8e7] dark:border-[#20252b] transition-colors">
      {/* 1. Ambient Background Grid & Subtle Lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(#e6e8e7_1px,transparent_1px)] dark:bg-[radial-gradient(#20252b_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none opacity-60" />
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-b from-[#10a37f]/10 to-transparent blur-3xl pointer-events-none rounded-full" />

      <div className="relative max-w-6xl mx-auto flex flex-col items-center text-center">
        {/* 2. Main Headline */}
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-[#17191c] dark:text-[#f2f4f6] leading-[1.12] max-w-3xl">
          Turn complex data into{" "}
          <span className="text-[#10a37f] dark:text-[#34d399] decoration-[#bfe7cf] dark:decoration-[#134230] decoration-wavy decoration-2 underline-offset-6">
            verified answers
          </span>{" "}
          and interactive visualizations.
        </h1>

        {/* 4. Subtitle */}
        <p className="mt-5 text-base sm:text-lg text-[#5f6663] dark:text-[#9ca5af] max-w-2xl leading-relaxed">
          Connect live PostgreSQL/MySQL databases or upload spreadsheets. Ask in natural language, watch verified SQL compile in real time, and inspect complete audit evidence.
        </p>

        {/* 5. Dual Action Buttons */}
        <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
          {!isLoading && user ? (
            <Link
              href="/dashboard"
              className="w-full sm:w-auto py-2.5 px-6 rounded-xl bg-[#10a37f] hover:bg-[#0b8f70] text-white font-medium text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <span>Open Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/register"
                className="w-full sm:w-auto py-2.5 px-6 rounded-xl bg-[#10a37f] hover:bg-[#0b8f70] text-white font-medium text-sm transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer group"
              >
                <span>Start Free Workspace</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <a
                href="#features"
                className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-white dark:bg-[#121518] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] border border-[#d4d8d6] dark:border-[#2c333b] text-[#17191c] dark:text-[#f2f4f6] font-medium text-sm transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
              >
                <span>Explore Architecture</span>
              </a>
            </>
          )}
        </div>

        {/* 6. Technical Trust Indicators Row */}
        <div className="mt-8 mb-8 sm:mb-12 flex items-center justify-center gap-6 flex-wrap text-xs text-[#5f6663] dark:text-[#9ca5af]">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
            <span>Sub-second DuckDB OLAP</span>
          </div>
          <span className="text-[#d4d8d6] dark:text-[#2c333b] hidden sm:inline">•</span>
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#3568c8] dark:text-[#60a5fa]" />
            <span>Read-Only Database Isolation</span>
          </div>
          <span className="text-[#d4d8d6] dark:text-[#2c333b] hidden sm:inline">•</span>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#18864b] dark:text-[#34d399]" />
            <span>Zero Math Hallucinations</span>
          </div>
        </div>

        {/* 7. Flagship Interactive Sandbox Demonstration */}
        <HeroSandbox />
      </div>
    </section>
  );
}
