# STEP-14 — Frontend Workspace (Chat + Charts + Evidence)

---

## ✅ Previous Progress
- ✅ STEP-01–03: Infrastructure + auth
- ✅ STEP-04–06: File upload, ingestion, profiling
- ✅ STEP-07–08: Semantic layer + schema RAG
- ✅ STEP-09–11: Query agent (SQL + visualization + evidence)
- ✅ STEP-12: Full multi-agent supervisor
- ✅ STEP-13: Socket.IO realtime progress

---

## 🎯 Goal
Build the main **Workspace UI** — the page where users:
1. See their uploaded datasets in a sidebar
2. Ask questions in a chat input
3. Watch live progress as the agent works (STEP-13)
4. See answers as: chart + data table + evidence panel

This is the core UX of the product.

---

## 📐 Design

### Page layout

```
┌─────────────────────────────────────────────────────────┐
│ AskIt                                          [Logout] │
├───────────────┬─────────────────────────────────────────┤
│ Datasets      │ Conversation                            │
│               │                                         │
│ 📊 sales.xlsx │  You: "Total revenue by region?"        │
│ 📊 orders.csv │                                         │
│               │  ⏳ Understanding question...            │
│ [Upload]      │  ⏳ Generating SQL...                    │
│               │  ✅ Done!                                │
│               │                                         │
│               │  ┌─────────────────────────────┐        │
│               │  │    BAR CHART                │        │
│               │  └─────────────────────────────┘        │
│               │                                         │
│               │  [North: $450K] [South: $320K]          │
│               │                                         │
│               │  ▼ Source: sales.xlsx  Verified ✓       │
├───────────────┴─────────────────────────────────────────┤
│  Ask anything about sales.xlsx...              [Send]   │
└─────────────────────────────────────────────────────────┘
```

### Component tree

```
WorkspacePage
 ├── DatasetSidebar
 │     └── DatasetCard (per dataset)
 ├── ConversationPanel
 │     ├── MessageList
 │     │     └── MessageBubble (per message)
 │     │           ├── ProgressTracker (while loading)
 │     │           ├── ChartRenderer (when done)
 │     │           ├── DataTable
 │     │           └── EvidencePanel
 │     └── QueryInput
```

---

## 📁 Files to Create

```
frontend/src/
├── app/
│   ├── dashboard/
│   │   └── page.tsx               ← UPDATED (redirect to /workspace)
│   └── workspace/
│       └── page.tsx               ← NEW — main workspace
│
└── components/
    ├── layout/
    │   └── Sidebar.tsx            ← NEW
    │
    └── workspace/
        ├── DatasetSidebar.tsx     ← NEW
        ├── ConversationPanel.tsx  ← NEW
        ├── MessageBubble.tsx      ← NEW
        └── QueryInput.tsx         ← NEW
```

---

## 🔨 Implementation

### Step 14.1 — Types `types/workspace.ts`

```typescript
export interface Dataset {
  id: string;
  name: string;
  original_filename: string;
  file_type: string;
  size_bytes: number;
  status: "uploaded" | "processing" | "ready" | "error";
  created_at: string;
}

export interface ChartSpec {
  type: "bar" | "line" | "pie" | "scatter" | "table" | "none";
  x?: string;
  y?: string | string[];
  title?: string;
  description?: string;
  x_label?: string;
  y_label?: string;
}

export interface Evidence {
  source_name: string;
  confidence: "verified" | "warning" | "unverified";
  sql_query: string;
  rows_returned: number;
  warnings: string[];
  data_uploaded_at: string | null;
  metric_definitions: Array<{ label: string; formula: string }>;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sql?: string;
  rows?: Record<string, unknown>[];
  chart_spec?: ChartSpec;
  evidence?: Evidence;
  analysis_summary?: string;
  status: "loading" | "done" | "error";
  current_stage?: string;
}
```

---

### Step 14.2 — Dataset sidebar `components/workspace/DatasetSidebar.tsx`

