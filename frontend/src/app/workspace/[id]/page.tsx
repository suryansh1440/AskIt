"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useDatasetStore } from "@/store/useDatasetStore";
import ConversationPanel from "@/components/workspace/ConversationPanel";
import DatasetInfoView from "@/components/workspace/DatasetInfoView";
import { Dataset, Message } from "@/types/workspace";
import apiClient from "@/lib/apiClient";
import { watchJob } from "@/lib/socket";
import { Loader2 } from "lucide-react";

import { useChatStore } from "@/store/useChatStore";
import DatabaseSchemaView from "@/components/workspace/DatabaseSchemaView";

function WorkspaceDatasetContent() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const datasetId = params?.id as string;
  const isDatabase = searchParams.get("type") === "database";
  const tabParam = searchParams.get("tab");
  const activeTab = tabParam === "info" || tabParam === "schema" ? tabParam : "chat";

  const { datasets } = useDatasetStore();
  const cachedDataset = !isDatabase
    ? datasets.find((d) => d.id === datasetId) || null
    : null;

  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(cachedDataset);
  const [isQuerying, setIsQuerying] = useState(false);
  const [goldenPrompts, setGoldenPrompts] = useState<string[]>([]);
  const [loadingPrompts, setLoadingPrompts] = useState(false);

  // Zustand Chat Store per dataset/source
  const {
    getChatState,
    getThreads,
    loadingThreads: allLoadingThreads,
    fetchInitialChats,
    fetchOlderChats,
    fetchThreads,
    switchThread,
    createNewThread,
    deleteThread,
    appendMessage,
    updateMessage,
    setConversationId: setStoreConversationId,
  } = useChatStore();

  const chatState = getChatState(datasetId);
  const messages = chatState.messages;
  const conversationId = chatState.conversationId;
  const hasMore = chatState.hasMore;
  const isLoadingOlder = chatState.isLoadingOlder;
  const threads = getThreads(datasetId);
  const loadingThreads = !!allLoadingThreads[datasetId];

  // Sync cached dataset immediately when datasetId changes
  useEffect(() => {
    if (cachedDataset) {
      setSelectedDataset(cachedDataset);
    }
  }, [cachedDataset, datasetId]);

  // Redirect if unauthenticated
  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  // Load fresh dataset or live database metadata, golden prompts, and initial chats/threads
  useEffect(() => {
    if (!datasetId || datasetId === "null" || datasetId === "undefined") {
      router.replace("/workspace");
      return;
    }

    let isCurrent = true;

    if (isDatabase) {
      // 1. Fetch live database metadata
      apiClient
        .get(`/sources/${datasetId}`)
        .then((res) => {
          if (!isCurrent) return;
          const src = res.data;
          setSelectedDataset({
            id: src.id,
            name: src.name,
            original_filename: `${src.database_name} (${String(src.source_type).toUpperCase()})`,
            file_type: src.source_type,
            size_bytes: 0,
            status: src.status === "connected" ? "ready" : "error",
            created_at: src.created_at,
          });
        })
        .catch((err) => {
          console.error("Failed to fetch data source metadata:", err);
        });

      // 2. Fetch introspected schema to generate table exploration prompts
      setGoldenPrompts([]);
      setLoadingPrompts(true);
      apiClient
        .get(`/sources/${datasetId}/schema`)
        .then((res) => {
          if (!isCurrent) return;
          const cols = res.data?.schema || res.data?.tables || [];
          const tables = Array.from(new Set(cols.map((c: any) => c.table_name))) as string[];
          if (tables.length > 0) {
            const samplePrompts = tables.slice(0, 4).map((t) => `How many records are in ${t}?`);
            if (tables.length > 1) {
              samplePrompts.push(`Show total counts across all tables`);
            }
            setGoldenPrompts(samplePrompts);
          }
        })
        .catch((err) => {
          console.warn("Could not fetch database schema prompts:", err);
        })
        .finally(() => {
          if (isCurrent) setLoadingPrompts(false);
        });

      // 3. Fetch initial chats and threads for data source
      fetchInitialChats(datasetId, true);
    } else {
      // 1. Fetch fresh dataset metadata in background
      apiClient
        .get(`/datasets/${datasetId}`)
        .then((res) => {
          if (!isCurrent) return;
          setSelectedDataset(res.data);
        })
        .catch((err) => {
          console.error("Failed to fetch fresh dataset metadata:", err);
        });

      // 2. Fetch golden prompts from semantic layer
      setGoldenPrompts([]);
      setLoadingPrompts(true);
      apiClient
        .get(`/datasets/${datasetId}/semantic-layer`)
        .then((res) => {
          if (!isCurrent) return;
          if (res.data?.sample_questions && Array.isArray(res.data.sample_questions)) {
            setGoldenPrompts(res.data.sample_questions);
          }
        })
        .catch((err) => {
          console.warn("Could not fetch semantic golden prompts:", err);
        })
        .finally(() => {
          if (isCurrent) setLoadingPrompts(false);
        });

      // 3. Fetch initial chats and threads for dataset
      fetchInitialChats(datasetId, false);
    }

    return () => {
      isCurrent = false;
    };
  }, [datasetId, isDatabase, fetchInitialChats]);

  // Handle optional pre-filled query param from dashboard omnibar (?q=...)
  const queryParamHandledRef = useRef(false);
  useEffect(() => {
    const queryParam = searchParams.get("q");
    if (queryParam && selectedDataset && !isQuerying && !queryParamHandledRef.current) {
      queryParamHandledRef.current = true;
      // Clear q param from URL without reloading
      const url = new URL(window.location.href);
      url.searchParams.delete("q");
      window.history.replaceState({}, "", url.toString());

      handleQuery(queryParam);
    }
  }, [selectedDataset, searchParams, isQuerying]);

  const handleLoadOlder = () => {
    if (!datasetId) return;
    fetchOlderChats(datasetId);
  };

  const handleNewChat = () => {
    if (!datasetId) return;
    createNewThread(datasetId);
  };

  const handleSwitchThread = (threadId: string) => {
    if (!datasetId || !threadId) return;
    switchThread(datasetId, threadId);
  };

  const handleDeleteThread = async (threadId: string) => {
    if (!datasetId || !threadId) return;
    await deleteThread(datasetId, threadId, isDatabase);
  };

  const handleQuery = async (question: string) => {
    if (!selectedDataset || isQuerying) return;

    const userMsgId = crypto.randomUUID();
    const assistantMsgId = crypto.randomUUID();

    const userMsg: Message = {
      id: userMsgId,
      role: "user",
      content: question,
      status: "done",
      created_at: new Date().toISOString(),
    };

    const assistantMsg: Message = {
      id: assistantMsgId,
      role: "assistant",
      content: "",
      status: "loading",
      current_stage: "supervisor",
      current_message: "Understanding question and planning execution...",
      created_at: new Date().toISOString(),
    };

    appendMessage(datasetId, userMsg);
    appendMessage(datasetId, assistantMsg);
    setIsQuerying(true);

    try {
      const payload = isDatabase
        ? {
            question,
            source_id: selectedDataset.id,
            conversation_id: conversationId,
          }
        : {
            question,
            dataset_id: selectedDataset.id,
            conversation_id: conversationId,
          };

      const res = await apiClient.post("/conversations/query", payload);

      const { job_id, conversation_id: newConvId } = res.data;
      if (newConvId && !conversationId) {
        setStoreConversationId(datasetId, newConvId);
      }

      const cleanup = watchJob(
        job_id,
        (event) => {
          updateMessage(datasetId, assistantMsgId, {
            current_stage: event.stage,
            current_message: event.message,
          });
        },
        (data) => {
          updateMessage(datasetId, assistantMsgId, {
            status: data.error ? "error" : "done",
            content: data.error || data.analysis_summary || "",
            sql: data.sql,
            rows: data.rows || [],
            columns: data.columns || [],
            chart_spec: data.chart_spec,
            evidence: data.evidence,
            analysis_summary: data.analysis_summary,
            resolved_question: data.resolved_question,
            is_followup: data.is_followup,
          });
          setIsQuerying(false);
          // Refresh thread list so newly created thread or updated title appears
          fetchThreads(datasetId, isDatabase);
          cleanup();
        }
      );
    } catch (err: any) {
      const errorDetail =
        err.response?.data?.detail || "Failed to start query execution.";
      updateMessage(datasetId, assistantMsgId, {
        status: "error",
        content: errorDetail,
      });
      setIsQuerying(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-[#5f6663] dark:text-[#9ca5af] gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#10a37f]" />
        <span className="text-xs">Loading Workspace...</span>
      </div>
    );
  }

  if (!user) return null;

  return (
    <>
      {activeTab === "chat" && (
        <ConversationPanel
          dataset={selectedDataset}
          messages={messages}
          isQuerying={isQuerying}
          onQuery={handleQuery}
          onNewChat={handleNewChat}
          threads={threads}
          activeConversationId={conversationId}
          onSwitchThread={handleSwitchThread}
          onDeleteThread={handleDeleteThread}
          isLoadingThreads={loadingThreads}
          goldenPrompts={goldenPrompts}
          loadingPrompts={loadingPrompts}
          hasMore={hasMore}
          isLoadingOlder={isLoadingOlder}
          onLoadOlder={handleLoadOlder}
        />
      )}

      {(activeTab === "schema" || (activeTab === "info" && isDatabase)) && (
        <DatabaseSchemaView
          sourceId={datasetId}
          onAskQuestion={(q) => {
            router.push(`/workspace/${datasetId}?type=database`);
            handleQuery(q);
          }}
        />
      )}

      {activeTab === "info" && !isDatabase && selectedDataset && (
        <DatasetInfoView
          dataset={selectedDataset}
          onAskQuestion={(q) => {
            router.push(`/workspace/${datasetId}`);
            handleQuery(q);
          }}
        />
      )}
    </>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center text-[#5f6663] dark:text-[#9ca5af] text-xs">
          <Loader2 className="w-4 h-4 animate-spin text-[#10a37f] mr-2" />
          <span>Loading dataset...</span>
        </div>
      }
    >
      <WorkspaceDatasetContent />
    </Suspense>
  );
}
