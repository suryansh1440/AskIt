# AI Data Analytics Platform — Design Requirements

## 0. Purpose

This document is the visual and UX source of truth for building the AI Data Analytics Platform frontend.

The product is an AI-native analytics workspace where users can:

- Create an account and workspace.
- Upload Excel/CSV files.
- Connect databases in later versions.
- Ask natural-language questions about their data.
- Watch AI analysis progress in real time.
- View tables, KPI cards, line/bar/pie/scatter/heatmap charts, maps, and 3D globe visualizations.
- Inspect SQL, data sources, assumptions, and evidence behind answers.
- Later analyze PDF, DOCX, and other unstructured sources.
- Save conversations, insights, reports, datasets, and reusable analyses.

The visual direction is **light, minimal, clean, technical, trustworthy, and data-first**.

The design should take inspiration from the clarity and product-oriented feel of MongoDB/Atlas/Compass, the restraint and hierarchy of Linear, the typography/borders discipline of Vercel/Geist, and the token/composable approach of Supabase/shadcn. It must NOT copy any brand's UI, assets, illustrations, exact layouts, or proprietary visual identity.

---

# 1. Design North Star

## Desired feeling

The application should feel like:

> "A calm professional data laboratory where complicated data becomes understandable."

Users should perceive the product as:

- trustworthy
- intelligent
- fast
- precise
- organized
- professional
- easy to learn
- powerful without looking complicated

## Avoid feeling like

- a generic AI chatbot
- a noisy SaaS dashboard
- a crypto/fintech landing page
- a gaming interface
- an over-animated AI demo
- a spreadsheet clone
- a dark developer-only tool
- a dashboard made of dozens of floating cards

## Core visual principle

**Content should win over decoration.**

Large whitespace, clear typography, restrained borders, subtle surfaces, and purposeful accent colors should communicate quality.

---

# 2. Research Summary

## MongoDB / Atlas / Compass

Observed direction:

- Product-first information hierarchy.
- Strong whitespace around technical/product content.
- Clear primary CTA.
- Strong use of a restrained green brand accent.
- Technical credibility without making the interface feel like a terminal.
- Compass emphasizes an easy-to-navigate visual data exploration experience, with sidebar navigation, visual data modeling, query/analysis workflows, and light/dark themes.
- MongoDB's current platform positioning combines data, retrieval, analytics, and agents, which is conceptually close to this product's future direction.

Design takeaway:

- Use a restrained green accent rather than many bright colors.
- Make data exploration the primary interaction.
- Use strong section/page titles and quiet secondary metadata.
- Keep navigation persistent and predictable.

Research references:
- https://www.mongodb.com/products/platform
- https://www.mongodb.com/docs/compass/
- https://www.mongodb.com/docs/compass/settings/settings-reference/

## Linear

Observed direction:

- Very strong information hierarchy.
- Compact but breathable layouts.
- Dense information without visual clutter.
- Sidebar + workspace pattern works well for complex professional software.
- Minimal chrome and restrained use of color.
- Clear active states and predictable navigation.

Design takeaway:

- Use a workspace-style app shell.
- Keep sidebar controls compact.
- Prefer one strong content area instead of many disconnected panels.
- Use subtle dividers and surfaces to separate content.

Research reference:
- https://linear.app/

## Vercel / Geist

Observed design guidance:

- Crisp borders.
- Layered but restrained shadows.
- Consistent/nested radii.
- Strong typography hierarchy.
- Accessible chart palettes.
- Interactive states should visibly increase contrast.
- Typography should define `font-size`, `line-height`, `letter-spacing`, and `font-weight` together rather than independently.

Design takeaway:

- Use typography as a major design element.
- Prefer borders over heavy shadows.
- Use very subtle shadow only when elevation is necessary.
- Define a real type scale and do not improvise sizes per component.

Research references:
- https://vercel.com/geist/typography
- https://vercel.com/design/guidelines

## Supabase

Observed design system practices:

- Centralized design tokens.
- Light/dark/system themes.
- Semantic colors instead of raw color values throughout components.
- Explicit surface/border/text hierarchy.
- Tailwind-compatible CSS variables.
- Design system components and patterns are treated as reusable building blocks.

Design takeaway:

- All colors must be semantic design tokens.
- Components must consume tokens, not hard-coded colors.
- Keep theming centralized from day one.
- Design the system so dark mode can be added later without rewriting components.

Research references:
- https://supabase.com/design-system
- https://supabase.com/design-system/docs/color-usage
- https://supabase.com/design-system/docs/theming

