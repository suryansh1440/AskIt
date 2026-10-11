import React from "react";
import { DatasetStatus } from "@/lib/datasets";
import { CheckCircle2, Loader2, Clock, AlertCircle } from "lucide-react";

interface StatusBadgeProps {
  status: DatasetStatus | string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  switch (status.toLowerCase()) {
    case "ready":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399] border border-[#bfe7cf] dark:border-[#134230]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#18864b] dark:bg-[#34d399] animate-pulse" />
          Ready
        </span>
      );
    case "processing":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#fff4df] dark:bg-[#38220f] text-[#a96800] dark:text-[#fbb847] border border-[#fde1b0] dark:border-[#523315]">
          <Loader2 className="w-3 h-3 animate-spin text-[#a96800] dark:text-[#fbb847]" />
          Processing
        </span>
      );
    case "uploaded":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#edf3ff] dark:bg-[#0d1d36] text-[#3568c8] dark:text-[#60a5fa] border border-[#c6daf8] dark:border-[#1a365d]">
          <Clock className="w-3 h-3 text-[#3568c8] dark:text-[#60a5fa]" />
          Uploaded
        </span>
      );
    case "error":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#fdebed] dark:bg-[#381418] text-[#c63b43] dark:text-[#f87171] border border-[#fbd5d9] dark:border-[#5a1a20]">
          <AlertCircle className="w-3 h-3 text-[#c63b43] dark:text-[#f87171]" />
          Error
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#f1f3f2] dark:bg-[#1c2127] text-[#5f6663] dark:text-[#9ca5af] border border-[#e6e8e7] dark:border-[#20252b]">
          {status}
        </span>
      );
  }
}
