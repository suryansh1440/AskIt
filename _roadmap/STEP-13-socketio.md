# STEP-13 — Socket.IO Realtime Progress Events

---

## ✅ Previous Progress
- ✅ STEP-01–03: Infrastructure + auth
- ✅ STEP-04–06: File upload, ingestion, profiling
- ✅ STEP-07–08: Semantic layer + schema RAG
- ✅ STEP-09–11: Query agent (SQL + visualization + evidence)
- ✅ STEP-12: Full LangGraph multi-agent supervisor

---

## 🎯 Goal
Make the AI query pipeline **real-time** — the frontend shows live progress as the agent works:

```
⏳ Understanding your question...
⏳ Finding relevant columns...
⏳ Generating SQL...
⏳ Executing query...
⏳ Analyzing results...
⏳ Building chart...
✅ Done!
```

This is built with Socket.IO. The backend emits events from each LangGraph node. The frontend listens and updates the UI progressively.

After this step:
- Each LangGraph node emits a progress event
- Frontend shows a live progress bar during querying
- User can see what the agent is doing at each step

---

## 📐 Design (OOP / SOLID)

### Event contract

Every event has the same shape:

```python
class ProgressEvent:
    job_id: str         # unique ID per query
    stage: str          # "schema" | "sql_gen" | "execute" | "analysis" | "visualize" | "done" | "error"
    message: str        # human-readable status
    data: dict | None   # optional payload (e.g., the generated SQL)
```

### Architecture

```
Frontend
  ↓ POST /conversations/query (get job_id)
  ↓ connect socket to room: job_{job_id}

Backend (FastAPI)
  ↓ start query job
  ↓ LangGraph runs in background task
  ↓ each node calls emit(job_id, event)
  ↓ Socket.IO broadcasts to room
  ↓ Frontend receives and displays

Result
  ↓ socket "done" event carries final answer
```

---

## 📁 Files to Create / Modify

```
backend/
├── app/
│   ├── core/
│   │   └── socket_manager.py         ← NEW — Socket.IO server
│   │
│   ├── agents/
│   │   └── nodes/
│   │       └── (all nodes updated to emit events)
│   │
│   └── api/
│       └── conversations.py          ← UPDATED — async job + events
│
frontend/
├── src/
│   ├── lib/
│   │   └── socket.ts                 ← NEW — Socket.IO client
│   └── components/
│       └── chat/
│           └── ProgressTracker.tsx   ← NEW — live progress display
```

---

## 🔨 Implementation

### Step 13.1 — Update `requirements.txt`

```
python-socketio==5.11.4
python-socketio[asyncio_client]==5.11.4
uvicorn[standard]==0.30.6
```

---

### Step 13.2 — Socket.IO server `core/socket_manager.py`

```python
import socketio
from fastapi import FastAPI

# Create Socket.IO async server
# Redis adapter needed for multiple workers (add later when scaling)
sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins="*",      # tighten this in production
)

socket_app = socketio.ASGIApp(sio)

def mount_socketio(app: FastAPI) -> None:
    """Mount Socket.IO on the FastAPI app at /ws."""
    app.mount("/ws", socket_app)

@sio.event
async def connect(sid, environ, auth):
    print(f"[Socket] Client connected: {sid}")

@sio.event
async def disconnect(sid):
    print(f"[Socket] Client disconnected: {sid}")

@sio.event
async def join_job(sid, data):
    """Client sends {job_id: '...'} to join the job room."""
    job_id = data.get("job_id")
    if job_id:
        await sio.enter_room(sid, f"job_{job_id}")
        print(f"[Socket] {sid} joined room job_{job_id}")

async def emit_progress(job_id: str, stage: str, message: str, data: dict | None = None):
    """
    Emit a progress event to all clients watching this job.
    Called from LangGraph nodes.
    """
    await sio.emit(
        "progress",
        {"job_id": job_id, "stage": stage, "message": message, "data": data or {}},
        room=f"job_{job_id}",
    )
```

---

### Step 13.3 — Update `main.py` to mount Socket.IO

```python
from app.core.socket_manager import mount_socketio

# Add at the end of app creation
mount_socketio(app)
```

---

### Step 13.4 — Add job_id to QueryState

```python
class QueryState(TypedDict):
    job_id: str   # NEW — used for Socket.IO room
    # ... rest of existing fields
```

---

### Step 13.5 — Update each node to emit events

The pattern is the same for every node. Example for `supervisor_node.py`:

```python
from app.core.socket_manager import emit_progress

async def supervisor_node(state: QueryState) -> QueryState:
    await emit_progress(state["job_id"], "supervisor", "Understanding your question...")
    
    # ... existing supervisor logic ...
    
    return {**state, "plan": plan}
```

Apply this to each node with these messages:

| Node | Stage | Message |
|---|---|---|
| supervisor_node | `"supervisor"` | `"Understanding your question..."` |
| schema_node | `"schema"` | `"Finding relevant columns..."` |
| sql_gen_node | `"sql_gen"` | `"Generating SQL query..."` |
| execute_node | `"execute"` | `"Executing query..."` |
| analysis_node | `"analysis"` | `"Analyzing results..."` |
| visualization_node | `"visualize"` | `"Building visualization..."` |
| evidence_node | `"evidence"` | `"Verifying answer..."` |

After evidence_node, emit the final `"done"` event with the result:

