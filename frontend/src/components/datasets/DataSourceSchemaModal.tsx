"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  X,
  Database,
  Table,
  Columns,
  Search,
  Loader2,
  AlertCircle,
  HardDrive,
  Hash,
  Calendar,
  Type,
  ToggleLeft,
  Server,
  Layers,
} from "lucide-react";
import { DataSource, DataSourceSchema, SchemaColumn, getDataSourceSchema } from "@/lib/sources";

interface DataSourceSchemaModalProps {
  source: DataSource | null;
  isOpen: boolean;
  onClose: () => void;
}

export function DataSourceSchemaModal({
  source,
  isOpen,
  onClose,
}: DataSourceSchemaModalProps) {
  const [schemaData, setSchemaData] = useState<DataSourceSchema | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTableQuery, setSearchTableQuery] = useState("");
  const [selectedTable, setSelectedTable] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && source) {
      setIsLoading(true);
      setError(null);
      setSchemaData(null);
      setSelectedTable(null);
      setSearchTableQuery("");

      getDataSourceSchema(source.id)
        .then((data) => {
          setSchemaData(data);
          // Group tables and select first table by default
          const tables = Array.from(new Set(data.schema.map((c) => c.table_name)));
          if (tables.length > 0) {
            setSelectedTable(tables[0]);
          }
        })
        .catch((err: unknown) => {
          const msg =
            err instanceof Error ? err.message : "Failed to load schema from database";
          setError(msg);
        })
        .finally(() => {
          setIsLoading(false);
        });
    }
  }, [isOpen, source]);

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

  if (!isOpen || !source) return null;

  const activeColumns = selectedTable ? tablesMap.get(selectedTable) || [] : [];

  const getTypeIcon = (dataType: string) => {
    const dt = dataType.toLowerCase();
    if (dt.includes("int") || dt.includes("float") || dt.includes("double") || dt.includes("decimal") || dt.includes("numeric")) {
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="bg-white dark:bg-[#121518] rounded-2xl border border-[#e6e8e7] dark:border-[#20252b] shadow-xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#e6e8e7] dark:border-[#20252b] flex items-center justify-between bg-[#fcfdfd] dark:bg-[#161a1f]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                  {source.name}
                </h2>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#f1f3f2] dark:bg-[#1c2127] text-[#5f6663] dark:text-[#9ca5af] uppercase">
                  {source.source_type}
                </span>
              </div>
              <p className="text-xs text-[#858c89] dark:text-[#9ca5af] flex items-center gap-2 mt-0.5">
                <span>Database: <strong className="text-[#17191c] dark:text-[#f2f4f6]">{source.database_name}</strong></span>
                <span>•</span>
                <span>Host: <strong className="text-[#17191c] dark:text-[#f2f4f6]">{source.host}:{source.port}</strong></span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#858c89] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f1f3f2] dark:hover:bg-[#1c2127] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 flex overflow-hidden min-h-[400px]">
          {isLoading ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16 text-[#858c89] dark:text-[#9ca5af]">
              <Loader2 className="w-6 h-6 animate-spin text-[#10a37f]" />
              <p className="text-xs font-medium">Introspecting live database schema...</p>
            </div>
          ) : error ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-[#381418] text-red-500 dark:text-[#f87171] flex items-center justify-center">
                <AlertCircle className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">Schema Introspection Failed</h3>
              <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] max-w-md">{error}</p>
            </div>
          ) : allTableNames.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 py-16 text-[#858c89] dark:text-[#9ca5af]">
              <Table className="w-8 h-8 stroke-1 text-[#b4b9b7] dark:text-[#4b5563]" />
              <p className="text-xs font-medium">No user tables found in database schema</p>
            </div>
          ) : (
            <>
              {/* Left Column: Tables Sidebar */}
              <div className="w-64 border-r border-[#e6e8e7] dark:border-[#20252b] flex flex-col bg-[#fbfcfc] dark:bg-[#14171b] shrink-0">
                <div className="p-3 border-b border-[#e6e8e7] dark:border-[#20252b]">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search tables..."
                      value={searchTableQuery}
                      onChange={(e) => setSearchTableQuery(e.target.value)}
                      className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-white dark:bg-[#161a1f] placeholder:text-[#858c89] dark:placeholder:text-[#656e77] text-[#17191c] dark:text-[#f2f4f6] focus:outline-none focus:border-[#10a37f]"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
                  <div className="px-2 py-1.5 text-[10px] font-semibold text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider">
                    Tables ({filteredTableNames.length})
                  </div>
                  {filteredTableNames.map((tbl) => {
                    const isSelected = selectedTable === tbl;
                    const colCount = tablesMap.get(tbl)?.length || 0;
                    return (
                      <button
                        key={tbl}
                        onClick={() => setSelectedTable(tbl)}
                        className={`w-full text-left px-2.5 py-2 rounded-lg text-xs font-medium transition flex items-center justify-between cursor-pointer ${
                          isSelected
                            ? "bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] font-semibold"
                            : "text-[#17191c] dark:text-[#f2f4f6] hover:bg-[#f1f3f2] dark:hover:bg-[#1c2127]"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Table className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-[#10a37f]" : "text-[#858c89] dark:text-[#656e77]"}`} />
                          <span className="truncate">{tbl}</span>
                        </div>
                        <span className="text-[10px] text-[#858c89] dark:text-[#9ca5af] shrink-0 px-1.5 py-0.5 bg-black/5 dark:bg-white/10 rounded">
                          {colCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Column schema of selected table */}
              <div className="flex-1 flex flex-col overflow-hidden bg-white dark:bg-[#121518]">
                {selectedTable ? (
                  <>
                    <div className="px-6 py-3.5 border-b border-[#e6e8e7] dark:border-[#20252b] flex items-center justify-between bg-white dark:bg-[#161a1f]">
                      <div className="flex items-center gap-2">
                        <Table className="w-4 h-4 text-[#10a37f] dark:text-[#34d399]" />
                        <h3 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                          Table: <span className="font-mono text-[#10a37f] dark:text-[#34d399]">{selectedTable}</span>
                        </h3>
                      </div>
                      <span className="text-xs text-[#858c89] dark:text-[#9ca5af]">
                        {activeColumns.length} columns introspected
                      </span>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6">
                      <div className="rounded-xl border border-[#e6e8e7] dark:border-[#20252b] overflow-hidden">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-[#f7f8f8] dark:bg-[#161a1f] border-b border-[#e6e8e7] dark:border-[#20252b] text-[#5f6663] dark:text-[#9ca5af] text-[11px] font-semibold">
                              <th className="py-2.5 px-4">#</th>
                              <th className="py-2.5 px-4">Column Name</th>
                              <th className="py-2.5 px-4">Data Type</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#f1f3f2] dark:divide-[#20252b]">
                            {activeColumns.map((col, idx) => (
                              <tr key={`${col.column_name}-${idx}`} className="hover:bg-[#fbfcfc] dark:hover:bg-[#161a1f] transition">
                                <td className="py-2.5 px-4 text-[#858c89] dark:text-[#656e77] text-[11px] font-mono">
                                  {idx + 1}
                                </td>
                                <td className="py-2.5 px-4 font-mono font-medium text-[#17191c] dark:text-[#f2f4f6]">
                                  {col.column_name}
                                </td>
                                <td className="py-2.5 px-4">
                                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#f7f8f8] dark:bg-[#1c2127] border border-[#e6e8e7] dark:border-[#20252b] text-[11px] font-mono text-[#5f6663] dark:text-[#9ca5af]">
                                    {getTypeIcon(col.data_type)}
                                    <span>{col.data_type}</span>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-xs text-[#858c89] dark:text-[#656e77]">
                    Select a table from the list to view its columns
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#e6e8e7] dark:border-[#20252b] bg-[#fcfdfd] dark:bg-[#161a1f] flex items-center justify-between text-xs text-[#858c89] dark:text-[#9ca5af]">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#18864b] dark:bg-[#34d399]" />
            <span>Encrypted credentials · Live schema introspection</span>
          </div>
          <button
            onClick={onClose}
            className="py-1.5 px-4 rounded-lg bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] hover:bg-[#f7f8f8] dark:hover:bg-[#1c2127] text-[#17191c] dark:text-[#f2f4f6] text-xs font-medium cursor-pointer transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
