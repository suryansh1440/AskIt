"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useDatasetStore } from "@/store/useDatasetStore";
import { useDataSourceStore } from "@/store/useDataSourceStore";
import { Dataset } from "@/types/workspace";
import {
  FileSpreadsheet,
  FileText,
  Search,
  Loader2,
  RefreshCw,
  Sparkles,
  Database,
  Info,
  Layers,
  Server,
  X,
} from "lucide-react";

export type WorkspaceTab = "chat" | "info" | "schema";

interface DatasetSidebarProps {
  selectedId?: string | null;
  onSelect?: (dataset: Dataset) => void;
  activeTab?: WorkspaceTab;
  onTabChange?: (tab: WorkspaceTab) => void;
}

export default function DatasetSidebar({
  selectedId: propSelectedId,
  activeTab: propActiveTab,
  onTabChange,
}: DatasetSidebarProps = {}) {
  const params = useParams();
  const searchParams = useSearchParams();
  const selectedId = propSelectedId ?? (params?.id as string) ?? null;
  const isDatabaseRoute = searchParams.get("type") === "database";

  const currentTabParam = searchParams.get("tab");
  const activeTab: WorkspaceTab =
    propActiveTab ??
    (currentTabParam === "schema"
      ? "schema"
      : currentTabParam === "info"
      ? "info"
      : "chat");

  const { datasets, fetchDatasets, isLoading: loadingDatasets } = useDatasetStore();
  const { dataSources, fetchDataSources, isLoading: loadingSources } = useDataSourceStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "files" | "databases">("all");

  useEffect(() => {
    fetchDatasets();
    fetchDataSources();
  }, [fetchDatasets, fetchDataSources]);

  const handleRefresh = () => {
    fetchDatasets();
    fetchDataSources();
  };

  const q = searchQuery.toLowerCase().trim();

  // Filter datasets
  const filteredDatasets = datasets.filter((ds) => {
    if (!q) return true;
    return (
      ds.name?.toLowerCase().includes(q) ||
      ds.original_filename?.toLowerCase().includes(q) ||
      ds.file_type?.toLowerCase().includes(q)
    );
  });

  // Filter live databases
  const filteredDataSources = dataSources.filter((src) => {
    if (!q) return true;
    return (
      src.name?.toLowerCase().includes(q) ||
      src.database_name?.toLowerCase().includes(q) ||
      src.source_type?.toLowerCase().includes(q) ||
      src.host?.toLowerCase().includes(q)
    );
  });

  const selectedDataset = !isDatabaseRoute
    ? datasets.find((d) => d.id === selectedId)
    : null;
  const selectedSource = isDatabaseRoute
    ? dataSources.find((s) => s.id === selectedId)
    : null;

  const totalCount = datasets.length + dataSources.length;
  const isLoading = loadingDatasets && loadingSources;

  return (
    <aside className="w-72 h-full bg-[#ffffff] border-r border-[#e6e8e7] flex flex-col select-none shrink-0">
      {/* 1. Top: Search Option & Filter Toggle */}
      <div className="p-3 border-b border-[#e6e8e7] space-y-2.5 shrink-0 bg-[#ffffff]">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#858c89] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files & databases..."
              className="w-full bg-[#f7f8f8] border border-[#e6e8e7] text-xs text-[#17191c] placeholder-[#858c89] rounded-lg pl-8 pr-7 py-1.5 focus:outline-none focus:border-[#10a37f] focus:bg-white transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#858c89] hover:text-[#17191c]"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <button
            onClick={handleRefresh}
            title="Refresh files and databases"
            className="p-1.5 text-[#858c89] hover:text-[#17191c] hover:bg-[#f7f8f8] rounded-lg border border-[#e6e8e7] transition cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                loadingDatasets || loadingSources ? "animate-spin" : ""
              }`}
            />
          </button>
        </div>

        {/* Filter Pills (All / Files / Databases) */}
        <div className="flex items-center p-0.5 bg-[#f1f3f2] rounded-lg text-[11px] font-medium text-[#5f6663]">
          <button
            onClick={() => setActiveFilter("all")}
            className={`flex-1 py-1 rounded-md transition cursor-pointer flex items-center justify-center gap-1 ${
              activeFilter === "all"
                ? "bg-white text-[#17191c] shadow-2xs font-semibold"
                : "hover:text-[#17191c]"
            }`}
          >
            <span>All</span>
            <span className="text-[10px] text-[#858c89]">({totalCount})</span>
          </button>
          <button
            onClick={() => setActiveFilter("files")}
            className={`flex-1 py-1 rounded-md transition cursor-pointer flex items-center justify-center gap-1 ${
              activeFilter === "files"
                ? "bg-white text-[#17191c] shadow-2xs font-semibold"
                : "hover:text-[#17191c]"
            }`}
          >
            <FileSpreadsheet className="w-3 h-3 text-[#18864b]" />
            <span>Files</span>
            <span className="text-[10px] text-[#858c89]">({datasets.length})</span>
          </button>
          <button
            onClick={() => setActiveFilter("databases")}
            className={`flex-1 py-1 rounded-md transition cursor-pointer flex items-center justify-center gap-1 ${
              activeFilter === "databases"
                ? "bg-white text-[#17191c] shadow-2xs font-semibold"
                : "hover:text-[#17191c]"
            }`}
          >
            <Database className="w-3 h-3 text-[#3568c8]" />
            <span>DBs</span>
            <span className="text-[10px] text-[#858c89]">({dataSources.length})</span>
          </button>
        </div>
      </div>

      {/* 2. Main Scrollable List */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4 custom-scrollbar">
        {isLoading && totalCount === 0 ? (
          <div className="p-4 text-center text-[#858c89] text-xs flex items-center justify-center gap-1.5">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10a37f]" />
            <span>Loading sources...</span>
          </div>
        ) : null}

        {/* SECTION A: CONNECTED DATABASES */}
        {(activeFilter === "all" || activeFilter === "databases") && (
          <div className="space-y-1">
            <div className="px-2 pb-1 flex items-center justify-between text-[11px] font-semibold text-[#858c89] uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <Database className="w-3 h-3 text-[#3568c8]" />
                <span>Databases</span>
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#f1f3f2] text-[#5f6663] font-normal font-mono">
                {filteredDataSources.length}
              </span>
            </div>

            {filteredDataSources.length === 0 ? (
              <div className="px-3 py-2 text-center text-[#858c89] text-xs bg-[#fbfcfc] rounded-lg border border-dashed border-[#e6e8e7]">
                {searchQuery ? "No matching databases" : "No databases connected"}
              </div>
            ) : (
              filteredDataSources.map((source) => {
                const isSelected = selectedId === source.id && isDatabaseRoute;
                const isPostgres = source.source_type === "postgresql";

                return (
                  <Link
                    key={source.id}
                    href={`/workspace/${source.id}?type=database`}
                    className={`w-full text-left p-2 rounded-lg text-xs transition flex items-center gap-2.5 cursor-pointer block border ${
                      isSelected
                        ? "bg-[#e7f7f1] text-[#10a37f] border-[#bfe7cf] font-medium shadow-2xs"
                        : "text-[#5f6663] hover:text-[#17191c] hover:bg-[#f7f8f8] border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 w-full">
                      {/* Database Engine Icon Badge */}
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                          isSelected
                            ? "bg-white text-[#10a37f] border-[#bfe7cf]"
                            : isPostgres
                            ? "bg-[#edf3ff] text-[#3568c8] border-[#c6daf8]"
                            : "bg-[#fff7ed] text-[#c2410c] border-[#fed7aa]"
                        }`}
                        title={source.source_type.toUpperCase()}
                      >
                        <Database className="w-3.5 h-3.5" />
                      </div>

                      {/* Info & Details */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-xs font-medium text-[#17191c]">
                            {source.name}
                          </span>
                          <span
                            className={`text-[9px] px-1.5 py-0.2 rounded font-semibold uppercase tracking-wider shrink-0 font-mono ${
                              isPostgres
                                ? "bg-[#edf3ff] text-[#3568c8]"
                                : "bg-[#fff7ed] text-[#c2410c]"
                            }`}
                          >
                            {source.source_type === "postgresql" ? "PG" : "MYSQL"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-[#858c89] mt-0.5">
                          <span className="truncate max-w-[120px] font-mono">
                            {source.database_name}
                          </span>
                          <span className="flex items-center gap-1 shrink-0">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                source.status === "connected"
                                  ? "bg-[#18864b]"
                                  : "bg-red-500"
                              }`}
                            />
                            <span className="text-[10px]">
                              {source.status === "connected" ? "Live" : "Error"}
                            </span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        )}

        {/* SECTION B: UPLOADED FILES & DATASETS */}
        {(activeFilter === "all" || activeFilter === "files") && (
          <div className="space-y-1">
            <div className="px-2 pb-1 flex items-center justify-between text-[11px] font-semibold text-[#858c89] uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <FileSpreadsheet className="w-3 h-3 text-[#18864b]" />
                <span>Files</span>
              </span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#f1f3f2] text-[#5f6663] font-normal font-mono">
                {filteredDatasets.length}
              </span>
            </div>

            {filteredDatasets.length === 0 ? (
              <div className="px-3 py-2 text-center text-[#858c89] text-xs bg-[#fbfcfc] rounded-lg border border-dashed border-[#e6e8e7]">
                {searchQuery ? "No matching files" : "No files uploaded"}
              </div>
            ) : (
              filteredDatasets.map((ds) => {
                const isSelected = selectedId === ds.id && !isDatabaseRoute;
                const isCsv = ds.file_type?.toLowerCase() === "csv";

                return (
                  <Link
                    key={ds.id}
                    href={`/workspace/${ds.id}`}
                    className={`w-full text-left p-2 rounded-lg text-xs transition flex items-center gap-2.5 cursor-pointer block border ${
                      isSelected
                        ? "bg-[#e7f7f1] text-[#10a37f] border-[#bfe7cf] font-medium shadow-2xs"
                        : "text-[#5f6663] hover:text-[#17191c] hover:bg-[#f7f8f8] border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 w-full">
                      <div
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                          isSelected
                            ? "bg-white text-[#10a37f] border-[#bfe7cf]"
                            : isCsv
                            ? "bg-[#edf3ff] text-[#3568c8] border-[#c6daf8]"
                            : "bg-[#eaf7ef] text-[#18864b] border-[#bfe7cf]"
                        }`}
                      >
                        {isCsv ? (
                          <FileText className="w-3.5 h-3.5" />
                        ) : (
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-xs font-medium text-[#17191c]">
                            {ds.name}
                          </span>
                          <span className="text-[10px] text-[#858c89] uppercase font-mono shrink-0">
                            {ds.file_type}
                          </span>
                        </div>
                        <p className="text-[10px] text-[#858c89] truncate mt-0.5">
                          {ds.row_count
                            ? `${ds.row_count.toLocaleString()} rows`
                            : ds.original_filename}
                        </p>
                      </div>
                    </div>
                  </Link>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* 3. Contextual Navigation Views for Active Source */}
      {(selectedDataset || selectedSource) && (
        <div className="p-3 border-t border-[#e6e8e7] bg-[#ffffff] space-y-1 shrink-0">
          <div className="flex items-center justify-between mb-1 px-1">
            <span className="text-[10px] font-semibold text-[#858c89] uppercase tracking-wider">
              {isDatabaseRoute ? "Database Views" : "Dataset Views"}
            </span>
            <span className="text-[10px] text-[#10a37f] font-medium truncate max-w-[120px]">
              {selectedSource?.name || selectedDataset?.name}
            </span>
          </div>

          {/* View 1: AI Chat & Analysis */}
          <Link
            href={
              isDatabaseRoute
                ? `/workspace/${selectedId}?type=database`
                : `/workspace/${selectedId}`
            }
            onClick={() => onTabChange && onTabChange("chat")}
            className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              activeTab === "chat"
                ? "bg-[#e7f7f1] text-[#10a37f] border border-[#bfe7cf]"
                : "text-[#5f6663] hover:text-[#17191c] hover:bg-[#f7f8f8] border border-transparent"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#10a37f]" />
            <span>AI Copilot Chat</span>
          </Link>

          {/* View 2: Schema / Info */}
          {isDatabaseRoute ? (
            <Link
              href={`/workspace/${selectedId}?type=database&tab=schema`}
              onClick={() => onTabChange && onTabChange("schema")}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                activeTab === "schema" || activeTab === "info"
                  ? "bg-[#e7f7f1] text-[#10a37f] border border-[#bfe7cf]"
                  : "text-[#5f6663] hover:text-[#17191c] hover:bg-[#f7f8f8] border border-transparent"
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-[#10a37f]" />
              <span>Database Schema & Tables</span>
            </Link>
          ) : (
            <Link
              href={`/workspace/${selectedId}?tab=info`}
              onClick={() => onTabChange && onTabChange("info")}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                activeTab === "info"
                  ? "bg-[#e7f7f1] text-[#10a37f] border border-[#bfe7cf]"
                  : "text-[#5f6663] hover:text-[#17191c] hover:bg-[#f7f8f8] border border-transparent"
              }`}
            >
              <Info className="w-3.5 h-3.5 text-[#10a37f]" />
              <span>Dataset Info & Dictionary</span>
            </Link>
          )}
        </div>
      )}

      {/* 4. Footer Engine Status */}
      <div className="p-3 border-t border-[#e6e8e7] bg-[#f7f8f8] text-[10px] text-[#858c89] flex items-center justify-between shrink-0">
        <span className="flex items-center gap-1.5">
          <Database className="w-3 h-3 text-[#10a37f]" />
          <span className="font-medium text-[#5f6663]">
            {isDatabaseRoute
              ? `${selectedSource?.source_type ? selectedSource.source_type.toUpperCase() : "Database"} Live`
              : "DuckDB Engine"}
          </span>
        </span>
        <span className="flex items-center gap-1 text-[#18864b] font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-[#18864b]" />
          <span>{isDatabaseRoute ? "Connected" : "Ready"}</span>
        </span>
      </div>
    </aside>
  );
}
