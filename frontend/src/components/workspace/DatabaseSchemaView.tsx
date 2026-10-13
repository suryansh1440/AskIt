"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  Database,
  Table as TableIcon,
  Search,
  Loader2,
  AlertCircle,
  Hash,
  Calendar,
  Type,
  ToggleLeft,
  Server,
  Sparkles,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { DataSource, DataSourceSchema, SchemaColumn, getDataSourceSchema } from "@/lib/sources";
import apiClient from "@/lib/apiClient";

interface DatabaseSchemaViewProps {
  sourceId: string;
  onAskQuestion?: (question: string) => void;
}

export default function DatabaseSchemaView({
  sourceId,
  onAskQuestion,
}: DatabaseSchemaViewProps) {
  const [source, setSource] = useState<DataSource | null>(null);
  const [schemaData, setSchemaData] = useState<DataSourceSchema | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTableQuery, setSearchTableQuery] = useState("");
  const [searchColumnQuery, setSearchColumnQuery] = useState("");
  const [selectedTable, setSelectedTable] = useState<string | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [srcRes, schema] = await Promise.all([
        apiClient.get<DataSource>(`/sources/${sourceId}`),
        getDataSourceSchema(sourceId),
      ]);
      setSource(srcRes.data);
      setSchemaData(schema);

      const tables = Array.from(new Set(schema.schema.map((c) => c.table_name)));
      if (tables.length > 0) {
        setSelectedTable(tables[0]);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to load database schema";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (sourceId) {
      loadData();
    }
  }, [sourceId]);

  // Group columns by table_name
  const tablesMap = useMemo(() => {
    if (!schemaData?.schema) return new Map<string, SchemaColumn[]>();
    const map = new Map<string, SchemaColumn[]>();
    for (const col of schemaData.schema) {
      const existing = map.get(col.table_name) || [];
      existing.push(col);
      map.set(col.table_name, existing);
    }
    return map;
  }, [schemaData]);

  const allTableNames = useMemo(() => {
    return Array.from(tablesMap.keys());
  }, [tablesMap]);

  const filteredTableNames = useMemo(() => {
    if (!searchTableQuery) return allTableNames;
    return allTableNames.filter((t) =>
      t.toLowerCase().includes(searchTableQuery.toLowerCase())
    );
  }, [allTableNames, searchTableQuery]);

  const activeColumns = useMemo(() => {
    if (!selectedTable) return [];
    const cols = tablesMap.get(selectedTable) || [];
    if (!searchColumnQuery) return cols;
    return cols.filter((c) =>
      c.column_name.toLowerCase().includes(searchColumnQuery.toLowerCase()) ||
      c.data_type.toLowerCase().includes(searchColumnQuery.toLowerCase())
    );
  }, [tablesMap, selectedTable, searchColumnQuery]);

  const getTypeIcon = (dataType: string) => {
    const dt = dataType.toLowerCase();
    if (
      dt.includes("int") ||
      dt.includes("float") ||
      dt.includes("double") ||
      dt.includes("decimal") ||
      dt.includes("numeric")
    ) {
      return <Hash className="w-3.5 h-3.5 text-blue-500" />;
    }
    if (dt.includes("date") || dt.includes("time") || dt.includes("timestamp")) {
      return <Calendar className="w-3.5 h-3.5 text-amber-500" />;
    }
    if (dt.includes("bool")) {
      return <ToggleLeft className="w-3.5 h-3.5 text-emerald-500" />;
    }
    return <Type className="w-3.5 h-3.5 text-purple-500" />;
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-xs text-[#858c89] dark:text-[#9ca5af] gap-2.5 h-full">
        <Loader2 className="w-6 h-6 animate-spin text-[#10a37f]" />
        <span>Introspecting live database catalog...</span>
      </div>
    );
  }

  if (error || !source) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center h-full">
        <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 flex items-center justify-center mb-3">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6] mb-1">
          Unable to inspect database schema
        </h3>
        <p className="text-xs text-[#858c89] dark:text-[#9ca5af] max-w-md mb-4">{error || "Database details not found."}</p>
        <button
          onClick={loadData}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f7f8f8] dark:bg-[#161a1f] hover:bg-[#e6e8e7] dark:hover:bg-[#20252b] text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] border border-[#e6e8e7] dark:border-[#20252b] transition cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry Introspection</span>
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-[#f7f8f8] dark:bg-[#0c0e10] overflow-hidden">
      {/* Top Header */}
      <div className="h-16 px-6 border-b border-[#e6e8e7] dark:border-[#20252b] bg-[#ffffff] dark:bg-[#121518] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">{source.name}</h2>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#edf3ff] dark:bg-[#0d1d36] text-[#3568c8] dark:text-[#60a5fa] uppercase font-mono border border-[#c6daf8] dark:border-[#1a365d]">
                {source.source_type}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#18864b] dark:text-[#34d399] font-medium ml-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#18864b] dark:bg-[#34d399] animate-pulse" />
                <span>Live Connection</span>
              </span>
            </div>
            <p className="text-[11px] text-[#858c89] dark:text-[#9ca5af] flex items-center gap-2 mt-0.5">
              <span>Database: <strong className="text-[#5f6663] dark:text-[#c4cbd4]">{source.database_name}</strong></span>
              <span>•</span>
              <span>Host: <strong className="text-[#5f6663] dark:text-[#c4cbd4]">{source.host}:{source.port}</strong></span>
              <span>•</span>
              <span>Tables: <strong className="text-[#5f6663] dark:text-[#c4cbd4]">{allTableNames.length}</strong></span>
              <span>•</span>
              <span>Total Columns: <strong className="text-[#5f6663] dark:text-[#c4cbd4]">{schemaData?.schema.length || 0}</strong></span>
            </p>
          </div>
        </div>

        <button
          onClick={loadData}
          title="Refresh schema"
          className="p-1.5 text-[#858c89] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] rounded-lg border border-[#e6e8e7] dark:border-[#20252b] transition cursor-pointer flex items-center gap-1.5 text-xs font-medium px-2.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Schema</span>
        </button>
      </div>

      {/* Main Dual-Panel Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Table List */}
        <div className="w-64 border-r border-[#e6e8e7] dark:border-[#20252b] bg-[#ffffff] dark:bg-[#121518] flex flex-col shrink-0">
          <div className="p-3 border-b border-[#e6e8e7] dark:border-[#20252b]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTableQuery}
                onChange={(e) => setSearchTableQuery(e.target.value)}
                placeholder="Search tables..."
                className="w-full bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-xs text-[#17191c] dark:text-[#f2f4f6] placeholder-[#858c89] dark:placeholder-[#656e77] rounded-lg pl-8 pr-2.5 py-1.5 focus:outline-none focus:border-[#10a37f] transition"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
            <div className="px-2 py-1 flex items-center justify-between text-[11px] font-semibold text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider">
              <span>Tables</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#f1f3f2] dark:bg-[#1c2127] text-[#5f6663] dark:text-[#9ca5af] font-normal">
                {filteredTableNames.length}
              </span>
            </div>

            {filteredTableNames.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#858c89] dark:text-[#656e77]">
                {searchTableQuery ? "No matching tables" : "No tables found"}
              </div>
            ) : (
              filteredTableNames.map((table) => {
                const cols = tablesMap.get(table) || [];
                const isSelected = selectedTable === table;
                return (
                  <button
                    key={table}
                    onClick={() => setSelectedTable(table)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs transition flex items-center justify-between group cursor-pointer ${
                      isSelected
                        ? "bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] font-medium border border-[#bfe7cf] dark:border-[#134230]"
                        : "text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] border border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <TableIcon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-[#10a37f] dark:text-[#34d399]" : "text-[#858c89] dark:text-[#656e77]"}`} />
                      <span className="truncate">{table}</span>
                    </div>
                    <span className="text-[10px] text-[#858c89] dark:text-[#656e77] shrink-0 font-mono">
                      {cols.length} cols
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Selected Table Columns */}
        <div className="flex-1 flex flex-col bg-[#ffffff] dark:bg-[#121518] overflow-hidden">
          {selectedTable ? (
            <>
              {/* Table Header Bar */}
              <div className="p-4 border-b border-[#e6e8e7] dark:border-[#20252b] bg-[#fcfdfd] dark:bg-[#161a1f] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <TableIcon className="w-4 h-4 text-[#10a37f] dark:text-[#34d399]" />
                  <span className="text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6] font-mono">
                    {selectedTable}
                  </span>
                  <span className="text-[11px] text-[#858c89] dark:text-[#9ca5af]">
                    ({(tablesMap.get(selectedTable) || []).length} columns)
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="relative w-56">
                    <Search className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchColumnQuery}
                      onChange={(e) => setSearchColumnQuery(e.target.value)}
                      placeholder="Filter columns..."
                      className="w-full bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] text-xs text-[#17191c] dark:text-[#f2f4f6] placeholder-[#858c89] dark:placeholder-[#656e77] rounded-lg pl-8 pr-2.5 py-1 focus:outline-none focus:border-[#10a37f] transition"
                    />
                  </div>

                  {onAskQuestion && (
                    <button
                      onClick={() => onAskQuestion(`What are the key statistics and row count of table ${selectedTable}?`)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] hover:bg-[#d8f2e7] dark:hover:bg-[#134230] border border-[#bfe7cf] dark:border-[#134230] text-xs font-medium transition cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Ask AI About This Table</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Columns Table */}
              <div className="flex-1 overflow-auto custom-scrollbar">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#f7f8f8] dark:bg-[#161a1f] sticky top-0 z-10 border-b border-[#e6e8e7] dark:border-[#20252b]">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold text-[#5f6663] dark:text-[#9ca5af] text-[11px] uppercase tracking-wider">
                        #
                      </th>
                      <th className="py-2.5 px-4 font-semibold text-[#5f6663] dark:text-[#9ca5af] text-[11px] uppercase tracking-wider">
                        Column Name
                      </th>
                      <th className="py-2.5 px-4 font-semibold text-[#5f6663] dark:text-[#9ca5af] text-[11px] uppercase tracking-wider">
                        Data Type
                      </th>
                      <th className="py-2.5 px-4 font-semibold text-[#5f6663] dark:text-[#9ca5af] text-[11px] uppercase tracking-wider text-right">
                        Quick Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f3f2] dark:divide-[#20252b]">
                    {activeColumns.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-xs text-[#858c89] dark:text-[#656e77]">
                          No columns match your filter.
                        </td>
                      </tr>
                    ) : (
                      activeColumns.map((col, idx) => (
                        <tr key={idx} className="hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] transition-colors">
                          <td className="py-2.5 px-4 text-[#858c89] dark:text-[#656e77] font-mono text-[11px] w-12">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4 font-medium text-[#17191c] dark:text-[#f2f4f6]">
                            <div className="flex items-center gap-2">
                              {getTypeIcon(col.data_type)}
                              <span className="font-mono">{col.column_name}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-4">
                            <span className="px-2 py-0.5 rounded bg-[#f1f3f2] dark:bg-[#1c2127] text-[#5f6663] dark:text-[#9ca5af] font-mono text-[11px] uppercase">
                              {col.data_type}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            {onAskQuestion && (
                              <button
                                onClick={() =>
                                  onAskQuestion(
                                    `What are the most common values and distribution for column ${col.column_name} in table ${selectedTable}?`
                                  )
                                }
                                className="inline-flex items-center gap-1 text-[11px] text-[#858c89] dark:text-[#9ca5af] hover:text-[#10a37f] dark:hover:text-[#34d399] transition cursor-pointer font-medium"
                              >
                                <span>Inspect Values</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[#858c89] dark:text-[#656e77]">
              <TableIcon className="w-8 h-8 text-[#858c89] dark:text-[#656e77] mb-2" />
              <span>Select a table from the left to view its schema columns.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
