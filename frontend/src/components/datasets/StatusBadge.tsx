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
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#eaf7ef] text-[#18864b] border border-[#bfe7cf]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#18864b] animate-pulse" />
          Ready
        </span>
      );
    case "processing":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#fff4df] text-[#a96800] border border-[#fde1b0]">
          <Loader2 className="w-3 h-3 animate-spin text-[#a96800]" />
          Processing
        </span>
      );
    case "uploaded":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#edf3ff] text-[#3568c8] border border-[#c6daf8]">
          <Clock className="w-3 h-3 text-[#3568c8]" />
          Uploaded
        </span>
      );
    case "error":
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#fdebed] text-[#c63b43] border border-[#fbd5d9]">
          <AlertCircle className="w-3 h-3 text-[#c63b43]" />
          Error
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#f1f3f2] text-[#5f6663] border border-[#e6e8e7]">
          {status}
        </span>
      );
  }
}
