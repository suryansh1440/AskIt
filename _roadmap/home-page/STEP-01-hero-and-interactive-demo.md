# STEP 01 — Hero Section & Interactive Live Copilot Sandbox

## Objective
Build the flagship Hero Section and an interactive, real-time simulated AI Copilot Sandbox that demonstrates AskIt's capabilities immediately on page load without requiring the user to read long explanations.

---

## 1. Visual Elements & Motion Design

### Ambient Background & Lighting
- Subtle technical SVG grid pattern (`bg-[radial-gradient(#e6e8e7_1px,transparent_1px)] [background-size:24px_24px]`).
- Soft radial gradient glow in the center (`radial-gradient(ellipse 60% 50% at 50% -20%, rgba(16,163,127,0.12), transparent)`).
- Clean, technical border separation (`border-b border-[#e6e8e7]`).

### Headline & CTAs
- **Top Badge**: Glowing emerald dot with pill: `"AskIt 2.0 • AI-Native Data Analytics Platform"`.
- **H1 Typography**: `text-4xl sm:text-6xl font-semibold tracking-tight text-[#17191c]` with gradient highlight on key terms.
- **Subtitle**: Concise 2-sentence value proposition explaining live database connections, verified SQL generation, and instant interactive charts.
- **Dual Buttons**:
  - Primary: Emerald CTA with hover arrow animation (`Start Free Workspace`).
  - Secondary: Outlined button (`Watch 1-Min Walkthrough` or `Explore Interactive Demo`).

---

## 2. Interactive Flagship Hero Component: `HeroSandbox.tsx`

Rather than a static image or generic screenshot, build a **living, interactive product simulation**:

### Features
1. **Interactive Prompt Switcher**:
   - 3 clickable prompt chips:
     - 💳 *"What are the top 5 product categories by revenue?"* (Bar Chart)
     - 📈 *"Show monthly active user growth over the last year"* (Smooth Area Line Chart)
     - 🗄️ *"What type of data is stored in this connected database?"* (Database Overview & Table Inventory)
2. **Live Execution Stepper**:
   - Clicking a prompt plays a realistic, fast 0.8s micro-progress animation:
     `Supervisor Plan` → `SQL Synthesis (PostgreSQL/DuckDB)` → `Execution (38ms)` → `Done`
3. **Interactive Mini Workspace Screen**:
   - Clean macOS/Browser window frame with subtle controls (red/yellow/green dots).
   - Top status bar: Source indicator (e.g. `PostgreSQL Live` or `Sales_Data.csv`) and dialect badge.
   - **Answer Display**:
     - Mode A: Concise natural language answer with bold figures.
     - Mode B: Dynamic interactive chart rendered via Apache ECharts with hover tooltips.
     - Mode C: Collapsible raw SQL query button (`PostgreSQL Query`).
     - Mode D: Audit badge pill (`Verified • 1,280 rows scanned • 0.04s latency`).

---

## 3. Files to Create / Modify

1. `frontend/src/components/home/HeroSection.tsx`: Hero headlines, badges, background lighting, and CTA actions.
2. `frontend/src/components/home/HeroSandbox.tsx`: Interactive stateful product simulation with 3 clickable scenarios and dynamic ECharts rendering.
3. `frontend/src/app/page.tsx`: Integrate `HeroSection`.
