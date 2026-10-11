# AskIt Chat UI/UX Design System
### Research-Driven Specification: What ChatGPT, Claude & Gemini Do Best — and How AskIt Levels Up

---

> [!IMPORTANT]
> This document covers two things: (1) a research-backed UI/UX design spec for the chat section, and (2) a concrete backend plan for how the AI returns **structured content** so the frontend can render rich, component-driven responses — not raw markdown text.

---

## Part 1 — Research: What the Big Three Do Best

### ChatGPT (OpenAI)

| What it does | Why it works |
|---|---|
| **Centered reading width** (max ~860px) | Text never stretches — reading stays comfortable regardless of monitor size |
| **Streaming with layout stability** | Content flows in without layout jumps; markdown blocks (code, tables) buffer until complete |
| **Dark user bubble** with high contrast | Creates unmistakable visual rhythm: user turn → AI turn |
| **Copy / Regenerate / Thumbs** on hover | Non-intrusive — tools appear only when needed |
| **Canvas / "Workbench" mode** | Sends complex outputs (documents, code) to a persistent side panel, keeping the chat clean |
| **Suggested follow-ups** (below each answer) | Drives exploration — reduces blank-page paralysis |
| **Compact input bar** with pill shape | Focused, inviting — does not visually dominate the screen |

**Key takeaway:** ChatGPT treats the chat as a **reading medium first**. Everything — width, typography, spacing — optimizes for quick scanning and comfortable reading.

---

### Claude (Anthropic)

| What it does | Why it works |
|---|---|
| **Artifact panel** (dual-pane) | Heavy outputs (code, documents, charts) open in a persistent right pane — keeping the conversation thread clean and scannable |
| **Artifact lifecycle states** | Requested → Generating → Published → Versioning — gives users a clear mental model of what the AI is doing |
| **Structured outputs via schema enforcement** | Returns machine-readable JSON that the client maps to actual UI components, not raw text |
| **Visual stability during streaming** | Markdown headers and bullet points render progressively without reflowing finished text |
| **Clean sans-serif typography** | Uses larger text sizes (~14-15px body) — easier to read long analytical answers |
| **"Thinking" chain shown collapsibly** | Reasoning is transparent but not intrusive — collapsed by default, expandable |

**Key takeaway:** Claude treats structured, **reusable artifacts as first-class citizens**. The interface separates the *dialogue* (left pane) from the *deliverable* (right pane), so complex outputs don't bury the conversation.

---

### Gemini (Google DeepMind)

| What it does | Why it works |
|---|---|
| **Adaptive cards** for different content types | Quotes, code, search results, image results — each gets a dedicated card-style block rather than inline prose |
| **Source citations** inline as chips | Builds trust — users can verify claims without leaving the chat |
| **Action buttons embedded in responses** | "Export," "Share," "Run in Colab" — outputs are immediately actionable |
| **Semantic sections** in responses | Automatically breaks answers into labelled sections (Overview, Key Points, Sources) |
| **"Show reasoning" expansion** | Similar to Claude's thinking chain — transparent without cluttering the default view |
| **Rich emoji + icons in section headers** | Adds visual hierarchy — makes long responses scannable without reading every word |

**Key takeaway:** Gemini treats responses as **structured documents**, not prose blobs. Each response is semantically organized and **interactive** — users can act on results without re-prompting.

---

## Part 2 — Current AskIt State (Honest Assessment)

### What's Working ✅
- Markdown rendering with inline bold, code chips, bullet lists
- Suggested follow-up questions as clickable pills
- SQL toggle (show/hide) for data transparency
- Chart + table toggle (chart vs. data view)
- EvidencePanel (confidence / source type)
- Progress tracker during query execution
- Dark user bubble (recently updated)
- Centered reading width at `max-w-3xl / max-w-4xl` (recently updated)

### What's Missing / Weak ❌
- **No structured content blocks** — everything comes back as a raw markdown string that `MarkdownText.tsx` heuristically parses
- **No KPI / metric cards** — headline numbers are buried inside paragraphs
- **No rich section structure** — sections like "Key Drivers," "Anomalies," "Recommended Actions" are not visually distinct
- **No response feedback** — no 👍/👎, no "Regenerate" button
- **No streaming markdown stability** — text can reflow as it streams
- **MarkdownText.tsx is brittle** — uses string heuristics ("suggested question") instead of semantic JSON to detect what to render
- **No progressive disclosure** — chart always renders full-height; no "show more / collapse"
- **No export actions** on charts — no "Download CSV" or "Copy as Table" embedded in chart card

