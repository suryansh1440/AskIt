import { create } from "zustand";
import { ConversationSummary, Message } from "@/types/workspace";
import apiClient from "@/lib/apiClient";

export interface DatasetChatState {
  conversationId: string | null;
  messages: Message[];
  hasMore: boolean;
  totalMessages: number;
  isLoadingInitial: boolean;
  isLoadingOlder: boolean;
  initialLoaded: boolean;
}

const DEFAULT_CHAT_STATE: DatasetChatState = {
  conversationId: null,
  messages: [],
  hasMore: false,
  totalMessages: 0,
  isLoadingInitial: false,
  isLoadingOlder: false,
  initialLoaded: false,
};

export function formatBackendMessage(m: any): Message {
  let rows: Record<string, unknown>[] | undefined;
  let chartSpec: any;
  try {
    if (m.result_json) rows = JSON.parse(m.result_json);
  } catch {}
  try {
    if (m.chart_spec_json) chartSpec = JSON.parse(m.chart_spec_json);
  } catch {}

  return {
    id: m.id,
    role: m.role,
    content: m.content || "",
    sql: m.sql_query,
    rows: rows,
    chart_spec: chartSpec,
    status: m.error ? "error" : "done",
    created_at: m.created_at,
  };
}

interface ChatStore {
  chats: Record<string, DatasetChatState>;
  threads: Record<string, ConversationSummary[]>;
  loadingThreads: Record<string, boolean>;

  getChatState: (datasetId: string) => DatasetChatState;
  getThreads: (datasetId: string) => ConversationSummary[];
  fetchThreads: (id: string, isSource?: boolean) => Promise<void>;
  switchThread: (id: string, conversationId: string) => Promise<void>;
  createNewThread: (id: string) => void;
  deleteThread: (
    id: string,
    conversationId: string,
    isSource?: boolean
  ) => Promise<void>;
  fetchInitialChats: (
    id: string,
    isSource?: boolean,
    force?: boolean
  ) => Promise<void>;
  fetchOlderChats: (id: string) => Promise<void>;
  appendMessage: (id: string, message: Message) => void;
  updateMessage: (
    id: string,
    messageId: string,
    updates: Partial<Message>
  ) => void;
  setConversationId: (id: string, conversationId: string) => void;
  clearChats: (id: string) => void;
}