```typescript
"use client";

import { useEffect, useState } from "react";
import apiClient from "@/lib/apiClient";
import { Dataset } from "@/types/workspace";

interface Props {
  selectedId: string | null;
  onSelect: (dataset: Dataset) => void;
}

export default function DatasetSidebar({ selectedId, onSelect }: Props) {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    apiClient.get("/datasets").then((r) => setDatasets(r.data));
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    const res = await apiClient.post("/datasets/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    setDatasets((prev) => [res.data, ...prev]);
    setUploading(false);
  };

  return (
    <aside className="w-64 border-r bg-gray-50 flex flex-col h-full">
      <div className="p-4 border-b">
        <h2 className="font-semibold text-gray-700">Datasets</h2>
        <label className="mt-2 block cursor-pointer">
          <span className="text-sm text-blue-600 hover:underline">
            {uploading ? "Uploading..." : "+ Upload file"}
          </span>
          <input
            type="file"
            accept=".xlsx,.csv"
            onChange={handleUpload}
            className="hidden"
            disabled={uploading}
          />
        </label>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {datasets.map((ds) => (
          <button
            key={ds.id}
            onClick={() => onSelect(ds)}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition
              ${selectedId === ds.id
                ? "bg-blue-100 text-blue-800 font-medium"
                : "hover:bg-gray-100 text-gray-700"
              }`}
          >
            <div className="font-medium truncate">{ds.name}</div>
            <div className="text-xs text-gray-400 flex items-center gap-1">
              <span className={ds.status === "ready" ? "text-green-500" : "text-yellow-500"}>●</span>
              {ds.status} · {ds.file_type.toUpperCase()}
            </div>
          </button>
        ))}
        {datasets.length === 0 && (
          <p className="text-xs text-gray-400 px-3 py-4">No datasets yet. Upload a file to start.</p>
        )}
      </div>
    </aside>
  );
}
```

---

### Step 14.3 — Query input `components/workspace/QueryInput.tsx`

```typescript
"use client";

import { useState } from "react";

interface Props {
  onSubmit: (question: string) => void;
  disabled: boolean;
  placeholder?: string;
}

export default function QueryInput({ onSubmit, disabled, placeholder }: Props) {
  const [question, setQuestion] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || disabled) return;
    onSubmit(question.trim());
    setQuestion("");
  };

  return (
    <form onSubmit={handleSubmit} className="border-t bg-white p-4 flex gap-3">
      <input
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder={placeholder || "Ask anything about your data..."}
        disabled={disabled}
        className="flex-1 border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:bg-gray-100"
      />
      <button
        type="submit"
        disabled={disabled || !question.trim()}
        className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
      >
        Send
      </button>
    </form>
  );
}
```

---

### Step 14.4 — Message bubble `components/workspace/MessageBubble.tsx`

```typescript
"use client";

import { Message } from "@/types/workspace";
import ProgressTracker from "@/components/chat/ProgressTracker";
import ChartRenderer from "@/components/charts/ChartRenderer";
import EvidencePanel from "@/components/evidence/EvidencePanel";

export default function MessageBubble({ message }: { message: Message }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="bg-blue-600 text-white rounded-2xl rounded-tr-none px-4 py-2 max-w-lg text-sm">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 max-w-3xl">
      {/* Loading state */}
      {message.status === "loading" && (
        <div className="bg-white border rounded-2xl rounded-tl-none px-4 py-3">
          <ProgressTracker
            currentStage={message.current_stage || "supervisor"}
            isDone={false}
          />
        </div>
      )}

      {/* Done state */}
      {message.status === "done" && (
        <div className="bg-white border rounded-2xl rounded-tl-none px-4 py-3 space-y-4">

          {/* Analysis summary */}
          {message.analysis_summary && (
            <p className="text-gray-700 text-sm leading-relaxed">
              {message.analysis_summary}
            </p>
          )}

          {/* Chart */}
          {message.chart_spec && message.rows && (
            <ChartRenderer spec={message.chart_spec} rows={message.rows} />
          )}

          {/* Evidence */}
          {message.evidence && (
            <EvidencePanel evidence={message.evidence} />
          )}
        </div>
      )}

      {/* Error state */}
      {message.status === "error" && (
        <div className="bg-red-50 border border-red-200 rounded-2xl px-4 py-3 text-red-600 text-sm">
          {message.content}
        </div>
      )}
    </div>
  );
}
```

---

### Step 14.5 — Main workspace page `app/workspace/page.tsx`

```typescript
"use client";

