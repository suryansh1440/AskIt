"use client";

import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback, useRef } from "react";
import { useDatasetStore } from "@/store/useDatasetStore";
import { Dataset, DatasetDetail } from "@/lib/datasets";
import { DatasetList } from "@/components/datasets/DatasetList";
import { DatasetUploadModal } from "@/components/datasets/DatasetUploadModal";
import { DatasetDetailModal } from "@/components/datasets/DatasetDetailModal";
import { DeleteConfirmModal } from "@/components/datasets/DeleteConfirmModal";
import { ConnectDatabaseModal } from "@/components/datasets/ConnectDatabaseModal";
import { DataSourceSchemaModal } from "@/components/datasets/DataSourceSchemaModal";
import { DataSource, getDataSources, deleteDataSource } from "@/lib/sources";
import { Navbar } from "@/components/layout/Navbar";
import AskItLogo from "@/components/common/AskItLogo";
import apiClient from "@/lib/apiClient";
import {
  Database,
  FileSpreadsheet,
  Loader2,
  Upload,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  MessageSquare,
  Clock,
  Compass,
} from "lucide-react";

interface RecentAnalysis {
  id: string;
  dataset_id?: string | null;
  source_id?: string | null;
  title: string;
  updated_at: string;
  message_count: number;
}

export default function DashboardPage() {
  const { user, isLoading: authLoading, logout } = useAuth();
  const router = useRouter();

  // Dataset Store
  const {
    datasets,
    isLoading: datasetsLoading,
    selectedDataset,
    error: datasetError,
    fetchDatasets,
    fetchDatasetDetail,
    removeDataset,
    clearSelectedDataset,
    setError,
  } = useDatasetStore();

  // Modal States
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isConnectDbOpen, setIsConnectDbOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Dataset | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Live Data Sources State
  const [dataSources, setDataSources] = useState<DataSource[]>([]);
  const [dataSourcesLoading, setDataSourcesLoading] = useState(false);
  const [selectedSourceForSchema, setSelectedSourceForSchema] = useState<DataSource | null>(null);
  const [isSchemaOpen, setIsSchemaOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Recent Analysis
  const [recentAnalyses, setRecentAnalyses] = useState<RecentAnalysis[]>([]);
  const [loadingAnalyses, setLoadingAnalyses] = useState(false);

  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Redirect unauthenticated user
  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  const showToast = (text: string, type: "success" | "error" = "success") => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const fetchDataSources = useCallback(async () => {
    setDataSourcesLoading(true);
    try {
      const sources = await getDataSources();
      setDataSources(sources);
    } catch {
      // ignore
    } finally {
      setDataSourcesLoading(false);
    }
  }, []);

  // Fetch datasets, data sources, and recent conversations
  useEffect(() => {
    if (user) {
      fetchDatasets();
      fetchDataSources();

      setLoadingAnalyses(true);
      apiClient
        .get("/conversations")
        .then((res) => {
          setRecentAnalyses(res.data || []);
        })
        .catch(() => { })
        .finally(() => setLoadingAnalyses(false));
    }
  }, [user, fetchDatasets, fetchDataSources]);


  // Polling for processing datasets
  useEffect(() => {
    const hasProcessing = datasets.some(
      (d) => d.status === "uploaded" || d.status === "processing"
    );

    if (hasProcessing && !pollIntervalRef.current) {
      pollIntervalRef.current = setInterval(() => {
        fetchDatasets();
      }, 3000);
    } else if (!hasProcessing && pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [datasets, fetchDatasets]);

  const handleSelectDataset = useCallback(
    async (dataset: Dataset) => {
      try {
        await fetchDatasetDetail(dataset.id);
        setIsDetailOpen(true);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to load details";
        showToast(msg, "error");
      }
    },
    [fetchDatasetDetail]
  );

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await removeDataset(deleteTarget.id);
      showToast(`Dataset "${deleteTarget.name}" deleted successfully.`);
      if (isDetailOpen && selectedDataset?.id === deleteTarget.id) {
        setIsDetailOpen(false);
      }
      setDeleteTarget(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete dataset";
      showToast(msg, "error");
    } finally {
      setIsDeleting(false);
    }
  };

  // Metrics computation
  const totalDatasets = datasets.length;
  const readyDatasets = datasets.filter((d) => d.status === "ready").length;
  const totalDatabases = dataSources.length;
  const connectedDatabases = dataSources.filter((s) => s.status === "connected").length;
  const totalDataSources = totalDatasets + totalDatabases;
  const totalActiveSources = readyDatasets + connectedDatabases;
  const totalRows = datasets.reduce(
    (acc, curr) => acc + (curr.row_count || 0),
    0
  );

  // Find dataset or data source corresponding to the most recent analysis
  const latestAnalysis = recentAnalyses.length > 0 ? recentAnalyses[0] : null;
  const latestDataset = latestAnalysis?.dataset_id
    ? datasets.find((d) => d.id === latestAnalysis.dataset_id)
    : null;
  const latestSource = latestAnalysis?.source_id
    ? dataSources.find((s) => s.id === latestAnalysis.source_id)
    : null;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const getUserDisplayName = () => {
    if (user?.full_name) return user.full_name;
    if (user?.email) return user.email.split("@")[0];
    return "Analyst";
  };

  if (authLoading || !user) {
    return (
      <main className="min-h-screen bg-[#f7f8f8] flex flex-col items-center justify-center text-[#5f6663]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden border border-[#cfe7da] shadow-2xs flex items-center justify-center bg-white">
            <AskItLogo variant="icon" size={36} className="w-full h-full object-cover" />
          </div>
          <div className="flex items-center gap-2 text-xs text-[#5f6663]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#10a37f]" />
            <span>Loading Dashboard...</span>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f8] dark:bg-[#0c0e10] text-[#17191c] dark:text-[#f2f4f6] flex flex-col transition-colors">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 duration-300">
          <div
            className={`px-4 py-3 rounded-xl shadow-lg border text-xs font-medium flex items-center gap-2.5 ${toastMessage.type === "success"
              ? "bg-white dark:bg-[#121518] border-[#bfe7cf] dark:border-[#134230] text-[#18864b] dark:text-[#34d399]"
              : "bg-white dark:bg-[#121518] border-[#fbd5d9] dark:border-[#4d161a] text-[#c63b43] dark:text-[#f87171]"
              }`}
          >
            {toastMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-[#18864b] dark:text-[#34d399] shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-[#c63b43] dark:text-[#f87171] shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* 1. Persistent Unified Navbar */}
      <Navbar />

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 space-y-8">
        {/* Hero Greeting */}
        <div className="pb-2 border-b border-[#e6e8e7] dark:border-[#20252b]">
          <h1 className="text-2xl font-semibold text-[#17191c] dark:text-[#f2f4f6] tracking-tight">
            {getGreeting()}, {getUserDisplayName()}
          </h1>
          <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] mt-1">
            Analyze your spreadsheets, discover trends, and ask questions with AI.
          </p>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] shadow-xs">
            <span className="text-[11px] font-medium text-[#858c89] dark:text-[#656e77] uppercase tracking-wider block">
              Data Sources
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                {totalDataSources}
              </span>
              <span className="text-xs text-[#18864b] dark:text-[#34d399] font-medium">
                {totalActiveSources} ready
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] shadow-xs">
            <span className="text-[11px] font-medium text-[#858c89] dark:text-[#656e77] uppercase tracking-wider block">
              Active Analyses
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                {recentAnalyses.length}
              </span>
              <span className="text-xs text-[#858c89] dark:text-[#656e77]">conversations</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] shadow-xs">
            <span className="text-[11px] font-medium text-[#858c89] dark:text-[#656e77] uppercase tracking-wider block">
              Rows Processed
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                {totalRows > 0 ? totalRows.toLocaleString() : "0"}
              </span>
              <span className="text-xs text-[#858c89] dark:text-[#656e77]">records</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] shadow-xs">
            <span className="text-[11px] font-medium text-[#858c89] dark:text-[#656e77] uppercase tracking-wider block">
              Analytics Engine
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-sm font-semibold text-[#10a37f] dark:text-[#34d399] flex items-center gap-1.5 mt-1.5">
                <span className="w-2 h-2 rounded-full bg-[#18864b] dark:bg-[#34d399]" />
                DuckDB Online
              </span>
            </div>
          </div>
        </div>

        {/* Continue Where You Left Off (Recent Workspace Card) */}
        {latestAnalysis && (
          <div className="p-5 rounded-xl bg-[#ffffff] dark:bg-[#121518] border border-[#e6e8e7] dark:border-[#20252b] shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#10a37f] dark:text-[#34d399]">
                <Clock className="w-3.5 h-3.5" />
                <span>CONTINUE WHERE YOU LEFT OFF</span>
              </div>
              <span className="text-xs text-[#858c89] dark:text-[#656e77]">
                {new Date(latestAnalysis.updated_at).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                  {latestAnalysis.title}
                </h3>
                <p className="text-xs text-[#5f6663] dark:text-[#9ca5af] mt-0.5 flex items-center gap-2">
                  <span>
                    {latestAnalysis.source_id ? "Database" : "Dataset"}:{" "}
                    {latestSource?.name || latestDataset?.name || "Analytical Source"}
                  </span>
                  <span>•</span>
                  <span>{latestAnalysis.message_count} messages in thread</span>
                </p>
              </div>

              <button
                onClick={() => {
                  if (latestAnalysis.source_id) {
                    router.push(`/workspace/${latestAnalysis.source_id}?type=database`);
                  } else if (latestAnalysis.dataset_id) {
                    router.push(`/workspace/${latestAnalysis.dataset_id}`);
                  }
                }}
                className="self-start sm:self-auto py-2 px-4 rounded-lg bg-[#e7f7f1] dark:bg-[#0d2820] hover:bg-[#10a37f] dark:hover:bg-[#10a37f] text-[#10a37f] dark:text-[#34d399] hover:text-white border border-[#bfe7cf] dark:border-[#134230] hover:border-transparent text-xs font-medium transition flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Continue analysis</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Datasets Section */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#17191c] dark:text-[#f2f4f6]">
                All Datasets
              </h2>
              <p className="text-xs text-[#5f6663] dark:text-[#9ca5af]">
                Click any dataset to inspect its schema and preview data, or click Analyze to ask AI questions.
              </p>
            </div>
          </div>

          <DatasetList
            datasets={datasets}
            dataSources={dataSources}
            isLoading={datasetsLoading || dataSourcesLoading}
            onRefresh={() => {
              fetchDatasets();
              fetchDataSources();
            }}
            onSelectDataset={handleSelectDataset}
            onDeleteDataset={(ds: Dataset) => setDeleteTarget(ds)}
            onUploadClick={() => setIsUploadOpen(true)}
            onConnectDbClick={() => setIsConnectDbOpen(true)}
            onViewSourceSchema={(source) => {
              setSelectedSourceForSchema(source);
              setIsSchemaOpen(true);
            }}
            onDeleteSource={async (source) => {
              if (confirm(`Are you sure you want to disconnect database "${source.name}"?`)) {
                try {
                  await deleteDataSource(source.id);
                  showToast(`Database "${source.name}" disconnected successfully.`);
                  fetchDataSources();
                } catch (err: unknown) {
                  const msg = err instanceof Error ? err.message : "Failed to disconnect";
                  showToast(msg, "error");
                }
              }
            }}
          />
        </section>
      </main>

      {/* Modals */}
      <ConnectDatabaseModal
        isOpen={isConnectDbOpen}
        onClose={() => setIsConnectDbOpen(false)}
        onConnected={(source) => {
          showToast(`Live database "${source.name}" connected successfully!`);
          fetchDataSources();
        }}
      />

      <DataSourceSchemaModal
        source={selectedSourceForSchema}
        isOpen={isSchemaOpen}
        onClose={() => {
          setIsSchemaOpen(false);
          setSelectedSourceForSchema(null);
        }}
      />

      <DatasetUploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onSuccess={() => {
          fetchDatasets();
          showToast("Dataset uploaded and queued for processing.");
        }}
      />

      <DatasetDetailModal
        dataset={selectedDataset}
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          clearSelectedDataset();
        }}
        onDelete={(id) => {
          const ds = datasets.find((d) => d.id === id);
          if (ds) setDeleteTarget(ds);
        }}
      />

      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        datasetName={deleteTarget?.name || ""}
        isDeleting={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
