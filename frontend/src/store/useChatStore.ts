import { create } from "zustand";
import { Message } from "@/types/workspace";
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

  getChatState: (datasetId: string) => DatasetChatState;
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

  getChatState: (id: string) => {
    return get().chats[id] || DEFAULT_CHAT_STATE;
  },

  fetchInitialChats: async (id: string, isSource = false, force = false) => {
    if (!id) return;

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
    set((state) => ({
      chats: {
        ...state.chats,
        [datasetId]: {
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
}));
