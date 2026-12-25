/**
 * BriefReady — Editorial Multi-Page SaaS Controller
 * Routes: #/ (Landing), #/login, #/hub, #/brief, #/client-sync, #/integrations, #/settings, #respond=...
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'briefready_state_v2';
  const RULES_STORAGE_KEY = 'briefready_custom_domains_v1';
  const CIRCUMFERENCE = 138.2;

  const {
    Auth,
    WorkspaceData,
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
  let integrations = [];
  let inboxFilter = 'All';
  let activeFilter = 'all';
  let activeHighlightId = null;
  let currentRoute = '/';
  let previewingClientView = false;
  let toastTimer = null;

  const dom = {};

  async function init() {
    cacheDom();
    await Auth.ensureDemoUser();
    session = Auth.getSession();
    integrations = Auth.loadIntegrations();
    applyTheme(Auth.getTheme());
    loadCustomDomains();
    renderDomainOptions();
    renderSampleChips();
    renderLandingInteractive();
    loadInitialState();
    bindEvents();
    handleRoute();
  }

  function cacheDom() {
    dom.brandHomeLink = document.getElementById('brandHomeLink');
    dom.navPills = document.getElementById('navPills');
    dom.navSlider = document.getElementById('navSlider');
    dom.btnMobileMenu = document.getElementById('btnMobileMenu');
    dom.mobileDrawerOverlay = document.getElementById('mobileDrawerOverlay');
    dom.btnCloseMobileDrawer = document.getElementById('btnCloseMobileDrawer');
    dom.mobileDrawerLinks = document.getElementById('mobileDrawerLinks');
    dom.btnThemeToggle = document.getElementById('btnThemeToggle');
    dom.iconSun = document.getElementById('iconSun');
    dom.iconMoon = document.getElementById('iconMoon');
    dom.btnHeaderAuth = document.getElementById('btnHeaderAuth');
    dom.accountDropdown = document.getElementById('accountDropdown');
    dom.ddUserName = document.getElementById('ddUserName');
    dom.ddUserEmail = document.getElementById('ddUserEmail');
    dom.btnDropdownSignOut = document.getElementById('btnDropdownSignOut');
    dom.siteFooter = document.getElementById('siteFooter');

    // Cmd+K
    dom.btnCmdK = document.getElementById('btnCmdK');
    dom.cmdkModal = document.getElementById('cmdkModal');
    dom.cmdkInput = document.getElementById('cmdkInput');
    dom.cmdkResults = document.getElementById('cmdkResults');

    // Views
    dom.views = {
      landing: document.getElementById('viewLanding'),
      login: document.getElementById('viewLogin'),
      hub: document.getElementById('viewHub'),
      brief: document.getElementById('viewBrief'),
      'client-sync': document.getElementById('viewClientSync'),
      integrations: document.getElementById('viewIntegrations'),
      settings: document.getElementById('viewSettings'),
      respond: document.getElementById('viewClientRespond')
    };

    // Landing
    dom.heroQuickInput = document.getElementById('heroQuickInput');
    dom.btnHeroQuickScan = document.getElementById('btnHeroQuickScan');
    dom.heroQuickOutput = document.getElementById('heroQuickOutput');
    dom.usecaseTabs = document.getElementById('usecaseTabs');
    dom.usecasePanel = document.getElementById('usecasePanel');
    dom.faqList = document.getElementById('faqList');

    // Login
    dom.authTabSignIn = document.getElementById('authTabSignIn');
    dom.authTabRegister = document.getElementById('authTabRegister');
    dom.authTabMagic = document.getElementById('authTabMagic');
    dom.signInForm = document.getElementById('signInForm');
    dom.registerForm = document.getElementById('registerForm');
    dom.magicForm = document.getElementById('magicForm');
    dom.loginEmail = document.getElementById('loginEmail');
    dom.loginPassword = document.getElementById('loginPassword');
    dom.regName = document.getElementById('regName');
    dom.regStudio = document.getElementById('regStudio');
    dom.regEmail = document.getElementById('regEmail');
    dom.regPassword = document.getElementById('regPassword');
    dom.magicEmail = document.getElementById('magicEmail');
    dom.authErrorBanner = document.getElementById('authErrorBanner');
    dom.btnFillDemo = document.getElementById('btnFillDemo');
    dom.btnAuthGuest = document.getElementById('btnAuthGuest');

    // Hub
    dom.metricActiveBriefs = document.getElementById('metricActiveBriefs');
    dom.metricPendingAnswers = document.getElementById('metricPendingAnswers');
    dom.metricHighRisks = document.getElementById('metricHighRisks');
    dom.metricAvgClarity = document.getElementById('metricAvgClarity');
    dom.hubClarityRing = document.getElementById('hubClarityRing');
    dom.hubSourceFilters = document.getElementById('hubSourceFilters');
    dom.inboxFeedList = document.getElementById('inboxFeedList');
    dom.hubSavedList = document.getElementById('hubSavedList');
    dom.btnHubNewBlank = document.getElementById('btnHubNewBlank');
    dom.btnHubSaveActive = document.getElementById('btnHubSaveActive');

    // Brief Workspace
    dom.briefBreadcrumbTitle = document.getElementById('briefBreadcrumbTitle');
    dom.btnSaveActiveBrief = document.getElementById('btnSaveActiveBrief');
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

    dom.briefClarityRing = document.getElementById('briefClarityRing');
    dom.countConfirmed = document.getElementById('countConfirmed');
    dom.countUnclear = document.getElementById('countUnclear');
    dom.countMissing = document.getElementById('countMissing');
    dom.readinessLabel = document.getElementById('readinessLabel');
    dom.riskDrivers = document.getElementById('riskDrivers');

    dom.threadDiffSection = document.getElementById('threadDiffSection');
    dom.threadDiffList = document.getElementById('threadDiffList');
    dom.confirmedList = document.getElementById('confirmedList');
    dom.unclearList = document.getElementById('unclearList');
    dom.missingList = document.getElementById('missingList');
    dom.checklistContainer = document.getElementById('checklistContainer');
    dom.briefQuickQuestionsPreview = document.getElementById('briefQuickQuestionsPreview');
    dom.btnQuickCopyQuestions = document.getElementById('btnQuickCopyQuestions');

    dom.btnAddConfirmed = document.getElementById('btnAddConfirmed');
    dom.btnAddUnclear = document.getElementById('btnAddUnclear');
    dom.btnAddMissing = document.getElementById('btnAddMissing');
    dom.btnAddChecklist = document.getElementById('btnAddChecklist');
    dom.btnResetEdits = document.getElementById('btnResetEdits');
    dom.btnCopyBrief = document.getElementById('btnCopyBrief');
    dom.btnCopyChecklist = document.getElementById('btnCopyChecklist');
    dom.btnPrintPdf = document.getElementById('btnPrintPdf');
    dom.btnCopyAll = document.getElementById('btnCopyAll');
    dom.btnDownloadMd = document.getElementById('btnDownloadMd');
    dom.briefInputs = Array.from(document.querySelectorAll('[data-brief-key]'));
    dom.tabBtns = Array.from(document.querySelectorAll('.tab-btn'));
    dom.reviewSections = Array.from(document.querySelectorAll('.review-section'));

    // Client Sync Center
    dom.syncProjectTitle = document.getElementById('syncProjectTitle');
    dom.questionsContainer = document.getElementById('questionsContainer');
    dom.btnAddQuestion = document.getElementById('btnAddQuestion');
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
    dom.syncLogList = document.getElementById('syncLogList');

    // Integrations
    dom.integrationsGrid = document.getElementById('integrationsGrid');

    // Settings
    dom.profileNameInput = document.getElementById('profileNameInput');
    dom.profileStudioInput = document.getElementById('profileStudioInput');
    dom.btnSaveProfile = document.getElementById('btnSaveProfile');
    dom.btnSettingsTheme = document.getElementById('btnSettingsTheme');
    dom.btnExportBackupJson = document.getElementById('btnExportBackupJson');
    dom.inputImportBackupJson = document.getElementById('inputImportBackupJson');
    dom.btnResetAllStorage = document.getElementById('btnResetAllStorage');
    dom.settingsDomainSelect = document.getElementById('settingsDomainSelect');
    dom.agencyDomainLabel = document.getElementById('agencyDomainLabel');
    dom.agencyRulesList = document.getElementById('agencyRulesList');
    dom.btnResetDomainRules = document.getElementById('btnResetDomainRules');
    dom.btnAddAgencyRule = document.getElementById('btnAddAgencyRule');

    // Client Respond View
    dom.clientViewTitle = document.getElementById('clientViewTitle');
    dom.clientViewError = document.getElementById('clientViewError');
    dom.clientViewQuote = document.getElementById('clientViewQuote');
    dom.clientQuestionsForm = document.getElementById('clientQuestionsForm');
    dom.btnExitClientView = document.getElementById('btnExitClientView');
    dom.btnClientGenerateCopy = document.getElementById('btnClientGenerateCopy');
    dom.btnClientApplyDirect = document.getElementById('btnClientApplyDirect');
    dom.clientReplyPreviewWrap = document.getElementById('clientReplyPreviewWrap');
    dom.clientReplyPreview = document.getElementById('clientReplyPreview');

    dom.toast = document.getElementById('toast');
  }

  // =========================================================================
  // THEME & HEADER NAVIGATION
  // =========================================================================
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const isDark = theme === 'dark';
    dom.iconSun.classList.toggle('hidden', !isDark);
    dom.iconMoon.classList.toggle('hidden', isDark);
  }

  function renderHeaderForContext() {
    const isAuth = session && session.mode === 'authenticated';
    const inWorkspace = ['/hub', '/brief', '/client-sync', '/integrations', '/settings'].some((p) => currentRoute.startsWith(p));
    const useWorkspaceNav = isAuth || inWorkspace;

    dom.brandHomeLink.setAttribute('href', isAuth ? '#/hub' : '#/');

    const links = useWorkspaceNav
      ? [
          { label: 'Inbox Hub', hash: '#/hub' },
          { label: 'Active Briefs', hash: '#/brief' },
          { label: 'Client Sync', hash: '#/client-sync' },
          { label: 'Integrations', hash: '#/integrations' },
          { label: 'Settings', hash: '#/settings' }
        ]
      : [
          { label: 'Product', hash: '#/' },
          { label: 'How It Works', hash: '#/#secHowItWorks' },
          { label: 'Use Cases', hash: '#/#secUseCases' },
          { label: 'Integrations', hash: '#/integrations' },
          { label: 'Pricing / FAQ', hash: '#/#secFaq' }
        ];

    dom.navPills.innerHTML = '';
    dom.mobileDrawerLinks.innerHTML = '';

    links.forEach((item) => {
      const a = document.createElement('a');
      a.className = 'nav-pill';
      a.href = item.hash;
      a.textContent = item.label;
      const isActive = item.hash === `#${currentRoute}` || (item.hash === '#/brief' && currentRoute.startsWith('/brief'));
      if (isActive) a.classList.add('active');
      dom.navPills.appendChild(a);

      const ma = document.createElement('a');
      ma.href = item.hash;
      ma.textContent = item.label;
      if (isActive) ma.classList.add('active');
      ma.addEventListener('click', () => dom.mobileDrawerOverlay.classList.add('hidden'));
      dom.mobileDrawerLinks.appendChild(ma);
    });

    if (isAuth) {
      dom.btnHeaderAuth.textContent = `${session.name.split(' ')[0]} ▾`;
      dom.ddUserName.textContent = session.name;
      dom.ddUserEmail.textContent = `${session.provider ? `${session.provider} · ` : ''}${session.email}`;
    } else {
      dom.btnHeaderAuth.textContent = 'Sign In';
      dom.ddUserName.textContent = 'Guest Session';
      dom.ddUserEmail.textContent = 'Click Sign In to link inbox';
    }

    requestAnimationFrame(updateNavSlider);
  }

  function updateNavSlider() {
    const active = dom.navPills.querySelector('.nav-pill.active') || dom.navPills.querySelector('.nav-pill');
    if (!active || active.offsetWidth === 0) {
      dom.navSlider.style.opacity = '0';
      return;
    }
    dom.navSlider.style.opacity = '1';
    dom.navSlider.style.width = `${active.offsetWidth}px`;
    dom.navSlider.style.transform = `translateX(${active.offsetLeft}px)`;
  }

  // =========================================================================
  // ROUTING
  // =========================================================================
  function handleRoute() {
    const rawHash = window.location.hash || '#/';

    if (rawHash.startsWith('#respond=')) {
      const decoded = decodeClarificationPayload(rawHash);
      previewingClientView = false;
      showOnlyView('respond');
      openClientResponseView(decoded.payload, decoded.error, false);
      return;
    }

    // Handle Landing anchor jumps like #/#secHowItWorks
    if (rawHash.startsWith('#/#')) {
      const secId = rawHash.slice(3);
      currentRoute = '/';
      showOnlyView('landing');
      renderHeaderForContext();
      setTimeout(() => {
        const el = document.getElementById(secId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }

    const clean = rawHash.replace(/^#/, '') || '/';
    if (clean === '/login' || clean === 'login') {
      currentRoute = '/login';
      showOnlyView('login');
      renderHeaderForContext();
      return;
    }
    if (clean === '/hub') {
      currentRoute = '/hub';
      showOnlyView('hub');
      renderHeaderForContext();
      renderHub();
      return;
    }
    if (clean.startsWith('/brief')) {
      currentRoute = '/brief';
      showOnlyView('brief');
      renderHeaderForContext();
      renderBriefWorkspace();
      return;
    }
    if (clean === '/client-sync') {
      currentRoute = '/client-sync';
      showOnlyView('client-sync');
      renderHeaderForContext();
      renderClientSyncPage();
      return;
    }
    if (clean === '/integrations') {
      currentRoute = '/integrations';
      showOnlyView('integrations');
      renderHeaderForContext();
      renderIntegrationsPage();
      return;
    }
    if (clean === '/settings') {
      currentRoute = '/settings';
      showOnlyView('settings');
      renderHeaderForContext();
      renderSettingsPage();
      return;
    }

    currentRoute = '/';
    showOnlyView('landing');
    renderHeaderForContext();
    runHeroQuickPreview();
  }

  function showOnlyView(viewKey) {
    Object.keys(dom.views).forEach((k) => {
      dom.views[k].classList.toggle('hidden', k !== viewKey);
    });
    const hideChrome = viewKey === 'respond';
    dom.siteFooter.classList.toggle('hidden', hideChrome || viewKey === 'login');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // =========================================================================
  // LANDING INTERACTIVE PREVIEW, USE CASES & FAQ
  // =========================================================================
  function renderLandingInteractive() {
    const cases = WorkspaceData.USE_CASES;
    dom.usecaseTabs.innerHTML = '';
    cases.forEach((uc, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `usecase-tab${idx === 0 ? ' active' : ''}`;
      btn.textContent = uc.tab;
      btn.addEventListener('click', () => {
        dom.usecaseTabs.querySelectorAll('.usecase-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        renderUseCaseDetail(uc);
      });
      dom.usecaseTabs.appendChild(btn);
    });
    if (cases[0]) renderUseCaseDetail(cases[0]);

    dom.faqList.innerHTML = '';
    WorkspaceData.FAQS.forEach((item, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'faq-item';
      const qBtn = document.createElement('button');
      qBtn.type = 'button';
      qBtn.className = 'faq-q';
      qBtn.innerHTML = `<span>${escapeHtml(item.q)}</span><span>${idx === 0 ? '−' : '+'}</span>`;
      const ans = document.createElement('div');
      ans.className = `faq-a${idx === 0 ? '' : ' hidden'}`;
      ans.textContent = item.a;
      qBtn.addEventListener('click', () => {
        const isHidden = ans.classList.toggle('hidden');
        qBtn.lastElementChild.textContent = isHidden ? '+' : '−';
      });
      wrap.appendChild(qBtn);
      wrap.appendChild(ans);
      dom.faqList.appendChild(wrap);
    });
  }

  function renderUseCaseDetail(uc) {
    dom.usecasePanel.innerHTML = `
      <div>
        <span class="eyebrow-text">${escapeHtml(uc.tab)}</span>
        <h3 style="margin:6px 0 8px; font-size:20px;">${escapeHtml(uc.headline)}</h3>
        <p style="color:var(--ink-muted); margin:0 0 14px;">${escapeHtml(uc.summary)}</p>
        <a href="#/brief" class="btn btn-primary btn-sm">Try in Brief Reviewer →</a>
      </div>
      <div style="background:var(--surface-muted); border:1px solid var(--border); border-radius:10px; padding:14px;">
        <div class="sample-label">Example Input</div>
        <blockquote style="margin:0 0 12px; padding-left:10px; border-left:3px solid var(--accent); font-size:13px;">"${escapeHtml(uc.sampleQuote)}"</blockquote>
        <div class="sample-label">Risks Surfaced</div>
        <ul style="margin:0; padding-left:18px; font-size:12.5px; color:var(--ink-muted);">
          ${uc.caughtRisks.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  function runHeroQuickPreview() {
    const text = (dom.heroQuickInput.value || '').trim();
    if (!text) {
      dom.heroQuickOutput.innerHTML = '<span style="color:var(--ink-subtle);">Type a client request above and click Instant Audit.</span>';
      return;
    }
    const domain = Domains.suggestDomain(text);
    const res = analyzeRequest(text, { domainId: domain, customDomains });
    const conf = res.confirmed.slice(0, 2).map((c) => `<code>"${escapeHtml(c.quote)}"</code>`).join(', ') || 'None';
    const unc = res.unclear.slice(0, 2).map((u) => `<code>"${escapeHtml(u.quote)}"</code>`).join(', ') || 'None';
    dom.heroQuickOutput.innerHTML = `
      <div><span class="badge badge-confirmed">Confirmed (${res.confirmed.length})</span> ${conf}</div>
      <div><span class="badge badge-unclear">Unclear (${res.unclear.length})</span> ${unc}</div>
      <div><span class="badge badge-missing">Missing (${res.missing.length})</span> ${res.readiness.label} · <button type="button" id="btnHeroSendToBrief" class="link-btn">Open Full Review →</button></div>
    `;
    const jump = document.getElementById('btnHeroSendToBrief');
    if (jump) {
      jump.addEventListener('click', () => {
        dom.requestInput.value = text;
        dom.domainSelect.value = domain;
        runFreshSingleAnalysis(text);
        window.location.hash = '#/brief';
      });
    }
  }

  // =========================================================================
  // DATA INITIALIZATION & PERSISTENCE
  // =========================================================================
  function loadCustomDomains() {
    try {
      const saved = localStorage.getItem(RULES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.general && Array.isArray(parsed.general.rules)) {
          customDomains = parsed;
          const defaults = Domains.cloneDefaultDomains();
          Object.keys(defaults).forEach((k) => {
            if (!customDomains[k]) customDomains[k] = defaults[k];
            else customDomains[k].detectRe = defaults[k].detectRe;
          });
          return;
        }
      }
    } catch (_) {}
    customDomains = Domains.cloneDefaultDomains();
  }

  function persistCustomDomains() {
    try {
      const serializable = {};
      Object.keys(customDomains).forEach((k) => {
        serializable[k] = { id: customDomains[k].id, label: customDomains[k].label, rules: customDomains[k].rules };
      });
      localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(serializable));
    } catch (_) {}
  }

  function renderDomainOptions() {
    [dom.domainSelect, dom.settingsDomainSelect].forEach((sel) => {
      if (!sel) return;
      sel.innerHTML = '';
      Object.keys(customDomains).forEach((key) => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = customDomains[key].label;
        sel.appendChild(opt);
      });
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
          if (!state.domainId || !customDomains[state.domainId]) state.domainId = 'general';
          dom.domainSelect.value = state.domainId;
          dom.requestInput.value = state.mode === 'thread' ? (state.threadMessages[0].text || '') : state.originalText;
          updateCharMeta();
          return;
        }
      }
    } catch (_) {}

    const firstSample = SAMPLES[0];
    dom.requestInput.value = firstSample.text;
    dom.domainSelect.value = firstSample.domain || 'website';
    state = analyzeRequest(firstSample.text, { domainId: dom.domainSelect.value, customDomains });
    updateCharMeta();
    persistState();
  }

  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  // =========================================================================
  // HUB PAGE (#/hub)
  // =========================================================================
  function renderHub() {
    const saved = Auth.listSavedBriefs(session ? session.userId : 'guest');
    const inbox = WorkspaceData.INBOX_THREADS;
    const activeCount = inbox.length + saved.length;
    const pendingQuestions = (state.questions || []).filter((q) => q.included !== false && !q.resolved).length;
    const highRisks = (state.missing || []).filter((m) => m.risk === 'High').length;
    const clarity = (state.readiness && state.readiness.completeness) || 0;

    dom.metricActiveBriefs.textContent = String(activeCount);
    dom.metricPendingAnswers.textContent = String(pendingQuestions);
    dom.metricHighRisks.textContent = String(highRisks);
    dom.metricAvgClarity.textContent = `${clarity}%`;
    dom.hubClarityRing.style.strokeDashoffset = String(CIRCUMFERENCE - (CIRCUMFERENCE * clarity) / 100);

    // Filter chips
    const sources = ['All', 'Gmail', 'Outlook', 'Slack', 'WhatsApp'];
    dom.hubSourceFilters.innerHTML = '';
    sources.forEach((src) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `sample-chip${inboxFilter === src ? ' active' : ''}`;
      b.textContent = src;
      b.addEventListener('click', () => {
        inboxFilter = src;
        renderHub();
      });
      dom.hubSourceFilters.appendChild(b);
    });

    // Inbox Feed
    dom.inboxFeedList.innerHTML = '';
    inbox
      .filter((t) => inboxFilter === 'All' || t.source === inboxFilter)
      .forEach((thread) => {
        const row = document.createElement('div');
        row.className = 'inbox-row';
        row.innerHTML = `
          <div style="min-width:0;">
            <div class="inbox-meta">
              <span class="badge ${thread.unread ? 'badge-unclear' : 'badge-tbd'}">${escapeHtml(thread.source)}</span>
              <strong>${escapeHtml(thread.senderName)}</strong>
              <span style="color:var(--ink-subtle);">${escapeHtml(thread.senderHandle)} · ${escapeHtml(thread.timestamp)}</span>
              <span class="cat-tag">${escapeHtml(customDomains[thread.domain] ? customDomains[thread.domain].label : thread.domain)}</span>
            </div>
            <div class="inbox-subject">${escapeHtml(thread.subject)}</div>
            <div class="inbox-preview">${escapeHtml(thread.preview)}</div>
          </div>
        `;
        const scanBtn = document.createElement('button');
        scanBtn.type = 'button';
        scanBtn.className = 'btn btn-primary btn-sm';
        scanBtn.textContent = 'Scan Thread →';
        scanBtn.addEventListener('click', () => loadInboxThreadIntoWorkspace(thread));
        row.appendChild(scanBtn);
        dom.inboxFeedList.appendChild(row);
      });

    // Saved Briefs
    dom.hubSavedList.innerHTML = '';
    if (saved.length === 0) {
      dom.hubSavedList.innerHTML = '<div class="empty-state">No saved briefs yet. Click <strong>Save Current</strong> to bookmark your active review.</div>';
    } else {
      saved.forEach((entry) => {
        const card = document.createElement('div');
        card.className = 'finding-item';
        card.innerHTML = `
          <div class="finding-item-top">
            <strong style="font-size:13px;">${escapeHtml(entry.title)}</strong>
            <span class="badge badge-tbd">${entry.completeness}%</span>
          </div>
          <div style="font-size:11.5px; color:var(--ink-subtle); margin-bottom:8px;">${escapeHtml(entry.riskLevel)} · ${escapeHtml(entry.savedAt)}</div>
        `;
        const actions = document.createElement('div');
        actions.className = 'card-actions';
        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'btn btn-secondary btn-sm';
        openBtn.textContent = 'Open Brief';
        openBtn.addEventListener('click', () => {
          state = JSON.parse(JSON.stringify(entry.snapshot));
          dom.domainSelect.value = state.domainId || 'general';
          dom.requestInput.value = state.mode === 'thread' && state.threadMessages[0] ? state.threadMessages[0].text : (state.originalText || '');
          persistState();
          window.location.hash = '#/brief';
        });
        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'icon-btn icon-btn-danger';
        delBtn.textContent = 'Delete';
        delBtn.addEventListener('click', () => {
          Auth.deleteSavedBrief(session ? session.userId : 'guest', entry.id);
          renderHub();
        });
        actions.appendChild(openBtn);
        actions.appendChild(delBtn);
        card.appendChild(actions);
        dom.hubSavedList.appendChild(card);
      });
    }
  }

  function loadInboxThreadIntoWorkspace(thread) {
    dom.domainSelect.value = thread.domain || 'general';
    if (thread.mode === 'thread' && thread.messages.length > 1) {
      state.mode = 'thread';
      state.threadMessages = thread.messages.map((m) => ({ ...m }));
      runThreadAnalysis();
    } else {
      const txt = thread.messages[0] ? thread.messages[0].text : thread.preview;
      dom.requestInput.value = txt;
      runFreshSingleAnalysis(txt);
    }
    window.location.hash = `#/brief/${thread.id}`;
    showToast(`Scanned ${thread.source} thread from ${thread.senderName}`);
  }

  // =========================================================================
  // BRIEF WORKSPACE (#/brief)
  // =========================================================================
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
    dom.sampleButtons.querySelectorAll('.sample-chip').forEach((chip) => {
      if (chip.dataset.sampleId === SAMPLE_THREAD.id) {
        chip.classList.toggle('active', state.mode === 'thread' && state.threadMessages.length === SAMPLE_THREAD.messages.length && state.threadMessages[0].text === SAMPLE_THREAD.messages[0].text);
        return;
      }
      const match = SAMPLES.find((s) => s.id === chip.dataset.sampleId);
      const isMatch = state.mode !== 'thread' && match && match.text.trim() === dom.requestInput.value.trim();
      chip.classList.toggle('active', Boolean(isMatch));
    });
  }

  function renderBriefWorkspace() {
    dom.domainSelect.value = state.domainId || 'general';
    dom.briefBreadcrumbTitle.textContent = (state.brief && state.brief.projectTitle) || 'Active Brief Review';
    renderInputMode();
    updateSampleChipActive();
    applySectionFilter();
    renderQuotedOriginal();
    renderStats();
    renderThreadDiffs();
    renderFindings();
    renderDraftBrief();
    renderChecklist();
    renderBriefQuickQuestionsPreview();
  }

  function renderInputMode() {
    const isThread = state.mode === 'thread';
    dom.modeSingleBtn.classList.toggle('active', !isThread);
    dom.modeThreadBtn.classList.toggle('active', isThread);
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
      ts.addEventListener('input', () => { msg.timestamp = ts.value; persistState(); });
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
      ta.placeholder = idx === 0 ? 'Initial client request...' : 'Paste follow-up reply...';
      ta.value = msg.text || '';
      ta.addEventListener('input', () => { msg.text = ta.value; persistState(); });

      card.appendChild(head);
      card.appendChild(ta);
      dom.threadMessagesList.appendChild(card);
    });
  }

  function renderStats() {
    dom.countConfirmed.textContent = String(state.confirmed.length);
    dom.countUnclear.textContent = String(state.unclear.length);
    dom.countMissing.textContent = String(state.missing.length);
    dom.readinessLabel.textContent = state.readiness.label;
    dom.riskDrivers.textContent = (state.readiness.drivers || []).join(' · ');
    const pct = state.readiness.score || 0;
    dom.briefClarityRing.style.strokeDashoffset = String(CIRCUMFERENCE - (CIRCUMFERENCE * pct) / 100);
    dom.briefClarityRing.style.stroke = state.readiness.tone === 'success' ? '#10B981' : state.readiness.tone === 'warning' ? '#F59E0B' : '#F97316';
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
      if (sp.start >= cursor) { cleanSpans.push(sp); cursor = sp.end; }
    });
    let html = '';
    let pos = 0;
    cleanSpans.forEach((sp) => {
      if (sp.start > pos) html += escapeHtml(text.slice(pos, sp.start));
      const activeCls = activeHighlightId === sp.id ? ' hl-active' : '';
      html += `<span class="hl-span hl-${sp.type}${activeCls}" data-hl-id="${escapeAttr(sp.id)}" title="${escapeAttr(sp.title)}">${escapeHtml(text.slice(sp.start, sp.end))}</span>`;
      pos = sp.end;
    });
    if (pos < text.length) html += escapeHtml(text.slice(pos));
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
      card.innerHTML = `
        <div class="finding-item-top">
          <div class="finding-meta">
            <span class="badge ${d.type === 'contradiction' ? 'badge-missing' : d.type === 'resolved' ? 'badge-confirmed' : 'badge-diff'}">${escapeHtml(d.type)}</span>
            <span class="src-tag">Msg #${d.messageIndex}${d.timestamp ? ` · ${escapeHtml(d.timestamp)}` : ''}</span>
          </div>
        </div>
        <div style="font-weight:700; font-size:13px;">${escapeHtml(d.title)}</div>
        <div style="font-size:12.5px; color:var(--ink-muted); margin-top:2px;">${escapeHtml(d.detail)}</div>
      `;
      dom.threadDiffList.appendChild(card);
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
      dom.confirmedList.innerHTML = '<div class="empty-state">No explicit requirements confirmed yet. Unresolved details stay marked <code>To be confirmed</code>.</div>';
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
        src.textContent = item.messageLabel;
        meta.appendChild(src);
      }
      if (item.quote) {
        const qb = document.createElement('button');
        qb.type = 'button';
        qb.className = 'quote-pill';
        qb.textContent = `"${item.quote}"`;
        qb.addEventListener('click', () => setHighlight(item.id));
        meta.appendChild(qb);
      }
      const actions = document.createElement('div');
      actions.className = 'item-actions';
      const moveBtn = document.createElement('button');
      moveBtn.type = 'button';
      moveBtn.className = 'icon-btn';
      moveBtn.textContent = 'Unclear';
      moveBtn.addEventListener('click', () => {
        const [removed] = state.confirmed.splice(index, 1);
        state.unclear.push({ id: removed.id, status: 'Unclear', category: removed.category, quote: removed.quote, start: removed.start, end: removed.end, reason: `Clarify "${removed.quote}" with client.`, priority: 'P2' });
        refreshDerivedStats(); persistState(); renderQuotedOriginal(); renderFindings();
      });
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => {
        state.confirmed.splice(index, 1);
        refreshDerivedStats(); persistState(); renderQuotedOriginal(); renderFindings();
      });
      actions.appendChild(moveBtn); actions.appendChild(delBtn);
      top.appendChild(meta); top.appendChild(actions);

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'inline-edit';
      input.value = item.summary;
      input.addEventListener('input', () => { item.summary = input.value; persistState(); });
      card.appendChild(top); card.appendChild(input);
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
        const qb = document.createElement('button');
        qb.type = 'button';
        qb.className = 'quote-pill';
        qb.textContent = `"${item.quote}"`;
        qb.addEventListener('click', () => setHighlight(item.id));
        meta.appendChild(qb);
      }
      const actions = document.createElement('div');
      actions.className = 'item-actions';
      const confBtn = document.createElement('button');
      confBtn.type = 'button';
      confBtn.className = 'icon-btn';
      confBtn.textContent = 'Confirm';
      confBtn.addEventListener('click', () => {
        const [removed] = state.unclear.splice(index, 1);
        state.confirmed.push({ id: removed.id, status: 'Confirmed', category: removed.category, dimension: removed.dimension || 'custom', summary: `${removed.category}: ${removed.quote}`, quote: removed.quote, start: removed.start, end: removed.end });
        refreshDerivedStats(); persistState(); renderQuotedOriginal(); renderFindings();
      });
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => {
        state.unclear.splice(index, 1);
        refreshDerivedStats(); persistState(); renderQuotedOriginal(); renderFindings();
      });
      actions.appendChild(confBtn); actions.appendChild(delBtn);
      top.appendChild(meta); top.appendChild(actions);

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'inline-edit';
      input.value = item.reason;
      input.addEventListener('input', () => { item.reason = input.value; persistState(); });
      card.appendChild(top); card.appendChild(input);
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
      const risk = document.createElement('span');
      risk.className = `badge-priority risk-${item.risk || 'Medium'}`;
      risk.textContent = `${item.risk || 'Medium'} Risk`;
      const cat = document.createElement('span');
      cat.className = 'cat-tag';
      cat.textContent = item.category;
      meta.appendChild(risk); meta.appendChild(cat);

      const actions = document.createElement('div');
      actions.className = 'item-actions';
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = 'Dismiss';
      delBtn.addEventListener('click', () => {
        state.missing.splice(index, 1);
        refreshDerivedStats(); persistState(); renderFindings();
      });
      actions.appendChild(delBtn);
      top.appendChild(meta); top.appendChild(actions);

      const titleIn = document.createElement('input');
      titleIn.type = 'text';
      titleIn.className = 'inline-edit';
      titleIn.value = item.title;
      titleIn.addEventListener('input', () => { item.title = titleIn.value; persistState(); });

      const impactIn = document.createElement('input');
      impactIn.type = 'text';
      impactIn.className = 'inline-edit inline-subedit';
      impactIn.value = item.impact;
      impactIn.addEventListener('input', () => { item.impact = impactIn.value; persistState(); });

      const resRow = document.createElement('div');
      resRow.className = 'resolve-inline';
      const resIn = document.createElement('input');
      resIn.type = 'text';
      resIn.className = 'resolve-input';
      resIn.placeholder = `Confirmed answer for "${item.category}"...`;
      const resBtn = document.createElement('button');
      resBtn.type = 'button';
      resBtn.className = 'btn btn-secondary btn-sm';
      resBtn.textContent = 'Resolve';
      resBtn.addEventListener('click', () => {
        const answer = resIn.value.trim();
        if (!answer) { showToast('Enter a confirmed answer first'); resIn.focus(); return; }
        const synced = parseAndSyncClientReply(`- ${answer}`, state, { customDomains });
        if (synced.state) {
          synced.state.missing = synced.state.missing.filter((m) => m.id !== item.id);
          const rules = getActiveDomainRules(synced.state.domainId || 'general', customDomains);
          synced.state.readiness = computeCompletenessAndRisk(synced.state.confirmed, synced.state.unclear, synced.state.missing, rules, synced.state.threadDiffs);
          state = synced.state;
          persistState();
          renderBriefWorkspace();
          showToast(`Resolved "${item.category}"`);
        }
      });
      resRow.appendChild(resIn); resRow.appendChild(resBtn);
      card.appendChild(top); card.appendChild(titleIn); card.appendChild(impactIn); card.appendChild(resRow);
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
    input.classList.toggle('field-is-tbd', (input.value || '').includes(TBD));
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
      cb.addEventListener('change', () => { item.checked = cb.checked; row.classList.toggle('is-checked', item.checked); persistState(); });
      const txt = document.createElement('input');
      txt.type = 'text';
      txt.className = 'inline-edit';
      txt.value = item.text;
      txt.addEventListener('input', () => { item.text = txt.value; persistState(); });
      const statusBtn = document.createElement('button');
      statusBtn.type = 'button';
      statusBtn.className = `badge status-toggle ${item.status === 'Confirmed' ? 'badge-confirmed' : 'badge-tbd'}`;
      statusBtn.textContent = item.status;
      statusBtn.addEventListener('click', () => { item.status = item.status === 'Confirmed' ? TBD : 'Confirmed'; persistState(); renderChecklist(); });
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => { state.checklist.splice(index, 1); persistState(); renderChecklist(); });
      row.appendChild(cb); row.appendChild(txt); row.appendChild(statusBtn); row.appendChild(delBtn);
      dom.checklistContainer.appendChild(row);
    });
  }

  function renderBriefQuickQuestionsPreview() {
    dom.briefQuickQuestionsPreview.innerHTML = '';
    const open = (state.questions || []).filter((q) => !q.resolved && q.included !== false).slice(0, 4);
    if (open.length === 0) {
      dom.briefQuickQuestionsPreview.innerHTML = '<div class="empty-state">No open questions — manage or add questions in Client Sync Center.</div>';
      return;
    }
    open.forEach((q) => {
      const div = document.createElement('div');
      div.className = 'finding-item';
      div.innerHTML = `<span class="badge-priority priority-${escapeAttr(q.priority || 'P2')}">${escapeHtml(q.priority || 'P2')}</span> <strong>${escapeHtml(q.text)}</strong>`;
      dom.briefQuickQuestionsPreview.appendChild(div);
    });
  }

  // =========================================================================
  // CLIENT SYNC CENTER (#/client-sync)
  // =========================================================================
  function renderClientSyncPage() {
    dom.syncProjectTitle.textContent = (state.brief && state.brief.projectTitle) || 'Active Brief';
    renderQuestions();
    renderSyncLog();
  }

  function renderQuestions() {
    dom.questionsContainer.innerHTML = '';
    if (state.questions.length === 0) {
      dom.questionsContainer.innerHTML = '<div class="empty-state">No client questions yet — click + Add to create one.</div>';
      return;
    }
    state.questions.forEach((q, index) => {
      const row = document.createElement('div');
      row.className = `question-row${q.resolved ? ' resolved' : q.included === false ? ' excluded' : ''}`;
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = q.included !== false && !q.resolved;
      cb.addEventListener('change', () => {
        q.included = cb.checked;
        if (cb.checked) q.resolved = false;
        row.className = `question-row${q.resolved ? ' resolved' : q.included === false ? ' excluded' : ''}`;
        persistState();
      });
      const sel = document.createElement('select');
      sel.className = `priority-select priority-${q.priority || 'P2'}`;
      ['P1', 'P2', 'P3'].forEach((lvl) => {
        const opt = document.createElement('option');
        opt.value = lvl; opt.textContent = lvl; opt.selected = (q.priority || 'P2') === lvl;
        sel.appendChild(opt);
      });
      sel.addEventListener('change', () => { q.priority = sel.value; sel.className = `priority-select priority-${q.priority}`; persistState(); });

      const body = document.createElement('div');
      body.className = 'question-body';
      const ta = document.createElement('textarea');
      ta.className = 'inline-edit';
      ta.rows = 2;
      ta.value = q.text;
      ta.addEventListener('input', () => { q.text = ta.value; persistState(); });
      const src = document.createElement('span');
      src.className = 'question-source';
      src.textContent = q.resolved ? `Resolved: "${q.answerPreview || 'Synced'}"` : (q.sourceTag || '');
      body.appendChild(ta);
      if (src.textContent) body.appendChild(src);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => { state.questions.splice(index, 1); persistState(); renderQuestions(); });

      row.appendChild(cb); row.appendChild(sel); row.appendChild(body); row.appendChild(delBtn);
      dom.questionsContainer.appendChild(row);
    });
  }

  function renderSyncLog() {
    dom.syncLogList.innerHTML = '';
    const logs = state.syncLog || [];
    if (logs.length === 0) {
      dom.syncLogList.innerHTML = '<div class="empty-state">No client replies synced yet.</div>';
      return;
    }
    logs.slice(0, 6).forEach((entry) => {
      const div = document.createElement('div');
      div.className = 'finding-item diff-resolved';
      div.innerHTML = `<strong>${escapeHtml(entry.timestamp)}</strong> — ${escapeHtml(entry.summary)}`;
      dom.syncLogList.appendChild(div);
    });
  }

  // =========================================================================
  // INTEGRATIONS & SETTINGS PAGES
  // =========================================================================
  function renderIntegrationsPage() {
    dom.integrationsGrid.innerHTML = '';
    integrations.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'card integration-card';
      card.innerHTML = `
        <div>
          <div class="integration-head">
            <strong style="font-size:15px;">${escapeHtml(item.name)}</strong>
            <span class="badge ${item.connected ? 'badge-confirmed' : 'badge-tbd'}">${item.connected ? 'Connected' : escapeHtml(item.badge)}</span>
          </div>
          <p class="card-hint" style="margin-top:6px;">${escapeHtml(item.description)}</p>
        </div>
      `;
      const footer = document.createElement('div');
      footer.className = 'input-footer';

      const autoLabel = document.createElement('label');
      autoLabel.className = 'toggle-inline';
      const autoCb = document.createElement('input');
      autoCb.type = 'checkbox';
      autoCb.checked = Boolean(item.autoScan);
      autoCb.addEventListener('change', () => {
        item.autoScan = autoCb.checked;
        Auth.saveIntegrations(integrations);
        showToast(`${item.name} auto-scan ${item.autoScan ? 'enabled' : 'disabled'}`);
      });
      autoLabel.appendChild(autoCb);
      autoLabel.appendChild(document.createTextNode('Auto-scan'));

      const connBtn = document.createElement('button');
      connBtn.type = 'button';
      connBtn.className = `btn btn-sm ${item.connected ? 'btn-secondary' : 'btn-primary'}`;
      connBtn.textContent = item.connected ? 'Disconnect' : 'Connect';
      connBtn.addEventListener('click', () => {
        item.connected = !item.connected;
        Auth.saveIntegrations(integrations);
        renderIntegrationsPage();
        showToast(`${item.name} ${item.connected ? 'connected' : 'disconnected'}`);
      });

      footer.appendChild(autoLabel);
      footer.appendChild(connBtn);
      card.appendChild(footer);
      dom.integrationsGrid.appendChild(card);
    });
  }

  function renderSettingsPage() {
    dom.profileNameInput.value = session && session.name !== 'Guest User' ? (session.name || '') : '';
    dom.profileStudioInput.value = (session && session.studio) || '';
    dom.settingsDomainSelect.value = dom.domainSelect.value || 'general';
    renderAgencyRules();
  }

  function renderAgencyRules() {
    const key = dom.settingsDomainSelect.value || 'general';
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
      cb.addEventListener('change', () => { rule.enabled = cb.checked; persistCustomDomains(); reanalyzeCurrentMode(); });
      const cat = document.createElement('span');
      cat.className = 'cat-tag';
      cat.textContent = rule.category;
      left.appendChild(cb); left.appendChild(cat);

      const right = document.createElement('div');
      right.className = 'item-actions';
      const riskSel = document.createElement('select');
      riskSel.className = `priority-select risk-${rule.risk || 'Medium'}`;
      ['High', 'Medium', 'Low'].forEach((lvl) => {
        const opt = document.createElement('option');
        opt.value = lvl; opt.textContent = `${lvl} Risk`; opt.selected = (rule.risk || 'Medium') === lvl;
        riskSel.appendChild(opt);
      });
      riskSel.addEventListener('change', () => { rule.risk = riskSel.value; riskSel.className = `priority-select risk-${rule.risk}`; persistCustomDomains(); reanalyzeCurrentMode(); });
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn icon-btn-danger';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', () => { domainObj.rules.splice(idx, 1); persistCustomDomains(); renderAgencyRules(); reanalyzeCurrentMode(); });
      right.appendChild(riskSel); right.appendChild(delBtn);
      head.appendChild(left); head.appendChild(right);

      const grid = document.createElement('div');
      grid.className = 'rule-card-grid';
      const titleIn = document.createElement('input');
      titleIn.type = 'text'; titleIn.className = 'inline-edit'; titleIn.value = rule.title;
      titleIn.addEventListener('input', () => { rule.title = titleIn.value; persistCustomDomains(); });
      const accIn = document.createElement('input');
      accIn.type = 'text'; accIn.className = 'inline-edit'; accIn.value = rule.acceptanceCriterion || '';
      accIn.placeholder = 'Tailored acceptance criterion...';
      accIn.addEventListener('input', () => { rule.acceptanceCriterion = accIn.value; persistCustomDomains(); });
      grid.appendChild(titleIn); grid.appendChild(accIn);

      card.appendChild(head); card.appendChild(grid);
      dom.agencyRulesList.appendChild(card);
    });
  }

  // =========================================================================
  // CLIENT CLARIFICATION RESPONSE VIEW (#respond=...)
  // =========================================================================
  function openClientResponseView(payload, errorMsg, isLocalPreview) {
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
      card.innerHTML = `
        <div class="finding-item-top">
          <div class="finding-meta">
            <span class="badge-priority priority-${escapeAttr(q.p || 'P2')}">${escapeHtml(q.p || 'P2')} · Question ${idx + 1}</span>
            ${q.s ? `<span class="cat-tag">${escapeHtml(q.s)}</span>` : ''}
          </div>
        </div>
        <label for="client-ans-${idx}" style="display:block; font-weight:600; margin-bottom:6px;">${escapeHtml(q.t)}</label>
        <textarea id="client-ans-${idx}" class="field-textarea" rows="2" data-q-num="${idx + 1}" placeholder="Type your answer here..."></textarea>
      `;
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
      if (!reply) { showToast('Enter at least one answer first'); return; }
      dom.clientReplyPreview.value = reply;
      dom.clientReplyPreviewWrap.classList.remove('hidden');
      await copyAndToast(reply, 'Client reply generated & copied');
    };

    if (isLocalPreview || state) {
      dom.btnClientApplyDirect.classList.remove('hidden');
      dom.btnClientApplyDirect.onclick = () => {
        const reply = collectReplyText();
        if (!reply) { showToast('Enter at least one answer first'); return; }
        previewingClientView = false;
        dom.clientReplyInput.value = reply;
        runSyncClientReply(reply);
        window.location.hash = '#/client-sync';
      };
    } else {
      dom.btnClientApplyDirect.classList.add('hidden');
    }
  }

  // =========================================================================
  // COMMAND PALETTE (Cmd+K / Ctrl+K)
  // =========================================================================
  function openCmdK() {
    dom.cmdkModal.classList.remove('hidden');
    dom.cmdkInput.value = '';
    renderCmdKResults('');
    dom.cmdkInput.focus();
  }

  function renderCmdKResults(query) {
    const q = query.trim().toLowerCase();
    const actions = [
      { title: 'Go to Landing Page', sub: 'Product overview & quick audit', run: () => { window.location.hash = '#/'; } },
      { title: 'Go to Inbox Hub', sub: 'Connected Gmail, Outlook, Slack & WhatsApp feed', run: () => { window.location.hash = '#/hub'; } },
      { title: 'Open Brief Reviewer', sub: 'Split-screen extraction & draft brief', run: () => { window.location.hash = '#/brief'; } },
      { title: 'Open Client Sync Center', sub: 'Questions, Clarification Link & Auto-Sync', run: () => { window.location.hash = '#/client-sync'; } },
      { title: 'Open Integrations', sub: 'Gmail, Outlook, Slack, Notion, Linear', run: () => { window.location.hash = '#/integrations'; } },
      { title: 'Open Agency Rules & Settings', sub: 'Custom checklists, signature & backup', run: () => { window.location.hash = '#/settings'; } },
      { title: 'Sign In / Switch Account', sub: 'Google, Facebook, Microsoft, Slack or Email', run: () => { window.location.hash = '#/login'; } },
      { title: 'Toggle Light / Dark Theme', sub: 'Switch appearance immediately', run: () => { const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; applyTheme(Auth.setTheme(next)); } },
      ...SAMPLES.map((s) => ({
        title: `Load Sample: ${s.label}`,
        sub: s.channel,
        run: () => { dom.requestInput.value = s.text; dom.domainSelect.value = s.domain; runFreshSingleAnalysis(s.text); window.location.hash = '#/brief'; }
      }))
    ];

    const filtered = actions.filter((a) => !q || a.title.toLowerCase().includes(q) || a.sub.toLowerCase().includes(q));
    dom.cmdkResults.innerHTML = '';
    filtered.slice(0, 8).forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cmdk-item';
      btn.innerHTML = `<strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.sub)}</span>`;
      btn.addEventListener('click', () => {
        dom.cmdkModal.classList.add('hidden');
        item.run();
      });
      dom.cmdkResults.appendChild(btn);
    });
  }

  // =========================================================================
  // EVENTS
  // =========================================================================
  function bindEvents() {
    window.addEventListener('hashchange', handleRoute);
    window.addEventListener('resize', updateNavSlider);

    // Mobile drawer
    dom.btnMobileMenu.addEventListener('click', () => dom.mobileDrawerOverlay.classList.remove('hidden'));
    dom.btnCloseMobileDrawer.addEventListener('click', () => dom.mobileDrawerOverlay.classList.add('hidden'));
    dom.mobileDrawerOverlay.addEventListener('click', (e) => { if (e.target === dom.mobileDrawerOverlay) dom.mobileDrawerOverlay.classList.add('hidden'); });

    // Theme toggle
    const toggleTheme = () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(Auth.setTheme(next));
      showToast(`Switched to ${next} mode`);
    };
    dom.btnThemeToggle.addEventListener('click', toggleTheme);
    dom.btnSettingsTheme.addEventListener('click', toggleTheme);

    // Header Account Menu
    dom.btnHeaderAuth.addEventListener('click', () => {
      if (session && session.mode === 'authenticated') {
        dom.accountDropdown.classList.toggle('hidden');
      } else {
        window.location.hash = '#/login';
      }
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#accountMenuWrap')) dom.accountDropdown.classList.add('hidden');
    });
    dom.btnDropdownSignOut.addEventListener('click', () => {
      session = Auth.logout();
      dom.accountDropdown.classList.add('hidden');
      renderHeaderForContext();
      showToast('Signed out to Guest');
    });

    // Cmd+K
    dom.btnCmdK.addEventListener('click', openCmdK);
    dom.cmdkInput.addEventListener('input', () => renderCmdKResults(dom.cmdkInput.value));
    dom.cmdkModal.addEventListener('click', (e) => { if (e.target === dom.cmdkModal) dom.cmdkModal.classList.add('hidden'); });
    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openCmdK();
      } else if (e.key === 'Escape') {
        dom.cmdkModal.classList.add('hidden');
      }
    });

    // Landing Quick Scan
    dom.btnHeroQuickScan.addEventListener('click', runHeroQuickPreview);

    // Login View
    const switchAuthTab = (tab) => {
      dom.authTabSignIn.classList.toggle('active', tab === 'signin');
      dom.authTabRegister.classList.toggle('active', tab === 'register');
      dom.authTabMagic.classList.toggle('active', tab === 'magic');
      dom.signInForm.classList.toggle('hidden', tab !== 'signin');
      dom.registerForm.classList.toggle('hidden', tab !== 'register');
      dom.magicForm.classList.toggle('hidden', tab !== 'magic');
      dom.authErrorBanner.classList.add('hidden');
    };
    dom.authTabSignIn.addEventListener('click', () => switchAuthTab('signin'));
    dom.authTabRegister.addEventListener('click', () => switchAuthTab('register'));
    dom.authTabMagic.addEventListener('click', () => switchAuthTab('magic'));

    dom.btnFillDemo.addEventListener('click', () => {
      switchAuthTab('signin');
      dom.loginEmail.value = Auth.DEMO_EMAIL;
      dom.loginPassword.value = Auth.DEMO_PASS;
      showToast('Demo credentials filled — click Sign In');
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

    document.querySelectorAll('.social-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const provider = btn.dataset.provider;
        const res = await Auth.signInWithProvider(provider);
        if (res.session) {
          session = res.session;
          integrations = Auth.loadIntegrations();
          window.location.hash = '#/hub';
          showToast(`Signed in via ${provider} (local demo)`);
        }
      });
    });

    dom.signInForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      dom.authErrorBanner.classList.add('hidden');
      const res = await Auth.signIn(dom.loginEmail.value, dom.loginPassword.value);
      if (res.error) { dom.authErrorBanner.textContent = res.error; dom.authErrorBanner.classList.remove('hidden'); return; }
      session = res.session;
      window.location.hash = '#/hub';
      showToast(`Welcome back, ${session.name}`);
    });

    dom.registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      dom.authErrorBanner.classList.add('hidden');
      const res = await Auth.register({ name: dom.regName.value, studio: dom.regStudio.value, email: dom.regEmail.value, password: dom.regPassword.value });
      if (res.error) { dom.authErrorBanner.textContent = res.error; dom.authErrorBanner.classList.remove('hidden'); return; }
      session = res.session;
      window.location.hash = '#/hub';
      showToast(`Account created — welcome, ${session.name}`);
    });

    dom.magicForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      dom.authErrorBanner.classList.add('hidden');
      const res = await Auth.signInWithMagicLink(dom.magicEmail.value);
      if (res.error) { dom.authErrorBanner.textContent = res.error; dom.authErrorBanner.classList.remove('hidden'); return; }
      session = res.session;
      window.location.hash = '#/hub';
      showToast(`Magic link verified for ${session.email}`);
    });

    dom.btnAuthGuest.addEventListener('click', () => {
      window.location.hash = '#/hub';
      showToast('Entered Inbox Hub as Guest');
    });

    // Hub buttons
    dom.btnHubNewBlank.addEventListener('click', () => {
      dom.requestInput.value = '';
      runFreshSingleAnalysis('');
      window.location.hash = '#/brief';
    });
    const saveCurrentSnapshot = () => {
      const entry = Auth.saveBriefSnapshot(session ? session.userId : 'guest', state, state.brief && state.brief.projectTitle);
      if (currentRoute === '/hub') renderHub();
      showToast(`Saved "${entry.title}"`);
    };
    dom.btnHubSaveActive.addEventListener('click', saveCurrentSnapshot);
    dom.btnSaveActiveBrief.addEventListener('click', saveCurrentSnapshot);

    // Brief Workspace Events
    dom.domainSelect.addEventListener('change', () => {
      reanalyzeCurrentMode();
      showToast(`Domain: ${customDomains[dom.domainSelect.value].label}`);
    });
    dom.btnAutoDomain.addEventListener('click', () => {
      const text = state.mode === 'thread' ? (state.threadMessages || []).map((m) => m.text).join('\n') : dom.requestInput.value;
      const suggested = Domains.suggestDomain(text);
      dom.domainSelect.value = suggested;
      reanalyzeCurrentMode();
      showToast(`Detected: ${customDomains[suggested].label}`);
    });
    dom.modeSingleBtn.addEventListener('click', () => switchInputMode('single'));
    dom.modeThreadBtn.addEventListener('click', () => switchInputMode('thread'));
    dom.btnAddFollowupQuick.addEventListener('click', () => {
      state.threadMessages = [
        { id: 'msg-1', label: 'Message 1 · Initial Request', timestamp: nowStamp(), text: dom.requestInput.value.trim() },
        { id: 'msg-2', label: 'Message 2 · Follow-up', timestamp: nowStamp(), text: '' }
      ];
      state.mode = 'thread';
      renderInputMode();
    });
    dom.btnAddThreadMsg.addEventListener('click', () => {
      state.threadMessages.push({ id: `msg-${Date.now()}`, label: `Message ${state.threadMessages.length + 1} · Follow-up`, timestamp: nowStamp(), text: '' });
      renderThreadInputs();
      persistState();
    });
    dom.btnAnalyzeThread.addEventListener('click', () => {
      if (!state.threadMessages.some((m) => (m.text || '').trim())) { showToast('Enter text in at least one message first'); return; }
      runThreadAnalysis();
      showToast('Thread analyzed & diffs updated');
    });
    dom.requestInput.addEventListener('input', () => {
      updateCharMeta();
      updateSampleChipActive();
      dom.dirtyBanner.classList.toggle('hidden', dom.requestInput.value.trim() === (state.originalText || '').trim());
    });
    dom.requestInput.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runFreshSingleAnalysis(dom.requestInput.value); }
    });
    dom.btnAnalyze.addEventListener('click', () => { runFreshSingleAnalysis(dom.requestInput.value); showToast('Request reviewed'); });
    dom.btnClearInput.addEventListener('click', () => { dom.requestInput.value = ''; state.mode = 'single'; state.threadMessages = []; runFreshSingleAnalysis(''); });
    dom.toggleHighlights.addEventListener('change', renderQuotedOriginal);
    dom.btnCopyQuote.addEventListener('click', () => copyAndToast(state.originalText ? `> ${state.originalText.replace(/\n/g, '\n> ')}` : '', 'Quoted request copied'));

    dom.tabBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.filter;
        dom.tabBtns.forEach((b) => { b.classList.toggle('active', b === btn); b.setAttribute('aria-selected', String(b === btn)); });
        applySectionFilter();
      });
    });

    dom.briefInputs.forEach((input) => {
      input.addEventListener('input', () => { state.brief[input.dataset.briefKey] = input.value; updateTbdHighlight(input); persistState(); });
    });
    dom.btnResetEdits.addEventListener('click', () => { reanalyzeCurrentMode(); showToast('Reset to fresh scan'); });
    dom.btnAddConfirmed.addEventListener('click', () => { state.confirmed.push({ id: `conf-m-${Date.now()}`, status: 'Confirmed', category: 'Manual', summary: 'Confirmed requirement (edit me)', quote: 'Added manually', start: -1, end: -1 }); refreshDerivedStats(); persistState(); renderFindings(); });
    dom.btnAddUnclear.addEventListener('click', () => { state.unclear.push({ id: `unc-m-${Date.now()}`, status: 'Unclear', category: 'Manual', quote: 'Clarify phrasing', start: -1, end: -1, reason: 'Needs clarification (edit me)', priority: 'P2' }); refreshDerivedStats(); persistState(); renderFindings(); });
    dom.btnAddMissing.addEventListener('click', () => { state.missing.push({ id: `miss-m-${Date.now()}`, status: 'Missing', category: 'Scope', risk: 'Medium', title: 'Missing decision (edit me)', impact: 'Specify impact.', priority: 'P2' }); refreshDerivedStats(); persistState(); renderFindings(); });
    dom.btnAddChecklist.addEventListener('click', () => { state.checklist.push({ id: `chk-m-${Date.now()}`, text: `New deliverable — ${TBD}`, status: TBD, checked: false }); persistState(); renderChecklist(); });
    dom.btnCopyBrief.addEventListener('click', () => copyAndToast(Exporter.formatDraftBriefMarkdown(state), 'Draft brief copied'));
    dom.btnCopyChecklist.addEventListener('click', () => copyAndToast(Exporter.formatChecklistMarkdown(state.checklist), 'Checklist copied'));
    dom.btnPrintPdf.addEventListener('click', () => window.print());
    dom.btnCopyAll.addEventListener('click', () => copyAndToast(Exporter.formatFullMarkdown(state, session), 'Full brief review copied'));
    dom.btnDownloadMd.addEventListener('click', () => {
      const slug = (state.brief.projectTitle || 'briefready').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'briefready';
      Exporter.downloadMarkdown(`${slug}.md`, Exporter.formatFullMarkdown(state, session));
      showToast('Downloaded Markdown');
    });

    // Questions & Client Sync
    const copyClientMsg = () => copyAndToast(Exporter.formatClientMessage(state.questions, dom.toggleGreeting.checked, dom.questionFormatSelect.value, session), 'Client questions copied');
    dom.btnCopyQuestions.addEventListener('click', copyClientMsg);
    dom.btnQuickCopyQuestions.addEventListener('click', copyClientMsg);
    dom.btnAddQuestion.addEventListener('click', () => { state.questions.push({ id: `q-m-${Date.now()}`, priority: 'P2', dimension: 'scope', text: 'New question (edit me)', sourceTag: 'Manual', included: true, resolved: false }); persistState(); renderQuestions(); });

    dom.btnCopyClarifyLink.addEventListener('click', async () => {
      const openQ = (state.questions || []).filter((q) => q.included !== false && !q.resolved && q.text.trim());
      if (openQ.length === 0) { showToast('No open questions to share'); return; }
      const url = `${window.location.href.split('#')[0]}#respond=${encodeClarificationPayload(state)}`;
      await copyAndToast(url, 'Client Clarification Link copied');
    });

    dom.btnPreviewClientView.addEventListener('click', () => {
      const openQ = (state.questions || []).filter((q) => q.included !== false && !q.resolved && q.text.trim());
      if (openQ.length === 0) { showToast('No open questions to preview'); return; }
      const decoded = decodeClarificationPayload(encodeClarificationPayload(state));
      if (decoded.payload) {
        previewingClientView = true;
        showOnlyView('respond');
        openClientResponseView(decoded.payload, null, true);
      }
    });

    dom.btnDownloadClientForm.addEventListener('click', () => {
      const openQ = (state.questions || []).filter((q) => q.included !== false && !q.resolved && q.text.trim());
      if (openQ.length === 0) { showToast('No open questions to export'); return; }
      const decoded = decodeClarificationPayload(encodeClarificationPayload(state));
      if (decoded.payload) {
        Exporter.downloadFile('briefready-client-form.html', Exporter.generateStandaloneClientFormHtml(decoded.payload), 'text/html;charset=utf-8');
        showToast('Downloaded standalone client form (.html)');
      }
    });

    dom.btnExitClientView.addEventListener('click', () => {
      previewingClientView = false;
      window.location.hash = '#/client-sync';
    });

    dom.btnInsertSampleReply.addEventListener('click', () => { dom.clientReplyInput.value = SAMPLE_CLIENT_REPLY; showToast('Inserted sample client reply'); });
    dom.btnSyncReply.addEventListener('click', () => runSyncClientReply(dom.clientReplyInput.value));

    // Settings
    dom.settingsDomainSelect.addEventListener('change', renderAgencyRules);
    dom.btnSaveProfile.addEventListener('click', () => {
      session = Auth.updateProfile({ name: dom.profileNameInput.value, studio: dom.profileStudioInput.value });
      renderHeaderForContext();
      showToast('Outreach signature saved');
    });
    dom.btnResetDomainRules.addEventListener('click', () => {
      const key = dom.settingsDomainSelect.value;
      customDomains[key] = Domains.cloneDefaultDomains()[key];
      persistCustomDomains();
      renderAgencyRules();
      reanalyzeCurrentMode();
      showToast('Reset domain rules');
    });
    dom.btnAddAgencyRule.addEventListener('click', () => {
      const key = dom.settingsDomainSelect.value;
      customDomains[key].rules.push({
        id: `custom-${Date.now()}`, title: 'Custom agency requirement', category: 'Agency Check', risk: 'High',
        detectRe: 'custom_keyword_placeholder', impact: 'Specify impact.', question: 'Please confirm this requirement.',
        acceptanceCriterion: 'Custom acceptance criterion verified.', enabled: true
      });
      persistCustomDomains();
      renderAgencyRules();
      reanalyzeCurrentMode();
    });
    dom.btnExportBackupJson.addEventListener('click', () => {
      const backup = { exportedAt: new Date().toISOString(), state, customDomains, integrations, savedBriefs: Auth.listSavedBriefs(session ? session.userId : 'guest') };
      Exporter.downloadFile('briefready-backup.json', JSON.stringify(backup, null, 2), 'application/json;charset=utf-8');
      showToast('Exported JSON backup');
    });
    dom.inputImportBackupJson.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          if (parsed.state && parsed.state.brief) { state = parsed.state; persistState(); }
          if (parsed.customDomains && parsed.customDomains.general) { customDomains = parsed.customDomains; persistCustomDomains(); renderAgencyRules(); }
          if (Array.isArray(parsed.integrations)) { integrations = parsed.integrations; Auth.saveIntegrations(integrations); }
          showToast('Backup imported successfully');
        } catch (_) {
          showToast('Invalid backup JSON file');
        }
      };
      reader.readAsText(file);
    });
    dom.btnResetAllStorage.addEventListener('click', () => {
      try { localStorage.clear(); } catch (_) {}
      customDomains = Domains.cloneDefaultDomains();
      integrations = Auth.loadIntegrations();
      loadInitialState();
      renderSettingsPage();
      showToast('Local storage reset to clean defaults');
    });
  }

  function switchInputMode(mode) {
    if (mode === state.mode) return;
    if (mode === 'thread') {
      if (!Array.isArray(state.threadMessages) || state.threadMessages.length === 0) {
        state.threadMessages = [{ id: 'msg-1', label: 'Message 1 · Initial Request', timestamp: nowStamp(), text: dom.requestInput.value.trim() }];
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
    if (state.mode === 'thread') runThreadAnalysis();
    else runFreshSingleAnalysis(dom.requestInput.value);
  }

  function runFreshSingleAnalysis(text) {
    state = analyzeRequest(text, { domainId: dom.domainSelect.value || 'general', customDomains });
    activeHighlightId = null;
    dom.dirtyBanner.classList.add('hidden');
    dom.syncBanner.classList.add('hidden');
    updateCharMeta();
    persistState();
    renderBriefWorkspace();
  }

  function runThreadAnalysis() {
    state = analyzeThread(state.threadMessages, { domainId: dom.domainSelect.value || 'general', customDomains });
    activeHighlightId = null;
    dom.dirtyBanner.classList.add('hidden');
    dom.syncBanner.classList.add('hidden');
    persistState();
    renderBriefWorkspace();
  }

  function runSyncClientReply(replyText) {
    const res = parseAndSyncClientReply(replyText, state, { customDomains });
    if (res.error) { showToast(res.error); return; }
    state = res.state;
    persistState();
    renderClientSyncPage();
    renderBriefWorkspace();
    dom.syncBanner.textContent = `${res.summary} (${res.details.join(' · ')})`;
    dom.syncBanner.classList.remove('hidden');
    showToast('Client reply synced into brief');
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
      sec.classList.toggle('hidden', activeFilter !== 'all' && sec.dataset.section !== activeFilter);
    });
  }

  function nowStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  async function copyAndToast(text, message) {
    if (!text) { showToast('Nothing to copy yet'); return; }
    const ok = await Exporter.copyToClipboard(text);
    showToast(ok ? message : 'Copy failed — please copy manually');
  }

  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.remove('show'), 2600);
  }

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
