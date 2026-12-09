# BriefReady — Project Brief Review

BriefReady turns a vague, pasted client project request (email, chat message, or brief snippet) into a structured, editable, assumption-free draft brief—separating **Confirmed** requirements from **Unclear** wording and **Missing** decisions, quoting the original request verbatim, and producing a **Deliverables Checklist** and **Prioritised Client Questions** ready to copy and send.

## Core Workflow (End-to-End)

1. **Paste a Client Request** (or pick one of the built-in samples).
2. **Review & Inspect Citations**:
   - **Original Request (Quoted)** displays the exact input verbatim with interactive `Confirmed` (emerald) and `Unclear` (amber) phrase highlights. Clicking any quoted phrase highlights the matching finding and vice versa.
   - **Confirmed Requirements**: Explicit deliverables, pages, features, timelines, budgets, constraints, and responsibilities—each linked to an exact verbatim quote.
   - **Unclear Wording**: Subjective adjectives (`"modern"`, `"simple"`, `"affordable"`), unbounded timelines (`"quickly"`, `"ASAP"`), open-ended quantifiers (`"etc."`, `"a few"`), and hedged/negated statements (`"maybe online ordering"`, `"not sure about photos yet"`).
   - **Missing Decisions**: Unsettled scoping dimensions (page count, core features, deadline, content ownership, budget, hosting/tech stack, definition of done).
3. **Edit the Draft Brief & Checklist**:
   - Every finding, draft brief field, checklist item, and client question is editable inline.
   - Unresolved fields strictly remain marked **`To be confirmed`** rather than inventing assumptions.
   - Edits persist locally in `localStorage`.
4. **Copy & Export**:
   - One-click **Copy Client Message** (with optional polite greeting and `P1`/`P2`/`P3` priorities).
   - **Copy Brief**, **Copy Checklist**, **Copy Full Review (Markdown)**, or **Download `.md`**.

## Architecture & Key Technical Decisions

- **Zero-Backend, Client-Side Architecture (`index.html`, `styles.css`, `js/*.js`)**:
  - Works directly over `file://` (classic `<script defer>` scripts under `window.BriefReady`, avoiding CORS blocks on `file://`) and deploys cleanly to any static host (GitHub Pages, Netlify, Vercel) or `python -m http.server`.
  - **Privacy by design**: Client messages never leave the user's browser; no external API keys, databases, or login walls are required.
- **Deterministic Phrase-Span Analyzer (`js/analyzer.js`)**:
  - Preserves exact character offsets (`start`, `end`, `quote`) so every `Confirmed` and `Unclear` item cites verbatim text.
  - Uses a **negation & hedging clause guard** (`isHedgedOrNegated`) so tentative or negated phrases like `"maybe also add online ordering"`, `"not sure about photos yet"`, or `"no fixed deadline yet"` are never misclassified as `Confirmed`.
- **Clean Export Layer (`js/exporter.js`)**:
  - Generates Markdown reports, GitHub-flavored checklists (`- [ ]`), and ready-to-send client clarification messages with Clipboard API + `execCommand` fallback.

## Running Locally

Option A — Open directly:
- Double-click `index.html` in any modern browser.

Option B — Serve via Python HTTP server:
```powershell
python -m http.server 8000
```
Then open `http://localhost:8000`.

## Automated Verification

Open `tests/test_runner.html` in a browser (or run headless Chrome against it) to execute the 22 unit/integration assertions covering extraction, hedging/negation guards, `To be confirmed` enforcement, readiness scoring, and Markdown exports.
