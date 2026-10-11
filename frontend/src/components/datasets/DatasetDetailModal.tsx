"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  DatasetDetail,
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
import { StatusBadge } from "./StatusBadge";
import {
  X,
  FileSpreadsheet,
  FileText,
  Download,
  Trash2,
  Copy,
  Check,
  Calendar,
  Layers,
  HardDrive,
  Hash,
  Activity,
  AlertTriangle,
  Info,
  Loader2,
  Sparkles,
  Save,
  CheckCircle2,
  Wand2,
  HelpCircle,
} from "lucide-react";

interface DatasetDetailModalProps {
  dataset: DatasetDetail | null;
  isOpen: boolean;
  onClose: () => void;
  onDelete: (id: string) => void;
}

export function DatasetDetailModal({
  dataset,
  isOpen,
  onClose,
  onDelete,
}: DatasetDetailModalProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"overview" | "profile" | "semantic">("overview");
  const [copied, setCopied] = useState(false);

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
    if (isOpen && dataset && dataset.status === "ready") {
      // Load Profile
      setLoadingProfile(true);
      setProfileError(null);
      getDatasetProfile(dataset.id)
        .then((data) => {
          setProfile(data);
          setProfileError(null);
        })
        .catch((err) => {
          setProfile(null);
          setProfileError(
            err.response?.data?.detail || "Profile not available yet."
          );
        })
        .finally(() => {
          setLoadingProfile(false);
        });

      // Load Semantic Layer
      setLoadingSemantic(true);
      setSemanticError(null);
      getSemanticLayer(dataset.id)
        .then((data) => {
          setSemanticLayer(data);
          setEditableColumns(data.columns || []);
          setSampleQuestions(data.sample_questions || []);
          setSemanticError(null);
        })
        .catch((err) => {
          setSemanticLayer(null);
          setEditableColumns([]);
          setSampleQuestions([]);
          setSemanticError(
            err.response?.data?.detail || "Semantic layer not available."
          );
        })
        .finally(() => {
          setLoadingSemantic(false);
        });
    } else {
      setProfile(null);
      setProfileError(null);
      setSemanticLayer(null);
      setEditableColumns([]);
      setSampleQuestions([]);
      setSemanticError(null);
      setAiSuccessMsg(null);
    }
  }, [isOpen, dataset]);

  if (!isOpen || !dataset) return null;

  const handleCopyId = () => {
    navigator.clipboard.writeText(dataset.id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleColumnChange = (
    index: number,
    field: keyof SemanticColumn,
    value: string | boolean | string[]
  ) => {
    const updated = [...editableColumns];
    updated[index] = {
      ...updated[index],
      [field]: value,
      is_verified: true,
    };
    setEditableColumns(updated);
  };

  const handleAliasesChange = (index: number, text: string) => {
    const aliases = text
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    handleColumnChange(index, "aliases", aliases);
  };

  const handleAIEnrich = async () => {
    if (!dataset) return;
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
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || "AI enrichment failed. Please ensure OPENAI_API_KEY is configured in backend/.env.";
      setSemanticError(errorMsg);
    } finally {
      setEnrichingAI(false);
    }
  };

  const handleSaveSemantic = async () => {
    if (!dataset) return;
    setSavingSemantic(true);
    setSemanticSavedSuccess(false);
    try {
      // Mark all columns as verified upon save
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
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || "Failed to update semantic layer.";
      setSemanticError(errorMsg);
    } finally {
      setSavingSemantic(false);
    }
  };

  const allColumnsVerified =
    editableColumns.length > 0 &&
    editableColumns.every((col) => col.is_verified);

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
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const isCsv = dataset.file_type.toLowerCase() === "csv";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#121518] rounded-2xl shadow-xl border border-[#e6e8e7] dark:border-[#20252b] w-full max-w-6xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#e6e8e7] dark:border-[#20252b]">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-lg bg-[#e7f7f1] dark:bg-[#0d2820] text-[#10a37f] dark:text-[#34d399] flex items-center justify-center shrink-0">
              {isCsv ? (
                <FileText className="w-5 h-5 text-[#3568c8] dark:text-[#60a5fa]" />
              ) : (
                <FileSpreadsheet className="w-5 h-5 text-[#10a37f] dark:text-[#34d399]" />
              )}
            </div>
            <div className="truncate">
              <h2 className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6] truncate">
                {dataset.name}
              </h2>
              <p className="text-xs text-[#858c89] dark:text-[#9ca5af] truncate">
                {dataset.original_filename}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {dataset.status === "ready" && (
              <button
                onClick={() => {
                  onClose();
                  router.push(`/workspace/${dataset.id}`);
                }}
                className="py-1.5 px-3 rounded-lg bg-[#10a37f] hover:bg-[#0b8f70] text-white text-xs font-medium transition flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Analyze with AI</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#858c89] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f1f3f2] dark:hover:bg-[#1a1f26] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 border-b border-[#e6e8e7] dark:border-[#20252b] bg-[#f7f8f8] dark:bg-[#161a1f] flex items-center gap-4 text-xs font-medium">
          <button
            onClick={() => setActiveTab("overview")}
            className={`py-3 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${activeTab === "overview"
                ? "border-[#10a37f] text-[#10a37f] dark:text-[#34d399]"
                : "border-transparent text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
              }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span>Dataset Overview</span>
          </button>
          <button
            onClick={() => setActiveTab("profile")}
            className={`py-3 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${activeTab === "profile"
                ? "border-[#10a37f] text-[#10a37f] dark:text-[#34d399]"
                : "border-transparent text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6]"
              }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Data Health & Columns</span>
            {profile?.warnings && profile.warnings.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#fff4df] dark:bg-[#2b1f0c] text-[#a96800] dark:text-[#f5a742] text-[10px] font-bold flex items-center justify-center border border-[#fde1b0] dark:border-[#523d14]">
                {profile.warnings.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("semantic")}
            className={`py-3 border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${activeTab === "semantic"
                ? "border-[#10a37f] text-[#10a37f] dark:text-[#34d399]"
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
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold border bg-[#edf3ff] dark:bg-[#132238] text-[#3568c8] dark:text-[#60a5fa] border-[#c6daf8] dark:border-[#1e3a5f]">
                Auto
              </span>
            ) : null}
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {activeTab === "overview" && (
            <>
              {/* Status & Quick Stats */}
              <div className="grid grid-cols-3 gap-3 p-3.5 bg-[#f7f8f8] dark:bg-[#161a1f] rounded-xl border border-[#e6e8e7] dark:border-[#20252b]">
                <div>
                  <p className="text-[11px] text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider font-medium">
                    Status
                  </p>
                  <div className="mt-1">
                    <StatusBadge status={dataset.status} />
                  </div>
                </div>
                <div>
                  <p className="text-[11px] text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider font-medium">
                    Rows
                  </p>
                  <p className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6] mt-1">
                    {dataset.row_count !== null
                      ? dataset.row_count.toLocaleString()
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#858c89] dark:text-[#9ca5af] uppercase tracking-wider font-medium">
                    Columns
                  </p>
                  <p className="text-sm font-semibold text-[#17191c] dark:text-[#f2f4f6] mt-1">
                    {dataset.column_count !== null ? dataset.column_count : "—"}
                  </p>
                </div>
              </div>

              {/* Detailed Property List */}
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-[#f1f3f2] dark:border-[#20252b]">
                  <span className="flex items-center gap-1.5 text-[#5f6663] dark:text-[#9ca5af]">
                    <Hash className="w-3.5 h-3.5 text-[#858c89] dark:text-[#9ca5af]" />
                    Dataset UUID
                  </span>
                  <div className="flex items-center gap-1.5 font-mono text-[#17191c] dark:text-[#f2f4f6]">
                    <span>{dataset.id}</span>
                    <button
                      onClick={handleCopyId}
                      className="p-1 rounded text-[#858c89] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f1f3f2] dark:hover:bg-[#1a1f26] transition-colors cursor-pointer"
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

                <div className="flex items-center justify-between py-1.5 border-b border-[#f1f3f2] dark:border-[#20252b]">
                  <span className="flex items-center gap-1.5 text-[#5f6663] dark:text-[#9ca5af]">
                    <Layers className="w-3.5 h-3.5 text-[#858c89] dark:text-[#9ca5af]" />
                    Format
                  </span>
                  <span className="uppercase font-semibold text-[#17191c] dark:text-[#f2f4f6] px-2 py-0.5 rounded bg-[#f1f3f2] dark:bg-[#1a1f26] text-[11px]">
                    {dataset.file_type}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-[#f1f3f2] dark:border-[#20252b]">
                  <span className="flex items-center gap-1.5 text-[#5f6663] dark:text-[#9ca5af]">
                    <HardDrive className="w-3.5 h-3.5 text-[#858c89] dark:text-[#9ca5af]" />
                    File Size
                  </span>
                  <span className="font-medium text-[#17191c] dark:text-[#f2f4f6]">
                    {formatFileSize(dataset.size_bytes)}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5 border-b border-[#f1f3f2] dark:border-[#20252b]">
                  <span className="flex items-center gap-1.5 text-[#5f6663] dark:text-[#9ca5af]">
                    <Calendar className="w-3.5 h-3.5 text-[#858c89] dark:text-[#9ca5af]" />
                    Uploaded
                  </span>
                  <span className="font-medium text-[#17191c] dark:text-[#f2f4f6]">
                    {formatDate(dataset.created_at)}
                  </span>
                </div>

                <div className="flex items-start justify-between py-1.5">
                  <span className="text-[#5f6663] dark:text-[#9ca5af]">Storage Object</span>
                  <span
                    className="font-mono text-[11px] text-[#858c89] dark:text-[#9ca5af] truncate max-w-[340px]"
                    title={dataset.file_key}
                  >
                    {dataset.file_key}
                  </span>
                </div>
              </div>
            </>
          )}

          {activeTab === "profile" && (
            <div className="space-y-4">
              {loadingProfile ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#5f6663] dark:text-[#9ca5af]">
                  <Loader2 className="w-5 h-5 animate-spin text-[#10a37f] dark:text-[#34d399]" />
                  <span>Analyzing data profile and statistical quality...</span>
                </div>
              ) : profileError ? (
                <div className="p-4 rounded-xl bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-center py-10">
                  <p className="text-xs text-[#5f6663] dark:text-[#9ca5af]">{profileError}</p>
                </div>
              ) : profile ? (
                <>
                  {/* Quality Warnings */}
                  {profile.warnings && profile.warnings.length > 0 ? (
                    <div className="p-3.5 rounded-xl bg-[#fff4df] dark:bg-[#2b1f0c] border border-[#fde1b0] dark:border-[#523d14] space-y-1.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#a96800] dark:text-[#f5a742]">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>Data Quality Observations</span>
                      </div>
                      <ul className="text-xs text-[#824f00] dark:text-[#f5a742]/90 space-y-1 pl-6 list-disc">
                        {profile.warnings.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-[#eaf7ef] dark:bg-[#0d2820] border border-[#bfe7cf] dark:border-[#134230] flex items-center gap-2 text-xs text-[#18864b] dark:text-[#34d399]">
                      <Check className="w-4 h-4 shrink-0" />
                      <span>Clean data shape: zero high nulls or duplicate rows detected.</span>
                    </div>
                  )}

                  {/* Column Summary Table */}
                  <div className="border border-[#e6e8e7] dark:border-[#20252b] rounded-xl overflow-hidden bg-white dark:bg-[#121518]">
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
                          {profile.columns.map((col) => (
                            <tr key={col.name} className="hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] transition-colors">
                              <td className="py-2.5 px-3.5 font-medium text-[#17191c] dark:text-[#f2f4f6]">
                                <div className="flex items-center gap-1.5">
                                  <span>{col.name}</span>
                                  {col.is_likely_numeric_metric && (
                                    <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[#eaf7ef] dark:bg-[#0d2820] text-[#18864b] dark:text-[#34d399] border border-[#bfe7cf] dark:border-[#134230]" title="Detected as quantifiable metric">
                                      metric
                                    </span>
                                  )}
                                  {col.is_likely_date && (
                                    <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[#edf3ff] dark:bg-[#132238] text-[#3568c8] dark:text-[#60a5fa] border border-[#c6daf8] dark:border-[#1e3a5f]" title="Detected as time/date dimension">
                                      date
                                    </span>
                                  )}
                                  {col.is_likely_id && (
                                    <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-[#f1f3f2] dark:bg-[#1a1f26] text-[#5f6663] dark:text-[#9ca5af] border border-[#e6e8e7] dark:border-[#20252b]" title="Detected as identifier/key">
                                      id
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2.5 px-3.5">
                                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#f1f3f2] dark:bg-[#1a1f26] text-[#5f6663] dark:text-[#9ca5af]">
                                  {col.dtype}
                                </span>
                              </td>
                              <td className="py-2.5 px-3.5">
                                {col.null_count > 0 ? (
                                  <span className="text-[#a96800] dark:text-[#f5a742] font-medium">
                                    {col.null_count} ({col.null_pct}%)
                                  </span>
                                ) : (
                                  <span className="text-[#858c89] dark:text-[#9ca5af]">0%</span>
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
                                  <span className="text-[#858c89] dark:text-[#9ca5af] text-[11px] truncate max-w-[200px] block" title={col.top_values.join(", ")}>
                                    {col.top_values.slice(0, 3).join(", ")}
                                    {col.top_values.length > 3 ? "..." : ""}
                                  </span>
                                ) : (
                                  <span className="text-[#858c89] dark:text-[#9ca5af]">—</span>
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

          {activeTab === "semantic" && (
            <div className="space-y-4">
              {loadingSemantic ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#5f6663] dark:text-[#9ca5af]">
                  <Loader2 className="w-5 h-5 animate-spin text-[#10a37f] dark:text-[#34d399]" />
                  <span>Extracting semantic dictionary and business metrics...</span>
                </div>
              ) : semanticError && !semanticLayer ? (
                <div className="p-4 rounded-xl bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] text-center py-10">
                  <p className="text-xs text-[#5f6663] dark:text-[#9ca5af]">{semanticError}</p>
                </div>
              ) : (
                <>
                  {/* Semantic Header / Controls */}
                  <div className="p-4 rounded-xl bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] space-y-3">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#10a37f] dark:text-[#34d399]" />
                        <h3 className="text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                          AI & Business Semantic Definitions
                        </h3>
                        {allColumnsVerified ? (
                          <span className="flex items-center gap-1 text-[11px] font-medium text-[#18864b] dark:text-[#34d399] bg-[#eaf7ef] dark:bg-[#0d2820] border border-[#bfe7cf] dark:border-[#134230] px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" />
                            Verified
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-[#3568c8] dark:text-[#60a5fa] bg-[#edf3ff] dark:bg-[#132238] border border-[#c6daf8] dark:border-[#1e3a5f] px-2 py-0.5 rounded-full">
                            Auto-Heuristics Active
                          </span>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleAIEnrich}
                          disabled={enrichingAI || savingSemantic}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#10a37f] dark:text-[#34d399] bg-[#e7f7f1] dark:bg-[#0d2820] hover:bg-[#d1f2e5] dark:hover:bg-[#13382c] border border-[#a6e6d1] dark:border-[#134230] transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs disabled:opacity-50"
                          title="Use OpenAI to deduce business labels, synonyms/aliases, and recommended analytics questions"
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
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#10a37f] hover:bg-[#0b8f70] transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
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
                      <div className="p-2.5 rounded-lg bg-[#edf3ff] dark:bg-[#132238] border border-[#c6daf8] dark:border-[#1e3a5f] text-xs text-[#2352b2] dark:text-[#60a5fa] flex items-center gap-1.5 animate-in fade-in">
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

                    {semanticError && (
                      <div className="p-2.5 rounded-lg bg-[#fdebed] dark:bg-[#2c1416] border border-[#fbd5d9] dark:border-[#4d1f23] text-xs text-[#c63b43] dark:text-[#f87171] flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>{semanticError}</span>
                      </div>
                    )}

                    <p className="text-xs text-[#5f6663] dark:text-[#9ca5af]">
                      Review how AskIt interprets each column for natural language queries and analytical charts. Use <strong>Auto-Enrich with AI</strong> to automatically generate business descriptions, synonyms for search, and recommended questions.
                    </p>
                  </div>

                  {/* Semantic Column List Table */}
                  <div className="border border-[#e6e8e7] dark:border-[#20252b] rounded-xl overflow-hidden bg-white dark:bg-[#121518] shadow-2xs">
                    <div className="w-full">
                      <table className="w-full table-fixed text-left text-xs">
                        <thead className="bg-[#f7f8f8] dark:bg-[#161a1f] border-b border-[#e6e8e7] dark:border-[#20252b] text-[#858c89] dark:text-[#9ca5af] uppercase text-[10px] tracking-wider font-semibold">
                          <tr>
                            <th className="py-3 px-3 w-[14%]">Column Name</th>
                            <th className="py-3 px-3 w-[15%]">Semantic Role</th>
                            <th className="py-3 px-3 w-[14%]">Display Label</th>
                            <th className="py-3 px-3 w-[11%]">Aggregation</th>
                            <th className="py-3 px-3 w-[20%]">Aliases (Synonyms)</th>
                            <th className="py-3 px-3 w-[26%]">Description</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e6e8e7] dark:divide-[#20252b]">
                          {editableColumns.map((col, idx) => {
                            const matchedProfileCol = profile?.columns.find(
                              (c) => c.name === col.name
                            );
                            return (
                              <tr key={col.name} className="hover:bg-[#fcfdfd] dark:hover:bg-[#161a1f] transition-colors align-top">
                                <td className="py-3 px-3">
                                  <div className="font-semibold font-mono text-[#17191c] dark:text-[#f2f4f6] text-xs truncate" title={col.name}>{col.name}</div>
                                  {matchedProfileCol && (
                                    <span className="text-[10px] font-mono text-[#858c89] dark:text-[#9ca5af] mt-0.5 inline-block truncate">
                                      {matchedProfileCol.dtype}
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-3">
                                  <select
                                    value={col.column_type}
                                    onChange={(e) =>
                                      handleColumnChange(
                                        idx,
                                        "column_type",
                                        e.target.value as SemanticColumnType
                                      )
                                    }
                                    className="w-full min-w-0 text-xs px-2 py-1.5 rounded-lg border border-[#d4d8d6] dark:border-[#2c333b] bg-white dark:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] font-medium focus:outline-none focus:border-[#10a37f]"
                                  >
                                    <option value="metric">metric (Measure)</option>
                                    <option value="dimension">dimension (Category)</option>
                                    <option value="date">date (Temporal)</option>
                                    <option value="identifier">identifier (Key/ID)</option>
                                    <option value="text">text (Free-form)</option>
                                  </select>
                                </td>
                                <td className="py-3 px-3">
                                  <input
                                    type="text"
                                    value={col.label || ""}
                                    onChange={(e) =>
                                      handleColumnChange(idx, "label", e.target.value)
                                    }
                                    placeholder="Display label"
                                    className="w-full min-w-0 text-xs px-2.5 py-1.5 rounded-lg border border-[#d4d8d6] dark:border-[#2c333b] bg-white dark:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] font-medium focus:outline-none focus:border-[#10a37f]"
                                  />
                                </td>
                                <td className="py-3 px-3">
                                  <select
                                    value={col.aggregation || "none"}
                                    onChange={(e) =>
                                      handleColumnChange(
                                        idx,
                                        "aggregation",
                                        e.target.value as AggregationType
                                      )
                                    }
                                    className="w-full min-w-0 text-xs px-2 py-1.5 rounded-lg border border-[#d4d8d6] dark:border-[#2c333b] bg-white dark:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] focus:outline-none focus:border-[#10a37f]"
                                  >
                                    <option value="none">none</option>
                                    <option value="sum">sum</option>
                                    <option value="avg">avg</option>
                                    <option value="count">count</option>
                                    <option value="min">min</option>
                                    <option value="max">max</option>
                                  </select>
                                </td>
                                <td className="py-3 px-3">
                                  <textarea
                                    rows={3}
                                    value={(col.aliases || []).join(", ")}
                                    onChange={(e) =>
                                      handleAliasesChange(idx, e.target.value)
                                    }
                                    placeholder="buyer, client, user"
                                    className="w-full min-w-0 text-xs px-2.5 py-2 rounded-lg border border-[#d4d8d6] dark:border-[#2c333b] bg-white dark:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] focus:outline-none focus:border-[#10a37f] leading-relaxed resize-y min-h-[76px]"
                                    title="Comma-separated synonyms for AI querying"
                                  />
                                </td>
                                <td className="py-3 px-3">
                                  <textarea
                                    rows={3}
                                    value={col.description || ""}
                                    onChange={(e) =>
                                      handleColumnChange(idx, "description", e.target.value)
                                    }
                                    placeholder="Detailed business meaning..."
                                    className="w-full min-w-0 text-xs px-3 py-2 rounded-lg border border-[#d4d8d6] dark:border-[#2c333b] bg-white dark:bg-[#161a1f] text-[#17191c] dark:text-[#f2f4f6] focus:outline-none focus:border-[#10a37f] leading-relaxed resize-y min-h-[76px]"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* AI Suggested Golden Sample Questions */}
                  {sampleQuestions && sampleQuestions.length > 0 && (
                    <div className="p-4 rounded-xl bg-[#f7f8f8] dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                        <HelpCircle className="w-3.5 h-3.5 text-[#3568c8] dark:text-[#60a5fa]" />
                        <span>Recommended Business Questions (Golden Prompts)</span>
                      </div>
                      <p className="text-[11px] text-[#5f6663] dark:text-[#9ca5af]">
                        AI Copilot generated sample queries tailored to this dataset:
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {sampleQuestions.map((q, idx) => (
                          <div
                            key={idx}
                            className="text-xs bg-white dark:bg-[#121518] text-[#17191c] dark:text-[#f2f4f6] border border-[#d4d8d6] dark:border-[#2c333b] px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-2xs"
                          >
                            <span className="w-4 h-4 rounded-full bg-[#edf3ff] dark:bg-[#132238] text-[#3568c8] dark:text-[#60a5fa] text-[10px] font-bold flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <span>{q}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#f7f8f8] dark:bg-[#161a1f] border-t border-[#e6e8e7] dark:border-[#20252b] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onDelete(dataset.id)}
            className="px-3 py-2 rounded-lg text-xs font-medium text-[#c63b43] dark:text-[#f87171] hover:bg-[#fdebed] dark:hover:bg-[#2c1416] border border-transparent hover:border-[#fbd5d9] dark:hover:border-[#4d1f23] transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Dataset</span>
          </button>

          <div className="flex items-center gap-2">
            {dataset.download_url && (
              <a
                href={dataset.download_url}
                target="_blank"
                rel="noopener noreferrer"
                download={dataset.original_filename}
                className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#17191c] dark:text-[#f2f4f6] bg-white dark:bg-[#121518] hover:bg-[#f1f3f2] dark:hover:bg-[#1a1f26] border border-[#d4d8d6] dark:border-[#2c333b] transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <Download className="w-3.5 h-3.5 text-[#5f6663] dark:text-[#9ca5af]" />
                <span>Download File</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-white bg-[#10a37f] hover:bg-[#0b8f70] transition-colors cursor-pointer shadow-xs"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
