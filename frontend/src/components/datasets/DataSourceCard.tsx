"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { DataSource } from "@/lib/sources";
import {
  Database,
  Trash2,
  Calendar,
  Layers,
  Server,
  Table,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
} from "lucide-react";

interface DataSourceCardProps {
  source: DataSource;
  onViewSchema: (source: DataSource) => void;
  onDelete: (source: DataSource) => void;
}

export function DataSourceCard({
  source,
  onViewSchema,
  onDelete,
}: DataSourceCardProps) {
  const router = useRouter();
  const isPostgres = source.source_type === "postgresql";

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

  const isConnected = source.status === "connected";

  return (
    <div
      onClick={() => onViewSchema(source)}
      className="group bg-white rounded-xl border border-[#e6e8e7] hover:border-[#10a37f]/50 hover:shadow-sm transition-all p-5 flex flex-col justify-between cursor-pointer relative"
    >
      <div>
        {/* Header: Icon, Name, Type, Status */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                isPostgres
                  ? "bg-[#ebf3ff] text-[#2c6ecb]"
                  : "bg-[#fff2e8] text-[#e06612]"
              }`}
            >
              <Database className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                className="text-sm font-semibold text-[#17191c] group-hover:text-[#10a37f] transition-colors truncate"
                title={source.name}
              >
                {source.name}
              </h3>
              <p
                className="text-xs text-[#858c89] truncate"
                title={`${source.database_name} @ ${source.host}`}
              >
                {source.database_name} @ {source.host}:{source.port}
              </p>
            </div>
          </div>

          <div
            className={`px-2 py-0.5 rounded-full text-[11px] font-medium flex items-center gap-1 shrink-0 ${
              isConnected
                ? "bg-[#eaf7ef] text-[#18864b] border border-[#bfe7cf]"
                : "bg-[#fdebed] text-[#c63b43] border border-[#fbd5d9]"
            }`}
          >
            {isConnected ? (
              <>
                <CheckCircle2 className="w-3 h-3" />
                <span>Connected</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-3 h-3" />
                <span>Error</span>
              </>
            )}
          </div>
        </div>

        {/* Engine and Connection info */}
        <div className="grid grid-cols-2 gap-2 my-3.5 p-2.5 rounded-lg bg-[#f7f8f8] text-xs">
          <div>
            <span className="text-[11px] text-[#858c89] block">Engine</span>
            <span className="font-medium text-[#17191c] flex items-center gap-1 mt-0.5 capitalize">
              <Server className="w-3.5 h-3.5 text-[#858c89]" />
              {source.source_type}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#858c89] block">User</span>
            <span className="font-medium text-[#17191c] truncate block mt-0.5 font-mono text-[11px]">
              {source.username}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Info & Action CTAs */}
      <div className="pt-3 border-t border-[#f1f3f2] flex items-center justify-between text-xs gap-2">
        <span className="text-[#858c89] flex items-center gap-1 text-[11px] shrink-0">
          <Calendar className="w-3 h-3" />
          {formatDate(source.created_at)}
        </span>

        <div className="flex items-center gap-2">
          {isConnected && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                router.push(`/workspace/${source.id}?type=database`);
              }}
              className="py-1 px-2.5 rounded-md bg-[#e7f7f1] hover:bg-[#10a37f] text-[#10a37f] hover:text-white border border-[#bfe7cf] hover:border-transparent text-xs font-medium transition flex items-center gap-1 cursor-pointer"
              title="Launch AI Workspace"
            >
              <Sparkles className="w-3 h-3" />
              <span>Analyze</span>
            </button>
          )}

          <button
            onClick={(e) => {
              e.stopPropagation();
              onViewSchema(source);
            }}
            className="py-1 px-2.5 rounded-md bg-white hover:bg-[#f7f8f8] text-[#5f6663] hover:text-[#17191c] border border-[#e6e8e7] text-xs font-medium transition flex items-center gap-1 cursor-pointer"
            title="Inspect Database Schema"
          >
            <Table className="w-3 h-3" />
            <span>Schema</span>
          </button>

          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(source);
            }}
            className="p-1.5 rounded-md text-[#858c89] hover:text-[#c63b43] hover:bg-[#fdebed] transition cursor-pointer"
            title="Delete database connection"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