import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useRouter } from "next/navigation";
import DatasetSidebar from "@/components/workspace/DatasetSidebar";
import MessageBubble from "@/components/workspace/MessageBubble";
import QueryInput from "@/components/workspace/QueryInput";
import { Dataset, Message } from "@/types/workspace";
import apiClient from "@/lib/apiClient";
import { watchJob } from "@/lib/socket";

export default function WorkspacePage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isQuerying, setIsQuerying] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLoading && !user) router.push("/login");
  }, [user, isLoading, router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleQuery = async (question: string) => {
    if (!selectedDataset || isQuerying) return;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
      status: "done",
    };

    const assistantMsg: Message = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      status: "loading",
      current_stage: "supervisor",
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsQuerying(true);

    try {
      // Start the job
      const res = await apiClient.post("/conversations/query", {
        question,
        dataset_id: selectedDataset.id,
      });
      const { job_id } = res.data;

      // Watch for Socket.IO events
      const cleanup = watchJob(
        job_id,
        // onProgress
        (event) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? { ...m, current_stage: event.stage }
                : m
            )
          );
        },
        // onDone
        (data) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsg.id
                ? {
                    ...m,
                    status: data.error ? "error" : "done",
                    content: data.error || "",
                    sql: data.sql,
                    rows: data.rows,
                    chart_spec: data.chart_spec,
                    evidence: data.evidence,
                    analysis_summary: data.analysis_summary,
                  }
                : m
            )
          );
          setIsQuerying(false);
          cleanup();
        }
      );
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsg.id
            ? { ...m, status: "error", content: "Failed to start query." }
            : m
        )
      );
      setIsQuerying(false);
    }
  };

  if (isLoading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <DatasetSidebar
        selectedId={selectedDataset?.id || null}
        onSelect={setSelectedDataset}
      />

      {/* Main panel */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="border-b bg-white px-6 py-3 flex items-center justify-between">
          <div>
            <h1 className="font-bold text-gray-800">
              {selectedDataset ? selectedDataset.name : "AskIt Workspace"}
            </h1>
            {selectedDataset && (
              <p className="text-xs text-gray-400">{selectedDataset.original_filename}</p>
            )}
          </div>
          <span className="text-sm text-gray-500">{user?.email}</span>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {!selectedDataset && (
            <div className="text-center text-gray-400 mt-20">
              <p className="text-2xl mb-2">📊</p>
              <p className="font-medium">Select a dataset from the left panel</p>
              <p className="text-sm">or upload a new Excel/CSV file</p>
            </div>
          )}

          {selectedDataset && messages.length === 0 && (
            <div className="text-center text-gray-400 mt-20">
              <p className="text-lg font-medium">Ask a question about {selectedDataset.name}</p>
              <p className="text-sm mt-1">Try: "What is the total revenue by region?"</p>
            </div>
          )}

          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <QueryInput
          onSubmit={handleQuery}
          disabled={!selectedDataset || isQuerying}
          placeholder={
            selectedDataset
              ? `Ask anything about ${selectedDataset.name}...`
              : "Select a dataset first"
          }
        />
      </div>
    </div>
  );
}
```

---

## ✔️ Verification

| Check | Expected |
|---|---|
| Visit `/workspace` | Workspace layout renders |
| Upload a CSV via sidebar | File appears in sidebar |
| Select dataset + ask question | Progress stages animate |
| Question answered | Chart + table + evidence shown |
| Click evidence panel | Expands with SQL |
| Ask another question | New messages appear below |
| No dataset selected | Input disabled |

---

## 📝 Notes
- This is the minimum viable workspace. Future steps add: conversation history, saved queries, "Why?" button, "Continue analysis" suggestions.
- The sidebar upload triggers the full pipeline from STEP-04 (upload → ingest → profile → semantic layer → embeddings).
- `DataTable` and `ChartRenderer` are already built in STEP-10 — they're reused here unchanged.
- In a future step, the workspace adds a semantic layer editor so users can review and confirm column classifications.