```python
# At the end of evidence_node:
await emit_progress(state["job_id"], "done", "Answer ready!", data={
    "sql": state.get("generated_sql"),
    "rows": state.get("result_rows"),
    "chart_spec": state.get("chart_spec", {}).dict() if state.get("chart_spec") else None,
    "evidence": state.get("evidence", {}).dict() if state.get("evidence") else None,
    "analysis_summary": state.get("analysis_summary"),
    "error": state.get("error"),
})
```

---

### Step 13.6 — Update API endpoint

The endpoint now:
1. Creates a `job_id`
2. Returns the `job_id` immediately
3. Runs the LangGraph agent as a background task

```python
import uuid
import asyncio
from fastapi import BackgroundTasks

class StartQueryResponse(BaseModel):
    job_id: str
    message: str

@router.post("/query", response_model=StartQueryResponse)
async def run_query(
    body: QueryRequest,
    background_tasks: BackgroundTasks,
    user=Depends(get_current_user_dep),
    db: AsyncSession = Depends(get_db),
):
    """
    Start a query job. Returns job_id immediately.
    Frontend connects to Socket.IO room `job_{job_id}` for progress.
    """
    job_id = str(uuid.uuid4())

    initial_state: QueryState = {
        "job_id": job_id,
        "question": body.question,
        "dataset_id": body.dataset_id,
        "user_id": user.id,
        # ... other initial fields
    }

    async def run_agent():
        await query_agent.ainvoke(initial_state)

    background_tasks.add_task(run_agent)

    return StartQueryResponse(
        job_id=job_id,
        message="Query started. Connect to Socket.IO for progress."
    )
```

---

### Step 13.7 — Frontend Socket.IO client `lib/socket.ts`

```typescript
import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_WS_URL || "http://localhost:8000", {
      path: "/ws/socket.io",  // matches the /ws mount path
    });
  }
  return socket;
}

export interface ProgressEvent {
  job_id: string;
  stage: string;
  message: string;
  data: Record<string, unknown>;
}

export function watchJob(
  jobId: string,
  onProgress: (event: ProgressEvent) => void,
  onDone: (data: Record<string, unknown>) => void
): () => void {
  const sock = getSocket();

  // Join the job room
  sock.emit("join_job", { job_id: jobId });

  sock.on("progress", (event: ProgressEvent) => {
    if (event.job_id !== jobId) return;
    if (event.stage === "done") {
      onDone(event.data);
    } else {
      onProgress(event);
    }
  });

  // Return cleanup function
  return () => {
    sock.off("progress");
  };
}
```

---

### Step 13.8 — Frontend ProgressTracker `components/chat/ProgressTracker.tsx`

```typescript
"use client";

interface ProgressEvent {
  stage: string;
  message: string;
}

const stageOrder = ["supervisor", "schema", "sql_gen", "execute", "analysis", "visualize", "evidence", "done"];

const stageLabels: Record<string, string> = {
  supervisor: "Understanding question",
  schema: "Finding columns",
  sql_gen: "Generating SQL",
  execute: "Executing query",
  analysis: "Analyzing results",
  visualize: "Building chart",
  evidence: "Verifying answer",
  done: "Done!",
};

export default function ProgressTracker({
  currentStage,
  isDone,
}: {
  currentStage: string;
  isDone: boolean;
}) {
  const currentIndex = stageOrder.indexOf(currentStage);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {stageOrder.slice(0, -1).map((stage, i) => {
        const done = i < currentIndex || isDone;
        const active = i === currentIndex && !isDone;
        return (
          <div key={stage} className="flex items-center gap-1">
            <span
              className={`text-xs px-2 py-1 rounded-full font-medium
                ${done ? "bg-green-100 text-green-700" : ""}
                ${active ? "bg-blue-100 text-blue-700 animate-pulse" : ""}
                ${!done && !active ? "bg-gray-100 text-gray-400" : ""}
              `}
            >
              {done ? "✓" : active ? "⏳" : "○"} {stageLabels[stage]}
            </span>
            {i < stageOrder.length - 2 && (
              <span className="text-gray-300 text-xs">→</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
```

---

### Step 13.9 — Install frontend Socket.IO

```bash
cd frontend
npm install socket.io-client
```

---

## ✔️ Verification

1. Start a query via `POST /conversations/query` → get `job_id`
2. Open browser console and run:

```javascript
const socket = io("http://localhost:8000", { path: "/ws/socket.io" });
socket.emit("join_job", { job_id: "YOUR_JOB_ID" });
socket.on("progress", (e) => console.log(e));
```

Expected console output (in order):
```
{stage: "supervisor", message: "Understanding your question..."}
{stage: "schema",     message: "Finding relevant columns..."}
{stage: "sql_gen",    message: "Generating SQL query..."}
{stage: "execute",    message: "Executing query..."}
{stage: "visualize",  message: "Building visualization..."}
{stage: "evidence",   message: "Verifying answer..."}
{stage: "done",       message: "Answer ready!", data: {...}}
```

| Check | Expected |
|---|---|
| POST returns `job_id` immediately | ✅ (~10ms) |
| Socket events arrive in order | ✅ |
| `done` event contains full answer | ✅ |
| Frontend `ProgressTracker` animates | ✅ |

---

## 📝 Notes
- The frontend no longer polls — it reacts to Socket.IO events. This is much more efficient.
- For multiple backend instances, add Redis-based Socket.IO adapter (1 line change) — no frontend changes needed.
- The `data` field in the `done` event carries the full query result, so the frontend doesn't need to make another HTTP request.
- In STEP-14, the full workspace chat UI uses `watchJob()` and `ProgressTracker` together.