## shadcn/ui

Relevant principles:

- Build with composable components.
- Prefer existing components before creating custom ones.
- Use semantic colors.
- Keep component code open and customizable.
- Make the design system easy for humans and AI coding tools to understand.

Design takeaway:

- Use shadcn/ui as the component foundation.
- Create a small internal design system on top of it.
- Do not introduce five different UI libraries.
- Keep component APIs predictable and composable.

Research references:
- https://ui.shadcn.com/docs
- https://ui.shadcn.com/docs/components

## Databricks

Relevant workspace patterns:

- Sidebar-based analytics workspace.
- Central search/navigation.
- AI/data question entry point.
- Workspace objects organized into predictable sections.
- Light and dark workspace themes.
- Data/analytics products benefit from domain-oriented navigation and discoverability.

Design takeaway:

- Use a workspace app shell instead of a marketing-style dashboard after login.
- Make "Ask your data" highly visible.
- Keep datasets, conversations, insights, and reports easy to discover.

Research references:
- https://docs.databricks.com/gcp/en/workspace/navigate-workspace
- https://docs.databricks.com/aws/en/genie-one/

---

# 3. Global Design Language

## Style keywords

`Minimal` `Light` `Technical` `Editorial` `Trustworthy` `Data-first` `Quiet` `Precise`

## Main visual rules

1. White or very light neutral backgrounds.
2. One primary brand accent.
3. Text hierarchy must do most of the visual work.
4. Borders are more important than shadows.
5. Avoid excessive rounded cards.
6. Avoid gradients except in rare, purposeful marketing moments.
7. Avoid glassmorphism.
8. Avoid neon colors.
9. Avoid oversized dashboard cards.
10. Use whitespace aggressively.
11. Keep controls compact but comfortable.
12. Every chart must have a clear title and context.
13. Every AI answer should expose evidence/details when expanded.
14. Every important loading state should communicate what the system is doing.

---

# 4. Color System

Use CSS variables/Tailwind semantic tokens. Do not hard-code colors inside components unless defining the token itself.

## Base light theme

```css
:root {
  --background: #ffffff;
  --foreground: #17191c;

  --surface: #ffffff;
  --surface-subtle: #f7f8f8;
  --surface-muted: #f1f3f2;
  --surface-elevated: #ffffff;

  --border: #e6e8e7;
  --border-strong: #d4d8d6;

  --text-primary: #17191c;
  --text-secondary: #5f6663;
  --text-muted: #858c89;

  --brand: #10a37f;
  --brand-hover: #0b8f70;
  --brand-soft: #e7f7f1;
  --brand-foreground: #ffffff;

  --success: #18864b;
  --success-soft: #eaf7ef;

  --warning: #a96800;
  --warning-soft: #fff4df;

  --danger: #c63b43;
  --danger-soft: #fdebed;

  --info: #3568c8;
  --info-soft: #edf3ff;

  --ring: #10a37f;
}
```

The brand color can be adjusted later after the final logo/brand direction is selected. The critical requirement is that the product uses **one primary accent family**, not a rainbow of product colors.

## Surface hierarchy

Use surfaces in this order:

```text
Page background
  ↓
Subtle sections / hover backgrounds
  ↓
Cards / panels
  ↓
Elevated overlays / dialogs
```

Most panels should use a border rather than a shadow.

## Color usage

Brand green:

- primary CTA
- active navigation indicator
- selected controls
- links where appropriate
- AI processing indicator
- verified status

Do NOT use green for every icon or every piece of metadata.

Semantic status colors:

- Success = green
- Warning = amber
- Error = red
- Information = blue

Do not use semantic colors as decoration.

---

# 5. Typography

## Primary font

Use **Inter** or **Geist Sans**.

Preferred implementation:

- Geist if available in the project.
- Otherwise Inter.

## Monospace font

Use **Geist Mono** or **JetBrains Mono** for:

- SQL
- code
- dataset identifiers
- API keys shown in masked contexts
- numeric technical metadata where useful

## Type scale

```text
Display:   48 / 52, weight 600
H1:        32 / 38, weight 600
H2:        24 / 30, weight 600
H3:        18 / 24, weight 600
Body:      14 / 22, weight 400
Body Large:16 / 24, weight 400
Label:     13 / 18, weight 500
Caption:   12 / 16, weight 400
Code:      13 / 20, mono
```

For the logged-in product, prefer restrained headings. Do not use giant marketing typography inside the data workspace.

## Typography rules

