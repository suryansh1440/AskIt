"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useDatasetStore } from "@/store/useDatasetStore";
import { useDataSourceStore } from "@/store/useDataSourceStore";
import { useChatStore } from "@/store/useChatStore";
import { Dataset } from "@/types/workspace";
import {
  FileSpreadsheet,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  Database,
  Info,
  Layers,
  MessageSquare,
  Plus,
  Trash2,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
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

  const {
    getThreads,
    getChatState,
    switchThread,
    createNewThread,
    deleteThread,
  } = useChatStore();

  const [sidebarThreadToDelete, setSidebarThreadToDelete] = useState<string | null>(null);
  const [isDeletingThread, setIsDeletingThread] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isDatabasesCollapsed, setIsDatabasesCollapsed] = useState(false);
  const [isFilesCollapsed, setIsFilesCollapsed] = useState(false);

  // Restore collapsed preferences
  useEffect(() => {
    try {
      const saved = localStorage.getItem("askit_sidebar_collapsed");
      if (saved !== null) setIsCollapsed(saved === "true");

      const dbSaved = localStorage.getItem("askit_databases_collapsed");
      if (dbSaved !== null) setIsDatabasesCollapsed(dbSaved === "true");

      const filesSaved = localStorage.getItem("askit_files_collapsed");
      if (filesSaved !== null) setIsFilesCollapsed(filesSaved === "true");
    } catch {}
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("askit_sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  };

  const toggleDatabases = () => {
    setIsDatabasesCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("askit_databases_collapsed", String(next));
      } catch {}
      return next;
    });
  };

  const toggleFiles = () => {
    setIsFilesCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("askit_files_collapsed", String(next));
      } catch {}
      return next;
    });
  };

  // Keyboard shortcut Ctrl+B / Cmd+B for entire sidebar collapse
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        toggleCollapse();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    fetchDatasets();
    fetchDataSources();
  }, [fetchDatasets, fetchDataSources]);

  const handleRefresh = () => {
    fetchDatasets();
    fetchDataSources();
  };

  const selectedDataset = !isDatabaseRoute
    ? datasets.find((d) => d.id === selectedId)
    : null;
  const selectedSource = isDatabaseRoute
    ? dataSources.find((s) => s.id === selectedId)
    : null;

  const totalCount = datasets.length + dataSources.length;
  const isLoading = loadingDatasets && loadingSources;

  // Active source threads
  const activeThreads = selectedId ? getThreads(selectedId) : [];
  const currentChatState = selectedId ? getChatState(selectedId) : null;
  const activeConversationId = currentChatState?.conversationId || null;

  const handleConfirmDeleteThread = async (
    threadId: string,
    e: React.MouseEvent
  ) => {
    e.stopPropagation();
    if (!selectedId || isDeletingThread) return;
    setIsDeletingThread(true);
    try {
      await deleteThread(selectedId, threadId, isDatabaseRoute);
      setSidebarThreadToDelete(null);
    } catch (err) {
      console.error("Failed to delete thread from sidebar:", err);
    } finally {
      setIsDeletingThread(false);
    }
  };

  return (
    <aside
      className={`relative shrink-0 h-full transition-[width] duration-300 ease-in-out select-none ${
        isCollapsed
          ? "w-0 border-r-0"
          : "w-72 border-r border-[#e6e8e7] bg-[#ffffff]"
      }`}
    >
      {/* ── Clipping Container matching sidebar width ── */}
      <div className="w-full h-full overflow-hidden">
        {/* Fixed 72 (288px) width container so internal layout never wraps/squishes during animation */}
        <div
          className={`w-72 h-full flex flex-col transition-opacity duration-200 ${
            isCollapsed ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        >
          {/* 1. Top Header: Title & Refresh Button */}
          <div className="px-3 py-2.5 border-b border-[#e6e8e7] flex items-center justify-between shrink-0 bg-[#ffffff]">
            <span className="text-[11px] font-semibold text-[#858c89] uppercase tracking-wider">
              Data Sources ({totalCount})
            </span>
            <button
              onClick={handleRefresh}
              title="Refresh files and databases"
              className="p-1 text-[#858c89] hover:text-[#17191c] hover:bg-[#f7f8f8] rounded-md border border-[#e6e8e7] transition cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  loadingDatasets || loadingSources ? "animate-spin" : ""
                }`}
              />
            </button>
          </div>

          {/* 2. Main Scrollable List with Collapsible Databases and Files */}
          <div className="flex-1 overflow-y-auto px-2 py-3 space-y-3 custom-scrollbar">
            {isLoading && totalCount === 0 ? (
              <div className="p-4 text-center text-[#858c89] text-xs flex items-center justify-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10a37f]" />
                <span>Loading sources...</span>
              </div>
            ) : null}

            {/* SECTION A: CONNECTED DATABASES (COLLAPSIBLE) */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={toggleDatabases}
                className="w-full px-2 py-1.5 flex items-center justify-between text-[11px] font-semibold text-[#858c89] hover:text-[#17191c] hover:bg-[#f7f8f8] rounded-md transition cursor-pointer uppercase tracking-wider group"
              >
                <span className="flex items-center gap-1.5">
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#858c89] group-hover:text-[#17191c] transition-transform duration-200 ${
                      isDatabasesCollapsed ? "-rotate-90" : ""
                    }`}
                  />
                  <Database className="w-3 h-3 text-[#3568c8]" />
                  <span>Databases</span>
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#f1f3f2] text-[#5f6663] font-normal font-mono">
                  {dataSources.length}
                </span>
              </button>

              {!isDatabasesCollapsed && (
                <div className="space-y-1 pt-0.5">
                  {dataSources.length === 0 ? (
                    <div className="px-3 py-2 text-center text-[#858c89] text-xs bg-[#fbfcfc] rounded-lg border border-dashed border-[#e6e8e7]">
                      No databases connected
                    </div>
                  ) : (
                    dataSources.map((source) => {
                      const isSelected = selectedId === source.id && isDatabaseRoute;
                      const isPostgres = source.source_type === "postgresql";

                      return (
                        <div key={source.id} className="space-y-1">
                          <Link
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

                          {/* Sub-tree for selected database */}
                          {isSelected && (
                            <div className="ml-3 pl-2.5 border-l-2 border-[#bfe7cf] py-1 space-y-1.5 mt-1 mb-2 animate-in fade-in-50 duration-150">
                              {/* Views toggle (Chat vs Schema) */}
                              <div className="flex items-center gap-1 bg-[#f4f5f5] p-0.5 rounded-lg text-[10px]">
                                <Link
                                  href={`/workspace/${source.id}?type=database`}
                                  onClick={() => onTabChange && onTabChange("chat")}
                                  className={`flex-1 flex items-center justify-center gap-1 py-1 rounded-md font-medium transition ${
                                    activeTab === "chat"
                                      ? "bg-white text-[#10a37f] shadow-2xs font-semibold"
                                      : "text-[#5f6663] hover:text-[#17191c]"
                                  }`}
                                >
                                  <Sparkles className="w-2.5 h-2.5 text-[#10a37f]" />
                                  <span>Chat</span>
                                  {activeThreads.length > 0 && (
                                    <span className="text-[9px] px-1 py-0.2 rounded-full bg-[#f1f3f2] text-[#10a37f] font-mono">
                                      {activeThreads.length}
                                    </span>
                                  )}
                                </Link>
                                <Link
                                  href={`/workspace/${source.id}?type=database&tab=schema`}
                                  onClick={() => onTabChange && onTabChange("schema")}
                                  className={`flex-1 flex items-center justify-center gap-1 py-1 rounded-md font-medium transition ${
                                    activeTab === "schema" || activeTab === "info"
                                      ? "bg-white text-[#10a37f] shadow-2xs font-semibold"
                                      : "text-[#5f6663] hover:text-[#17191c]"
                                  }`}
                                >
                                  <Layers className="w-2.5 h-2.5 text-[#10a37f]" />
                                  <span>Schema</span>
                                </Link>
                              </div>

                              {/* Active Threads Tree */}
                              {activeTab === "chat" && (
                                <div className="space-y-1 pt-0.5">
                                  <div className="flex items-center justify-between px-1 text-[9.5px] font-semibold text-[#858c89] uppercase tracking-wider">
                                    <span>Threads</span>
                                    <button
                                      type="button"
                                      onClick={() => createNewThread(source.id)}
                                      title="Start new thread"
                                      className="text-[#10a37f] hover:text-[#0b8f70] flex items-center gap-0.5 font-medium cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" />
                                      <span>New</span>
                                    </button>
                                  </div>

                                  {activeThreads.length === 0 ? (
                                    <div className="px-1.5 py-1 text-[10px] text-[#858c89] italic">
                                      No saved threads yet
                                    </div>
                                  ) : (
                                    <div className="space-y-0.5 max-h-48 overflow-y-auto custom-scrollbar">
                                      {activeThreads.map((t) => {
                                        const isThreadActive = t.id === activeConversationId;
                                        const isConfirming = sidebarThreadToDelete === t.id;

                                        return (
                                          <div
                                            key={t.id}
                                            onClick={() => !isConfirming && switchThread(source.id, t.id)}
                                            className={`group flex items-center justify-between px-2 py-1 rounded-md text-[11px] cursor-pointer transition ${
                                              isThreadActive
                                                ? "bg-[#e7f7f1] text-[#10a37f] font-medium"
                                                : "text-[#5f6663] hover:text-[#17191c] hover:bg-[#f7f8f8]"
                                            }`}
                                          >
                                            <div className="flex items-center gap-1.5 min-w-0 flex-1 pr-1">
                                              <MessageSquare className="w-2.5 h-2.5 shrink-0 opacity-70" />
                                              <span className="truncate">{t.title || "Untitled Thread"}</span>
                                            </div>

                                            <div className="shrink-0 flex items-center">
                                              {isConfirming ? (
                                                <div
                                                  className="flex items-center gap-1 bg-white p-0.5 rounded shadow-2xs border border-red-200"
                                                  onClick={(e) => e.stopPropagation()}
                                                >
                                                  <button
                                                    type="button"
                                                    onClick={(e) => handleConfirmDeleteThread(t.id, e)}
                                                    disabled={isDeletingThread}
                                                    className="px-1.5 py-0.2 bg-red-600 hover:bg-red-700 text-white text-[9px] rounded font-medium"
                                                  >
                                                    Del
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      setSidebarThreadToDelete(null);
                                                    }}
                                                    className="text-[#858c89] hover:text-[#17191c]"
                                                  >
                                                    <X className="w-2.5 h-2.5" />
                                                  </button>
                                                </div>
                                              ) : (
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSidebarThreadToDelete(t.id);
                                                  }}
                                                  title="Delete thread"
                                                  className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-600 text-[#858c89] transition"
                                                >
                                                  <Trash2 className="w-2.5 h-2.5" />
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* SECTION B: UPLOADED FILES & DATASETS (COLLAPSIBLE) */}
            <div className="space-y-1">
              <button
                type="button"
                onClick={toggleFiles}
                className="w-full px-2 py-1.5 flex items-center justify-between text-[11px] font-semibold text-[#858c89] hover:text-[#17191c] hover:bg-[#f7f8f8] rounded-md transition cursor-pointer uppercase tracking-wider group"
              >
                <span className="flex items-center gap-1.5">
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#858c89] group-hover:text-[#17191c] transition-transform duration-200 ${
                      isFilesCollapsed ? "-rotate-90" : ""
                    }`}
                  />
                  <FileSpreadsheet className="w-3 h-3 text-[#18864b]" />
                  <span>Files</span>
                </span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#f1f3f2] text-[#5f6663] font-normal font-mono">
                  {datasets.length}
                </span>
              </button>

              {!isFilesCollapsed && (
                <div className="space-y-1 pt-0.5">
                  {datasets.length === 0 ? (
                    <div className="px-3 py-2 text-center text-[#858c89] text-xs bg-[#fbfcfc] rounded-lg border border-dashed border-[#e6e8e7]">
                      No files uploaded
                    </div>
                  ) : (
                    datasets.map((ds) => {
                      const isSelected = selectedId === ds.id && !isDatabaseRoute;
                      const isCsv = ds.file_type?.toLowerCase() === "csv";

                      return (
                        <div key={ds.id} className="space-y-1">
                          <Link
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

                          {/* Sub-tree for selected file */}
                          {isSelected && (
                            <div className="ml-3 pl-2.5 border-l-2 border-[#bfe7cf] py-1 space-y-1.5 mt-1 mb-2 animate-in fade-in-50 duration-150">
                              {/* Views toggle (Chat vs Dictionary) */}
                              <div className="flex items-center gap-1 bg-[#f4f5f5] p-0.5 rounded-lg text-[10px]">
                                <Link
                                  href={`/workspace/${ds.id}`}
                                  onClick={() => onTabChange && onTabChange("chat")}
                                  className={`flex-1 flex items-center justify-center gap-1 py-1 rounded-md font-medium transition ${
                                    activeTab === "chat"
                                      ? "bg-white text-[#10a37f] shadow-2xs font-semibold"
                                      : "text-[#5f6663] hover:text-[#17191c]"
                                  }`}
                                >
                                  <Sparkles className="w-2.5 h-2.5 text-[#10a37f]" />
                                  <span>Chat</span>
                                  {activeThreads.length > 0 && (
                                    <span className="text-[9px] px-1 py-0.2 rounded-full bg-[#f1f3f2] text-[#10a37f] font-mono">
                                      {activeThreads.length}
                                    </span>
                                  )}
                                </Link>
                                <Link
                                  href={`/workspace/${ds.id}?tab=info`}
                                  onClick={() => onTabChange && onTabChange("info")}
                                  className={`flex-1 flex items-center justify-center gap-1 py-1 rounded-md font-medium transition ${
                                    activeTab === "info"
                                      ? "bg-white text-[#10a37f] shadow-2xs font-semibold"
                                      : "text-[#5f6663] hover:text-[#17191c]"
                                  }`}
                                >
                                  <Info className="w-2.5 h-2.5 text-[#10a37f]" />
                                  <span>Info</span>
                                </Link>
                              </div>

                              {/* Active Threads Tree */}
                              {activeTab === "chat" && (
                                <div className="space-y-1 pt-0.5">
                                  <div className="flex items-center justify-between px-1 text-[9.5px] font-semibold text-[#858c89] uppercase tracking-wider">
                                    <span>Threads</span>
                                    <button
                                      type="button"
                                      onClick={() => createNewThread(ds.id)}
                                      title="Start new thread"
                                      className="text-[#10a37f] hover:text-[#0b8f70] flex items-center gap-0.5 font-medium cursor-pointer"
                                    >
                                      <Plus className="w-3 h-3" />
                                      <span>New</span>
                                    </button>
                                  </div>

                                  {activeThreads.length === 0 ? (
                                    <div className="px-1.5 py-1 text-[10px] text-[#858c89] italic">
                                      No saved threads yet
                                    </div>
                                  ) : (
                                    <div className="space-y-0.5 max-h-48 overflow-y-auto custom-scrollbar">
                                      {activeThreads.map((t) => {
                                        const isThreadActive = t.id === activeConversationId;
                                        const isConfirming = sidebarThreadToDelete === t.id;

                                        return (
                                          <div
                                            key={t.id}
                                            onClick={() => !isConfirming && switchThread(ds.id, t.id)}
                                            className={`group flex items-center justify-between px-2 py-1 rounded-md text-[11px] cursor-pointer transition ${
                                              isThreadActive
                                                ? "bg-[#e7f7f1] text-[#10a37f] font-medium"
                                                : "text-[#5f6663] hover:text-[#17191c] hover:bg-[#f7f8f8]"
                                            }`}
                                          >
                                            <div className="flex items-center gap-1.5 min-w-0 flex-1 pr-1">
                                              <MessageSquare className="w-2.5 h-2.5 shrink-0 opacity-70" />
                                              <span className="truncate">{t.title || "Untitled Thread"}</span>
                                            </div>

                                            <div className="shrink-0 flex items-center">
                                              {isConfirming ? (
                                                <div
                                                  className="flex items-center gap-1 bg-white p-0.5 rounded shadow-2xs border border-red-200"
                                                  onClick={(e) => e.stopPropagation()}
                                                >
                                                  <button
                                                    type="button"
                                                    onClick={(e) => handleConfirmDeleteThread(t.id, e)}
                                                    disabled={isDeletingThread}
                                                    className="px-1.5 py-0.2 bg-red-600 hover:bg-red-700 text-white text-[9px] rounded font-medium"
                                                  >
                                                    Del
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      setSidebarThreadToDelete(null);
                                                    }}
                                                    className="text-[#858c89] hover:text-[#17191c]"
                                                  >
                                                    <X className="w-2.5 h-2.5" />
                                                  </button>
                                                </div>
                                              ) : (
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSidebarThreadToDelete(t.id);
                                                  }}
                                                  title="Delete thread"
                                                  className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-600 text-[#858c89] transition"
                                                >
                                                  <Trash2 className="w-2.5 h-2.5" />
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Collapse / Expand Arrow Button on Border ── */}
      <button
        type="button"
        onClick={toggleCollapse}
        title={isCollapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"}
        aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        className={`absolute top-1/2 -translate-y-1/2 z-40 w-6 h-6 rounded-full bg-white border border-[#d0d5d3] text-[#5f6663] hover:text-[#10a37f] hover:border-[#10a37f] shadow-sm hover:shadow-md flex items-center justify-center transition-all duration-200 cursor-pointer hover:scale-110 active:scale-95 ${
          isCollapsed ? "left-2" : "-right-3"
        }`}
      >
        {isCollapsed ? (
          <ChevronRight className="w-3.5 h-3.5 transition-transform duration-200" />
        ) : (
          <ChevronLeft className="w-3.5 h-3.5 transition-transform duration-200" />
        )}
      </button>
    </aside>
  );
}