---

## Part 3 — Proposed Design System

### 3.1 — Conversation Visual Hierarchy

```
┌─────────────────────────────────────────────────────────────────┐
│  [Centered stream — max-w-3xl / max-w-4xl]                     │
│                                                                  │
│  ┌────────────────── USER TURN ──────────────────────────────┐  │
│  │  [•] [Dark graphite bubble — bg-#17191c — right-aligned]  │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
│  ┌────────────────── AI TURN ────────────────────────────────┐  │
│  │  [AskIt Logo]  AskIt Analysis · dataset_name  [SQL] [Copy]│  │
│  │  ─────────────────────────────────────────────────────────│  │
│  │  [KPI CARDS ROW — new] ←─ large headline numbers          │  │
│  │  [INSIGHT TEXT — markdown body]                           │  │
│  │  [CHART CARD — capped height, toggle table]               │  │
│  │  [SECTION: Key Drivers / Anomalies / Recommendations]     │  │
│  │  [SUGGESTED FOLLOW-UPS — chips]                           │  │
│  │  ─────────────────────────────────────────────────────────│  │
│  │  [👍] [👎] [↺ Regenerate] [📋 Copy]                      │  │
│  └────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 — Typography & Color Tokens

```css
/* Body text in AI response */
--chat-body-size: 13.5px;
--chat-body-line-height: 1.7;
--chat-body-color: #17191c;

/* Section headers */
--chat-section-header-size: 11px;
--chat-section-header-weight: 700;
--chat-section-header-color: #858c89;
--chat-section-header-transform: uppercase;
--chat-section-header-tracking: 0.06em;

/* KPI value */
--kpi-value-size: 28px;
--kpi-value-weight: 700;
--kpi-value-color: #17191c;

/* KPI label */
--kpi-label-size: 11px;
--kpi-label-color: #5f6663;

/* User bubble */
--user-bubble-bg: #17191c;
--user-bubble-text: #ffffff;
--user-bubble-border: #2d3230;

/* AI card */
--ai-card-bg: #ffffff;
--ai-card-border: #e4e7e5;
--ai-card-radius: 1rem;
```

### 3.3 — Content Block Component Catalog

The frontend should render **typed content blocks** — never a flat markdown string. Here's the catalog:

| Block Type | Component | When Used |
|---|---|---|
| `kpi_group` | Row of 2–4 KPI cards with headline value + trend delta | Any query with 1 primary metric |
| `insight_text` | Rich markdown with headings, bullets, inline bold | Explanation / analysis paragraph |
| `chart` | ChartRenderer (bar/line/pie/scatter) | Data visualization |
| `data_table` | Paginated table | Raw rows |
| `section_header` | `h5` with icon and color accent | Groups content inside a turn |
| `suggestion_chips` | Row of clickable question pills | Follow-up question prompts |
| `sql_code` | Collapsible mono code block | SQL query |
| `anomaly_callout` | Amber warning callout | Detected outliers or data quality issues |
| `action_buttons` | Inline CTA row: Export CSV, Copy, Drill Down | Bottom of chart/table |

---

## Part 4 — Structured AI Response Schema

### 4.1 — The Problem Today

Today, `analysis_node.py` returns a **single raw markdown string** (`analysis_summary`). The frontend cannot know if the response should render as:
- A single-sentence answer
- A KPI card with a trend
- A multi-section deep analysis with 3 sections

The `MarkdownText.tsx` component tries to guess by pattern-matching strings like `"suggested question"` — which is fragile.

### 4.2 — The New Structured Response Schema

The backend should return a **typed response object** instead of a raw string. Here's the Pydantic schema:

```python
from pydantic import BaseModel
from typing import Literal, Optional, List, Union

class KPICard(BaseModel):
    type: Literal["kpi"] = "kpi"
    label: str               # "Total Revenue"
    value: str               # "1,245,320"
    unit: Optional[str]      # "USD", "%", "users", etc.
    trend: Optional[str]     # "+12.4%" or "-3.1%"
    trend_direction: Optional[Literal["up", "down", "neutral"]]
    context: Optional[str]   # "vs. previous period"

class InsightSection(BaseModel):
    type: Literal["insight"] = "insight"
    heading: Optional[str]   # "Key Drivers", "Anomaly Detected", None for body
    body: str                # Markdown-formatted text
    severity: Optional[Literal["info", "warning", "success"]]