- Use sentence case by default.
- Do not write entire dashboard headings in uppercase.
- Do not use more than three text weights within one component.
- Avoid light/ultra-light font weights.
- Keep line-height comfortable for analytical text.
- Numbers in KPI cards should be visually dominant but not absurdly large.

---

# 6. Spacing System

Use a 4px base grid.

```text
4px   — micro gap
8px   — tight gap
12px  — control spacing
16px  — standard component spacing
20px  — compact section spacing
24px  — panel padding
32px  — major section gap
40px  — page section gap
48px  — large separation
64px  — major page separation
80px+ — marketing hero whitespace
```

Default app page padding:

- Desktop: 32px
- Tablet: 24px
- Mobile: 16px

Panel/card padding:

- Compact: 16px
- Standard: 20–24px
- Large analysis area: 24–32px

Avoid inconsistent spacing values.

---

# 7. Border Radius

Use restrained rounding.

```text
radius-sm:   6px
radius-md:   8px
radius-lg:   10px
radius-xl:   12px
radius-pill: 999px
```

Default:

- inputs/buttons: 8px
- cards/panels: 10–12px
- dialogs: 12px
- badges: pill or 6px depending on context

Do not make every element a pill.

---

# 8. Shadows

Default state:

```text
No shadow or nearly invisible shadow.
```

Use a shadow only for:

- dropdowns
- popovers
- dialogs
- command palette
- floating panels
- elevated drag/drop elements

Use layered, soft shadows rather than a single heavy shadow.

---

# 9. Layout System

## Desktop app shell

```text
┌───────────────────────────────────────────────────────────────┐
│ Top bar / workspace context                                  │
├───────────────┬───────────────────────────────────────────────┤
│               │                                               │
│ Persistent    │             Main content                      │
│ Sidebar       │                                               │
│               │                                               │
│ 72–240px      │                                               │
│ resizable     │                                               │
│               │                                               │
└───────────────┴───────────────────────────────────────────────┘
```

Recommended:

- Sidebar width: 240px expanded.
- Sidebar width: 72px collapsed.
- Main content uses a maximum readable width where appropriate.
- Analysis pages can use wider layouts.

## Sidebar sections

Suggested navigation:

```text
Workspace
  Overview
  Ask Data

Data
  Datasets
  Connections
  Data Health

Insights
  Conversations
  Saved Insights
  Reports

Automation
  Monitors
  Scheduled Reports   (future)

Workspace
  Team
  Settings
```

Do not expose every future feature immediately. The navigation should grow as the product grows.

---

# 10. Top Navigation

Top navigation should remain quiet.

Include:

- workspace name / switcher
- global search or command menu
- optional current dataset indicator
- help/documentation icon
- notifications when required
- user avatar/menu

Avoid:

- multiple CTA buttons
- excessive icons
- dense technical metadata
- giant logo treatment inside the app

---

# 11. Landing / Marketing Website

The public website should communicate the product in 5–8 seconds.

## Hero

Structure:

```text
Small eyebrow

Clear headline:
Ask your data. Understand what it means.

Supporting copy

[Start analyzing] [View demo]

Large product preview / interactive workspace screenshot
```

The hero should show the real product rather than a generic AI illustration.

## Marketing sections

Suggested order:

1. Hero
2. Product demo / Ask Data interaction
3. Connect data sources
4. AI analysis + visualizations
5. Evidence / verification
6. Data quality / trust
7. Cross-source analysis roadmap
8. Security / governance
9. CTA

Avoid 15–20 generic feature cards.

## Marketing copy style

Short sentences.

Concrete language.

Avoid:

- "revolutionary"
- "game-changing"
- "next-generation"
- "unleash the power"
- excessive AI buzzwords

Prefer:

- "Connect your data."
- "Ask a question."
- "Get the query, analysis, and evidence."
- "Turn an answer into an investigation."

---

# 12. Authentication Screens

Authentication should be extremely clean.

## Layout

Centered authentication panel on a quiet background.

```text
             Logo

        Welcome back
  Continue to your workspace

 [ Google / SSO ]

 ───── or ─────

 Email
 [.....................]

 Password
 [.....................]

 [ Continue ]

 Forgot password?

 New here? Create account
```

No illustrations unless brand direction later requires them.

---

# 13. Dashboard / Overview

The dashboard should NOT be a wall of KPI cards.

Suggested layout:

