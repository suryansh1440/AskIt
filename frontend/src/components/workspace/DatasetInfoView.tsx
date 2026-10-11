"use client";

import React, { useState, useEffect } from "react";
import { Dataset } from "@/types/workspace";
import {
  DataProfile,
  SemanticLayer,
  SemanticColumn,
  SemanticColumnType,
  AggregationType,
  getDatasetProfile,
  getSemanticLayer,
  updateSemanticLayer,
  aiEnrichSemanticLayer,
} from "@/lib/datasets";
import { StatusBadge } from "@/components/datasets/StatusBadge";
import {
  Info,
  Activity,
  Sparkles,
  Check,
  CheckCircle2,
  Copy,
  AlertTriangle,
  Loader2,
  Save,
  Wand2,
  Hash,
  Layers,
  HardDrive,
  Calendar,
  Search,
  ArrowRight,
  MessageSquare,
} from "lucide-react";

interface DatasetInfoViewProps {
  dataset: Dataset;
  activeSubTab?: "overview" | "profile" | "semantic";
  onSubTabChange?: (tab: "overview" | "profile" | "semantic") => void;
  onAskQuestion?: (question: string) => void;
}

export default function DatasetInfoView({
  dataset,
  activeSubTab = "overview",
  onSubTabChange,
  onAskQuestion,
}: DatasetInfoViewProps) {
  const [currentTab, setCurrentTab] = useState<"overview" | "profile" | "semantic">(activeSubTab);
  const [copied, setCopied] = useState(false);
  const [columnSearch, setColumnSearch] = useState("");

  // Profile State
  const [profile, setProfile] = useState<DataProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Semantic Layer State
  const [semanticLayer, setSemanticLayer] = useState<SemanticLayer | null>(null);
  const [editableColumns, setEditableColumns] = useState<SemanticColumn[]>([]);
  const [sampleQuestions, setSampleQuestions] = useState<string[]>([]);
  const [loadingSemantic, setLoadingSemantic] = useState(false);
  const [savingSemantic, setSavingSemantic] = useState(false);
  const [enrichingAI, setEnrichingAI] = useState(false);
  const [semanticError, setSemanticError] = useState<string | null>(null);
  const [semanticSavedSuccess, setSemanticSavedSuccess] = useState(false);
  const [aiSuccessMsg, setAiSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setCurrentTab(activeSubTab);
  }, [activeSubTab]);

  const handleTabSwitch = (tab: "overview" | "profile" | "semantic") => {
    setCurrentTab(tab);
    if (onSubTabChange) onSubTabChange(tab);
  };

  useEffect(() => {
    if (dataset && dataset.status === "ready") {
      setLoadingProfile(true);
      setProfileError(null);
      getDatasetProfile(dataset.id)
        .then((data) => setProfile(data))
        .catch((err) => {
          setProfile(null);
          setProfileError(err.response?.data?.detail || "Profiling data not available.");
        })
        .finally(() => setLoadingProfile(false));

      setLoadingSemantic(true);
      setSemanticError(null);
      getSemanticLayer(dataset.id)
        .then((data) => {
          setSemanticLayer(data);
          setEditableColumns(data.columns || []);
          setSampleQuestions(data.sample_questions || []);
        })
        .catch((err) => {
          setSemanticLayer(null);
          setEditableColumns([]);
          setSampleQuestions([]);
          setSemanticError(err.response?.data?.detail || "Semantic layer not available.");
        })
        .finally(() => setLoadingSemantic(false));
    }
  }, [dataset.id, dataset.status]);

  const handleCopyId = () => {
    navigator.clipboard.writeText(dataset.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleColumnChange = (index: number, field: keyof SemanticColumn, value: any) => {
    const updated = [...editableColumns];
    updated[index] = {
      ...updated[index],
      [field]: value,
    };
    setEditableColumns(updated);
  };

  const handleAliasesChange = (index: number, rawAliases: string) => {
    const aliases = rawAliases
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    handleColumnChange(index, "aliases", aliases);
  };

  const handleAIEnrich = async () => {
    setEnrichingAI(true);
    setSemanticError(null);
    setAiSuccessMsg(null);
    try {
      const enriched = await aiEnrichSemanticLayer(dataset.id);
      setSemanticLayer(enriched);
      setEditableColumns(enriched.columns || []);
      setSampleQuestions(enriched.sample_questions || []);
      setAiSuccessMsg("✨ AI Copilot analyzed sample rows and enriched definitions, aliases, & sample questions!");
      setTimeout(() => setAiSuccessMsg(null), 6000);
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "AI enrichment failed. Please ensure OPENAI_API_KEY is configured in backend/.env.";
      setSemanticError(errorMsg);
    } finally {
      setEnrichingAI(false);
    }
  };

  const handleSaveSemantic = async () => {
    setSavingSemantic(true);
    setSemanticSavedSuccess(false);
    try {
      const verifiedCols = editableColumns.map((c) => ({
        ...c,
        is_verified: true,
      }));
      const updated = await updateSemanticLayer(dataset.id, verifiedCols, sampleQuestions);
      setSemanticLayer(updated);
      setEditableColumns(updated.columns || []);
      setSampleQuestions(updated.sample_questions || []);
      setSemanticSavedSuccess(true);
      setTimeout(() => setSemanticSavedSuccess(false), 3000);
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        "Failed to update semantic layer.";
      setSemanticError(errorMsg);
    } finally {
      setSavingSemantic(false);
    }
  };

  const allColumnsVerified =
    editableColumns.length > 0 && editableColumns.every((col) => col.is_verified);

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
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const filteredProfileColumns = profile?.columns?.filter((col) =>
    col.name.toLowerCase().includes(columnSearch.toLowerCase())
  ) || [];

  return (
    <div className="flex-1 flex flex-col h-full bg-[#f7f8f8] dark:bg-[#0c0e10] overflow-hidden">
      {/* Top Tab Bar (Exact Image 2) */}
      <div className="h-14 px-6 border-b border-[#e6e8e7] dark:border-[#20252b] bg-[#ffffff] dark:bg-[#121518] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-6 h-full text-xs font-medium">
          <button
            onClick={() => handleTabSwitch("overview")}
            className={`h-full border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              currentTab === "overview"
                ? "border-[#10a37f] text-[#10a37f] font-semibold"
                : "border-transparent text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span>Dataset Overview</span>
          </button>

          <button
            onClick={() => handleTabSwitch("profile")}
            className={`h-full border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              currentTab === "profile"
                ? "border-[#10a37f] text-[#10a37f] font-semibold"
                : "border-transparent text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Data Health & Columns</span>
            {profile?.warnings && profile.warnings.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#fff4df] dark:bg-[#38220f] text-[#a96800] dark:text-[#fbb847] text-[10px] font-bold flex items-center justify-center border border-[#fde1b0] dark:border-[#523315]">
                {profile.warnings.length}
              </span>
            )}
          </button>

          <button
            onClick={() => handleTabSwitch("semantic")}
            className={`h-full border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              currentTab === "semantic"
                ? "border-[#10a37f] text-[#10a37f] font-semibold"
                : "border-transparent text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Semantic Dictionary</span>
            {allColumnsVerified ? (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold border bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399] border-[#bfe7cf] dark:border-[#134230]">
                Verified
              </span>
            ) : editableColumns.length > 0 ? (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold border bg-[#edf3ff] dark:bg-[#0d1d36] text-[#3568c8] dark:text-[#60a5fa] border-[#c6daf8] dark:border-[#1a365d]">
                Auto
              </span>
            ) : null}
          </button>
        </div>

        {/* Dataset Header Tag */}
        <div className="hidden sm:flex items-center gap-2 text-xs text-[#858c89] dark:text-[#656e77]">
          <span className="font-medium text-[#17191c] dark:text-[#f2f4f6]">{dataset.name}</span>
          <span>•</span>
          <span className="uppercase font-mono text-[10px]">{dataset.file_type}</span>
        </div>
      </div>

      {/* Main Tab Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {/* Tab 1: Dataset Overview */}
        {currentTab === "overview" && (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] shadow-xs">
                <span className="text-[11px] text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider font-semibold block">
                  Status
                </span>
                <div className="mt-2">
                  <StatusBadge status={dataset.status} />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] shadow-xs">
                <span className="text-[11px] text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider font-semibold block">
                  Total Rows
                </span>
                <p className="text-2xl font-semibold text-[#17191c] dark:text-[#f2f4f6] mt-1">
                  {dataset.row_count != null ? dataset.row_count.toLocaleString() : "—"}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] shadow-xs">
                <span className="text-[11px] text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider font-semibold block">
                  Columns
                </span>
                <p className="text-2xl font-semibold text-[#17191c] dark:text-[#f2f4f6] mt-1">
                  {dataset.column_count != null ? dataset.column_count : "—"}
                </p>
              </div>
            </div>

            {/* Properties Detail Box */}
            <div className="p-5 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] shadow-xs space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#858c89] dark:text-[#9ca5af]">
                Dataset Properties
              </h3>

              <div className="divide-y divide-[#f1f3f2] dark:divide-[#20252b] text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-1.5 text-[#5f6663] dark:text-[#9ca5af]">
                    <Hash className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77]" />
                    Dataset ID
                  </span>
                  <div className="flex items-center gap-1.5 font-mono text-[#17191c] dark:text-[#f2f4f6]">
                    <span>{dataset.id}</span>
                    <button
                      onClick={handleCopyId}
                      className="p-1 rounded text-[#858c89] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f1f3f2] dark:hover:bg-[#1c2127] transition cursor-pointer"
                      title="Copy full UUID"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-[#18864b] dark:text-[#34d399]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-1.5 text-[#5f6663] dark:text-[#9ca5af]">
                    <Layers className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77]" />
                    Format
                  </span>
                  <span className="uppercase font-semibold text-[#17191c] dark:text-[#f2f4f6] px-2 py-0.5 rounded bg-[#f1f3f2] dark:bg-[#1c2127] text-[11px]">
                    {dataset.file_type}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-1.5 text-[#5f6663] dark:text-[#9ca5af]">
                    <HardDrive className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77]" />
                    File Size
                  </span>
                  <span className="font-medium text-[#17191c] dark:text-[#f2f4f6]">
                    {formatFileSize(dataset.size_bytes)}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-1.5 text-[#5f6663] dark:text-[#9ca5af]">
                    <Calendar className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77]" />
                    Uploaded
                  </span>
                  <span className="font-medium text-[#17191c] dark:text-[#f2f4f6]">
                    {formatDate(dataset.created_at)}
                  </span>
                </div>
              </div>
            </div>

            {/* Sample Analytical Questions */}
            {sampleQuestions.length > 0 && (
              <div className="p-5 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#10a37f]" />
                  <h3 className="text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                    Recommended Questions for this Dataset
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {sampleQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => onAskQuestion && onAskQuestion(q)}
                      className="group text-left p-3 rounded-lg bg-[#f7f8f8] dark:bg-[#161a1f] hover:bg-[#e7f7f1] dark:hover:bg-[#0d2820] border border-[#e6e8e7] dark:border-[#20252b] hover:border-[#10a37f] dark:hover:border-[#134230] transition flex items-start justify-between gap-2 cursor-pointer"
                    >
                      <span className="text-xs text-[#17191c] dark:text-[#f2f4f6] group-hover:text-[#10a37f] dark:group-hover:text-[#34d399] leading-snug">
                        {q}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#858c89] group-hover:text-[#10a37f] dark:group-hover:text-[#34d399] shrink-0 mt-0.5" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Data Health & Columns */}
        {currentTab === "profile" && (
          <div className="max-w-5xl mx-auto space-y-4">
            {loadingProfile ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-[#5f6663] dark:text-[#9ca5af]">
                <Loader2 className="w-5 h-5 animate-spin text-[#10a37f]" />
                <span>Analyzing data profile and statistical quality...</span>
              </div>
            ) : profileError ? (
              <div className="p-6 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] text-center py-10">
                <p className="text-xs text-[#5f6663] dark:text-[#9ca5af]">{profileError}</p>
              </div>
            ) : profile ? (
              <>
                {/* Health Warnings / Clean Alert */}
                {profile.warnings && profile.warnings.length > 0 ? (
                  <div className="p-4 rounded-xl bg-[#fff4df] dark:bg-[#38220f] border border-[#fde1b0] dark:border-[#523315] space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#a96800] dark:text-[#fbb847]">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Data Quality Observations</span>
                    </div>
                    <ul className="text-xs text-[#824f00] dark:text-[#fde1b0] space-y-1 pl-6 list-disc">
                      {profile.warnings.map((w, idx) => (
                        <li key={idx}>{w}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#eaf7ef] dark:bg-[#0d2820] border border-[#bfe7cf] dark:border-[#134230] flex items-center gap-2 text-xs text-[#18864b] dark:text-[#34d399]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Clean data shape: zero high nulls or duplicate rows detected.</span>
                  </div>
                )}

                {/* Filter and Table Toolbar */}
                <div className="flex items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="w-3.5 h-3.5 text-[#858c89] dark:text-[#656e77] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={columnSearch}
                      onChange={(e) => setColumnSearch(e.target.value)}
                      placeholder="Search columns..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-[#ffffff] dark:bg-[#161a1f] placeholder-[#858c89] dark:placeholder-[#656e77] text-[#17191c] dark:text-[#f2f4f6] focus:outline-none focus:border-[#10a37f]"
                    />
                  </div>
                  <span className="text-xs text-[#858c89] dark:text-[#9ca5af]">
                    {filteredProfileColumns.length} of {profile.columns.length} columns
                  </span>
                </div>

                {/* Profile Columns Table */}
                <div className="border border-[#e6e8e7] dark:border-[#20252b] rounded-xl overflow-hidden bg-white dark:bg-[#121518] shadow-2xs">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#f7f8f8] dark:bg-[#161a1f] border-b border-[#e6e8e7] dark:border-[#20252b] text-[#858c89] dark:text-[#9ca5af] uppercase text-[10px] tracking-wider font-semibold">
                        <tr>
                          <th className="py-2.5 px-3.5">Column</th>
                          <th className="py-2.5 px-3.5">Type</th>
                          <th className="py-2.5 px-3.5">Missing</th>
                          <th className="py-2.5 px-3.5">Unique</th>
                          <th className="py-2.5 px-3.5">Sample / Range</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e6e8e7] dark:divide-[#20252b]">
                        {filteredProfileColumns.map((col) => (
                          <tr key={col.name} className="hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] transition-colors">
                            <td className="py-2.5 px-3.5 font-medium text-[#17191c] dark:text-[#f2f4f6]">
                              <div className="flex items-center gap-1.5">
                                <span>{col.name}</span>
                                {col.is_likely_numeric_metric && (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399] border border-[#bfe7cf] dark:border-[#134230]">
                                    metric
                                  </span>
                                )}
                                {col.is_likely_date && (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[#edf3ff] dark:bg-[#0d1d36] text-[#3568c8] dark:text-[#60a5fa] border border-[#c6daf8] dark:border-[#1a365d]">
                                    date
                                  </span>
                                )}
                                {col.is_likely_id && (
                                  <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[#f1f3f2] dark:bg-[#1c2127] text-[#5f6663] dark:text-[#9ca5af] border border-[#e6e8e7] dark:border-[#20252b]">
                                    id
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-3.5">
                              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#f1f3f2] dark:bg-[#1c2127] text-[#5f6663] dark:text-[#9ca5af]">
                                {col.dtype}
                              </span>
                            </td>
                            <td className="py-2.5 px-3.5">
                              {col.null_count > 0 ? (
                                <span className="text-[#a96800] dark:text-[#fbb847] font-medium">
                                  {col.null_count} ({col.null_pct}%)
                                </span>
                              ) : (
                                <span className="text-[#858c89] dark:text-[#656e77]">0%</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3.5 text-[#17191c] dark:text-[#f2f4f6]">
                              {col.unique_count.toLocaleString()}
                            </td>
                            <td className="py-2.5 px-3.5">
                              {col.min_value && col.max_value ? (
                                <span className="text-[#5f6663] dark:text-[#9ca5af] text-[11px]">
                                  {col.min_value} → {col.max_value}
                                </span>
                              ) : col.top_values && col.top_values.length > 0 ? (
                                <span
                                  className="text-[#858c89] dark:text-[#9ca5af] text-[11px] truncate max-w-[240px] block"
                                  title={col.top_values.join(", ")}
                                >
                                  {col.top_values.slice(0, 3).join(", ")}
                                  {col.top_values.length > 3 ? "..." : ""}
                                </span>
                              ) : (
                                <span className="text-[#858c89] dark:text-[#656e77]">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}

        {/* Tab 3: Semantic Dictionary */}
        {currentTab === "semantic" && (
          <div className="max-w-5xl mx-auto space-y-4">
            {loadingSemantic ? (
              <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-[#5f6663] dark:text-[#9ca5af]">
                <Loader2 className="w-5 h-5 animate-spin text-[#10a37f]" />
                <span>Extracting semantic dictionary and business metrics...</span>
              </div>
            ) : semanticError && !semanticLayer ? (
              <div className="p-6 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] text-center py-10">
                <p className="text-xs text-[#5f6663] dark:text-[#9ca5af]">{semanticError}</p>
              </div>
            ) : (
              <>
                {/* Semantic Header Controls */}
                <div className="p-4 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] space-y-3 shadow-xs">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#10a37f]" />
                      <h3 className="text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                        AI & Business Semantic Definitions
                      </h3>
                      {allColumnsVerified ? (
                        <span className="flex items-center gap-1 text-[11px] font-medium text-[#18864b] dark:text-[#34d399] bg-[#eaf7ef] dark:bg-[#0d2820] border border-[#bfe7cf] dark:border-[#134230] px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-[#3568c8] dark:text-[#60a5fa] bg-[#edf3ff] dark:bg-[#0d1d36] border border-[#c6daf8] dark:border-[#1a365d] px-2 py-0.5 rounded-full">
                          Auto-Heuristics Active
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAIEnrich}
                        disabled={enrichingAI || savingSemantic}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#10a37f] dark:text-[#34d399] bg-[#e7f7f1] dark:bg-[#0d2820] hover:bg-[#d1f2e5] dark:hover:bg-[#134230] border border-[#a6e6d1] dark:border-[#1e5842] transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {enrichingAI ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Wand2 className="w-3.5 h-3.5" />
                        )}
                        <span>Auto-Enrich with AI</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveSemantic}
                        disabled={savingSemantic || enrichingAI}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#10a37f] hover:bg-[#0b8f70] transition flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
                      >
                        {savingSemantic ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        <span>Save & Verify Dictionary</span>
                      </button>
                    </div>
                  </div>

                  {aiSuccessMsg && (
                    <div className="p-2.5 rounded-lg bg-[#edf3ff] dark:bg-[#0d1d36] border border-[#c6daf8] dark:border-[#1a365d] text-xs text-[#2352b2] dark:text-[#93c5fd] flex items-center gap-1.5 animate-in fade-in">
                      <Sparkles className="w-3.5 h-3.5 text-[#3568c8] dark:text-[#60a5fa] shrink-0" />
                      <span>{aiSuccessMsg}</span>
                    </div>
                  )}

                  {semanticSavedSuccess && (
                    <div className="p-2 rounded-lg bg-[#eaf7ef] dark:bg-[#0d2820] border border-[#bfe7cf] dark:border-[#134230] text-xs text-[#18864b] dark:text-[#34d399] flex items-center gap-1.5 animate-in fade-in">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Semantic definitions successfully saved and verified!</span>
                    </div>
                  )}

                  <p className="text-xs text-[#5f6663] dark:text-[#9ca5af]">
                    Review how AskIt interprets each column for natural language queries and analytical charts.
                  </p>
                </div>

                {/* Semantic Table */}
                <div className="border border-[#e6e8e7] dark:border-[#20252b] rounded-xl overflow-hidden bg-white dark:bg-[#121518] shadow-2xs">
                  <div className="w-full overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[700px]">
                      <thead className="bg-[#f7f8f8] dark:bg-[#161a1f] border-b border-[#e6e8e7] dark:border-[#20252b] text-[#858c89] dark:text-[#9ca5af] uppercase text-[10px] tracking-wider font-semibold">
                        <tr>
                          <th className="py-3 px-3 w-1/6">Column</th>
                          <th className="py-3 px-3 w-1/6">Semantic Role</th>
                          <th className="py-3 px-3 w-1/6">Aggregation</th>
                          <th className="py-3 px-3 w-1/4">Aliases (Synonyms)</th>
                          <th className="py-3 px-3 w-1/4">Description</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e6e8e7] dark:divide-[#20252b]">
                        {editableColumns.map((col, idx) => (
                          <tr key={col.name} className="hover:bg-[#fcfdfd] dark:hover:bg-[#161a1f] transition-colors align-top">
                            <td className="py-3 px-3">
                              <div className="font-semibold font-mono text-[#17191c] dark:text-[#f2f4f6] text-xs truncate">
                                {col.name}
                              </div>
                            </td>

                            <td className="py-3 px-3">
                              <select
                                value={col.column_type}
                                onChange={(e) =>
                                  handleColumnChange(idx, "column_type", e.target.value as SemanticColumnType)
                                }
                                className="w-full bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-xs text-[#17191c] dark:text-[#f2f4f6] rounded-md px-2 py-1 focus:outline-none focus:border-[#10a37f]"
                              >
                                <option value="dimension">Dimension</option>
                                <option value="metric">Metric</option>
                                <option value="date">Date</option>
                                <option value="identifier">Identifier</option>
                                <option value="text">Text</option>
                              </select>
                            </td>

                            <td className="py-3 px-3">
                              <select
                                value={col.aggregation}
                                onChange={(e) =>
                                  handleColumnChange(idx, "aggregation", e.target.value as AggregationType)
                                }
                                className="w-full bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-xs text-[#17191c] dark:text-[#f2f4f6] rounded-md px-2 py-1 focus:outline-none focus:border-[#10a37f]"
                              >
                                <option value="none">None</option>
                                <option value="sum">Sum</option>
                                <option value="avg">Average</option>
                                <option value="count">Count</option>
                                <option value="min">Min</option>
                                <option value="max">Max</option>
                              </select>
                            </td>

                            <td className="py-3 px-3">
                              <input
                                type="text"
                                value={(col.aliases || []).join(", ")}
                                onChange={(e) => handleAliasesChange(idx, e.target.value)}
                                placeholder="comma separated..."
                                className="w-full bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-xs text-[#17191c] dark:text-[#f2f4f6] placeholder-[#858c89] dark:placeholder-[#656e77] rounded-md px-2 py-1 focus:outline-none focus:border-[#10a37f]"
                              />
                            </td>

                            <td className="py-3 px-3">
                              <input
                                type="text"
                                value={col.description || ""}
                                onChange={(e) => handleColumnChange(idx, "description", e.target.value)}
                                placeholder="Business description..."
                                className="w-full bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-xs text-[#17191c] dark:text-[#f2f4f6] placeholder-[#858c89] dark:placeholder-[#656e77] rounded-md px-2 py-1 focus:outline-none focus:border-[#10a37f]"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