class SuggestionChips(BaseModel):
    type: Literal["suggestions"] = "suggestions"
    questions: List[str]     # 2–4 follow-up question strings

class AnomalyCallout(BaseModel):
    type: Literal["anomaly"] = "anomaly"
    title: str               # "Outlier Detected"
    description: str         # Explanation of the anomaly
    severity: Literal["info", "warning", "critical"]

ContentBlock = Union[KPICard, InsightSection, SuggestionChips, AnomalyCallout]

class StructuredAnalysisResponse(BaseModel):
    """
    Replaces the raw `analysis_summary` string.
    Blocks are rendered in order by the frontend.
    """
    summary_headline: str               # 1–2 sentence TL;DR at top
    blocks: List[ContentBlock]          # Ordered content blocks
    confidence: Optional[float]         # 0.0–1.0
```

### 4.3 — Updated System Prompt for analysis_node.py

```python
STRUCTURED_ANALYSIS_PROMPT = """
You are a world-class data analytics copilot. Return a JSON object conforming to this schema:

{
  "summary_headline": "1–2 sentence direct answer citing the primary number(s).",
  "blocks": [
    {
      "type": "kpi",
      "label": "Metric Name",
      "value": "1,245",
      "unit": "USD",
      "trend": "+12.4%",
      "trend_direction": "up",
      "context": "vs. last month"
    },
    {
      "type": "insight",
      "heading": "Key Drivers",
      "body": "Markdown body with **bold** values and `column_names`.",
      "severity": "info"
    },
    {
      "type": "suggestions",
      "questions": ["What drove the growth in Q3?", "Show breakdown by region"]
    }
  ]
}

RULES:
1. Always start blocks with 1–4 KPI cards for any query with quantitative results.
2. Include an insight block for analysis, overview, or comparison query types.
3. Include a suggestions block with 2–3 follow-up questions.
4. For anomaly detection: add an anomaly block if any value deviates >30% from the mean.
5. Keep insight body under 120 words. Use bullet points for 3+ key drivers.
6. Return ONLY valid JSON — no prose outside the JSON object.
"""
```

### 4.4 — Frontend Rendering Architecture

```
analysis_response (structured JSON)
      ↓
MessageBubble.tsx — orchestrates block rendering
      ↓