```text
Good morning, Suryansh

Ask anything about your data
┌────────────────────────────────────────────────────┐
│ What would you like to understand?             ↗ │
└────────────────────────────────────────────────────┘

Recent datasets       Recent analysis
┌───────────────┐      ┌───────────────────────────┐
│ Sales Q3      │      │ Revenue dropped 12%       │
│ 4.2M rows     │      │ 2 hours ago               │
└───────────────┘      └───────────────────────────┘

Data health
┌────────────────────────────────────────────────────┐
│ 2 datasets need attention                         │
└────────────────────────────────────────────────────┘
```

The primary object on the homepage is the **question/analysis workflow**, not statistics about the SaaS account.

---

# 14. Dataset Experience

## Dataset list

Rows should be more important than cards.

Columns:

```text
Name | Source | Rows | Columns | Health | Updated | Actions
```

Use a clean table with subtle row separators.

## Dataset detail

Tabs:

```text
Overview
Schema
Data Preview
Quality
Semantic Model
Query History
```

### Overview

Show:

- dataset name
- source
- row count
- column count
- data freshness
- quality summary
- semantic model status
- recent analyses

### Schema

Table with:

```text
Column | Type | Null % | Unique % | Example | Semantic Role
```

### Quality

Show data quality issues in priority order.

Example:

```text
Needs attention

Revenue column
Mixed currency values detected

Customer ID
2.1% duplicate records

Date column
4 invalid dates
```

---

# 15. Ask Data / AI Workspace

This is the most important screen.

## Overall structure

```text
┌──────────────────────────────────────────────────────────────┐
│ Dataset: Sales Q3 ▾                 Verified data ✓          │
├──────────────┬───────────────────────────────────────────────┤
│ Conversation │                                               │
│ history      │                 AI workspace                   │
│              │                                               │
│              │ User question                                 │
│              │                                               │
│              │ AI answer                                     │
│              │                                               │
│              │ Chart / table                                 │
│              │                                               │
│              │ [SQL] [Data] [Evidence] [Explain]             │
│              │                                               │
│              │ Follow-up suggestions                         │
├──────────────┴───────────────────────────────────────────────┤
│ Ask another question...                                 ↑  │
└──────────────────────────────────────────────────────────────┘
```

## Question composer

Must support:

- dataset/context selector
- text input
- send button
- file attachment later
- slash commands later
- suggested prompts
- keyboard submit

Do NOT make it visually identical to a consumer chatbot.

It should feel like an **analytics command center**.

---

# 16. AI Response Design

Every analytical response should have these layers.

## Layer 1 — Answer

Example:

> Revenue decreased 13.2% in Q3 compared with Q2.

## Layer 2 — Visual

Chart or table appropriate to the question.

## Layer 3 — Key drivers

```text
What changed

North region        -18.4%
Electronics         -22.1%
Enterprise segment  -9.8%
```

## Layer 4 — Evidence controls

```text
[View SQL] [View data] [How was this calculated?]
```

## Layer 5 — Follow-up investigation

```text
Explore this further

[Find biggest driver]
[Compare with last year]
[Check anomalies]
[Forecast next quarter]
```

---

# 17. Agent Progress UI

Since the backend uses LangGraph / multiple agents and Socket.IO, the frontend must expose progress without dumping internal chain-of-thought.

Show high-level operational stages only.

Example:

```text
Analyzing your question

✓ Understanding the request
✓ Finding relevant data
✓ Building query
✓ Validating query
● Running analysis
○ Creating visualization
```

Do NOT display hidden reasoning or chain-of-thought.

The UI should communicate:

- current stage
- completed stages
- errors
- estimated/indeterminate progress where appropriate
- elapsed time if useful

## Status vocabulary

Prefer:

- Preparing
- Finding data
- Building query
- Validating
- Running analysis
- Creating visualization
- Completed
- Needs clarification
- Could not complete

Avoid overly technical internal names such as:

- Agent #3
- ReAct loop
- ToolCall_17
- Thought process

---

# 18. Visualization Requirements

Use a consistent visualization style across the product.

## Preferred chart family

- Line
- Bar
- Area
- Pie/donut only when category count is small
- Scatter
- Histogram
- Box plot
- Heatmap
- Funnel
- Cohort
- Geographic map
- 3D globe where spatial storytelling genuinely benefits from it

## Chart principles

1. Chart title must explain what the chart shows.
2. Subtitle or metadata should provide time/filter context when needed.
3. Axes must be legible.
4. Legends should be used only when necessary.
5. Avoid 3D charts for ordinary quantitative comparisons.
6. Use 3D globe/map only for geographic or spatial storytelling.
7. Do not use pie charts for dozens of categories.
8. Data labels should appear selectively.
9. Tooltips should show exact values.
10. Charts need empty, loading, and error states.

