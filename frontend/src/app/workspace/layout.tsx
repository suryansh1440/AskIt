"use client";

import React, { Suspense } from "react";
import { Navbar } from "@/components/layout/Navbar";
import DatasetSidebar from "@/components/workspace/DatasetSidebar";
import { Loader2 } from "lucide-react";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[#f7f8f8] dark:bg-[#0c0e10] transition-colors">
      {/* 1. Persistent Shared Navbar */}
      <Navbar />

      {/* 2. Persistent Workspace App Shell */}
      <div className="flex-1 flex overflow-hidden">
        {/* Contextual Dataset Sidebar - persists across dataset route switches */}
        <Suspense
          fallback={
            <div className="w-68 h-full bg-white dark:bg-[#121518] border-r border-[#e6e8e7] dark:border-[#20252b] flex items-center justify-center">
              <Loader2 className="w-4 h-4 animate-spin text-[#10a37f]" />
            </div>
          }
        >
          <DatasetSidebar />
        </Suspense>

        {/* Dynamic View Panel */}
        <main className="flex-1 flex flex-col overflow-hidden">
          <Suspense
            fallback={
              <div className="flex-1 flex items-center justify-center text-xs text-[#5f6663] dark:text-[#9ca5af]">
                <Loader2 className="w-4 h-4 animate-spin text-[#10a37f] mr-2" />
                <span>Loading workspace...</span>
              </div>
            }
          >
            {children}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
