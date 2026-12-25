# BriefReady — Grounded Project Brief Review & Client Clarification

**BriefReady** turns informal, vague client messages (emails, WhatsApp chats, or Slack threads) into structured, editable, assumption-free project briefs. It separates **Confirmed** requirements from **Unclear** wording and **Missing** decisions, quotes the original request verbatim, generates a **Deliverables Checklist**, and produces **Prioritised Client Questions** ready to share and sync back.

Built as a **zero-dependency, privacy-first web application**—no backend server, no external API keys, and zero login wall required for evaluators.

---

## Quick Start (Clone & Run)

### 1. Clone the repository
```bash
git clone https://github.com/AnurudhJ0412/briefready.git
cd briefready
```

### 2. Run locally (choose either method)
- **Option A — Open directly in browser:**  
  Open `index.html` directly in Chrome, Edge, Firefox, or Safari.
- **Option B — Serve over local HTTP (recommended):**
  ```bash
  python -m http.server 8000
  ```
  Then open `http://localhost:8000` in your browser.

---

## Multi-Page Architecture & Navigation

Use the sticky glassmorphic header or **`Cmd+K` / `Ctrl+K`** quick-search palette to jump between dedicated, context-separated views:

1. **Landing / Home (`#/`):** Product overview, live interactive audit preview in the hero, Bento workflow grid, Before-vs-After showcase, interactive Use-Case Switcher, and FAQ.
2. **Sign In & Registration (`#/login`):** Split-screen auth view with **Continue with Google** (links Gmail), **Facebook**, **Microsoft** (links Outlook), **Slack**, **Magic Link**, and **Email/Password** (`demo@briefready.app` / `BriefReady2026!`), plus instant **Continue as Guest →**.
3. **Connected Inbox & Intake Hub (`#/hub`):** Live metric cards, radial clarity ring, filterable **Gmail / Outlook / Slack / WhatsApp** intake feed with one-click **Scan Thread →**, and saved brief history.
4. **Brief Review Workspace (`#/brief`):** Split-screen workspace with Single Message / **Thread Timeline** mode, verbatim **Original Request (Quoted)** highlighting, **Confirmed / Unclear / Missing** cards (with inline **Resolve**), editable **Draft Brief** (`To be confirmed` defaults), and **Deliverables Checklist**.
5. **Client Sync Center (`#/client-sync`):** Manage `P1`–`P3` client questions, copy Plain or Markdown outreach messages (with Studio Signature), copy `#respond=...` **Clarification Links**, download standalone `.html` client forms, and run the **Auto-Sync Client Reply** parser.
6. **Integrations (`#/integrations`):** Interactive toggles and auto-scan settings for **Gmail**, **Microsoft Outlook**, **Slack**, **WhatsApp Import**, **Notion**, **Linear / Jira**, and **Google Calendar**.
7. **Agency Rules & Settings (`#/settings`):** Customize domain-specific risk rules & acceptance criteria, configure your outreach signature, switch Light/Dark themes, and export/import `localStorage` JSON backups.

---

## Round 3 Improvements Implemented

1. **Multi-Message Thread & Revision Diff Engine:** Sequential timestamped messages are compared automatically to flag **Scope Additions**, **Resolved Gaps**, and **Contradictions** (earlier deadlines, reduced budgets, platform switches).
2. **Interactive Client Clarification Link & Auto-Sync Parser:** `#respond=...` URLs and standalone `.html` forms let clients answer only open `"To be confirmed"` questions; pasting replies back promotes matching `Missing`/`Unclear` items into `Confirmed` and updates the Draft Brief & Checklist.
3. **Domain-Specific Risk Scoring & Custom Agency Checklists:** 6 domain presets (`General`, `Website / Marketing`, `E-Commerce`, `Mobile App`, `UI/UX Design`, `SaaS / Web App`) with weighted Completeness/Scope-Risk scoring and user-editable agency rule templates.

---

## Project Structure

```text
briefready/
├── index.html               # Multi-page shell, SVG logo, header, footer & Cmd+K modal
├── styles.css               # Light/Dark editorial SaaS design system & print stylesheet
├── README.md                # Setup, architecture, and usage documentation
├── .nojekyll                # Ensures clean static hosting on GitHub Pages
├── js/
│   ├── workspace-data.js    # Mock inbox threads, integrations catalog, use cases & FAQs
│   ├── auth.js              # Browser-local auth (social/magic/email), integrations & saved briefs
│   ├── domains.js           # Domain presets, high-risk dependency rules & acceptance criteria
│   ├── samples.js           # Single-message presets, 3-message thread sample & sample reply
│   ├── analyzer.js          # Deterministic extractor, thread diff engine, URL codec & auto-sync
│   ├── exporter.js          # Markdown, checklist, chat/email & standalone HTML form exporters
│   └── app.js               # Hash router, Cmd+K palette & multi-view state controller
└── tests/
    └── test_runner.html     # 42 automated browser assertions
```

---

## Running Automated Tests

Open `tests/test_runner.html` in any browser (or serve via `python -m http.server 8000` and visit `http://localhost:8000/tests/test_runner.html`) to run all **42 automated assertions**.

---

## Team

- **Team:** `Eclipse_Coder_` (Solo Participant) — **Anurudh Jaiswal** (`jaiswalanurudh9@gmail.com`)
- **Repository:** https://github.com/AnurudhJ0412/briefready