## Chart color palette

Use a color-blind-friendly palette and semantically consistent series colors.

The exact chart palette should be centralized as tokens.

Do not randomly assign a new color on every render.

---

# 19. Map / Geospatial Design

Use maps only when the dataset contains genuine geographic meaning.

Technology direction:

- MapLibre / Deck.gl for scalable 2D interactive mapping.
- CesiumJS for 3D globe experiences.

Map design must remain minimal:

- quiet basemap
- strong data overlay
- restrained controls
- clear legends
- tooltip on hover
- accessible table alternative

The map should not overpower the data.

---

# 20. 3D Globe

The 3D globe is a premium analytical visualization, not a default dashboard decoration.

Use it for:

- global sales
- logistics
- customer distribution
- migration
- supply chains
- geographic anomalies
- satellite/geospatial datasets

Avoid:

- spinning globe on every page
- unnecessary animations
- decorative 3D objects
- excessive visual effects

Provide a 2D/map/table fallback for accessibility and clarity.

---

# 21. Tables

Tables are first-class analytical UI.

Requirements:

- sticky header for long data tables
- column resizing where useful
- horizontal scrolling
- pagination or virtualized rows
- sortable columns
- column type indicators
- null handling
- number formatting
- compact density option
- copy cell/value
- export actions

For very large datasets, never render millions of rows in the browser.

Show an aggregated/virtualized view instead.

---

# 22. SQL / Technical Transparency

Users should be able to inspect generated SQL without it dominating the main answer.

Use:

```text
[View SQL]
```

Opening a side panel or expandable section:

```text
Generated query
──────────────────────────────
SELECT ...

[Copy] [Open in editor]
```

Use monospace typography and syntax highlighting.

---

# 23. Evidence / Provenance UI

This is a core product differentiator and must have a visual identity.

Example:

```text
How this answer was calculated

Data source
  PostgreSQL / sales

Metric
  Net Revenue = SUM(net_amount)

Time period
  Jul 1 – Sep 30, 2026

Query
  View SQL →

Records evaluated
  83.2M

Result
  12 aggregated rows

Validation
  ✓ Schema matched
  ✓ Query executed
  ✓ Result sanity check passed
```

Use small labels, not giant cards.

---

# 24. Data Health UI

Data quality must be understandable to non-engineers.

Use severity:

```text
Good
Attention
Critical
```

Example:

```text
Data Health

94 / 100

✓ Schema stable
✓ Dates valid
⚠ 2.1% duplicate customer IDs
⚠ Mixed currency in revenue
```

Avoid a fake precision-heavy score if the calculation is not meaningful. A score is optional; clear findings are mandatory.

---

# 25. Empty States

Empty states should teach the product.

Example:

```text
No datasets yet

Upload an Excel or CSV file to start asking questions
about your data.

[Upload dataset]
```

For no analyses:

```text
No analyses yet

Ask your first question to generate an analysis.

[Ask your data]
```

Do not use decorative illustrations by default.

---

# 26. Loading States

Prefer skeletons for layout-heavy content.

Use progress/state indicators for AI analysis jobs.

Do not show a generic spinner for long-running operations without context.

Good:

```text
Finding relevant columns…
```

Better:

```text
Finding relevant columns
12 columns selected from 428 available
```

---

# 27. Error States

Errors should explain:

1. What happened.
2. What the system tried to do.
3. What the user can do next.

Example:

```text
We couldn't run this analysis

The query referenced a column that changed in your latest dataset version.

[Review dataset schema] [Try again]
```

Do not expose raw backend stack traces in the UI.

Provide a technical details expansion when useful.

---

# 28. Forms and Controls

Inputs should be compact and precise.

Use shadcn/ui components wherever possible:

- Button
- Input
- Textarea
- Select
- Combobox
- Command
- Dialog
- Drawer
- Sheet
- Tabs
- Tooltip
- Table
- Data table pattern
- Skeleton
- Progress
- Badge
- Dropdown menu
- Calendar/date picker
- Toast

Do not create custom equivalents when an existing component can satisfy the requirement.

---

# 29. Buttons

Hierarchy:

Primary:

```text
[ Analyze data ]
```

Secondary:

```text
[ Add dataset ]
```

Tertiary:

```text
[ View SQL ]
```

Destructive:

```text
[ Delete dataset ]
```

Do not use more than one primary CTA in a compact region unless there is a strong reason.

Buttons should have:

- hover
- active
- focus-visible
- disabled
- loading

states.

---

# 30. Icons