┌─────────────────────────────────────────────┐
│  summary_headline                            │
│  ─────────────────────────────────────────  │
│  blocks.map((block) => {                     │
│    kpi       → <KPICardRow />               │
│    insight   → <InsightBlock />             │
│    anomaly   → <AnomalyCallout />           │
│    suggestions → <SuggestionChips />        │
│  })                                          │
│  ─────────────────────────────────────────  │
│  [Chart from chart_spec]                     │
│  [EvidencePanel]                             │
└─────────────────────────────────────────────┘
```

---

## Part 5 — Response Feedback & Actions

### 5.1 — Per-Message Toolbar (from ChatGPT + Claude)

```
[👍 Helpful] [👎 Not helpful] [↺ Regenerate] [📋 Copy] [🔗 Share]
```

- Show below every completed AI message
- 👍/👎 send feedback to backend (simple `POST /api/messages/{id}/feedback`)
- "Regenerate" retriggers the same query via Socket.IO
- "Share" copies a permalink to the thread

### 5.2 — Chart Action Buttons (from Gemini)

Embedded inside the ChartRenderer card footer:

```
[📥 Export CSV]  [📋 Copy as Markdown Table]  [⤢ Expand]
```

---

## Part 6 — Implementation Roadmap

### Phase 1 — Structured Response (Backend) 🔥 High Priority
- [ ] Add `StructuredAnalysisResponse` Pydantic model to `/app/schemas/`
- [ ] Update `analysis_node.py` to use `json_object` response format and `STRUCTURED_ANALYSIS_PROMPT`
- [ ] Add `structured_response` field to the Socket.IO event payload
- [ ] Handle backward compatibility: fall back to raw `analysis_summary` if JSON parse fails

### Phase 2 — Content Block Renderer (Frontend) 🔥 High Priority  
- [ ] Create `KPICardRow.tsx` component (2–4 cards in a horizontal flex row)
- [ ] Create `InsightBlock.tsx` component (heading + markdown body + severity accent)
- [ ] Create `SuggestionChips.tsx` component (replaces heuristic detection in `MarkdownText.tsx`)
- [ ] Create `AnomalyCallout.tsx` component (amber/red callout card)
- [ ] Update `MessageBubble.tsx` to consume `structured_response` blocks
- [ ] Update `types/workspace.ts` with new `StructuredBlock` union types

### Phase 3 — Feedback & Actions 🟡 Medium Priority
- [ ] Add 👍/👎 + Regenerate toolbar to MessageBubble done state
- [ ] Add Export CSV + Copy Table buttons to ChartRenderer footer
- [ ] Implement `POST /api/messages/{id}/feedback` backend endpoint
- [ ] Add "Expand chart" full-screen modal overlay

### Phase 4 — Streaming Stability 🟡 Medium Priority
- [ ] Buffer markdown block rendering — defer headers/bullets until block is complete
- [ ] Stream `summary_headline` first, then progressively reveal blocks
- [ ] Add `aria-live="polite"` to chat scroll container for accessibility

### Phase 5 — Progressive Disclosure 🟢 Low Priority
- [ ] Collapse deep insight sections after 3 lines with "Show more ▾"
- [ ] Collapse KPI group to single most-important metric on mobile
- [ ] Add "View in Canvas" (Claude-style side panel) for large chart outputs

---

## Part 7 — KPI Card Design Spec

```
┌──────────────────────────────────────────────────────────────────┐
│ KPI Card Row (max 4 per row, wraps on mobile)                    │
├─────────────────┬──────────────────┬────────────────┬───────────┤
│ Total Revenue   │ Avg Order Value  │ Customer Count │ Churn %   │
│ $1,245,320      │ $87.40           │ 14,250         │ 3.2%      │
│ ↑ +12.4%        │ ↑ +2.1%          │ → same         │ ↓ -0.5%   │
│ vs. last month  │ vs. last month   │                │           │
├─────────────────┴──────────────────┴────────────────┴───────────┤
│ Colors: green bg for up, red/amber for down, gray for neutral    │
└──────────────────────────────────────────────────────────────────┘
```

**CSS Design Tokens:**
```tsx
// KPI Card
<div className="bg-white border border-[#e4e7e5] rounded-xl p-4 flex flex-col gap-1">
  <span className="text-[11px] font-semibold text-[#858c89] uppercase tracking-wider">{label}</span>
  <span className="text-2xl font-bold text-[#17191c] tabular-nums">{value}</span>
  <div className="flex items-center gap-1 text-xs">
    <TrendArrow />
    <span className={trend > 0 ? "text-emerald-600" : "text-red-500"}>{trend}</span>
    <span className="text-[#858c89]">{context}</span>
  </div>
</div>
```

---

## Part 8 — Insight Block Design Spec

```
┌──────────────────────────────────────────────────────────────────┐
│  [ⓘ] KEY DRIVERS                            severity: info      │
│  ─────────────────────────────────────────────────────────────── │
│  Revenue growth was driven primarily by:                          │
│  • **Organic traffic** surge (+20%) in September                  │
│  • New **Enterprise plan** tier adoption (3× vs. Q2)             │
│  • Partially offset by churn in `basic_tier` (+8%)               │
└──────────────────────────────────────────────────────────────────┘
```

**Severity accent colors:**
| Severity | Border | Background | Icon |
|---|---|---|---|
| `info` | `#bfe7cf` | `#f0faf5` | `ⓘ` emerald |
| `warning` | `#fde68a` | `#fffbeb` | `⚠` amber |
| `success` | `#6ee7b7` | `#ecfdf5` | `✓` green |
| `critical` | `#fca5a5` | `#fef2f2` | `⚡` red |

---

## Summary

| Area | Current | Target |
|---|---|---|
| AI response format | Raw markdown string | Typed JSON blocks (KPI, Insight, Suggestions, Anomaly) |
| KPI values | Buried in prose | Dedicated `KPICardRow` component with trend deltas |
| Section structure | Heuristic markdown | Explicit `InsightBlock` with `heading` + `severity` |
| Suggested questions | String pattern matching | JSON `suggestions` block, always present |
| Chart height | 390px (too tall) | 320–340px (capped, updated ✅) |
| Pie chart layout | Centered with bottom legend | Side-by-side donut + vertical legend (updated ✅) |
| Chat width | `max-w-5xl xl:max-w-6xl` | `max-w-3xl xl:max-w-4xl` (updated ✅) |
| User bubble | Low-contrast gray | High-contrast dark graphite (updated ✅) |
| Response feedback | None | 👍/👎 + Regenerate per message |
| Chart actions | None | Export CSV + Copy Table in footer |
| Streaming stability | Basic | Deferred block rendering (Phase 4) |
