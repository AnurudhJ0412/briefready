# BriefReady — Grounded Project Brief Review

**BriefReady** turns informal, vague client messages (emails, WhatsApp chats, or Slack threads) into structured, editable, assumption-free project briefs. It separates **Confirmed** requirements from **Unclear** wording and **Missing** decisions, quotes the original request verbatim, generates a **Deliverables Checklist**, and produces **Prioritised Client Questions** ready to share and sync back.

Built as a **zero-dependency, privacy-first web application**—no login, no backend server, and no external API keys required.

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

## Core Workflow & Features

1. **Paste Client Request & Quote Preservation**  
   Paste any raw request (or load a built-in sample). The **Original Request (Quoted)** pane preserves the client's exact text with interactive `Confirmed` (emerald) and `Unclear` (amber) phrase highlights linked to every finding.
2. **Three-Way Grounded Audit**  
   - **Confirmed**: Explicit deliverables, pages, features, dates, budgets, responsibilities, business context (`"for our bakery"`), explicit out-of-scope exclusions (`"no online ordering"`), and technical constraints—each cited with an exact verbatim substring.
   - **Unclear**: Subjective adjectives (`"modern"`, `"make it pop"`, `"seo-friendly"`), unbounded timelines (`"quickly"`, `"ASAP"`), open-ended quantifiers (`"etc."`), and hedged/negated clauses (`"maybe online ordering"`, `"not sure about photos yet"`).
   - **Missing**: Omitted scoping decisions weighted by risk, with an inline **Resolve** input to confirm answers directly.
3. **Optional Sign-In, Studio Signature & Saved Briefs History**  
   - Opens directly into the workspace as **Guest** (zero sign-in wall for evaluators), with an optional **Sign In / Create Account** page (`#login` or the topbar **Guest · Sign In** button, including 1-click **Demo Credentials**: `demo@briefready.app` / `BriefReady2026!`).
   - Save multiple client brief reviews per account inside **Saved Briefs**, restore or delete previous audits, and configure your **Outreach Signature** (`Name · Studio`) to auto-sign copied client clarification messages and Markdown reports.
3. **Editable Draft Brief & Deliverables Checklist**  
   All unstated fields default strictly to **`To be confirmed`**. Every section, checklist item, and question can be edited inline and persists automatically in `localStorage`.
4. **Multi-Format Export**  
   One-click **Copy Full Review**, **Download `.md`**, **Copy Brief**, **Copy Checklist**, **Copy Message** (Plain WhatsApp/Slack or Markdown), and **Print / PDF**.

---

## Round 3 Improvements Implemented

### 1. Multi-Message Thread & Revision Diff Engine
- Switch to **Thread Timeline** mode (or click **+ Follow-up** from Single Message mode) to enter sequential timestamped client messages.
- Automatically diffs each follow-up message against prior messages to surface:
  - **Scope Additions** (`+` new deliverables or features)
  - **Resolved Gaps** (previously missing requirements answered later in the thread)
  - **Contradictions & Scope Creep Risks** (e.g., deadline moved earlier or budget lowered while scope stays the same or expands).
- Tags extracted findings with their source message and timestamp (`Message 2 · 2026-12-11 14:15`).

### 2. Interactive Client Clarification Link & Auto-Sync Parser
- **Copy Clarification Link** encodes the project title, quoted request, and open `"To be confirmed"` questions into a self-contained `#respond=...` URL hash (or **Preview Client View** / **Download Form (.html)**).
- Opening a `#respond=...` link renders a focused **Client Clarification View** where the client answers only the open questions and generates a formatted reply. Malformed links are handled gracefully with a clear recovery banner.
- Pasting the client's reply into **Auto-Sync Client Reply** and clicking **Parse & Sync Answers** resolves matching `Missing` and `Unclear` items into `Confirmed` requirements, updates `To be confirmed` brief fields and checklist items, and marks answered questions as resolved.

### 3. Domain-Specific Risk Scoring & Custom Agency Checklists
- Select a project domain (**General Project**, **Website / Marketing**, **E-Commerce Store**, **Mobile App**, **UI/UX Design**, **SaaS / Web App**) or click **Auto-detect**.
- **Completeness & Scope-Risk Scorer** computes weighted completeness percentage and `Low` / `Moderate` / `High` risk level based on domain-specific dependencies (e.g., payment gateways & catalog size for E-Commerce; App Store accounts & backend APIs for Mobile Apps).
- Open **Agency Rules** to enable/disable rules, adjust risk levels, customize tailored acceptance criteria (injected into the Draft Brief's Definition of Done), or add custom agency checks.

---

## Project Structure

```text
briefready/
├── index.html             # Main workspace + Client Clarification View (#respond=...)
├── styles.css             # Responsive editorial UI & print/PDF stylesheet
├── README.md              # Setup, architecture, and usage documentation
├── .nojekyll              # Ensures clean static hosting on GitHub Pages
├── js/
│   ├── auth.js            # Browser-local login, registration, studio profile & saved briefs history
│   ├── domains.js         # Domain presets, high-risk dependency rules & acceptance criteria
│   ├── samples.js         # Single-message presets, 3-message thread sample & sample reply
│   ├── analyzer.js        # Deterministic extractor, thread diff engine, URL codec & reply auto-sync
│   ├── exporter.js        # Markdown, checklist, chat/email & standalone HTML form exporters
│   └── app.js             # UI controller, inline editing, routing & localStorage persistence
└── tests/
    └── test_runner.html   # 39 automated browser assertions (core, Round 3, auth & edge cases)
```

---

## Running Automated Tests

Open `tests/test_runner.html` in any browser (or serve via `python -m http.server 8000` and visit `http://localhost:8000/tests/test_runner.html`) to run all **39 automated assertions** covering:
- Verbatim extraction & hedging/negation guards
- Multi-message thread diff & contradiction detection
- Clarification link encoding/decoding, corrupt-link safety & idempotent reply auto-sync
- Domain risk scoring & custom agency rule injection
- Edge cases (empty input, punctuation-only input, XSS payloads, oversized 50k+ char inputs)

---

## Team & License

- **Team:** `Eclipse_Coder_` (Solo Participant) — **Anurudh Jaiswal** (`jaiswalanurudh9@gmail.com`)
- **Repository:** https://github.com/AnurudhJ0412/briefready