Use one icon family consistently.

Recommended:

- Lucide React

Rules:

- icons should support meaning, not replace text when the meaning is ambiguous
- default UI icon size: 16px
- compact icon: 14px
- prominent icon: 20–24px
- avoid decorative icon overload

---

# 31. Motion

Motion should be subtle and functional.

Allowed:

- fade/slide for dialogs and drawers
- row hover transition
- active navigation transition
- chart entrance animation when short
- progress state transitions
- smooth sidebar collapse

Avoid:

- parallax everywhere
- constantly moving gradients
- bouncing buttons
- long page animations
- auto-spinning 3D objects
- flashy AI animations

Default animation duration:

```text
120–180ms for micro-interactions
180–250ms for panels/dialogs
```

Respect `prefers-reduced-motion`.

---

# 32. Accessibility Requirements

Target WCAG 2.2 AA quality.

Minimum requirements:

- keyboard navigation everywhere
- visible focus states
- correct labels for inputs
- semantic HTML
- accessible dialog titles/descriptions
- tooltips should not contain essential information alone
- color must not be the only status indicator
- charts need textual/table alternatives
- sufficient text contrast
- touch targets should be comfortable on mobile
- screen-reader accessible navigation

For WCAG 2.2 AA, normal text should generally have at least a 4.5:1 contrast ratio against its background, with 3:1 for large text. Verify actual final token combinations rather than assuming they pass.

Research reference:
- https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html

---

# 33. Responsive Design

## Desktop

Target first-class experience at:

- 1440px
- 1280px
- 1024px

## Tablet

- collapsible sidebar
- two-column analytics can become one column
- charts resize automatically

## Mobile

Mobile is not a tiny desktop.

Priority order:

1. Ask Data
2. Results
3. Charts
4. Data source status
5. Conversation history
6. Advanced technical detail

On mobile:

- use bottom sheets for evidence/SQL
- collapse sidebar into drawer
- horizontally scroll wide tables
- stack chart cards
- avoid complex multi-column layouts

---

# 34. Dark Mode

Dark mode is not required for MVP, but the system MUST be designed to support it later.

Requirements:

- semantic color tokens only
- no component-level hard-coded background colors
- no assumptions that white means page background
- charts must have theme-aware palettes
- borders must adapt to the theme

Do not implement a half-finished dark mode just for marketing screenshots.

---

# 35. Design System Architecture in Next.js

Recommended stack:

- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide React
- TanStack Query
- Zustand for client/global state only
- ECharts/Plotly for standard analytics visualization
- Deck.gl/MapLibre for geospatial visualization
- CesiumJS for 3D globe

## State responsibility

Zustand:

- sidebar state
- selected workspace UI state
- current dataset selection when purely client-side
- display preferences
- transient analysis UI state

TanStack Query:

- datasets
- conversations
- backend jobs
- analysis results
- user/workspace data
- server caches/refetching

React Context:

- very small/stable cross-cutting dependencies only
- theme/provider configuration

URL state:

- dataset ID
- conversation ID
- filters
- sort
- pagination
- shareable view state

Do not put server data into Zustand merely to avoid fetching it.

---

# 36. Frontend Component Architecture

Organize components by product domain.

```text
components/
├── ui/
├── layout/
├── navigation/
├── data-sources/
├── datasets/
├── analytics/
├── charts/
├── maps/
├── ai/
├── conversations/
├── provenance/
├── data-health/
├── reports/
└── settings/
```

Reusable primitives:

```text
PageHeader
SectionHeader
EmptyState
DataTable
MetricCard
StatusBadge
QueryStatus
AnalysisProgress
InsightCard
ChartContainer
EvidencePanel
SqlViewer
DatasetSelector
CommandMenu
```

---

# 37. AI Chart Output Contract

The AI should return a typed visualization specification rather than arbitrary frontend code.

Example:

```ts
export type ChartSpec = {
  type:
    | 'line'
    | 'bar'
    | 'area'
    | 'pie'
    | 'scatter'
    | 'heatmap'
    | 'funnel'
    | 'map'
    | 'globe';
  title: string;
  x?: string;
  y?: string;
  series?: string;
  colorField?: string;
  data: unknown[];
  metadata?: {
    source?: string;
    generatedAt?: string;
    unit?: string;
  };
};
```

The frontend chooses the renderer based on the chart type.

Never allow the model to generate arbitrary React components for visualization.

---

# 38. Design for Future Features

The design system must accommodate future additions without changing the visual language.

Future content sources:

