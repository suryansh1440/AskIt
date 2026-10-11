"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Dataset } from "@/lib/datasets";
import { DatasetCard } from "./DatasetCard";
import { StatusBadge } from "./StatusBadge";
import {
  Search,
  LayoutGrid,
  List as ListIcon,
  Upload,
  FolderOpen,
  Eye,
  Trash2,
  FileSpreadsheet,
  FileText,
  Calendar,
  HardDrive,
  RefreshCw,
  Database,
  Sparkles,
} from "lucide-react";

import { DataSource } from "@/lib/sources";
import { DataSourceCard } from "./DataSourceCard";

interface DatasetListProps {
  datasets: Dataset[];
  dataSources?: DataSource[];
  isLoading: boolean;
  onRefresh: () => void;
  onUploadClick: () => void;
  onConnectDbClick?: () => void;
  onSelectDataset: (dataset: Dataset) => void;
  onDeleteDataset: (dataset: Dataset) => void;
  onViewSourceSchema?: (source: DataSource) => void;
  onDeleteSource?: (source: DataSource) => void;
}

export function DatasetList({
  datasets,
  dataSources = [],
  isLoading,
  onRefresh,
  onUploadClick,
  onConnectDbClick,
  onSelectDataset,
  onDeleteDataset,
  onViewSourceSchema,
  onDeleteSource,
}: DatasetListProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"all" | "files" | "databases">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const filteredDatasets = datasets.filter(
    (d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.original_filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredDataSources = dataSources.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.database_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.host.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalSourcesCount = datasets.length + dataSources.length;

  const formatFileSize = (bytes: number) => {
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

  const renderDataSourcesTable = () => (
    <div className="bg-white dark:bg-[#121518] rounded-xl border border-[#e6e8e7] dark:border-[#20252b] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#f7f8f8] dark:bg-[#161a1f] border-b border-[#e6e8e7] dark:border-[#20252b] text-[#858c89] dark:text-[#9ca5af] uppercase text-[10px] tracking-wider font-semibold">
            <tr>
              <th className="py-3 px-4">Database Name</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Engine</th>
              <th className="py-3 px-4">Host / Port</th>
              <th className="py-3 px-4">Connected</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e6e8e7] dark:divide-[#20252b]">
            {filteredDataSources.map((source) => {
              const isPostgres = source.source_type === "postgresql";
              const isConnected = source.status === "connected";
              return (
                <tr
                  key={source.id}
                  className="hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] transition-colors group"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isPostgres
                            ? "bg-[#ebf3ff] dark:bg-[#0d1d36] text-[#2c6ecb] dark:text-[#60a5fa]"
                            : "bg-[#fff2e8] dark:bg-[#331c0e] text-[#e06612] dark:text-[#f97316]"
                        }`}
                      >
                        <Database className="w-4 h-4" />
                      </div>
                      <div className="truncate max-w-[200px] sm:max-w-xs">
                        <p
                          onClick={() => onViewSourceSchema && onViewSourceSchema(source)}
                          className="font-semibold text-[#17191c] dark:text-[#f2f4f6] hover:text-[#10a37f] dark:hover:text-[#34d399] transition-colors truncate cursor-pointer"
                        >
                          {source.name}
                        </p>
                        <p className="text-[11px] text-[#858c89] dark:text-[#9ca5af] truncate">
                          {source.database_name}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        isConnected
                          ? "bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399] border border-[#bfe7cf] dark:border-[#134230]"
                          : "bg-[#fdebed] dark:bg-[#381418] text-[#c63b43] dark:text-[#f87171] border border-[#fbd5d9] dark:border-[#5a1a20]"
                      }`}
                    >
                      {isConnected ? (
                        <>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#18864b] dark:bg-[#34d399]" />
                          <span>Connected</span>
                        </>
                      ) : (
                        <span>Disconnected</span>
                      )}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-[#17191c] dark:text-[#f2f4f6] font-medium capitalize">
                    {source.source_type}
                  </td>
                  <td className="py-3.5 px-4 text-[#5f6663] dark:text-[#9ca5af] font-mono text-[11px]">
                    {source.host}:{source.port}
                  </td>
                  <td className="py-3.5 px-4 text-[#858c89] dark:text-[#656e77]">
                    {formatDate(source.created_at)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {isConnected && (
                        <button
                          onClick={() => router.push(`/workspace/${source.id}?type=database`)}
                          className="p-1.5 rounded-lg text-[#10a37f] dark:text-[#34d399] hover:bg-[#e7f7f1] dark:hover:bg-[#0d2820] transition-colors cursor-pointer"
                          title="Analyze with AI"
                        >
                          <Sparkles className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => onViewSourceSchema && onViewSourceSchema(source)}
                        className="p-1.5 rounded-lg text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f1f3f2] dark:hover:bg-[#1c2127] transition-colors cursor-pointer"
                        title="Inspect Schema"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteSource && onDeleteSource(source)}
                        className="p-1.5 rounded-lg text-[#858c89] dark:text-[#9ca5af] hover:text-[#c63b43] dark:hover:text-[#f87171] hover:bg-[#fdebed] dark:hover:bg-[#381418] transition-colors cursor-pointer"
                        title="Disconnect Database"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderDatasetsTable = () => (
    <div className="bg-white dark:bg-[#121518] rounded-xl border border-[#e6e8e7] dark:border-[#20252b] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#f7f8f8] dark:bg-[#161a1f] border-b border-[#e6e8e7] dark:border-[#20252b] text-[#858c89] dark:text-[#9ca5af] uppercase text-[10px] tracking-wider font-semibold">
            <tr>
              <th className="py-3 px-4">Dataset Name</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Shape</th>
              <th className="py-3 px-4">Size</th>
              <th className="py-3 px-4">Uploaded</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e6e8e7] dark:divide-[#20252b]">
            {filteredDatasets.map((dataset) => {
              const isCsv = dataset.file_type.toLowerCase() === "csv";
              return (
                <tr
                  key={dataset.id}
                  className="hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] transition-colors group"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isCsv
                            ? "bg-[#edf3ff] dark:bg-[#0d1d36] text-[#3568c8] dark:text-[#60a5fa]"
                            : "bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399]"
                        }`}
                      >
                        {isCsv ? (
                          <FileText className="w-4 h-4" />
                        ) : (
                          <FileSpreadsheet className="w-4 h-4" />
                        )}
                      </div>
                      <div className="truncate max-w-[200px] sm:max-w-xs">
                        <p
                          onClick={() => onSelectDataset(dataset)}
                          className="font-semibold text-[#17191c] dark:text-[#f2f4f6] hover:text-[#10a37f] dark:hover:text-[#34d399] transition-colors truncate cursor-pointer"
                        >
                          {dataset.name}
                        </p>
                        <p className="text-[11px] text-[#858c89] dark:text-[#9ca5af] truncate">
                          {dataset.original_filename}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={dataset.status} />
                  </td>
                  <td className="py-3.5 px-4 text-[#17191c] dark:text-[#f2f4f6] font-medium">
                    {dataset.row_count !== null && dataset.row_count !== undefined
                      ? `${dataset.row_count.toLocaleString()} rows`
                      : "Parsing..."}
                    {dataset.column_count ? ` · ${dataset.column_count} cols` : ""}
                  </td>
                  <td className="py-3.5 px-4 text-[#5f6663] dark:text-[#9ca5af]">
                    {formatFileSize(dataset.size_bytes)}
                  </td>
                  <td className="py-3.5 px-4 text-[#858c89] dark:text-[#656e77]">
                    {formatDate(dataset.created_at)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {dataset.status === "ready" && (
                        <button
                          onClick={() => router.push(`/workspace/${dataset.id}`)}
                          className="p-1.5 rounded-lg text-[#10a37f] dark:text-[#34d399] hover:bg-[#e7f7f1] dark:hover:bg-[#0d2820] transition-colors cursor-pointer"
                          title="Analyze with AI"
                        >
                          <Sparkles className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => onSelectDataset(dataset)}
                        className="p-1.5 rounded-lg text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f1f3f2] dark:hover:bg-[#1c2127] transition-colors cursor-pointer"
                        title="Inspect Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDeleteDataset(dataset)}
                        className="p-1.5 rounded-lg text-[#858c89] dark:text-[#9ca5af] hover:text-[#c63b43] dark:hover:text-[#f87171] hover:bg-[#fdebed] dark:hover:bg-[#381418] transition-colors cursor-pointer"
                        title="Delete Dataset"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Category Tabs: All vs Files vs Live Databases */}
      <div className="flex items-center gap-2 border-b border-[#e6e8e7] dark:border-[#20252b] pb-1">
        <button
          onClick={() => setActiveTab("all")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-2 ${
            activeTab === "all"
              ? "bg-[#10a37f] text-white shadow-2xs font-semibold"
              : "text-[#5f6663] dark:text-[#9ca5af] hover:bg-[#f1f3f2] dark:hover:bg-[#161a1f]"
          }`}
        >
          <FolderOpen className="w-3.5 h-3.5" />
          <span>All Sources</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              activeTab === "all" ? "bg-white/20 text-white" : "bg-[#f1f3f2] dark:bg-[#1c2127] text-[#858c89] dark:text-[#9ca5af]"
            }`}
          >
            {totalSourcesCount}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("files")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-2 ${
            activeTab === "files"
              ? "bg-[#10a37f] text-white shadow-2xs font-semibold"
              : "text-[#5f6663] dark:text-[#9ca5af] hover:bg-[#f1f3f2] dark:hover:bg-[#161a1f]"
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>Spreadsheets & Files</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              activeTab === "files" ? "bg-white/20 text-white" : "bg-[#f1f3f2] dark:bg-[#1c2127] text-[#858c89] dark:text-[#9ca5af]"
            }`}
          >
            {datasets.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("databases")}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer flex items-center gap-2 ${
            activeTab === "databases"
              ? "bg-[#10a37f] text-white shadow-2xs font-semibold"
              : "text-[#5f6663] dark:text-[#9ca5af] hover:bg-[#f1f3f2] dark:hover:bg-[#161a1f]"
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>Live Databases</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full ${
              activeTab === "databases" ? "bg-white/20 text-white" : "bg-[#f1f3f2] dark:bg-[#1c2127] text-[#858c89] dark:text-[#9ca5af]"
            }`}
          >
            {dataSources.length}
          </span>
        </button>
      </div>

      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#121518] p-4 rounded-xl border border-[#e6e8e7] dark:border-[#20252b]">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#858c89] dark:text-[#656e77] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder={
              activeTab === "all"
                ? "Search across all datasets and databases..."
                : activeTab === "files"
                ? "Search datasets by name or file..."
                : "Search databases by name, database, or host..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] placeholder:text-[#858c89] dark:placeholder:text-[#656e77] text-[#17191c] dark:text-[#f2f4f6] focus:outline-none focus:border-[#10a37f] focus:bg-white dark:focus:bg-[#121518] transition-all"
          />
        </div>

        {/* View Toggle & Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            className="p-2 rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] hover:bg-white dark:hover:bg-[#1c2127] text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] transition-colors cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </button>

          <div className="flex items-center p-0.5 rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f]">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === "grid"
                  ? "bg-white dark:bg-[#20252b] text-[#17191c] dark:text-[#f2f4f6] shadow-2xs"
                  : "text-[#858c89] dark:text-[#656e77] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === "table"
                  ? "bg-white dark:bg-[#20252b] text-[#17191c] dark:text-[#f2f4f6] shadow-2xs"
                  : "text-[#858c89] dark:text-[#656e77] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
              }`}
              title="Table View"
            >
              <ListIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Content Rendering based on activeTab */}
      {activeTab === "databases" ? (
        filteredDataSources.length === 0 ? (
          <div className="p-12 rounded-xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] flex flex-col justify-center items-center text-center py-16">
            <div className="w-12 h-12 rounded-xl bg-[#e7f7f1] dark:bg-[#0d2820] flex items-center justify-center text-[#10a37f] dark:text-[#34d399] mb-3">
              <Database className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">
              {searchQuery ? "No matching live databases found" : "No external databases connected yet"}
            </h3>
            <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] mt-1 max-w-sm leading-relaxed">
              {searchQuery
                ? `No databases match your search query "${searchQuery}".`
                : "Connect live PostgreSQL or MySQL databases with encrypted credentials to inspect schemas and execute analytical queries."}
            </p>
            {onConnectDbClick && (
              <button
                onClick={onConnectDbClick}
                className="mt-4 py-2 px-4 rounded-lg bg-[#10a37f] hover:bg-[#0b8f70] text-white text-xs font-medium transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Connect your first database</span>
              </button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDataSources.map((source) => (
              <DataSourceCard
                key={source.id}
                source={source}
                onViewSchema={(s) => onViewSourceSchema && onViewSourceSchema(s)}
                onDelete={(s) => onDeleteSource && onDeleteSource(s)}
              />
            ))}
          </div>
        ) : (
          renderDataSourcesTable()
        )
      ) : activeTab === "files" ? (
        isLoading && datasets.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="p-5 rounded-xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] animate-pulse space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#f1f3f2] dark:bg-[#1c2127]" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-[#f1f3f2] dark:bg-[#1c2127] rounded w-3/4" />
                    <div className="h-3 bg-[#f1f3f2] dark:bg-[#1c2127] rounded w-1/2" />
                  </div>
                </div>
                <div className="h-12 bg-[#f7f8f8] dark:bg-[#161a1f] rounded-lg" />
                <div className="h-4 bg-[#f1f3f2] dark:bg-[#1c2127] rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : filteredDatasets.length === 0 ? (
          <div className="p-12 rounded-xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] flex flex-col justify-center items-center text-center py-16">
            <div className="w-12 h-12 rounded-xl bg-[#f1f3f2] dark:bg-[#1c2127] flex items-center justify-center text-[#5f6663] dark:text-[#9ca5af] mb-3">
              <FolderOpen className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">
              {searchQuery ? "No matching datasets found" : "No datasets uploaded yet"}
            </h3>
            <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] mt-1 max-w-sm leading-relaxed">
              {searchQuery
                ? `No datasets match your search query "${searchQuery}". Try a different term.`
                : "Upload your first Excel (.xlsx, .xls) or CSV spreadsheet to begin automated data analytics."}
            </p>
            {!searchQuery && (
              <button
                onClick={onUploadClick}
                className="mt-4 py-2 px-4 rounded-lg bg-[#10a37f] hover:bg-[#0b8f70] text-white text-xs font-medium transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload your first dataset</span>
              </button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredDatasets.map((dataset) => (
              <DatasetCard
                key={dataset.id}
                dataset={dataset}
                onSelect={onSelectDataset}
                onDelete={onDeleteDataset}
              />
            ))}
          </div>
        ) : (
          renderDatasetsTable()
        )
      ) : (
        /* activeTab === "all" View */
        filteredDatasets.length === 0 && filteredDataSources.length === 0 ? (
          <div className="p-12 rounded-xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] flex flex-col justify-center items-center text-center py-16">
            <div className="w-12 h-12 rounded-xl bg-[#f1f3f2] dark:bg-[#1c2127] flex items-center justify-center text-[#5f6663] dark:text-[#9ca5af] mb-3">
              <FolderOpen className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">
              {searchQuery ? "No matching data sources found" : "No data sources connected yet"}
            </h3>
            <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] mt-1 max-w-sm leading-relaxed">
              {searchQuery
                ? `No sources match "${searchQuery}". Try a different keyword.`
                : "Upload an Excel/CSV file or connect a live database to begin analyzing your data with AI."}
            </p>
            {!searchQuery && (
              <div className="flex items-center gap-3 mt-4">
                <button
                  onClick={onUploadClick}
                  className="py-2 px-4 rounded-lg bg-[#10a37f] hover:bg-[#0b8f70] text-white text-xs font-medium transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Spreadsheet</span>
                </button>
                {onConnectDbClick && (
                  <button
                    onClick={onConnectDbClick}
                    className="py-2 px-4 rounded-lg bg-white dark:bg-[#161a1f] hover:bg-[#f7f8f8] dark:hover:bg-[#1c2127] text-[#17191c] dark:text-[#f2f4f6] border border-[#e6e8e7] dark:border-[#20252b] text-xs font-medium transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>Connect Live DB</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Spreadsheets Section in All view */}
            {filteredDatasets.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#858c89] dark:text-[#9ca5af] flex items-center gap-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#10a37f]" />
                    <span>Spreadsheets & Files ({filteredDatasets.length})</span>
                  </h3>
                </div>

                {viewMode === "grid" ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredDatasets.map((dataset) => (
                      <DatasetCard
                        key={dataset.id}
                        dataset={dataset}
                        onSelect={onSelectDataset}
                        onDelete={onDeleteDataset}
                      />
                    ))}
                  </div>
                ) : (
                  renderDatasetsTable()
                )}
              </div>
            )}

            {/* Live Databases Section in All view */}
            {filteredDataSources.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#858c89] dark:text-[#9ca5af] flex items-center gap-1.5">
                    <Database className="w-3.5 h-3.5 text-[#3b82f6]" />
                    <span>Live Databases ({filteredDataSources.length})</span>
                  </h3>
                </div>

                {viewMode === "grid" ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredDataSources.map((source) => (
                      <DataSourceCard
                        key={source.id}
                        source={source}
                        onViewSchema={(s) => onViewSourceSchema && onViewSourceSchema(s)}
                        onDelete={(s) => onDeleteSource && onDeleteSource(s)}
                      />
                    ))}
                  </div>
                ) : (
                  renderDataSourcesTable()
                )}
              </div>
            )}
          </div>
        )
      )}
    </div>
  );
}