export const useChatStore = create<ChatStore>((set, get) => ({
  chats: {},
  threads: {},
  loadingThreads: {},

  getChatState: (id: string) => {
    return get().chats[id] || DEFAULT_CHAT_STATE;
  },

  getThreads: (id: string) => {
    return get().threads[id] || [];
  },

  fetchThreads: async (id: string, isSource = false) => {
    if (!id) return;

    set((state) => ({
      loadingThreads: {
        ...state.loadingThreads,
        [id]: true,
      },
    }));

    try {
      const listEndpoint = isSource
        ? `/conversations?source_id=${id}`
        : `/conversations?dataset_id=${id}`;
      const res = await apiClient.get(listEndpoint);
      const convs: ConversationSummary[] = res.data || [];

      set((state) => ({
        threads: {
          ...state.threads,
          [id]: convs,
        },
        loadingThreads: {
          ...state.loadingThreads,
          [id]: false,
        },
      }));
    } catch (err) {
      console.warn("Could not fetch threads for target:", id, err);
      set((state) => ({
        loadingThreads: {
          ...state.loadingThreads,
          [id]: false,
        },
      }));
    }
  },

  switchThread: async (id: string, conversationId: string) => {
    if (!id || !conversationId) return;

    // Set loading state with new conversation ID
    set((state) => ({
      chats: {
        ...state.chats,
        [id]: {
          conversationId,
          messages: [],
          hasMore: false,
          totalMessages: 0,
          isLoadingInitial: true,
          isLoadingOlder: false,
          initialLoaded: true,
        },
      },
    }));

    try {
      const detailRes = await apiClient.get(`/conversations/${conversationId}?limit=20`);
      const detailData = detailRes.data;
      const rawMsgs = detailData?.messages || [];
      const formatted = rawMsgs.map(formatBackendMessage);

      set((state) => ({
        chats: {
          ...state.chats,
          [id]: {
            conversationId,
            messages: formatted,
            hasMore: !!detailData?.has_more,
            totalMessages: detailData?.total_messages || formatted.length,
            isLoadingInitial: false,
            isLoadingOlder: false,
            initialLoaded: true,
          },
        },
      }));
    } catch (err) {
      console.error("Failed to switch thread:", conversationId, err);
      set((state) => ({
        chats: {
          ...state.chats,
          [id]: {
            ...(state.chats[id] || DEFAULT_CHAT_STATE),
            isLoadingInitial: false,
          },
        },
      }));
    }
  },

  createNewThread: (id: string) => {
    if (!id) return;
    set((state) => ({
      chats: {
        ...state.chats,
        [id]: {
          conversationId: null,
          messages: [],
          hasMore: false,
          totalMessages: 0,
          isLoadingInitial: false,
          isLoadingOlder: false,
          initialLoaded: true,
        },
      },
    }));
  },

  deleteThread: async (id: string, conversationId: string, isSource = false) => {
    if (!id || !conversationId) return;

    try {
      await apiClient.delete(`/conversations/${conversationId}`);

      // Filter out deleted thread from threads list
      const currentThreads = get().threads[id] || [];
      const updatedThreads = currentThreads.filter((t) => t.id !== conversationId);

      set((state) => ({
        threads: {
          ...state.threads,
          [id]: updatedThreads,
        },
      }));

      // If the deleted thread was active, switch to next thread or create new blank chat
      const currentChat = get().chats[id];
      if (currentChat?.conversationId === conversationId) {
        if (updatedThreads.length > 0) {
          await get().switchThread(id, updatedThreads[0].id);
        } else {
          get().createNewThread(id);
        }
      }
    } catch (err) {
      console.error("Failed to delete thread:", conversationId, err);
      throw err;
    }
  },

  fetchInitialChats: async (id: string, isSource = false, force = false) => {
    if (!id) return;

    // Concurrently fetch threads list in background
    get().fetchThreads(id, isSource);

    const current = get().chats[id];
    // If already loaded and not forced, preserve chats in memory (no data loss or flicker)
    if (current?.initialLoaded && !force) {
      return;
    }

    set((state) => ({
      chats: {
        ...state.chats,
        [id]: {
          ...(state.chats[id] || DEFAULT_CHAT_STATE),
          isLoadingInitial: true,
        },
      },
    }));

    try {
      // 1. Try conversation endpoint with recent top 4 messages
      const endpoint = isSource
        ? `/conversations/source/${id}?limit=4`
        : `/conversations/dataset/${id}?limit=4`;
      const res = await apiClient.get(endpoint);
      const data = res.data;

      if (data && data.id) {
        const rawMsgs = data.messages || [];
        const formatted = rawMsgs.map(formatBackendMessage);

        set((state) => ({
          chats: {
            ...state.chats,
            [id]: {
              conversationId: data.id,
              messages: formatted,
              hasMore: !!data.has_more,
              totalMessages: data.total_messages || formatted.length,
              isLoadingInitial: false,
              isLoadingOlder: false,
              initialLoaded: true,
            },
          },
        }));
        return;
      }

      // 2. Fallback to conversation list if direct endpoint returns null
      const listEndpoint = isSource
        ? `/conversations?source_id=${id}`
        : `/conversations?dataset_id=${id}`;
      const listRes = await apiClient.get(listEndpoint);
      const convs = listRes.data || [];

      if (convs.length > 0) {
        const latestConvId = convs[0].id;
        const detailRes = await apiClient.get(`/conversations/${latestConvId}?limit=4`);
        const detailData = detailRes.data;
        const rawMsgs = detailData?.messages || [];
        const formatted = rawMsgs.map(formatBackendMessage);

        set((state) => ({
          chats: {
            ...state.chats,
            [id]: {
              conversationId: latestConvId,
              messages: formatted,
              hasMore: !!detailData?.has_more,
              totalMessages: detailData?.total_messages || formatted.length,
              isLoadingInitial: false,
              isLoadingOlder: false,
              initialLoaded: true,
            },
          },
        }));
      } else {
        // No conversation thread yet for this dataset/source
        set((state) => ({
          chats: {
            ...state.chats,
            [id]: {
              conversationId: null,
              messages: [],
              hasMore: false,
              totalMessages: 0,
              isLoadingInitial: false,
              isLoadingOlder: false,
              initialLoaded: true,
            },
          },
        }));
      }
    } catch (err) {
      console.warn("Could not fetch initial chats for target:", id, err);
      set((state) => ({
        chats: {
          ...state.chats,
          [id]: {
            ...(state.chats[id] || DEFAULT_CHAT_STATE),
            isLoadingInitial: false,
            initialLoaded: true,
          },
        },
      }));
    }
  },

  fetchOlderChats: async (datasetId: string) => {
    const current = get().chats[datasetId];
    if (
      !current ||
      !current.hasMore ||
      current.isLoadingOlder ||
      !current.conversationId ||
      current.messages.length === 0
    ) {
      return;
    }

    set((state) => ({
      chats: {
        ...state.chats,
        [datasetId]: {
          ...state.chats[datasetId],
          isLoadingOlder: true,
        },
      },
    }));

    try {
      const oldestMsg = current.messages[0];
      const res = await apiClient.get(
        `/conversations/${current.conversationId}?limit=4&before_id=${oldestMsg.id}`
      );
      const data = res.data;
      const rawOlderMsgs = data?.messages || [];
      const formattedOlder = rawOlderMsgs.map(formatBackendMessage);

      // Prepend older messages while avoiding any duplicate IDs
      const existingIds = new Set(current.messages.map((m: Message) => m.id));
      const uniqueOlder = formattedOlder.filter((m: Message) => !existingIds.has(m.id));
      const mergedMessages = [...uniqueOlder, ...current.messages];

      set((state) => ({
        chats: {
          ...state.chats,
          [datasetId]: {
            ...state.chats[datasetId],
            messages: mergedMessages,
            hasMore: !!data?.has_more,
            totalMessages: data?.total_messages || mergedMessages.length,
            isLoadingOlder: false,
          },
        },
      }));
    } catch (err) {
      console.error("Failed to load older chats for dataset:", datasetId, err);
      set((state) => ({
        chats: {
          ...state.chats,
          [datasetId]: {
            ...state.chats[datasetId],
            isLoadingOlder: false,
          },
        },
      }));
    }
  },

  appendMessage: (datasetId: string, message: Message) => {
    set((state) => {
      const current = state.chats[datasetId] || DEFAULT_CHAT_STATE;
      return {
        chats: {
          ...state.chats,
          [datasetId]: {
            ...current,
            messages: [...current.messages, message],
            totalMessages: current.totalMessages + 1,
          },
        },
      };
    });
  },

  updateMessage: (
    datasetId: string,
    messageId: string,
    updates: Partial<Message>
  ) => {
    set((state) => {
      const current = state.chats[datasetId];
      if (!current) return state;

      const updatedMessages = current.messages.map((m) =>
        m.id === messageId ? { ...m, ...updates } : m
      );

      return {
        chats: {
          ...state.chats,
          [datasetId]: {
            ...current,
            messages: updatedMessages,
          },
        },
      };
    });
  },

  setConversationId: (datasetId: string, conversationId: string) => {
    set((state) => {
      const current = state.chats[datasetId] || DEFAULT_CHAT_STATE;
      return {
        chats: {
          ...state.chats,
          [datasetId]: {
            ...current,
            conversationId,
          },
        },
      };
    });
  },

  clearChats: (datasetId: string) => {
    get().createNewThread(datasetId);
  },
}));
