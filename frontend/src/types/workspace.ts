import { ChartSpec } from "@/components/charts/ChartRenderer";
import { Evidence } from "@/components/evidence/EvidencePanel";

export interface Dataset {
  id: string;
  name: string;
  original_filename: string;
  file_type: string;
  size_bytes: number;
  row_count?: number | null;
  column_count?: number | null;
  status: "uploaded" | "processing" | "ready" | "error";
  created_at: string;
  updated_at?: string;
  description?: string;
}

export type { ChartSpec, Evidence };

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sql?: string;
  rows?: Record<string, unknown>[];
  columns?: string[];
  chart_spec?: ChartSpec;
  evidence?: Evidence;
  analysis_summary?: string;
  resolved_question?: string;
  is_followup?: boolean;
  status: "loading" | "done" | "error";
  current_stage?: string;
  current_message?: string;
  created_at?: string;
}

export interface ConversationThread {
  id: string;
  dataset_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  messages: Message[];
}

export interface ConversationSummary {
  id: string;
  dataset_id?: string | null;
  source_id?: string | null;
  title?: string | null;
  created_at: string;
  updated_at: string;
  message_count?: number;
}

