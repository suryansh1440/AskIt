"use client";

import React from "react";
import Link from "next/link";
import AskItLogo from "@/components/common/AskItLogo";

export default function HomeFooter() {
  return (
    <footer className="border-t border-[#e6e8e7] dark:border-[#20252b] bg-[#ffffff] dark:bg-[#0c0e10] text-xs text-[#5f6663] dark:text-[#9ca5af] pt-14 pb-10 transition-colors">
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-12 border-b border-[#e6e8e7] dark:border-[#20252b]">
          {/* Brand Info */}
          <div className="md:col-span-2 space-y-3">
            <div className="flex items-center gap-3">
              <AskItLogo height={26} className="h-6 w-auto" />
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#f1f3f2] dark:bg-[#161a1f] text-[#5f6663] dark:text-[#9ca5af] border border-[#e6e8e7] dark:border-[#20252b] font-semibold">
                v2.0 Stable
              </span>
            </div>
            <p className="text-xs text-[#858c89] dark:text-[#9ca5af] max-w-sm leading-relaxed">
              Deterministic, conversational data analytics platform compiling natural language into verified dialect SQL with sub-second OLAP execution.
            </p>
          </div>

          {/* Product Links */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#17191c] dark:text-[#f2f4f6]">
              Platform
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="#features" className="hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition-colors">
                  Bento Grid Architecture
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition-colors">
                  Workflow Pipeline
                </a>
              </li>
              <li>
                <a href="#comparison" className="hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition-colors">
                  Traditional BI Comparison
                </a>
              </li>
              <li>
                <a href="#integrations" className="hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition-colors">
                  Supported Connectors
                </a>
              </li>
            </ul>
          </div>

          {/* Quick Actions & Legal */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#17191c] dark:text-[#f2f4f6]">
              Account
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/dashboard" className="hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition-colors">
                  Workspace
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar with Live Status */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© 2026 AskIt. Professional AI Data Analytics Platform.</p>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#eaf7ef] dark:bg-[#0d2820] border border-[#bfe7cf] dark:border-[#134230] text-[#18864b] dark:text-[#34d399] font-medium text-[11px]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#18864b] dark:bg-[#34d399] animate-pulse" />
              <span>All Systems Operational</span>
            </div>
            <span className="text-[#858c89] dark:text-[#9ca5af]">DuckDB & DB Pool Active</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