- PostgreSQL
- MySQL
- MongoDB
- Snowflake
- BigQuery
- ClickHouse
- Google Sheets
- PDF
- DOCX
- JSON
- APIs

Future analysis skills:

- anomaly detection
- forecasting
- cohort analysis
- customer segmentation
- funnel analysis
- financial analysis
- geospatial analysis
- A/B test analysis

Future workflows:

- scheduled analysis
- alerts
- autonomous investigations
- team collaboration
- saved semantic metrics
- reports
- export to PDF/CSV/PNG
- Slack/email notifications
- role-based enterprise governance

The navigation and component design should be extensible enough for these features without becoming cluttered.

---

# 39. Product Personality

Voice:

- calm
- direct
- confident but not arrogant
- technical when necessary
- understandable to business users

Example:

Bad:

> "Our cutting-edge proprietary agentic AI engine has successfully leveraged advanced LLM reasoning to unlock actionable intelligence from your data."

Good:

> "Revenue fell 13.2% in Q3. North region and Electronics account for most of the decline."

Good:

> "I found two issues in this dataset that may affect the result."

---

# 40. Trust & Transparency Visual Requirements

Every AI answer that makes a factual claim about user data should provide a path to:

```text
Answer
→ Source
→ Metric definition
→ Query / computation
→ Result
→ Validation
```

Important UI labels:

- Verified
- Verified with warning
- Needs clarification
- Insufficient evidence
- Data is stale
- Data quality issue detected

Do not present unsupported "AI confidence percentages" as if they were statistical guarantees.

---

# 41. Security UI Requirements

For database connections:

- never display full secrets after creation
- show masked credentials
- clear permission indicators
- show read-only status prominently
- destructive actions require confirmation
- show connection health
- show last tested time

For enterprise users later:

- SSO
- RBAC
- audit log
- access policies
- data masking
- PII detection

Security settings should use simple language first, technical details second.

---

# 42. Performance Requirements for UI

The frontend must remain responsive with:

- thousands of datasets
- thousands of conversations
- large result tables
- long conversations
- many chart cards
- streamed AI progress events

Requirements:

- virtualize long lists/tables
- paginate large server-side data
- lazy-load heavy chart/map libraries
- dynamically import Cesium and other heavy visualization dependencies
- do not render all conversation history if unnecessary
- debounce search
- cache server state with TanStack Query
- use optimistic UI only where correctness is not at risk

---

# 43. Performance Budget Philosophy

The initial page should prioritize fast content and progressive loading.

Do not load heavy 3D/map libraries on pages that do not need them.

Do not ship all visualization code in the initial JavaScript bundle.

Use route/component-level code splitting.

---

# 44. Required UX States for Every Major Feature

Every major component/page must account for:

```text
Default
Loading
Empty
Success
Error
Disabled
Permission denied
Partial result
Stale data
```

For AI workflows additionally:

```text
Queued
Running
Waiting for clarification
Tool execution
Validation
Completed
Failed
Cancelled
```

---

# 45. Do / Don't Checklist

## DO

- Use generous whitespace.
- Use one strong accent color.
- Use semantic design tokens.
- Use consistent borders.
- Use subtle hover states.
- Keep charts clean.
- Show provenance and evidence.
- Make data tables highly usable.
- Keep the AI workspace professional, not chatbot-like.
- Reuse shadcn/ui components.
- Use responsive layouts.
- Use accessible focus states.
- Keep the visual language consistent across marketing and app.

## DON'T

- Don't copy MongoDB's branding or exact UI.
- Don't use gradients everywhere.
- Don't use giant rounded cards everywhere.
- Don't use excessive shadows.
- Don't put an icon next to every piece of text.
- Don't use random colors for charts.
- Don't put huge KPI cards everywhere.
- Don't hide how an analytical result was produced.
- Don't expose chain-of-thought.
- Don't render giant datasets directly in the browser.
- Don't allow AI-generated arbitrary frontend code for charts.
- Don't use five different UI libraries.
- Don't hard-code colors inside individual components.

---

# 46. Antigravity Implementation Rules

This section is intended to be followed literally by the coding agent.

## Rule 1 — Treat this file as the design source of truth

Before creating a new page or component, check this document first.

## Rule 2 — Build the design system before building many screens

Create:

- CSS variables
- Tailwind semantic tokens
- typography scale
- button variants
- input styles
- panel styles
- badges
- tables
- skeletons
- dialog/sheet styles
- chart container
- page header

## Rule 3 — Use shadcn/ui first

Before writing custom UI, check whether shadcn/ui already provides the required primitive.

