"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Dataset } from "@/lib/datasets";
import { StatusBadge } from "./StatusBadge";
import {
  FileSpreadsheet,
  FileText,
  Trash2,
  Calendar,
  Sparkles,
  ArrowRight,
  HardDrive,
  Layers,
} from "lucide-react";

interface DatasetCardProps {
  dataset: Dataset;
  onSelect: (dataset: Dataset) => void;
  onDelete: (dataset: Dataset) => void;
}

export function DatasetCard({
  dataset,
  onSelect,
  onDelete,
}: DatasetCardProps) {
  const router = useRouter();
  const isCsv = dataset.file_type?.toLowerCase() === "csv";

  const formatFileSize = (bytes: number) => {
    if (!bytes) return "0 KB";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const handleAnalyze = (e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/workspace/${dataset.id}`);
  };

  return (
    <div
      onClick={() => onSelect(dataset)}
      className="group bg-[#ffffff] dark:bg-[#121518] rounded-xl border border-[#e6e8e7] dark:border-[#20252b] hover:border-[#10a37f]/50 dark:hover:border-[#10a37f]/50 hover:shadow-sm transition-all p-5 flex flex-col justify-between cursor-pointer relative"
    >
      <div>
        {/* Header: Type icon, Name, Status */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                isCsv
                  ? "bg-[#edf3ff] dark:bg-[#0d1d36] text-[#3568c8] dark:text-[#60a5fa]"
                  : "bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399]"
              }`}
            >
              {isCsv ? (
                <FileText className="w-4 h-4" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <h3
                className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6] group-hover:text-[#10a37f] dark:group-hover:text-[#34d399] transition-colors truncate"
                title={dataset.name}
              >
                {dataset.name}
              </h3>
              <p
                className="text-xs text-[#858c89] dark:text-[#9ca5af] truncate"
                title={dataset.original_filename}
              >
                {dataset.original_filename}
              </p>
            </div>
          </div>

          <StatusBadge status={dataset.status} />
        </div>

        {/* Dataset Metrics */}
        <div className="grid grid-cols-2 gap-2 my-3.5 p-2.5 rounded-lg bg-[#f7f8f8] dark:bg-[#161a1f] text-xs">
          <div>
            <span className="text-[11px] text-[#858c89] dark:text-[#9ca5af] block">Data Shape</span>
            <span className="font-medium text-[#17191c] dark:text-[#f2f4f6] flex items-center gap-1 mt-0.5">
              <Layers className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77]" />
              {dataset.row_count !== null && dataset.row_count !== undefined
                ? `${dataset.row_count.toLocaleString()} rows`
                : "Parsing..."}
              {dataset.column_count ? ` · ${dataset.column_count} cols` : ""}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#858c89] dark:text-[#9ca5af] block">File Size</span>
            <span className="font-medium text-[#17191c] dark:text-[#f2f4f6] flex items-center gap-1 mt-0.5">
              <HardDrive className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77]" />
              {formatFileSize(dataset.size_bytes)}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Info & Primary Action CTAs */}
      <div className="pt-3 border-t border-[#f1f3f2] dark:border-[#20252b] flex items-center justify-between text-xs gap-2">
        <span className="text-[#858c89] flex items-center gap-1 text-[11px] shrink-0">
          <Calendar className="w-3 h-3" />
          {formatDate(dataset.created_at)}
        </span>

        <div className="flex items-center gap-2">
          {dataset.status === "ready" && (
            <button
              onClick={handleAnalyze}
              className="py-1 px-2.5 rounded-md bg-[#e7f7f1] dark:bg-[#0d2820] hover:bg-[#10a37f] dark:hover:bg-[#10a37f] text-[#10a37f] dark:text-[#34d399] hover:text-white dark:hover:text-white border border-[#bfe7cf] dark:border-[#134230] hover:border-transparent text-xs font-medium transition flex items-center gap-1 cursor-pointer"
              title="Launch AI Workspace"
            >
              <Sparkles className="w-3 h-3" />
              <span>Analyze</span>
            </button>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(dataset);
            }}
            className="p-1.5 rounded-md text-[#858c89] dark:text-[#9ca5af] hover:text-[#c63b43] dark:hover:text-[#f87171] hover:bg-[#fdebed] dark:hover:bg-[#381418] transition cursor-pointer"
            title="Delete dataset"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
