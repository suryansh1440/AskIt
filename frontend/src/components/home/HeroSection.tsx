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
    <section className="relative pt-20 sm:pt-28 pb-20 px-6 overflow-hidden bg-white border-b border-[#e6e8e7]">
      {/* 1. Ambient Background Grid & Subtle Lighting */}
      <div className="absolute inset-0 bg-[radial-gradient(#e6e8e7_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none opacity-60" />
      <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-gradient-to-b from-[#10a37f]/10 to-transparent blur-3xl pointer-events-none rounded-full" />

      <div className="relative max-w-6xl mx-auto flex flex-col items-center text-center">
        {/* 2. Top Announcement Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f1f3f2] border border-[#e6e8e7] text-[#5f6663] text-xs font-medium mb-8 shadow-2xs">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10a37f] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10a37f]" />
          </span>
          <span className="font-semibold text-[#17191c]">AskIt 2.0</span>
          <span className="text-[#858c89]">•</span>
          <span>AI-Native Data Analytics Platform</span>
        </div>

        {/* 3. Main Headline */}
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-[#17191c] leading-[1.12] max-w-3xl">
          Turn complex data into{" "}
          <span className="text-[#10a37f] underline decoration-[#bfe7cf] decoration-wavy decoration-2 underline-offset-6">
            verified answers
          </span>{" "}
          and interactive visualizations.
        </h1>

        {/* 4. Subtitle */}
        <p className="mt-5 text-base sm:text-lg text-[#5f6663] max-w-2xl leading-relaxed">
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
                className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-white hover:bg-[#f7f8f8] border border-[#d4d8d6] text-[#17191c] font-medium text-sm transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
              >
                <span>Explore Architecture</span>
              </a>
            </>
          )}
        </div>

        {/* 6. Technical Trust Indicators Row */}
        <div className="mt-8 mb-8 sm:mb-12 flex items-center justify-center gap-6 flex-wrap text-xs text-[#5f6663]">
          <div className="flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#10a37f]" />
            <span>Sub-second DuckDB OLAP</span>
          </div>
          <span className="text-[#d4d8d6] hidden sm:inline">•</span>
          <div className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#3568c8]" />
            <span>Read-Only Database Isolation</span>
          </div>
          <span className="text-[#d4d8d6] hidden sm:inline">•</span>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#18864b]" />
            <span>Zero Math Hallucinations</span>
          </div>
        </div>

        {/* 7. Flagship Interactive Sandbox Demonstration */}
        <HeroSandbox />
      </div>
    </section>
  );
}