Compose primitives rather than making one-off components.

## Rule 4 — Keep components composable

Prefer:

```tsx
<Card>
  <CardHeader>...</CardHeader>
  <CardContent>...</CardContent>
  <CardFooter>...</CardFooter>
</Card>
```

over giant monolithic components.

## Rule 5 — No hard-coded colors

Use semantic variables such as:

```text
bg-background
bg-muted
bg-card
text-foreground
text-muted-foreground
border-border
bg-primary
text-primary-foreground
```

## Rule 6 — Avoid unnecessary custom CSS

Prefer Tailwind utilities and design tokens.

## Rule 7 — Keep pages calm

Before adding a card, ask:

> Does this element help the user understand or act on the data?

If not, remove it.

## Rule 8 — Design states, not just happy paths

Every feature must implement loading, empty, error, disabled, and permission states where relevant.

## Rule 9 — Use real product content

Do not fill pages with lorem ipsum. Use realistic dataset names, metrics, query examples, and analytical language.

## Rule 10 — Keep AI output structured

AI should emit typed data structures for charts, tables, metrics, and evidence.

## Rule 11 — Never reveal chain-of-thought

Show high-level progress only.

## Rule 12 — Preserve future extensibility

New connectors, analysis skills, chart types, and document sources should plug into the existing UI patterns rather than require a redesign.

---

# 47. Acceptance Criteria

A page is considered visually complete only when:

- spacing follows the 4px grid
- typography uses the defined type scale
- colors use semantic tokens
- no unnecessary gradients exist
- no unnecessary shadows exist
- the page works at desktop and mobile widths
- loading and empty states exist
- hover/focus/disabled states exist
- buttons follow hierarchy
- tables are usable with keyboard/mouse
- charts have readable labels
- text has sufficient contrast
- the visual hierarchy makes the main action obvious
- the interface still looks clean when realistic data is present

A feature is considered product-complete only when it also has:

- success state
- failure state
- permission handling
- real backend data
- responsive behavior
- reusable components
- no duplicated visual logic

---

# 48. Initial Screen Set to Build

Build these screens first:

### Public

1. Landing page
2. Login
3. Sign up

### App

4. Workspace overview
5. Dataset list
6. Upload dataset flow
7. Dataset detail
8. Schema viewer
9. Data quality view
10. Ask Data workspace
11. Analysis result view
12. SQL/evidence side panel
13. Settings

Do not implement every future feature before these screens have a cohesive visual language.

---

# 49. Recommended First Visual Prototype

The first prototype should demonstrate one complete golden path:

```text
Sign up
  ↓
Workspace
  ↓
Upload sales.xlsx
  ↓
Dataset profile generated
  ↓
Ask: "What were our monthly sales this year?"
  ↓
Progress events
  ↓
Answer
  ↓
Line chart
  ↓
Key insights
  ↓
View SQL
  ↓
View evidence
  ↓
Ask follow-up question
```

If this flow looks excellent, use it as the visual baseline for the rest of the application.

---

# 50. Final Design Direction

The target aesthetic is:

```text
MongoDB-like technical credibility
        +
Linear-like calm workspace density
        +
Vercel/Geist typography discipline
        +
Supabase-like tokenized design system
        +
shadcn-like composable components
        +
Data-product-specific trust/evidence UI
```

The result should feel **original**, not like a clone of any single reference.

The strongest visual differentiator should be the combination of:

**clean analytics UI + visible AI progress + excellent visualizations + evidence/provenance + data health.**

That combination should be recognizable as the product's own design language.

---

# Research Sources

- MongoDB Atlas / platform: https://www.mongodb.com/products/platform
- MongoDB Compass: https://www.mongodb.com/docs/compass/
- MongoDB Compass settings/theme: https://www.mongodb.com/docs/compass/settings/settings-reference/
- Linear: https://linear.app/
- Vercel Geist Typography: https://vercel.com/geist/typography
- Vercel Web Interface Guidelines: https://vercel.com/design/guidelines
- Supabase Design System: https://supabase.com/design-system
- Supabase Color Usage: https://supabase.com/design-system/docs/color-usage
- Supabase Theming: https://supabase.com/design-system/docs/theming
- shadcn/ui docs: https://ui.shadcn.com/docs
- shadcn/ui components: https://ui.shadcn.com/docs/components
- Databricks workspace UI: https://docs.databricks.com/gcp/en/workspace/navigate-workspace
- Databricks Genie One: https://docs.databricks.com/aws/en/genie-one/
- WCAG 2.2 contrast guidance: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
