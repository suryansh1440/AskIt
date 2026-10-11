"use client";

import React from "react";
import {
  Database,
  FileSpreadsheet,
  Cpu,
  Layers,
  BarChart3,
  Server,
  Zap,
} from "lucide-react";

export default function IntegrationsGrid() {
  const integrations = [
    {
      name: "DuckDB",
      role: "Columnar OLAP Engine",
      description: "Sub-second analytical queries on in-memory vectorized columnar storage.",
      badge: "In-Memory OLAP",
      badgeColor: "bg-[#fff4df] text-[#b35c00] border-[#fed7aa]",
      icon: Zap,
      iconColor: "text-[#b35c00]",
      iconBg: "bg-[#fff4df]",
    },
    {
      name: "PostgreSQL",
      role: "Relational Database",
      description: "Direct connection pool with automated schema introspection and foreign key joins.",
      badge: "Production Pool",
      badgeColor: "bg-[#edf3ff] text-[#3568c8] border-[#c6daf8]",
      icon: Database,
      iconColor: "text-[#3568c8]",
      iconBg: "bg-[#edf3ff]",
    },
    {
      name: "MySQL",
      role: "Relational Database",
      description: "Read-only isolation, dialect date formatting, and AST query validation.",
      badge: "Dialect-Safe",
      badgeColor: "bg-[#edf3ff] text-[#2563eb] border-[#bfdbfe]",
      icon: Server,
      iconColor: "text-[#2563eb]",
      iconBg: "bg-[#edf3ff]",
    },
    {
      name: "Excel & CSV",
      role: "Flat File Ingestion",
      description: "Automated schema inference and chunked conversion into Apache Parquet format.",
      badge: "Spreadsheets",
      badgeColor: "bg-[#eaf7ef] text-[#18864b] border-[#bfe7cf]",
      icon: FileSpreadsheet,
      iconColor: "text-[#18864b]",
      iconBg: "bg-[#eaf7ef]",
    },
    {
      name: "Apache ECharts",
      role: "Visualization Engine",
      description: "Client-side interactive charts with pan, zoom, tooltip crosshairs, and table sync.",
      badge: "Dynamic Charts",
      badgeColor: "bg-[#fdf2f4] text-[#c63b43] border-[#fbd5d8]",
      icon: BarChart3,
      iconColor: "text-[#c63b43]",
      iconBg: "bg-[#fdf2f4]",
    },
    {
      name: "LangGraph",
      role: "Multi-Agent Orchestrator",
      description: "Stateful agent nodes for routing, schema RAG, SQL generation, and narrative synthesis.",
      badge: "7-Node State Machine",
      badgeColor: "bg-[#e7f7f1] text-[#10a37f] border-[#bfe7cf]",
      icon: Cpu,
      iconColor: "text-[#10a37f]",
      iconBg: "bg-[#e7f7f1]",
    },
  ];

  return (
    <section id="integrations" className="py-20 px-6 max-w-6xl mx-auto w-full border-t border-[#e6e8e7] dark:border-[#20252b]">
      {/* Section Header */}
      <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#f1f3f2] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-[#5f6663] dark:text-[#9ca5af] text-xs font-medium">
          <Layers className="w-3.5 h-3.5 text-[#10a37f] dark:text-[#34d399]" />
          <span>Ecosystem & Engines</span>
        </div>
        <h2 className="text-3xl sm:text-4xl font-semibold text-[#17191c] dark:text-[#f2f4f6] tracking-tight">
          Native connectors for your entire data stack.
        </h2>
        <p className="text-sm sm:text-base text-[#5f6663] dark:text-[#9ca5af] leading-relaxed">
          From flat spreadsheets to distributed production clusters, AskIt interfaces directly without brittle transformations.
        </p>
      </div>

      {/* Grid of Integrations */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {integrations.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.name}
              className="p-5 rounded-2xl bg-white dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] hover:border-[#10a37f]/40 dark:hover:border-[#10a37f]/40 hover:shadow-[0_4px_20px_rgb(0,0,0,0.04)] transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3.5">
                  <div className={`w-9 h-9 rounded-xl ${item.iconBg} ${item.iconColor} flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                </div>

                <h3 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                  {item.name}
                </h3>
                <p className="text-[11px] font-medium text-[#858c89] dark:text-[#9ca5af] mt-0.5">
                  {item.role}
                </p>
                <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] mt-2 leading-relaxed">
                  {item.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
