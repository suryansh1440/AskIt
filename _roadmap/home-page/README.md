# AskIt Modern Home Page — Roadmap & Architecture Plan

> **Goal**: Transform the current basic home page into a state-of-the-art, interactive, and visually stunning landing experience inspired by modern UI design systems (21st.dev, Magic UI, Aceternity, Linear, and Vercel/Geist) while strictly following the **AskIt Design Requirements** (`light, minimal, clean, technical, trustworthy, and data-first`).

---

## 1. Design Direction & Visual Rules

- **Palette (from `AI_Data_Analytics_Design_Requirements.md`)**:
  - Background: `#ffffff` & `#f7f8f8`
  - Primary Brand Accent: Emerald `#10a37f` (hover: `#0b8f70`, soft: `#e7f7f1`)
  - Borders: Crisp `#e6e8e7` (strong: `#d4d8d6`)
  - Typography: Dark `#17191c` (secondary: `#5f6663`, muted: `#858c89`)
  - Accent Softs: Indigo `#edf3ff` (Postgres/Info), Amber `#fff4df` (MySQL/Warning)
- **Zero Essays & Zero Redundancy**:
  - Every section communicates one distinct value proposition.
  - Headlines are under 8 words; descriptions are 1–2 crisp sentences.
  - Interactive components and motion graphics demonstrate the product rather than explaining it with walls of text.
- **Motion & Interactions (Inspired by 21st.dev / Magic UI / Aceternity)**:
  - Ambient grid pattern background with soft emerald radial blur.
  - Interactive Live AI Copilot Sandbox right in the hero (clickable sample queries, simulated agent execution with pulsing nodes, live dynamic chart rendering).
  - Asymmetric Bento Grid with hover-reveal highlights and micro-interactions.
  - Live animated Agent Stepper showing the LangGraph orchestration flow.

---

## 2. Page Section Breakdown

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Minimal Sticky Navbar (Logo, Features, How It Works, CTA)│
├─────────────────────────────────────────────────────────────┤
│ 2. Hero Section:                                            │
│    - Status Badge: "AskIt 2.0 • AI-Native Data Analytics"   │
│    - High-Impact Typography & Dual CTA Buttons              │
│    - Interactive Live Copilot Sandbox (Interactive Mock UI) │
├─────────────────────────────────────────────────────────────┤
│ 3. Supported Engines & Tech Stack Marquee / Badges          │
│    (DuckDB, PostgreSQL, MySQL, Apache Parquet, ECharts)    │
├─────────────────────────────────────────────────────────────┤
│ 4. Modern Bento Grid (21st.dev Style):                      │
│    - Card 1 (Large): Universal Data Ingestion               │
│    - Card 2: Multi-Agent LangGraph Supervisor               │
│    - Card 3: Dynamic Chart Selection Engine                 │
│    - Card 4 (Large): Deterministic Audit Provenance         │
├─────────────────────────────────────────────────────────────┤
│ 5. How It Works (3-Step Animated Visual Workflow):          │
│    - Step 1: Ingest & Connect (Zero-config schema indexing) │
│    - Step 2: Inquire in Natural Language (Multi-table SQL)  │
│    - Step 3: Verify & Visualize (Audit-backed charts)       │
├─────────────────────────────────────────────────────────────┤
│ 6. Traditional BI vs. AskIt Comparison Matrix               │
├─────────────────────────────────────────────────────────────┤
│ 7. High-Converting Final Call to Action (CTA) Banner        │
├─────────────────────────────────────────────────────────────┤
│ 8. Minimalist Professional Footer                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Implementation Steps (4 Lean Steps)

- **[STEP 01 — Hero Section & Interactive Live Copilot Sandbox](./STEP-01-hero-and-interactive-demo.md)**:
  Hero headline, ambient background styling, and the flagship interactive sandbox component demonstrating live natural language query execution, SQL generation, and dynamic chart rendering.

- **[STEP 02 — Bento Grid Feature Showcase](./STEP-02-bento-grid-features.md)**:
  Asymmetric 4-card Bento Grid highlighting universal ingestion, the multi-agent pipeline, automated charting, and audit evidence with smooth hover micro-interactions.

- **[STEP 03 — 3-Step Workflow & Transparency Comparison](./STEP-03-workflow-and-transparency.md)**:
  Visual 3-step pipeline (Connect → Ask → Verify) and a high-contrast comparison table contrasting traditional legacy BI delays with AskIt's real-time accuracy.

- **[STEP 04 — Engine Ecosystem, Final CTA & Footer](./STEP-04-integrations-cta-footer.md)**:
  Supported database/file engine badges, animated CTA banner with instant redirect, and a polished technical footer.
