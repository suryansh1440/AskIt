"use client";

import React, { useState, useEffect } from "react";
import apiClient from "@/lib/apiClient";
import { Dataset } from "@/types/workspace";
import {
  Layers,
  Search,
  Loader2,
  Database,
  Hash,
  Calendar,
  Tag,
  CheckCircle2,
} from "lucide-react";

interface SchemaColumn {
  name: string;
  type: string;
  null_percentage?: number;
  unique_percentage?: number;
  sample_values?: string[];
  semantic_role?: string;
  aggregation?: string;
}

interface SchemaViewProps {
  dataset: Dataset;
}

export default function SchemaView({ dataset }: SchemaViewProps) {
  const [columns, setColumns] = useState<SchemaColumn[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([
      apiClient.get(`/datasets/${dataset.id}/profile`).catch(() => null),
      apiClient.get(`/datasets/${dataset.id}/semantic`).catch(() => null),
    ])
      .then(([profileRes, semanticRes]) => {
        const profileCols: any[] = profileRes?.data?.columns || [];
        const semanticCols: any[] = semanticRes?.data?.columns || [];

        const merged: SchemaColumn[] = profileCols.map((pc) => {
          const sem = semanticCols.find((sc) => sc.name === pc.name);
          return {
            name: pc.name,
            type: pc.inferred_type || pc.data_type || "TEXT",
            null_percentage: pc.null_percentage,
            unique_percentage: pc.unique_percentage,
            sample_values: pc.sample_values || [],
            semantic_role: sem?.column_type || "dimension",
            aggregation: sem?.aggregation || "none",
          };
        });

        // If no profile columns, fallback to semantic columns
        if (merged.length === 0 && semanticCols.length > 0) {
          setColumns(
            semanticCols.map((sc) => ({
              name: sc.name,
              type: sc.data_type || "TEXT",
              semantic_role: sc.column_type,
              aggregation: sc.aggregation,
            }))
          );
        } else {
          setColumns(merged);
        }
      })
      .catch((err) => console.error("Failed to load schema:", err))
      .finally(() => setLoading(false));
  }, [dataset.id]);

  const filteredColumns = columns.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-[#f7f8f8] dark:bg-[#0c0e10] overflow-hidden">
      {/* Top Bar */}
      <div className="h-14 px-6 border-b border-[#e6e8e7] dark:border-[#20252b] bg-[#ffffff] dark:bg-[#121518] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <Layers className="w-4 h-4 text-[#10a37f]" />
          <div>
            <h2 className="text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6]">
              Schema & Dictionary: {dataset.name}
            </h2>
            <p className="text-[11px] text-[#858c89] dark:text-[#9ca5af]">
              {columns.length} columns defined in semantic model
            </p>
          </div>
        </div>

        <div className="relative w-64">
          <Search className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search columns..."
            className="w-full bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-xs text-[#17191c] dark:text-[#f2f4f6] placeholder-[#858c89] dark:placeholder-[#656e77] rounded-lg pl-8 pr-3 py-1.5 focus:outline-none focus:border-[#10a37f] transition"
          />
        </div>
      </div>

      {/* Columns Table */}
      <div className="flex-1 overflow-auto bg-[#ffffff] dark:bg-[#121518] custom-scrollbar">
        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center text-xs text-[#858c89] dark:text-[#9ca5af] gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-[#10a37f]" />
            <span>Loading schema dictionary...</span>
          </div>
        ) : filteredColumns.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-xs text-[#858c89] dark:text-[#9ca5af]">
            No columns found.
          </div>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#f7f8f8] dark:bg-[#161a1f] sticky top-0 z-10 border-b border-[#e6e8e7] dark:border-[#20252b]">
              <tr>
                <th className="py-2.5 px-4 font-semibold text-[#5f6663] dark:text-[#9ca5af] text-[11px] uppercase tracking-wider">
                  Column Name
                </th>
                <th className="py-2.5 px-4 font-semibold text-[#5f6663] dark:text-[#9ca5af] text-[11px] uppercase tracking-wider">
                  Type
                </th>
                <th className="py-2.5 px-4 font-semibold text-[#5f6663] dark:text-[#9ca5af] text-[11px] uppercase tracking-wider">
                  Semantic Role
                </th>
                <th className="py-2.5 px-4 font-semibold text-[#5f6663] dark:text-[#9ca5af] text-[11px] uppercase tracking-wider">
                  Null %
                </th>
                <th className="py-2.5 px-4 font-semibold text-[#5f6663] dark:text-[#9ca5af] text-[11px] uppercase tracking-wider">
                  Unique %
                </th>
                <th className="py-2.5 px-4 font-semibold text-[#5f6663] dark:text-[#9ca5af] text-[11px] uppercase tracking-wider">
                  Sample Values
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f3f2] dark:divide-[#20252b]">
              {filteredColumns.map((col, idx) => (
                <tr key={idx} className="hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] transition-colors">
                  <td className="py-3 px-4 font-medium text-[#17191c] dark:text-[#f2f4f6]">
                    {col.name}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-1.5 py-0.5 rounded bg-[#f1f3f2] dark:bg-[#1c2127] text-[#5f6663] dark:text-[#9ca5af] font-mono text-[10px] uppercase">
                      {col.type}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                        col.semantic_role === "metric"
                          ? "bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399] border-[#bfe7cf] dark:border-[#134230]"
                          : col.semantic_role === "temporal"
                          ? "bg-[#edf3ff] dark:bg-[#0d1d36] text-[#3568c8] dark:text-[#60a5fa] border-[#c6daf8] dark:border-[#1a365d]"
                          : "bg-[#f7f8f8] dark:bg-[#161a1f] text-[#5f6663] dark:text-[#9ca5af] border-[#e6e8e7] dark:border-[#20252b]"
                      }`}
                    >
                      {col.semantic_role}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-[#5f6663] dark:text-[#9ca5af]">
                    {col.null_percentage !== undefined
                      ? `${col.null_percentage.toFixed(1)}%`
                      : "0%"}
                  </td>
                  <td className="py-3 px-4 text-[#5f6663] dark:text-[#9ca5af]">
                    {col.unique_percentage !== undefined
                      ? `${col.unique_percentage.toFixed(1)}%`
                      : "-"}
                  </td>
                  <td className="py-3 px-4 text-[#858c89] dark:text-[#656e77] max-w-xs truncate">
                    {col.sample_values && col.sample_values.length > 0
                      ? col.sample_values.slice(0, 3).join(", ")
                      : "None"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
