/**
 * BriefReady — Round 3 Workspace, Social/Local Login, Saved Briefs & Client Clarification Controller
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'briefready_state_v2';
  const RULES_STORAGE_KEY = 'briefready_custom_domains_v1';

  const {
    Auth,
    SAMPLES,
    SAMPLE_THREAD,
    SAMPLE_CLIENT_REPLY,
    Domains,
    analyzeRequest,
    analyzeThread,
    getActiveDomainRules,
    computeCompletenessAndRisk,
    encodeClarificationPayload,
    decodeClarificationPayload,
    parseAndSyncClientReply,
    Exporter,
    TBD
  } = global.BriefReady;

  let state = null;
  let session = null;
  let customDomains = null;
  let activeFilter = 'all';
  let activeHighlightId = null;
  let toastTimer = null;
  let previewingClientView = false;

  const dom = {};

  async function init() {
    cacheDom();
    if (Auth) {
      await Auth.ensureDemoUser();
      session = Auth.getSession();
    } else {
      session = { mode: 'guest', userId: 'guest', name: 'Guest User', studio: '', email: '' };
    }
    loadCustomDomains();
    renderDomainOptions();
    renderSampleChips();
    loadInitialState();
    bindEvents();
    renderAccountUi();
    renderSavedBriefs();
    checkUrlHashRoute();
    renderAll();
  }

  function cacheDom() {
    dom.mainWorkspace = document.getElementById('mainWorkspace');
    dom.workspaceTopActions = document.getElementById('workspaceTopActions');

    // Auth / Login View
    dom.authView = document.getElementById('authView');
    dom.btnOpenAuth = document.getElementById('btnOpenAuth');
    dom.footerOpenAuth = document.getElementById('footerOpenAuth');
    dom.footerOpenSaved = document.getElementById('footerOpenSaved');
    dom.footerCopyMd = document.getElementById('footerCopyMd');
    dom.accountAvatar = document.getElementById('accountAvatar');
    dom.accountLabel = document.getElementById('accountLabel');
    dom.authTabSignIn = document.getElementById('authTabSignIn');
    dom.authTabRegister = document.getElementById('authTabRegister');
    dom.signInForm = document.getElementById('signInForm');
    dom.registerForm = document.getElementById('registerForm');
    dom.loginEmail = document.getElementById('loginEmail');
    dom.loginPassword = document.getElementById('loginPassword');
    dom.regName = document.getElementById('regName');
    dom.regStudio = document.getElementById('regStudio');
    dom.regEmail = document.getElementById('regEmail');
    dom.regPassword = document.getElementById('regPassword');
    dom.authErrorBanner = document.getElementById('authErrorBanner');
    dom.btnFillDemo = document.getElementById('btnFillDemo');
    dom.btnAuthGuest = document.getElementById('btnAuthGuest');
    dom.btnGuestBottom = document.getElementById('btnGuestBottom');
    dom.socialBtns = Array.from(document.querySelectorAll('.social-btn[data-provider]'));

    // Saved Briefs & Profile Drawer
    dom.btnToggleSavedDrawer = document.getElementById('btnToggleSavedDrawer');
    dom.savedCountBadge = document.getElementById('savedCountBadge');
    dom.savedDrawer = document.getElementById('savedDrawer');
    dom.btnCloseSavedDrawer = document.getElementById('btnCloseSavedDrawer');
    dom.btnSignOut = document.getElementById('btnSignOut');
    dom.profileNameInput = document.getElementById('profileNameInput');
    dom.profileStudioInput = document.getElementById('profileStudioInput');
    dom.btnSaveProfile = document.getElementById('btnSaveProfile');
    dom.saveBriefNameInput = document.getElementById('saveBriefNameInput');
    dom.btnSaveCurrentBrief = document.getElementById('btnSaveCurrentBrief');
    dom.savedBriefsList = document.getElementById('savedBriefsList');

    // Client View
    dom.clientResponseView = document.getElementById('clientResponseView');
    dom.clientViewTitle = document.getElementById('clientViewTitle');
    dom.clientViewError = document.getElementById('clientViewError');
    dom.clientViewQuote = document.getElementById('clientViewQuote');
    dom.clientQuestionsForm = document.getElementById('clientQuestionsForm');
    dom.btnExitClientView = document.getElementById('btnExitClientView');
    dom.btnClientGenerateCopy = document.getElementById('btnClientGenerateCopy');
    dom.btnClientApplyDirect = document.getElementById('btnClientApplyDirect');
    dom.clientReplyPreviewWrap = document.getElementById('clientReplyPreviewWrap');
    dom.clientReplyPreview = document.getElementById('clientReplyPreview');

    // Input & Thread
    dom.domainSelect = document.getElementById('domainSelect');
    dom.btnAutoDomain = document.getElementById('btnAutoDomain');
    dom.sampleButtons = document.getElementById('sampleButtons');

    dom.modeSingleBtn = document.getElementById('modeSingleBtn');
    dom.modeThreadBtn = document.getElementById('modeThreadBtn');
    dom.threadCountBadge = document.getElementById('threadCountBadge');
    dom.singleInputWrap = document.getElementById('singleInputWrap');
    dom.threadInputWrap = document.getElementById('threadInputWrap');
    dom.threadMessagesList = document.getElementById('threadMessagesList');
    dom.btnAddThreadMsg = document.getElementById('btnAddThreadMsg');
    dom.btnAnalyzeThread = document.getElementById('btnAnalyzeThread');

    dom.requestInput = document.getElementById('requestInput');
    dom.dirtyBanner = document.getElementById('dirtyBanner');
    dom.charMeta = document.getElementById('charMeta');
    dom.btnAnalyze = document.getElementById('btnAnalyze');
    dom.btnAddFollowupQuick = document.getElementById('btnAddFollowupQuick');
    dom.btnClearInput = document.getElementById('btnClearInput');
    dom.btnCopyQuote = document.getElementById('btnCopyQuote');
    dom.toggleHighlights = document.getElementById('toggleHighlights');
    dom.quotedOriginal = document.getElementById('quotedOriginal');

    // Readiness & Rules
    dom.countConfirmed = document.getElementById('countConfirmed');
    dom.countUnclear = document.getElementById('countUnclear');
    dom.countMissing = document.getElementById('countMissing');
    dom.readinessLabel = document.getElementById('readinessLabel');
    dom.riskDrivers = document.getElementById('riskDrivers');
    dom.readinessFill = document.getElementById('readinessFill');
    dom.saveStatus = document.getElementById('saveStatus');

    dom.btnToggleAgencyRules = document.getElementById('btnToggleAgencyRules');
    dom.agencyRulesPanel = document.getElementById('agencyRulesPanel');
    dom.agencyDomainLabel = document.getElementById('agencyDomainLabel');
    dom.agencyRulesList = document.getElementById('agencyRulesList');
    dom.btnResetDomainRules = document.getElementById('btnResetDomainRules');
    dom.btnAddAgencyRule = document.getElementById('btnAddAgencyRule');
    dom.btnCloseAgencyRules = document.getElementById('btnCloseAgencyRules');

    dom.threadDiffSection = document.getElementById('threadDiffSection');
    dom.threadDiffList = document.getElementById('threadDiffList');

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
    dom.questionFormatSelect = document.getElementById('questionFormatSelect');
    dom.toggleGreeting = document.getElementById('toggleGreeting');

    dom.btnCopyClarifyLink = document.getElementById('btnCopyClarifyLink');
    dom.btnPreviewClientView = document.getElementById('btnPreviewClientView');
    dom.btnDownloadClientForm = document.getElementById('btnDownloadClientForm');

    dom.clientReplyInput = document.getElementById('clientReplyInput');
    dom.btnInsertSampleReply = document.getElementById('btnInsertSampleReply');
    dom.btnSyncReply = document.getElementById('btnSyncReply');
    dom.syncBanner = document.getElementById('syncBanner');

    dom.btnPrintPdf = document.getElementById('btnPrintPdf');
    dom.btnCopyAll = document.getElementById('btnCopyAll');
    dom.btnDownloadMd = document.getElementById('btnDownloadMd');
    dom.toast = document.getElementById('toast');

    dom.briefInputs = Array.from(document.querySelectorAll('[data-brief-key]'));
    dom.tabBtns = Array.from(document.querySelectorAll('.tab-btn'));
    dom.reviewSections = Array.from(document.querySelectorAll('.review-section'));
    dom.navLinks = Array.from(document.querySelectorAll('.nav-link[data-jump-filter]'));
  }

  function loadCustomDomains() {
    try {
      const saved = localStorage.getItem(RULES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.general && Array.isArray(parsed.general.rules)) {
          customDomains = parsed;
          const defaults = Domains.cloneDefaultDomains();
          Object.keys(defaults).forEach((k) => {
            if (!customDomains[k]) {
              customDomains[k] = defaults[k];
            } else {
              customDomains[k].detectRe = defaults[k].detectRe;
            }
          });
          return;
        }
      }
    } catch (_) {
      // Ignore corrupt rule storage
    }
    customDomains = Domains.cloneDefaultDomains();
  }

  function persistCustomDomains() {
    try {
      const serializable = {};
      Object.keys(customDomains).forEach((k) => {
        serializable[k] = {
          id: customDomains[k].id,
          label: customDomains[k].label,
          rules: customDomains[k].rules
        };
      });
      localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(serializable));
    } catch (_) {
      // Ignore quota errors
    }
  }

  function renderDomainOptions() {
    dom.domainSelect.innerHTML = '';
    Object.keys(customDomains).forEach((key) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = customDomains[key].label;
      dom.domainSelect.appendChild(opt);
    });
  }

  function loadInitialState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.originalText === 'string' && parsed.brief) {
          state = parsed;
          if (!Array.isArray(state.threadMessages) || state.threadMessages.length === 0) {
            state.threadMessages = [{ id: 'msg-1', label: 'Message 1 · Initial Request', timestamp: nowStamp(), text: state.originalText }];
          }
          if (!state.domainId || !customDomains[state.domainId]) {
            state.domainId = 'general';
          }
          dom.domainSelect.value = state.domainId;
          dom.requestInput.value = state.mode === 'thread' ? (state.threadMessages[0].text || '') : state.originalText;
          updateCharMeta();
          return;
        }
      }
    } catch (_) {
      // Ignore corrupt state
    }

    const firstSample = SAMPLES[0];
    dom.requestInput.value = firstSample.text;
    dom.domainSelect.value = firstSample.domain || 'website';
    state = analyzeRequest(firstSample.text, {
      domainId: dom.domainSelect.value,
      customDomains
    });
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

  function renderAccountUi() {
    if (!session) return;
    const isAuth = session.mode === 'authenticated';
    const initial = (session.name || 'G').trim().charAt(0).toUpperCase() || 'G';
    dom.accountAvatar.textContent = initial;
    dom.accountAvatar.classList.toggle('is-auth', isAuth);
    dom.accountLabel.textContent = isAuth
      ? `${session.name}${session.studio ? ` · ${session.studio}` : ''}`
      : 'Guest · Sign In';
    dom.btnSignOut.classList.toggle('hidden', !isAuth);

    dom.profileNameInput.value = session.name === 'Guest User' ? '' : (session.name || '');
    dom.profileStudioInput.value = session.studio || '';
  }

  function renderSavedBriefs() {
    if (!Auth) return;
    const list = Auth.listSavedBriefs(session ? session.userId : 'guest');
    dom.savedCountBadge.textContent = String(list.length);
    dom.savedBriefsList.innerHTML = '';

    if (list.length === 0) {
      dom.savedBriefsList.innerHTML = '<div class="empty-state">No saved briefs yet. Click <strong>Save Current Brief</strong> to bookmark this review.</div>';
      return;
    }

    list.forEach((entry) => {
      const card = document.createElement('div');
      card.className = 'saved-item-card';

      const title = document.createElement('div');
      title.className = 'saved-item-title';
      title.textContent = entry.title;

      const meta = document.createElement('div');
      meta.className = 'saved-item-meta';
      meta.textContent = `${entry.completeness}% Complete · ${entry.riskLevel} · ${entry.savedAt}`;

      const actions = document.createElement('div');
      actions.className = 'card-actions';

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'btn btn-secondary btn-sm';
      loadBtn.textContent = 'Load';
      loadBtn.addEventListener('click', () => {
        state = JSON.parse(JSON.stringify(entry.snapshot));
        dom.domainSelect.value = state.domainId || 'general';
        dom.requestInput.value = state.mode === 'thread' && state.threadMessages[0]
          ? state.threadMessages[0].text
          : (state.originalText || '');
        persistState();
        renderAll();
        dom.savedDrawer.classList.add('hidden');
        showToast(`Loaded "${entry.title}"`);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        Auth.deleteSavedBrief(session ? session.userId : 'guest', entry.id);
        renderSavedBriefs();
        showToast('Removed saved brief');
      });

      actions.appendChild(loadBtn);
      actions.appendChild(delBtn);

      card.appendChild(title);
      card.appendChild(meta);
      card.appendChild(actions);
      dom.savedBriefsList.appendChild(card);
    });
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
        dom.requestInput.value = sample.text;
        dom.domainSelect.value = sample.domain || Domains.suggestDomain(sample.text);
        runFreshSingleAnalysis(sample.text);
        showToast(`Loaded sample: ${sample.channel}`);
      });
      dom.sampleButtons.appendChild(btn);
    });

    const threadBtn = document.createElement('button');
    threadBtn.type = 'button';
    threadBtn.className = 'sample-chip';
    threadBtn.dataset.sampleId = SAMPLE_THREAD.id;
    threadBtn.textContent = SAMPLE_THREAD.label;
    threadBtn.addEventListener('click', () => {
      dom.domainSelect.value = SAMPLE_THREAD.domain;
      state.mode = 'thread';
      state.threadMessages = SAMPLE_THREAD.messages.map((m) => ({ ...m }));
      runThreadAnalysis();
      showToast('Loaded 3-message thread with scope additions & contradictions');
    });
    dom.sampleButtons.appendChild(threadBtn);
  }

  function updateSampleChipActive() {
    const chips = dom.sampleButtons.querySelectorAll('.sample-chip');
    chips.forEach((chip) => {
      if (chip.dataset.sampleId === SAMPLE_THREAD.id) {
        chip.classList.toggle(
          'active',
          state.mode === 'thread' &&
          state.threadMessages.length === SAMPLE_THREAD.messages.length &&
          state.threadMessages[0].text === SAMPLE_THREAD.messages[0].text
        );
        return;
      }
      const match = SAMPLES.find((s) => s.id === chip.dataset.sampleId);
      const isMatch = state.mode !== 'thread' && match && match.text.trim() === dom.requestInput.value.trim();
      chip.classList.toggle('active', Boolean(isMatch));
    });
  }

  function setActiveFilter(filterName) {
    activeFilter = filterName || 'all';
    dom.tabBtns.forEach((b) => {
      const active = b.dataset.filter === activeFilter;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    applySectionFilter();
  }

  function bindEvents() {
    window.addEventListener('hashchange', checkUrlHashRoute);

    dom.navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        closeAuthView();
        closeClientResponseView();
        const targetFilter = link.dataset.jumpFilter;
        if (targetFilter) setActiveFilter(targetFilter);
      });
    });

    // Auth View Events
    dom.btnOpenAuth.addEventListener('click', () => {
      if (session && session.mode === 'authenticated') {
        dom.savedDrawer.classList.toggle('hidden');
        if (!dom.savedDrawer.classList.contains('hidden')) renderSavedBriefs();
      } else {
        openAuthView('signin');
      }
    });

    if (dom.footerOpenAuth) {
      dom.footerOpenAuth.addEventListener('click', () => openAuthView('signin'));
    }
    if (dom.footerOpenSaved) {
      dom.footerOpenSaved.addEventListener('click', () => {
        closeAuthView();
        dom.savedDrawer.classList.remove('hidden');
        renderSavedBriefs();
      });
    }
    if (dom.footerCopyMd) {
      dom.footerCopyMd.addEventListener('click', () => {
        copyAndToast(Exporter.formatFullMarkdown(state, session), 'Full brief review copied (Markdown)');
      });
    }

    dom.socialBtns.forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!Auth || !Auth.signInWithProvider) return;
        dom.authErrorBanner.classList.add('hidden');
        const res = await Auth.signInWithProvider(btn.dataset.provider);
        if (res.error) {
          dom.authErrorBanner.textContent = res.error;
          dom.authErrorBanner.classList.remove('hidden');
          return;
        }
        session = res.session;
        renderAccountUi();
        renderSavedBriefs();
        closeAuthView();
        showToast(`Signed in with ${res.providerLabel}`);
      });
    });

    dom.authTabSignIn.addEventListener('click', () => switchAuthTab('signin'));
    dom.authTabRegister.addEventListener('click', () => switchAuthTab('register'));

    dom.btnFillDemo.addEventListener('click', () => {
      switchAuthTab('signin');
      dom.loginEmail.value = Auth.DEMO_EMAIL;
      dom.loginPassword.value = Auth.DEMO_PASS;
      showToast('Filled demo credentials — click Sign In');
    });

    document.querySelectorAll('.toggle-pw').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = document.getElementById(btn.dataset.target);
        if (!target) return;
        const isPw = target.type === 'password';
        target.type = isPw ? 'text' : 'password';
        btn.textContent = isPw ? 'Hide' : 'Show';
      });
    });

    const exitAuthAsGuest = () => {
      closeAuthView();
      showToast('Continuing in Guest workspace');
    };
    dom.btnAuthGuest.addEventListener('click', exitAuthAsGuest);
    dom.btnGuestBottom.addEventListener('click', exitAuthAsGuest);

    dom.signInForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      dom.authErrorBanner.classList.add('hidden');
      const res = await Auth.signIn(dom.loginEmail.value, dom.loginPassword.value);
      if (res.error) {
        dom.authErrorBanner.textContent = res.error;
        dom.authErrorBanner.classList.remove('hidden');
        return;
      }
      session = res.session;
      renderAccountUi();
      renderSavedBriefs();
      closeAuthView();
      showToast(`Signed in as ${session.name}`);
    });

    dom.registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      dom.authErrorBanner.classList.add('hidden');
      const res = await Auth.register({
        name: dom.regName.value,
        studio: dom.regStudio.value,
        email: dom.regEmail.value,
        password: dom.regPassword.value
      });
      if (res.error) {
        dom.authErrorBanner.textContent = res.error;
        dom.authErrorBanner.classList.remove('hidden');
        return;
      }
      session = res.session;
      renderAccountUi();
      renderSavedBriefs();
      closeAuthView();
      showToast(`Account created — welcome, ${session.name}`);
    });

    // Saved Drawer Events
    dom.btnToggleSavedDrawer.addEventListener('click', () => {
      dom.savedDrawer.classList.toggle('hidden');
      if (!dom.savedDrawer.classList.contains('hidden')) {
        dom.saveBriefNameInput.value = (state.brief && state.brief.projectTitle) || '';
        renderSavedBriefs();
      }
    });

    dom.btnCloseSavedDrawer.addEventListener('click', () => {
      dom.savedDrawer.classList.add('hidden');
    });

    dom.btnSignOut.addEventListener('click', () => {
      session = Auth.logout();
      renderAccountUi();
      renderSavedBriefs();
      dom.savedDrawer.classList.add('hidden');
      showToast('Signed out to Guest workspace');
    });

    dom.btnSaveProfile.addEventListener('click', () => {
      session = Auth.updateProfile({
        name: dom.profileNameInput.value,
        studio: dom.profileStudioInput.value
      });
      renderAccountUi();
      showToast('Outreach signature saved');
    });

    dom.btnSaveCurrentBrief.addEventListener('click', () => {
      const label = dom.saveBriefNameInput.value.trim() || (state.brief && state.brief.projectTitle) || 'Brief Review';
      Auth.saveBriefSnapshot(session ? session.userId : 'guest', state, label);
      renderSavedBriefs();
      showToast(`Saved "${label}" to history`);
    });

    // Workspace Input Events
    dom.domainSelect.addEventListener('change', () => {
      reanalyzeCurrentMode();
      renderAgencyRules();
      showToast(`Switched domain to ${customDomains[dom.domainSelect.value].label}`);
    });

    dom.btnAutoDomain.addEventListener('click', () => {
      const text = state.mode === 'thread' ? (state.threadMessages || []).map((m) => m.text).join('\n') : dom.requestInput.value;
      const suggested = Domains.suggestDomain(text);
      dom.domainSelect.value = suggested;
      reanalyzeCurrentMode();
      renderAgencyRules();
      showToast(`Detected domain: ${customDomains[suggested].label}`);
    });

    dom.modeSingleBtn.addEventListener('click', () => switchInputMode('single'));
    dom.modeThreadBtn.addEventListener('click', () => switchInputMode('thread'));

    dom.btnAddFollowupQuick.addEventListener('click', () => {
      const baseText = dom.requestInput.value.trim();
      state.threadMessages = [
        { id: 'msg-1', label: 'Message 1 · Initial Request', timestamp: nowStamp(), text: baseText },
        { id: 'msg-2', label: 'Message 2 · Follow-up', timestamp: nowStamp(), text: '' }
      ];
      state.mode = 'thread';
      renderInputMode();
      const textareas = dom.threadMessagesList.querySelectorAll('.thread-msg-text');
      if (textareas[1]) textareas[1].focus();
    });

    dom.btnAddThreadMsg.addEventListener('click', () => {
      const n = state.threadMessages.length + 1;
      state.threadMessages.push({
        id: `msg-${Date.now()}`,
        label: `Message ${n} · Follow-up`,
        timestamp: nowStamp(),
        text: ''
      });
      renderThreadInputs();
      persistState();
    });

    dom.btnAnalyzeThread.addEventListener('click', () => {
      const hasContent = state.threadMessages.some((m) => (m.text || '').trim().length > 0);
      if (!hasContent) {
        showToast('Enter text in at least one message first');
        return;
      }
      runThreadAnalysis();
      showToast('Thread analyzed & revision diffs updated');
    });

    dom.requestInput.addEventListener('input', () => {
      updateCharMeta();
      updateSampleChipActive();
      const isDirty = dom.requestInput.value.trim() !== (state.originalText || '').trim();
      dom.dirtyBanner.classList.toggle('hidden', !isDirty);
    });

    dom.requestInput.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        runFreshSingleAnalysis(dom.requestInput.value);
      }
    });

    dom.btnAnalyze.addEventListener('click', () => {
      runFreshSingleAnalysis(dom.requestInput.value);
      showToast('Request reviewed');
    });

    dom.btnClearInput.addEventListener('click', () => {
      dom.requestInput.value = '';
      dom.clientReplyInput.value = '';
      dom.syncBanner.classList.add('hidden');
      state.mode = 'single';
      state.threadMessages = [];
      runFreshSingleAnalysis('');
      dom.requestInput.focus();
    });

    dom.toggleHighlights.addEventListener('change', renderQuotedOriginal);

    dom.btnCopyQuote.addEventListener('click', async () => {
      const text = state.originalText ? `> ${state.originalText.replace(/\n/g, '\n> ')}` : '';
      await copyAndToast(text, 'Quoted request copied');
    });

    dom.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => setActiveFilter(btn.dataset.filter));
    });

    dom.btnToggleAgencyRules.addEventListener('click', () => {
      const hidden = dom.agencyRulesPanel.classList.toggle('hidden');
      if (!hidden) renderAgencyRules();
    });
    dom.btnCloseAgencyRules.addEventListener('click', () => {
      dom.agencyRulesPanel.classList.add('hidden');
    });
    dom.btnResetDomainRules.addEventListener('click', () => {
      const defaults = Domains.cloneDefaultDomains();
      const key = dom.domainSelect.value;
      customDomains[key] = defaults[key];
      persistCustomDomains();
      renderAgencyRules();
      reanalyzeCurrentMode();
      showToast('Reset domain rules to defaults');
    });
    dom.btnAddAgencyRule.addEventListener('click', () => {
      const key = dom.domainSelect.value;
      customDomains[key].rules.push({
        id: `custom-${Date.now()}`,
        title: 'Custom agency requirement (edit me)',
        category: 'Agency Check',
        risk: 'High',
        detectRe: 'custom_keyword_placeholder',
        impact: 'Specify why missing this increases delivery risk.',
        question: 'Please confirm this custom project requirement.',
        acceptanceCriterion: 'Custom agency acceptance criterion verified before sign-off.',
        enabled: true
      });
      persistCustomDomains();
      renderAgencyRules();
      reanalyzeCurrentMode();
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
      reanalyzeCurrentMode();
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
        risk: 'Medium',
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
        dimension: 'scope',
        text: 'New question for the client (edit me)',
        sourceTag: 'Added manually',
        included: true,
        resolved: false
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
      const msg = Exporter.formatClientMessage(
        state.questions,
        dom.toggleGreeting.checked,
        dom.questionFormatSelect.value,
        session
      );
      copyAndToast(msg, 'Client questions copied');
    });

    dom.btnCopyClarifyLink.addEventListener('click', async () => {
      const openQ = (state.questions || []).filter((q) => q.included !== false && !q.resolved && q.text.trim());
      if (openQ.length === 0) {
        showToast('No open questions to share');
        return;
      }
      const token = encodeClarificationPayload(state);
      const base = window.location.href.split('#')[0];
      const url = `${base}#respond=${token}`;
      await copyAndToast(url, 'Client Clarification Link copied');
    });

    dom.btnPreviewClientView.addEventListener('click', () => {
      const openQ = (state.questions || []).filter((q) => q.included !== false && !q.resolved && q.text.trim());
      if (openQ.length === 0) {
        showToast('No open questions to preview');
        return;
      }
      const token = encodeClarificationPayload(state);
      const decoded = decodeClarificationPayload(token);
      if (decoded.payload) {
        previewingClientView = true;
        openClientResponseView(decoded.payload, null, true);
      }
    });

    dom.btnDownloadClientForm.addEventListener('click', () => {
      const openQ = (state.questions || []).filter((q) => q.included !== false && !q.resolved && q.text.trim());
      if (openQ.length === 0) {
        showToast('No open questions to export');
        return;
      }
      const token = encodeClarificationPayload(state);
      const decoded = decodeClarificationPayload(token);
      if (decoded.payload) {
        const html = Exporter.generateStandaloneClientFormHtml(decoded.payload);
        Exporter.downloadFile('briefready-client-form.html', html, 'text/html;charset=utf-8');
        showToast('Downloaded standalone client form (.html)');
      }
    });

    dom.btnExitClientView.addEventListener('click', () => {
      previewingClientView = false;
      if (window.location.hash.startsWith('#respond=')) {
        try {
          history.replaceState(null, '', window.location.href.split('#')[0]);
        } catch (_) {
          window.location.hash = '';
        }
      }
      closeClientResponseView();
    });

    dom.btnInsertSampleReply.addEventListener('click', () => {
      dom.clientReplyInput.value = SAMPLE_CLIENT_REPLY;
      showToast('Inserted sample client reply');
    });

    dom.btnSyncReply.addEventListener('click', () => {
      runSyncClientReply(dom.clientReplyInput.value);
    });

    dom.btnPrintPdf.addEventListener('click', () => {
      window.print();
    });

    dom.btnCopyAll.addEventListener('click', () => {
      copyAndToast(Exporter.formatFullMarkdown(state, session), 'Full brief review copied (Markdown)');
    });

    dom.btnDownloadMd.addEventListener('click', () => {
      const slug = (state.brief.projectTitle || 'briefready-review')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 48) || 'briefready-review';
      Exporter.downloadMarkdown(`${slug}.md`, Exporter.formatFullMarkdown(state, session));
      showToast('Downloaded Markdown file');
    });
  }

  function switchAuthTab(tab) {
    const isSignIn = tab === 'signin';
    dom.authTabSignIn.classList.toggle('active', isSignIn);
    dom.authTabSignIn.setAttribute('aria-selected', String(isSignIn));
    dom.authTabRegister.classList.toggle('active', !isSignIn);
    dom.authTabRegister.setAttribute('aria-selected', String(!isSignIn));
    dom.signInForm.classList.toggle('hidden', !isSignIn);
    dom.registerForm.classList.toggle('hidden', isSignIn);
    dom.authErrorBanner.classList.add('hidden');
  }

  function openAuthView(tab) {
    switchAuthTab(tab || 'signin');
    dom.mainWorkspace.classList.add('hidden');
    dom.savedDrawer.classList.add('hidden');
    dom.clientResponseView.classList.add('hidden');
    dom.authView.classList.remove('hidden');
  }

  function closeAuthView() {
    dom.authView.classList.add('hidden');
    dom.mainWorkspace.classList.remove('hidden');
    if (window.location.hash === '#login') {
      try {
        history.replaceState(null, '', window.location.href.split('#')[0]);
      } catch (_) {
        window.location.hash = '';
      }
    }
  }

  function switchInputMode(mode) {
    if (mode === state.mode) return;
    if (mode === 'thread') {
      if (!Array.isArray(state.threadMessages) || state.threadMessages.length === 0) {
        state.threadMessages = [
          { id: 'msg-1', label: 'Message 1 · Initial Request', timestamp: nowStamp(), text: dom.requestInput.value.trim() }
        ];
      } else {
        state.threadMessages[0].text = dom.requestInput.value.trim() || state.threadMessages[0].text;
      }
      state.mode = 'thread';
      renderInputMode();
    } else {
      const firstText = (state.threadMessages && state.threadMessages[0] && state.threadMessages[0].text) || dom.requestInput.value;
      dom.requestInput.value = firstText;
      state.mode = 'single';
      runFreshSingleAnalysis(firstText);
    }
  }

  function reanalyzeCurrentMode() {
    if (state.mode === 'thread') {
      runThreadAnalysis();
    } else {
      runFreshSingleAnalysis(dom.requestInput.value);
    }
  }

  function runFreshSingleAnalysis(text) {
    const domainId = dom.domainSelect.value || 'general';
    state = analyzeRequest(text, {
      domainId,
      customDomains
    });
    activeHighlightId = null;
    dom.dirtyBanner.classList.add('hidden');
    dom.syncBanner.classList.add('hidden');
    updateCharMeta();
    persistState();
    renderAll();
  }

  function runThreadAnalysis() {
    const domainId = dom.domainSelect.value || 'general';
    state = analyzeThread(state.threadMessages, {
      domainId,
      customDomains
    });
    activeHighlightId = null;
    dom.dirtyBanner.classList.add('hidden');
    dom.syncBanner.classList.add('hidden');
    persistState();
    renderAll();
  }

  function runSyncClientReply(replyText) {
    const res = parseAndSyncClientReply(replyText, state, { customDomains });
    if (res.error) {
      showToast(res.error);
      return;
    }
    state = res.state;
    persistState();
    renderAll();
    dom.syncBanner.textContent = `${res.summary} (${res.details.join(' · ')})`;
    dom.syncBanner.classList.remove('hidden');
    showToast('Client reply synced into brief');
  }

  function checkUrlHashRoute() {
    const hash = window.location.hash || '';
    if (hash.startsWith('#respond=')) {
      const decoded = decodeClarificationPayload(hash);
      previewingClientView = false;
      openClientResponseView(decoded.payload, decoded.error, false);
    } else if (hash === '#login') {
      openAuthView('signin');
    } else if (!previewingClientView) {
      closeClientResponseView();
      dom.authView.classList.add('hidden');
    }
  }

  function openClientResponseView(payload, errorMsg, isLocalPreview) {
    dom.mainWorkspace.classList.add('hidden');
    dom.authView.classList.add('hidden');
    dom.savedDrawer.classList.add('hidden');
    dom.workspaceTopActions.classList.add('hidden');
    dom.clientResponseView.classList.remove('hidden');
    dom.clientReplyPreviewWrap.classList.add('hidden');
    dom.clientQuestionsForm.innerHTML = '';

    if (errorMsg || !payload) {
      dom.clientViewTitle.textContent = 'Clarification Link Error';
      dom.clientViewError.textContent = errorMsg || 'Invalid clarification link.';
      dom.clientViewError.classList.remove('hidden');
      dom.clientViewQuote.classList.add('hidden');
      dom.btnClientGenerateCopy.classList.add('hidden');
      dom.btnClientApplyDirect.classList.add('hidden');
      return;
    }

    dom.clientViewError.classList.add('hidden');
    dom.btnClientGenerateCopy.classList.remove('hidden');
    dom.clientViewTitle.textContent = payload.title || 'Project Clarification';

    if (payload.quote) {
      dom.clientViewQuote.textContent = payload.quote;
      dom.clientViewQuote.classList.remove('hidden');
    } else {
      dom.clientViewQuote.classList.add('hidden');
    }

    (payload.q || []).forEach((q, idx) => {
      const card = document.createElement('div');
      card.className = 'finding-item';

      const top = document.createElement('div');
      top.className = 'finding-item-top';
      const meta = document.createElement('div');
      meta.className = 'finding-meta';

      const prio = document.createElement('span');
      prio.className = `badge-priority priority-${q.p || 'P2'}`;
      prio.textContent = `${q.p || 'P2'} · Question ${idx + 1}`;
      meta.appendChild(prio);

      if (q.s) {
        const src = document.createElement('span');
        src.className = 'cat-tag';
        src.textContent = q.s;
        meta.appendChild(src);
      }
      top.appendChild(meta);

      const qLabel = document.createElement('label');
      qLabel.style.display = 'block';
      qLabel.style.fontWeight = '600';
      qLabel.style.marginBottom = '6px';
      qLabel.htmlFor = `client-ans-${idx}`;
      qLabel.textContent = q.t;

      const ta = document.createElement('textarea');
      ta.id = `client-ans-${idx}`;
      ta.className = 'field-textarea';
      ta.rows = 2;
      ta.dataset.qNum = String(idx + 1);
      ta.placeholder = 'Type your answer here...';

      card.appendChild(top);
      card.appendChild(qLabel);
      card.appendChild(ta);
      dom.clientQuestionsForm.appendChild(card);
    });

    const collectReplyText = () => {
      const areas = Array.from(dom.clientQuestionsForm.querySelectorAll('textarea[data-q-num]'));
      const lines = ['Here are our answers to your clarification questions:', ''];
      areas.forEach((el) => {
        const val = (el.value || '').trim();
        if (val) lines.push(`${el.dataset.qNum}. ${val}`);
      });
      return lines.length > 2 ? lines.join('\n') : '';
    };

    dom.btnClientGenerateCopy.onclick = async () => {
      const reply = collectReplyText();
      if (!reply) {
        showToast('Please enter at least one answer first');
        return;
      }
      dom.clientReplyPreview.value = reply;
      dom.clientReplyPreviewWrap.classList.remove('hidden');
      await copyAndToast(reply, 'Client reply generated & copied');
    };

    if (isLocalPreview || state) {
      dom.btnClientApplyDirect.classList.remove('hidden');
      dom.btnClientApplyDirect.onclick = () => {
        const reply = collectReplyText();
        if (!reply) {
          showToast('Please enter at least one answer first');
          return;
        }
        previewingClientView = false;
        closeClientResponseView();
        dom.clientReplyInput.value = reply;
        runSyncClientReply(reply);
      };
    } else {
      dom.btnClientApplyDirect.classList.add('hidden');
    }
  }

  function closeClientResponseView() {
    dom.clientResponseView.classList.add('hidden');
    dom.mainWorkspace.classList.remove('hidden');
    dom.workspaceTopActions.classList.remove('hidden');
  }

  function updateCharMeta() {
    const val = dom.requestInput.value.trim();
    const words = val ? val.split(/\s+/).length : 0;
    dom.charMeta.textContent = `${words} word${words === 1 ? '' : 's'} · Ctrl+Enter to review`;
  }

  function applySectionFilter() {
    dom.reviewSections.forEach((sec) => {
      if (sec === dom.threadDiffSection) {
        const showDiff = (activeFilter === 'all' || activeFilter === 'findings') && state.mode === 'thread' && (state.threadMessages || []).length > 1;
        sec.classList.toggle('hidden', !showDiff);
        return;
      }
      const show = activeFilter === 'all' || sec.dataset.section === activeFilter;
      sec.classList.toggle('hidden', !show);
    });
  }

  function renderAll() {
    dom.domainSelect.value = state.domainId || 'general';
    renderInputMode();
    updateSampleChipActive();
    applySectionFilter();
    renderQuotedOriginal();
    renderStats();
    renderThreadDiffs();
    renderFindings();
    renderDraftBrief();
    renderChecklist();
    renderQuestions();
    if (!dom.agencyRulesPanel.classList.contains('hidden')) {
      renderAgencyRules();
    }
  }

  function renderInputMode() {
    const isThread = state.mode === 'thread';
    dom.modeSingleBtn.classList.toggle('active', !isThread);
    dom.modeSingleBtn.setAttribute('aria-selected', String(!isThread));
    dom.modeThreadBtn.classList.toggle('active', isThread);
    dom.modeThreadBtn.setAttribute('aria-selected', String(isThread));
    dom.singleInputWrap.classList.toggle('hidden', isThread);
    dom.threadInputWrap.classList.toggle('hidden', !isThread);
    dom.threadCountBadge.textContent = String(Math.max(1, (state.threadMessages || []).length));
    if (isThread) renderThreadInputs();
  }

  function renderThreadInputs() {
    dom.threadMessagesList.innerHTML = '';
    (state.threadMessages || []).forEach((msg, idx) => {
      const card = document.createElement('div');
      card.className = 'thread-msg-card';

      const head = document.createElement('div');
      head.className = 'thread-msg-head';

      const lbl = document.createElement('span');
      lbl.className = 'thread-msg-label';
      lbl.textContent = msg.label || `Message ${idx + 1}`;
      head.appendChild(lbl);

      const right = document.createElement('div');
      right.className = 'item-actions';

      const ts = document.createElement('input');
      ts.type = 'text';
      ts.className = 'thread-ts-input';
      ts.value = msg.timestamp || nowStamp();
      ts.setAttribute('aria-label', `Timestamp for message ${idx + 1}`);
      ts.addEventListener('input', () => {
        msg.timestamp = ts.value;
        persistState();
      });
      right.appendChild(ts);

      if (state.threadMessages.length > 1) {
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'icon-btn icon-btn-danger';
        delBtn.textContent = 'Remove';
        delBtn.addEventListener('click', () => {
          state.threadMessages.splice(idx, 1);
          renderThreadInputs();
          dom.threadCountBadge.textContent = String(state.threadMessages.length);
          persistState();
        });
        right.appendChild(delBtn);
      }

      head.appendChild(right);

      const ta = document.createElement('textarea');
      ta.className = 'thread-msg-text';
      ta.placeholder = idx === 0 ? 'Initial client request...' : 'Paste follow-up reply from client...';
      ta.value = msg.text || '';
      ta.addEventListener('input', () => {
        msg.text = ta.value;
        persistState();
      });

      card.appendChild(head);
      card.appendChild(ta);
      dom.threadMessagesList.appendChild(card);
    });
  }

  function renderThreadDiffs() {
    const show = state.mode === 'thread' && (state.threadMessages || []).length > 1 && (activeFilter === 'all' || activeFilter === 'findings');
    dom.threadDiffSection.classList.toggle('hidden', !show);
    if (!show) return;

    dom.threadDiffList.innerHTML = '';
    const diffs = state.threadDiffs || [];
    if (diffs.length === 0) {
      dom.threadDiffList.innerHTML = '<div class="empty-state">No scope additions or contradictions detected across follow-up messages.</div>';
      return;
    }

    diffs.forEach((d) => {
      const card = document.createElement('div');
      card.className = `finding-item diff-${d.type}`;

      const top = document.createElement('div');
      top.className = 'finding-item-top';

      const meta = document.createElement('div');
      meta.className = 'finding-meta';

      const badge = document.createElement('span');
      badge.className = `badge ${d.type === 'contradiction' ? 'badge-missing' : d.type === 'resolved' ? 'badge-confirmed' : 'badge-diff'}`;
      badge.textContent = d.type;
      meta.appendChild(badge);

      const src = document.createElement('span');
      src.className = 'src-tag';
      src.textContent = `Msg #${d.messageIndex}${d.timestamp ? ` · ${d.timestamp}` : ''}`;
      meta.appendChild(src);

      top.appendChild(meta);

      const title = document.createElement('div');
      title.style.fontWeight = '700';
      title.style.fontSize = '13px';
      title.textContent = d.title;

      const detail = document.createElement('div');
      detail.style.fontSize = '12.5px';
      detail.style.color = 'var(--ink-muted)';
      detail.style.marginTop = '2px';
      detail.textContent = d.detail;

      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(detail);
      dom.threadDiffList.appendChild(card);
    });
  }

  function renderAgencyRules() {
    const key = dom.domainSelect.value || 'general';
    const domainObj = customDomains[key];
    dom.agencyDomainLabel.textContent = domainObj ? domainObj.label : 'General';
    dom.agencyRulesList.innerHTML = '';

    if (!domainObj || !Array.isArray(domainObj.rules)) return;

    domainObj.rules.forEach((rule, idx) => {
      const card = document.createElement('div');
      card.className = 'rule-card';

      const head = document.createElement('div');
      head.className = 'rule-card-head';

      const left = document.createElement('label');
      left.className = 'toggle-inline';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = rule.enabled !== false;
      cb.addEventListener('change', () => {
        rule.enabled = cb.checked;
        persistCustomDomains();
        reanalyzeCurrentMode();
      });
      const cat = document.createElement('span');
      cat.className = 'cat-tag';
      cat.textContent = rule.category;
      left.appendChild(cb);
      left.appendChild(cat);

      const right = document.createElement('div');
      right.className = 'item-actions';

      const riskSel = document.createElement('select');
      riskSel.className = `priority-select risk-${rule.risk || 'Medium'}`;
      ['High', 'Medium', 'Low'].forEach((lvl) => {
        const opt = document.createElement('option');
        opt.value = lvl;
        opt.textContent = `${lvl} Risk`;
        opt.selected = (rule.risk || 'Medium') === lvl;
        riskSel.appendChild(opt);
      });
      riskSel.addEventListener('change', () => {
        rule.risk = riskSel.value;
        riskSel.className = `priority-select risk-${rule.risk}`;
        persistCustomDomains();
        reanalyzeCurrentMode();
      });
      right.appendChild(riskSel);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => {
        domainObj.rules.splice(idx, 1);
        persistCustomDomains();
        renderAgencyRules();
        reanalyzeCurrentMode();
      });
      right.appendChild(delBtn);

      head.appendChild(left);
      head.appendChild(right);

      const grid = document.createElement('div');
      grid.className = 'rule-card-grid';

      const titleIn = document.createElement('input');
      titleIn.type = 'text';
      titleIn.className = 'inline-edit';
      titleIn.value = rule.title;
      titleIn.title = 'Rule title';
      titleIn.addEventListener('input', () => {
        rule.title = titleIn.value;
        persistCustomDomains();
      });

      const accIn = document.createElement('input');
      accIn.type = 'text';
      accIn.className = 'inline-edit';
      accIn.value = rule.acceptanceCriterion || '';
      accIn.placeholder = 'Tailored acceptance criterion...';
      accIn.title = 'Tailored acceptance criterion';
      accIn.addEventListener('input', () => {
        rule.acceptanceCriterion = accIn.value;
        persistCustomDomains();
      });

      grid.appendChild(titleIn);
      grid.appendChild(accIn);

      card.appendChild(head);
      card.appendChild(grid);
      dom.agencyRulesList.appendChild(card);
    });
  }

  function refreshDerivedStats() {
    if (!state.originalText) {
      state.readiness = { score: 0, completeness: 0, riskLevel: 'Awaiting Request', label: 'Awaiting Request', tone: 'neutral', drivers: [] };
    } else {
      const rules = getActiveDomainRules(state.domainId || 'general', customDomains);
      state.readiness = computeCompletenessAndRisk(state.confirmed, state.unclear, state.missing, rules, state.threadDiffs);
    }
    renderStats();
  }

  function renderStats() {
    dom.countConfirmed.textContent = String(state.confirmed.length);
    dom.countUnclear.textContent = String(state.unclear.length);
    dom.countMissing.textContent = String(state.missing.length);
    dom.readinessLabel.textContent = state.readiness.label;
    dom.riskDrivers.textContent = (state.readiness.drivers || []).join(' · ');
    dom.readinessFill.style.width = `${state.readiness.score || 0}%`;
    dom.readinessFill.className = `meter-fill tone-${state.readiness.tone || 'neutral'}`;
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
      el.addEventListener('click', () => setHighlight(el.dataset.hlId));
    });
  }

  function setHighlight(id) {
    activeHighlightId = activeHighlightId === id ? null : id;
    renderQuotedOriginal();
    const activeSpan = dom.quotedOriginal.querySelector('.hl-active');
    if (activeSpan) activeSpan.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    document.querySelectorAll('.finding-item').forEach((card) => {
      const match = card.dataset.itemId === activeHighlightId;
      card.classList.toggle('highlighted', match);
      if (match) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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

      if (item.messageLabel) {
        const src = document.createElement('span');
        src.className = 'src-tag';
        src.textContent = `${item.messageLabel}${item.timestamp ? ` · ${item.timestamp}` : ''}`;
        meta.appendChild(src);
      }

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
          priority: 'P2',
          messageLabel: removed.messageLabel,
          timestamp: removed.timestamp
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

      if (item.messageLabel) {
        const src = document.createElement('span');
        src.className = 'src-tag';
        src.textContent = `${item.messageLabel}${item.timestamp ? ` · ${item.timestamp}` : ''}`;
        meta.appendChild(src);
      }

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
          end: removed.end,
          messageLabel: removed.messageLabel,
          timestamp: removed.timestamp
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
      dom.missingList.innerHTML = '<div class="empty-state">All domain risk checks and core decisions are confirmed.</div>';
      return;
    }

    state.missing.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'finding-item';

      const top = document.createElement('div');
      top.className = 'finding-item-top';

      const meta = document.createElement('div');
      meta.className = 'finding-meta';

      const riskBadge = document.createElement('span');
      riskBadge.className = `badge-priority risk-${item.risk || 'Medium'}`;
      riskBadge.textContent = `${item.risk || 'Medium'} Risk`;
      meta.appendChild(riskBadge);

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

      const resolveRow = document.createElement('div');
      resolveRow.className = 'resolve-inline';

      const resolveInput = document.createElement('input');
      resolveInput.type = 'text';
      resolveInput.className = 'resolve-input';
      resolveInput.placeholder = `Confirmed answer for "${item.category}"...`;
      resolveInput.setAttribute('aria-label', `Resolve ${item.title}`);

      const resolveBtn = document.createElement('button');
      resolveBtn.type = 'button';
      resolveBtn.className = 'btn btn-secondary btn-sm';
      resolveBtn.textContent = 'Resolve';
      resolveBtn.addEventListener('click', () => {
        const answer = resolveInput.value.trim();
        if (!answer) {
          showToast('Type the confirmed answer before resolving');
          resolveInput.focus();
          return;
        }
        const synced = parseAndSyncClientReply(`- ${answer}`, state, { customDomains });
        if (synced.state) {
          synced.state.missing = synced.state.missing.filter((m) => m.id !== item.id);
          const rules = getActiveDomainRules(synced.state.domainId || 'general', customDomains);
          synced.state.readiness = computeCompletenessAndRisk(
            synced.state.confirmed,
            synced.state.unclear,
            synced.state.missing,
            rules,
            synced.state.threadDiffs
          );
          state = synced.state;
          persistState();
          renderAll();
          showToast(`Resolved "${item.category}" into Confirmed`);
        }
      });

      resolveRow.appendChild(resolveInput);
      resolveRow.appendChild(resolveBtn);

      card.appendChild(top);
      card.appendChild(titleInput);
      card.appendChild(impactInput);
      card.appendChild(resolveRow);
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
      row.className = `question-row${q.resolved ? ' resolved' : q.included === false ? ' excluded' : ''}`;

      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = q.included !== false && !q.resolved;
      cb.title = 'Include this question when copying or sharing clarification link';
      cb.setAttribute('aria-label', 'Include question');
      cb.addEventListener('change', () => {
        q.included = cb.checked;
        if (cb.checked) q.resolved = false;
        row.className = `question-row${q.resolved ? ' resolved' : q.included === false ? ' excluded' : ''}`;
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
      source.textContent = q.resolved
        ? `Resolved: "${q.answerPreview || 'Synced from client reply'}"`
        : (q.sourceTag || '');

      body.appendChild(qInput);
      if (source.textContent) body.appendChild(source);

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

  function nowStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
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
    }, 2600);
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
