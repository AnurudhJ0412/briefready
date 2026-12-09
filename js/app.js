/**
 * BriefReady — Interactive Editable Workspace Controller
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'briefready_state_v1';
  const { SAMPLES, analyzeRequest, Exporter, TBD } = global.BriefReady;

  let state = null;
  let activeSampleId = null;
  let activeFilter = 'all';
  let activeHighlightId = null;
  let toastTimer = null;

  const dom = {};

  function init() {
    cacheDom();
    renderSampleChips();
    loadInitialState();
    bindEvents();
    renderAll();
  }

  function cacheDom() {
    dom.requestInput = document.getElementById('requestInput');
    dom.sampleButtons = document.getElementById('sampleButtons');
    dom.dirtyBanner = document.getElementById('dirtyBanner');
    dom.charMeta = document.getElementById('charMeta');
    dom.btnAnalyze = document.getElementById('btnAnalyze');
    dom.btnClearInput = document.getElementById('btnClearInput');
    dom.btnCopyQuote = document.getElementById('btnCopyQuote');
    dom.toggleHighlights = document.getElementById('toggleHighlights');
    dom.quotedOriginal = document.getElementById('quotedOriginal');

    dom.countConfirmed = document.getElementById('countConfirmed');
    dom.countUnclear = document.getElementById('countUnclear');
    dom.countMissing = document.getElementById('countMissing');
    dom.readinessLabel = document.getElementById('readinessLabel');
    dom.readinessFill = document.getElementById('readinessFill');
    dom.saveStatus = document.getElementById('saveStatus');

    dom.confirmedList = document.getElementById('confirmedList');
    dom.unclearList = document.getElementById('unclearList');
    dom.missingList = document.getElementById('missingList');
    dom.checklistContainer = document.getElementById('checklistContainer');
    dom.questionsContainer = document.getElementById('questionsContainer');

    dom.btnAddConfirmed = document.getElementById('btnAddConfirmed');
    dom.btnAddUnclear = document.getElementById('btnAddUnclear');
    dom.btnAddMissing = document.getElementById('btnAddMissing');
    dom.btnAddChecklist = document.getElementById('btnAddChecklist');
    dom.btnAddQuestion = document.getElementById('btnAddQuestion');

    dom.btnResetEdits = document.getElementById('btnResetEdits');
    dom.btnCopyBrief = document.getElementById('btnCopyBrief');
    dom.btnCopyChecklist = document.getElementById('btnCopyChecklist');
    dom.btnCopyQuestions = document.getElementById('btnCopyQuestions');
    dom.toggleGreeting = document.getElementById('toggleGreeting');

    dom.btnCopyAll = document.getElementById('btnCopyAll');
    dom.btnDownloadMd = document.getElementById('btnDownloadMd');
    dom.toast = document.getElementById('toast');

    dom.briefInputs = Array.from(document.querySelectorAll('[data-brief-key]'));
    dom.tabBtns = Array.from(document.querySelectorAll('.tab-btn'));
    dom.reviewSections = Array.from(document.querySelectorAll('.review-section'));
  }

  function loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.originalText === 'string' && parsed.brief) {
          state = parsed;
          dom.requestInput.value = state.originalText;
          updateCharMeta();
          return;
        }
      }
    } catch (_) {
      // Ignore storage read errors
    }

    const firstSample = SAMPLES[0];
    activeSampleId = firstSample.id;
    dom.requestInput.value = firstSample.text;
    state = analyzeRequest(firstSample.text);
    updateCharMeta();
    persistState();
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      dom.saveStatus.textContent = 'Saved locally';
    } catch (_) {
      dom.saveStatus.textContent = 'Session only';
    }
  }

  function renderSampleChips() {
    dom.sampleButtons.innerHTML = '';
    SAMPLES.forEach((sample) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sample-chip';
      btn.dataset.sampleId = sample.id;
      btn.textContent = sample.label;
      btn.addEventListener('click', () => {
        activeSampleId = sample.id;
        dom.requestInput.value = sample.text;
        runFreshAnalysis(sample.text);
        showToast(`Loaded sample: ${sample.channel}`);
      });
      dom.sampleButtons.appendChild(btn);
    });
  }

  function updateSampleChipActive() {
    const chips = dom.sampleButtons.querySelectorAll('.sample-chip');
    chips.forEach((chip) => {
      const match = SAMPLES.find((s) => s.id === chip.dataset.sampleId);
      const isMatch = match && match.text.trim() === dom.requestInput.value.trim();
      chip.classList.toggle('active', Boolean(isMatch));
    });
  }

  function bindEvents() {
    dom.requestInput.addEventListener('input', () => {
      updateCharMeta();
      updateSampleChipActive();
      const isDirty = dom.requestInput.value.trim() !== (state.originalText || '').trim();
      dom.dirtyBanner.classList.toggle('hidden', !isDirty);
    });

    dom.requestInput.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runFreshAnalysis(dom.requestInput.value);
      }
    });

    dom.btnAnalyze.addEventListener('click', () => {
      runFreshAnalysis(dom.requestInput.value);
      showToast('Request reviewed');
    });

    dom.btnClearInput.addEventListener('click', () => {
      activeSampleId = null;
      dom.requestInput.value = '';
      runFreshAnalysis('');
      dom.requestInput.focus();
    });

    dom.toggleHighlights.addEventListener('change', renderQuotedOriginal);

    dom.btnCopyQuote.addEventListener('click', async () => {
      const text = state.originalText ? `> ${state.originalText.replace(/\n/g, '\n> ')}` : '';
      await copyAndToast(text, 'Quoted request copied');
    });

    dom.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        dom.tabBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('active', active);
          b.setAttribute('aria-selected', String(active));
        });
        applySectionFilter();
      });
    });

    dom.briefInputs.forEach((input) => {
      input.addEventListener('input', () => {
        const key = input.dataset.briefKey;
        state.brief[key] = input.value;
        updateTbdHighlight(input);
        persistState();
      });
    });

    dom.btnResetEdits.addEventListener('click', () => {
      runFreshAnalysis(dom.requestInput.value);
      showToast('Reset to fresh scan');
    });

    dom.btnAddConfirmed.addEventListener('click', () => {
      state.confirmed.push({
        id: `conf-manual-${Date.now()}`,
        status: 'Confirmed',
        category: 'Manual',
        dimension: 'custom',
        summary: 'Confirmed requirement (edit me)',
        quote: 'Added manually',
        start: -1,
        end: -1
      });
      refreshDerivedStats();
      persistState();
      renderFindings();
    });

    dom.btnAddUnclear.addEventListener('click', () => {
      state.unclear.push({
        id: `unc-manual-${Date.now()}`,
        status: 'Unclear',
        category: 'Manual',
        quote: 'Clarify phrasing',
        start: -1,
        end: -1,
        reason: 'Needs clarification from client (edit me)',
        priority: 'P2'
      });
      refreshDerivedStats();
      persistState();
      renderFindings();
    });

    dom.btnAddMissing.addEventListener('click', () => {
      state.missing.push({
        id: `miss-manual-${Date.now()}`,
        status: 'Missing',
        category: 'Scope',
        title: 'Missing decision (edit me)',
        impact: 'Specify why this needs an answer before build.',
        priority: 'P2'
      });
      refreshDerivedStats();
      persistState();
      renderFindings();
    });

    dom.btnAddChecklist.addEventListener('click', () => {
      state.checklist.push({
        id: `chk-manual-${Date.now()}`,
        text: `New deliverable or check — ${TBD}`,
        status: TBD,
        checked: false
      });
      persistState();
      renderChecklist();
    });

    dom.btnAddQuestion.addEventListener('click', () => {
      state.questions.push({
        id: `q-manual-${Date.now()}`,
        priority: 'P2',
        text: 'New question for the client (edit me)',
        sourceTag: 'Added manually',
        included: true
      });
      persistState();
      renderQuestions();
    });

    dom.btnCopyBrief.addEventListener('click', () => {
      copyAndToast(Exporter.formatDraftBriefMarkdown(state), 'Draft brief copied (Markdown)');
    });

    dom.btnCopyChecklist.addEventListener('click', () => {
      copyAndToast(Exporter.formatChecklistMarkdown(state.checklist), 'Deliverables checklist copied');
    });

    dom.btnCopyQuestions.addEventListener('click', () => {
      const msg = Exporter.formatClientMessage(state.questions, dom.toggleGreeting.checked);
      copyAndToast(msg, 'Client questions copied');
    });

    dom.btnCopyAll.addEventListener('click', () => {
      copyAndToast(Exporter.formatFullMarkdown(state), 'Full brief review copied (Markdown)');
    });

    dom.btnDownloadMd.addEventListener('click', () => {
      const slug = (state.brief.projectTitle || 'briefready-review')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48) || 'briefready-review';
      Exporter.downloadMarkdown(`${slug}.md`, Exporter.formatFullMarkdown(state));
      showToast('Downloaded Markdown file');
    });
  }

  function runFreshAnalysis(text) {
    state = analyzeRequest(text);
    activeHighlightId = null;
    dom.dirtyBanner.classList.add('hidden');
    updateCharMeta();
    persistState();
    renderAll();
  }

  function updateCharMeta() {
    const val = dom.requestInput.value.trim();
    const words = val ? val.split(/\s+/).length : 0;
    dom.charMeta.textContent = `${words} word${words === 1 ? '' : 's'} · Ctrl+Enter to review`;
  }

  function applySectionFilter() {
    dom.reviewSections.forEach((sec) => {
      const show = activeFilter === 'all' || sec.dataset.section === activeFilter;
      sec.classList.toggle('hidden', !show);
    });
  }

  function renderAll() {
    updateSampleChipActive();
    applySectionFilter();
    renderQuotedOriginal();
    renderStats();
    renderFindings();
    renderDraftBrief();
    renderChecklist();
    renderQuestions();
  }

  function refreshDerivedStats() {
    const c = state.confirmed.length;
    const u = state.unclear.length;
    const m = state.missing.length;
    if (!state.originalText) {
      state.readiness = { score: 0, label: 'Awaiting Request', tone: 'neutral' };
    } else {
      const confScore = Math.min(c * 10, 60);
      const penalty = u * 7 + m * 8;
      const score = Math.max(8, Math.min(95, 35 + confScore - penalty + (c > 3 ? 20 : 0)));
      let label = 'Needs Clarification First';
      let tone = 'danger';
      if (score >= 75) {
        label = 'Mostly Clear — Minor Checks';
        tone = 'success';
      } else if (score >= 45) {
        label = 'Partial Brief — Clarify Gaps';
        tone = 'warning';
      }
      state.readiness = { score, label, tone };
    }
    renderStats();
  }

  function renderStats() {
    dom.countConfirmed.textContent = String(state.confirmed.length);
    dom.countUnclear.textContent = String(state.unclear.length);
    dom.countMissing.textContent = String(state.missing.length);
    dom.readinessLabel.textContent = state.readiness.label;
    dom.readinessFill.style.width = `${state.readiness.score}%`;
    dom.readinessFill.className = `meter-fill tone-${state.readiness.tone}`;
  }

  function renderQuotedOriginal() {
    const text = state.originalText || '';
    if (!text) {
      dom.quotedOriginal.innerHTML = '<span style="color: var(--ink-subtle)">No project request pasted yet. Paste a message above and click Review Request.</span>';
      return;
    }

    if (!dom.toggleHighlights.checked) {
      dom.quotedOriginal.textContent = text;
      return;
    }

    const spans = [];
    state.confirmed.forEach((item) => {
      if (typeof item.start === 'number' && item.start >= 0 && item.end > item.start && item.end <= text.length) {
        spans.push({ id: item.id, start: item.start, end: item.end, type: 'confirmed', title: item.summary });
      }
    });
    state.unclear.forEach((item) => {
      if (typeof item.start === 'number' && item.start >= 0 && item.end > item.start && item.end <= text.length) {
        spans.push({ id: item.id, start: item.start, end: item.end, type: 'unclear', title: item.reason });
      }
    });

    spans.sort((a, b) => a.start - b.start);

    // Filter non-overlapping spans for clean HTML rendering
    const cleanSpans = [];
    let cursor = 0;
    spans.forEach((sp) => {
      if (sp.start >= cursor) {
        cleanSpans.push(sp);
        cursor = sp.end;
      }
    });

    let html = '';
    let pos = 0;
    cleanSpans.forEach((sp) => {
      if (sp.start > pos) {
        html += escapeHtml(text.slice(pos, sp.start));
      }
      const activeCls = activeHighlightId === sp.id ? ' hl-active' : '';
      html += `<span class="hl-span hl-${sp.type}${activeCls}" data-hl-id="${escapeAttr(sp.id)}" title="${escapeAttr(sp.title)}">${escapeHtml(text.slice(sp.start, sp.end))}</span>`;
      pos = sp.end;
    });
    if (pos < text.length) {
      html += escapeHtml(text.slice(pos));
    }

    dom.quotedOriginal.innerHTML = html;

    dom.quotedOriginal.querySelectorAll('.hl-span').forEach((el) => {
      el.addEventListener('click', () => {
        setHighlight(el.dataset.hlId);
      });
    });
  }

  function setHighlight(id) {
    activeHighlightId = activeHighlightId === id ? null : id;
    renderQuotedOriginal();
    document.querySelectorAll('.finding-item').forEach((card) => {
      const match = card.dataset.itemId === activeHighlightId;
      card.classList.toggle('highlighted', match);
      if (match) {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  function renderFindings() {
    renderConfirmedList();
    renderUnclearList();
    renderMissingList();
  }

  function renderConfirmedList() {
    dom.confirmedList.innerHTML = '';
    if (state.confirmed.length === 0) {
      dom.confirmedList.innerHTML = '<div class="empty-state">No explicit requirements confirmed yet. Unresolved details stay marked as <code>To be confirmed</code>.</div>';
      return;
    }

    state.confirmed.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = `finding-item${activeHighlightId === item.id ? ' highlighted' : ''}`;
      card.dataset.itemId = item.id;

      const top = document.createElement('div');
      top.className = 'finding-item-top';

      const meta = document.createElement('div');
      meta.className = 'finding-meta';

      const cat = document.createElement('span');
      cat.className = 'cat-tag';
      cat.textContent = item.category;
      meta.appendChild(cat);

      if (item.quote) {
        const quoteBtn = document.createElement('button');
        quoteBtn.type = 'button';
        quoteBtn.className = 'quote-pill';
        quoteBtn.textContent = `"${item.quote}"`;
        quoteBtn.title = 'Click to highlight phrase in original request';
        quoteBtn.addEventListener('click', () => setHighlight(item.id));
        meta.appendChild(quoteBtn);
      }

      const actions = document.createElement('div');
      actions.className = 'item-actions';

      const moveBtn = document.createElement('button');
      moveBtn.type = 'button';
      moveBtn.className = 'icon-btn';
      moveBtn.textContent = 'Mark Unclear';
      moveBtn.addEventListener('click', () => {
        const [removed] = state.confirmed.splice(index, 1);
        state.unclear.push({
          id: removed.id,
          status: 'Unclear',
          category: removed.category,
          quote: removed.quote,
          start: removed.start,
          end: removed.end,
          reason: `Moved from Confirmed — clarify "${removed.quote}" with client.`,
          priority: 'P2'
        });
        refreshDerivedStats();
        persistState();
        renderQuotedOriginal();
        renderFindings();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        state.confirmed.splice(index, 1);
        refreshDerivedStats();
        persistState();
        renderQuotedOriginal();
        renderFindings();
      });

      actions.appendChild(moveBtn);
      actions.appendChild(delBtn);
      top.appendChild(meta);
      top.appendChild(actions);

      const summaryInput = document.createElement('input');
      summaryInput.type = 'text';
      summaryInput.className = 'inline-edit';
      summaryInput.value = item.summary;
      summaryInput.setAttribute('aria-label', 'Edit confirmed requirement');
      summaryInput.addEventListener('input', () => {
        item.summary = summaryInput.value;
        persistState();
      });

      card.appendChild(top);
      card.appendChild(summaryInput);
      dom.confirmedList.appendChild(card);
    });
  }

  function renderUnclearList() {
    dom.unclearList.innerHTML = '';
    if (state.unclear.length === 0) {
      dom.unclearList.innerHTML = '<div class="empty-state">No vague or hedged wording detected.</div>';
      return;
    }

    state.unclear.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = `finding-item${activeHighlightId === item.id ? ' highlighted' : ''}`;
      card.dataset.itemId = item.id;

      const top = document.createElement('div');
      top.className = 'finding-item-top';

      const meta = document.createElement('div');
      meta.className = 'finding-meta';

      const cat = document.createElement('span');
      cat.className = 'cat-tag';
      cat.textContent = item.category;
      meta.appendChild(cat);

      if (item.quote) {
        const quoteBtn = document.createElement('button');
        quoteBtn.type = 'button';
        quoteBtn.className = 'quote-pill';
        quoteBtn.textContent = `"${item.quote}"`;
        quoteBtn.title = 'Click to highlight phrase in original request';
        quoteBtn.addEventListener('click', () => setHighlight(item.id));
        meta.appendChild(quoteBtn);
      }

      const actions = document.createElement('div');
      actions.className = 'item-actions';

      const promoteBtn = document.createElement('button');
      promoteBtn.type = 'button';
      promoteBtn.className = 'icon-btn';
      promoteBtn.textContent = 'Confirm';
      promoteBtn.title = 'Promote to Confirmed once clarified';
      promoteBtn.addEventListener('click', () => {
        const [removed] = state.unclear.splice(index, 1);
        state.confirmed.push({
          id: removed.id,
          status: 'Confirmed',
          category: removed.category,
          dimension: removed.dimension || 'custom',
          summary: `${removed.category}: ${removed.quote} — ${removed.reason}`,
          quote: removed.quote,
          start: removed.start,
          end: removed.end
        });
        refreshDerivedStats();
        persistState();
        renderQuotedOriginal();
        renderFindings();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        state.unclear.splice(index, 1);
        refreshDerivedStats();
        persistState();
        renderQuotedOriginal();
        renderFindings();
      });

      actions.appendChild(promoteBtn);
      actions.appendChild(delBtn);
      top.appendChild(meta);
      top.appendChild(actions);

      const reasonInput = document.createElement('input');
      reasonInput.type = 'text';
      reasonInput.className = 'inline-edit';
      reasonInput.value = item.reason;
      reasonInput.setAttribute('aria-label', 'Edit unclear wording explanation');
      reasonInput.addEventListener('input', () => {
        item.reason = reasonInput.value;
        persistState();
      });

      card.appendChild(top);
      card.appendChild(reasonInput);
      dom.unclearList.appendChild(card);
    });
  }

  function renderMissingList() {
    dom.missingList.innerHTML = '';
    if (state.missing.length === 0) {
      dom.missingList.innerHTML = '<div class="empty-state">No missing scoping decisions flagged.</div>';
      return;
    }

    state.missing.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'finding-item';

      const top = document.createElement('div');
      top.className = 'finding-item-top';

      const meta = document.createElement('div');
      meta.className = 'finding-meta';

      const prio = document.createElement('span');
      prio.className = `badge-priority priority-${item.priority || 'P2'}`;
      prio.textContent = item.priority || 'P2';
      meta.appendChild(prio);

      const cat = document.createElement('span');
      cat.className = 'cat-tag';
      cat.textContent = item.category;
      meta.appendChild(cat);

      const actions = document.createElement('div');
      actions.className = 'item-actions';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = 'Dismiss';
      delBtn.addEventListener('click', () => {
        state.missing.splice(index, 1);
        refreshDerivedStats();
        persistState();
        renderFindings();
      });

      actions.appendChild(delBtn);
      top.appendChild(meta);
      top.appendChild(actions);

      const titleInput = document.createElement('input');
      titleInput.type = 'text';
      titleInput.className = 'inline-edit';
      titleInput.value = item.title;
      titleInput.setAttribute('aria-label', 'Edit missing decision title');
      titleInput.addEventListener('input', () => {
        item.title = titleInput.value;
        persistState();
      });

      const impactInput = document.createElement('input');
      impactInput.type = 'text';
      impactInput.className = 'inline-edit inline-subedit';
      impactInput.value = item.impact;
      impactInput.setAttribute('aria-label', 'Edit missing decision impact');
      impactInput.addEventListener('input', () => {
        item.impact = impactInput.value;
        persistState();
      });

      card.appendChild(top);
      card.appendChild(titleInput);
      card.appendChild(impactInput);
      dom.missingList.appendChild(card);
    });
  }

  function renderDraftBrief() {
    dom.briefInputs.forEach((input) => {
      const key = input.dataset.briefKey;
      input.value = state.brief[key] || '';
      updateTbdHighlight(input);
    });
  }

  function updateTbdHighlight(input) {
    const isTbd = (input.value || '').includes(TBD);
    input.classList.toggle('field-is-tbd', isTbd);
  }

  function renderChecklist() {
    dom.checklistContainer.innerHTML = '';
    if (state.checklist.length === 0) {
      dom.checklistContainer.innerHTML = '<div class="empty-state">No deliverables in checklist yet.</div>';
      return;
    }

    state.checklist.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = `checklist-row${item.checked ? ' is-checked' : ''}`;

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = Boolean(item.checked);
      cb.setAttribute('aria-label', 'Mark checklist item complete');
      cb.addEventListener('change', () => {
        item.checked = cb.checked;
        row.classList.toggle('is-checked', item.checked);
        persistState();
      });

      const textInput = document.createElement('input');
      textInput.type = 'text';
      textInput.className = 'inline-edit';
      textInput.value = item.text;
      textInput.setAttribute('aria-label', 'Edit checklist item');
      textInput.addEventListener('input', () => {
        item.text = textInput.value;
        persistState();
      });

      const statusBtn = document.createElement('button');
      statusBtn.type = 'button';
      const isConfirmed = item.status === 'Confirmed';
      statusBtn.className = `badge status-toggle ${isConfirmed ? 'badge-confirmed' : 'badge-tbd'}`;
      statusBtn.textContent = item.status;
      statusBtn.title = 'Click to toggle Confirmed / To be confirmed';
      statusBtn.addEventListener('click', () => {
        item.status = item.status === 'Confirmed' ? TBD : 'Confirmed';
        persistState();
        renderChecklist();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        state.checklist.splice(index, 1);
        persistState();
        renderChecklist();
      });

      row.appendChild(cb);
      row.appendChild(textInput);
      row.appendChild(statusBtn);
      row.appendChild(delBtn);
      dom.checklistContainer.appendChild(row);
    });
  }

  function renderQuestions() {
    dom.questionsContainer.innerHTML = '';
    if (state.questions.length === 0) {
      dom.questionsContainer.innerHTML = '<div class="empty-state">No client questions needed — add one manually if desired.</div>';
      return;
    }

    state.questions.forEach((q, index) => {
      const row = document.createElement('div');
      row.className = `question-row${q.included === false ? ' excluded' : ''}`;

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = q.included !== false;
      cb.title = 'Include this question when copying client message';
      cb.setAttribute('aria-label', 'Include question in copy');
      cb.addEventListener('change', () => {
        q.included = cb.checked;
        row.classList.toggle('excluded', !q.included);
        persistState();
      });

      const prioSelect = document.createElement('select');
      prioSelect.className = `priority-select priority-${q.priority || 'P2'}`;
      prioSelect.setAttribute('aria-label', 'Question priority');
      ['P1', 'P2', 'P3'].forEach((level) => {
        const opt = document.createElement('option');
        opt.value = level;
        opt.textContent = level;
        opt.selected = (q.priority || 'P2') === level;
        prioSelect.appendChild(opt);
      });
      prioSelect.addEventListener('change', () => {
        q.priority = prioSelect.value;
        prioSelect.className = `priority-select priority-${q.priority}`;
        persistState();
      });

      const body = document.createElement('div');
      body.className = 'question-body';

      const qInput = document.createElement('textarea');
      qInput.className = 'inline-edit';
      qInput.rows = 2;
      qInput.value = q.text;
      qInput.setAttribute('aria-label', 'Edit client question');
      qInput.addEventListener('input', () => {
        q.text = qInput.value;
        persistState();
      });

      const source = document.createElement('span');
      source.className = 'question-source';
      source.textContent = q.sourceTag || '';

      body.appendChild(qInput);
      if (q.sourceTag) body.appendChild(source);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = 'Remove';
      delBtn.addEventListener('click', () => {
        state.questions.splice(index, 1);
        persistState();
        renderQuestions();
      });

      row.appendChild(cb);
      row.appendChild(prioSelect);
      row.appendChild(body);
      row.appendChild(delBtn);
      dom.questionsContainer.appendChild(row);
    });
  }

  async function copyAndToast(text, message) {
    if (!text) {
      showToast('Nothing to copy yet');
      return;
    }
    const ok = await Exporter.copyToClipboard(text);
    showToast(ok ? message : 'Copy failed — please copy manually');
  }

  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.classList.remove('show');
    }, 2400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
