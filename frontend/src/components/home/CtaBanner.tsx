"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { ArrowRight, ShieldCheck, Zap, Lock } from "lucide-react";

export default function CtaBanner() {
  const { user, isLoading } = useAuth();

  return (
    <section className="py-16 px-6 max-w-6xl mx-auto w-full">
      <div className="rounded-3xl border border-[#bfe7cf] dark:border-[#134230] bg-gradient-to-b from-[#e7f7f1] via-[#f2faf6] to-[#ffffff] dark:from-[#0d2820] dark:via-[#121f1b] dark:to-[#121518] p-8 sm:p-14 text-center relative overflow-hidden shadow-xs">
        {/* Subtle Background Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-40 bg-[#10a37f]/10 dark:bg-[#10a37f]/20 blur-3xl pointer-events-none rounded-full" />

        <div className="relative z-10 max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-[#121518] border border-[#bfe7cf] dark:border-[#134230] text-[#10a37f] dark:text-[#34d399] text-xs font-medium shadow-2xs">
            <Zap className="w-3.5 h-3.5 fill-[#10a37f] dark:fill-[#34d399]" />
            <span>Instant Analytical Setup</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-semibold text-[#17191c] dark:text-[#f2f4f6] tracking-tight">
            Stop waiting days for custom SQL reports.
          </h2>

          <p className="text-sm sm:text-base text-[#5f6663] dark:text-[#9ca5af] leading-relaxed max-w-xl mx-auto">
            Connect your PostgreSQL or MySQL database, or drag & drop any spreadsheet. Experience verified AI analytics in under 60 seconds.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            {!isLoading && user ? (
              <Link
                href="/dashboard"
                className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#10a37f] hover:bg-[#0b8f70] text-white font-medium text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
              >
                <span>Launch Workspace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/register"
                  className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#10a37f] hover:bg-[#0b8f70] text-white font-medium text-xs sm:text-sm flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
                >
                  <span>Get Started Free</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login"
                  className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-white dark:bg-[#121518] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] border border-[#e6e8e7] dark:border-[#2c333b] font-medium text-xs sm:text-sm flex items-center justify-center transition-colors cursor-pointer"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>

          {/* Trust Indicators */}
          <div className="pt-6 flex flex-wrap items-center justify-center gap-5 text-xs text-[#5f6663] dark:text-[#9ca5af]">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#10a37f] dark:text-[#34d399]" />
              <span>Read-Only Isolation</span>
            </div>
            <span className="text-[#d1d5d3] dark:text-[#2c333b]">•</span>
            <div className="flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#10a37f] dark:text-[#34d399]" />
              <span>Zero Data Lock-in</span>
            </div>
            <span className="text-[#d1d5d3] dark:text-[#2c333b]">•</span>
            <div className="flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-[#10a37f] dark:text-[#34d399]" />
              <span>Sub-Second Execution</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
