"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import apiClient from "@/lib/apiClient";
import { Navbar } from "@/components/layout/Navbar";
import AskItLogo from "@/components/common/AskItLogo";
import { Loader2, Database, Upload } from "lucide-react";
import Link from "next/link";

export default function WorkspaceIndexPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
      return;
    }

    if (user) {
      apiClient
        .get("/datasets")
        .then((res) => {
          const list = res.data || [];
          if (list.length > 0) {
            const first = list.find((d: any) => d.status === "ready") || list[0];
            router.replace(`/workspace/${first.id}`);
          } else {
            apiClient
              .get("/sources")
              .then((srcRes) => {
                const sources = srcRes.data || [];
                if (sources.length > 0) {
                  router.replace(`/workspace/${sources[0].id}?type=database`);
                } else {
                  setLoading(false);
                }
              })
              .catch(() => setLoading(false));
          }
        })
        .catch(() => {
          setLoading(false);
        });
    }
  }, [user, isLoading, router]);

  if (isLoading || loading) {
    return (
      <div className="min-h-screen bg-[#f7f8f8] dark:bg-[#0c0e10] flex flex-col items-center justify-center text-[#5f6663] dark:text-[#9ca5af] transition-colors">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden border border-[#cfe7da] dark:border-[#20252b] shadow-2xs flex items-center justify-center bg-white dark:bg-[#121518]">
            <AskItLogo variant="icon" size={36} className="w-full h-full object-cover" />
          </div>
          <div className="flex items-center gap-2 text-xs text-[#5f6663] dark:text-[#9ca5af]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10a37f]" />
            <span className="font-medium">Opening Workspace...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-screen bg-[#f7f8f8] dark:bg-[#0c0e10] text-[#17191c] dark:text-[#f2f4f6] transition-colors">
      <Navbar />
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] flex items-center justify-center mb-3 shadow-2xs">
          <Database className="w-6 h-6" />
        </div>
        <h2 className="text-base font-semibold text-[#17191c] dark:text-[#f2f4f6] mb-1">
          No datasets available yet
        </h2>
        <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] max-w-sm mb-4 leading-relaxed">
          Upload a spreadsheet or connect your database on the dashboard to start analyzing with AI.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#10a37f] hover:bg-[#0b8f70] text-white text-xs font-medium transition shadow-xs"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload Dataset</span>
        </Link>
      </div>
    </div>
  );
}
