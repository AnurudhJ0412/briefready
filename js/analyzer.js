/**
 * BriefReady — Grounded Brief Analyzer, Thread Diff Engine,
 * Domain Risk Scorer & Client Reply Auto-Sync Parser
 *
 * Runs 100% client-side with zero external API dependencies.
 */
(function (global) {
  'use strict';

  const TBD = 'To be confirmed';
  const MAX_INPUT_CHARS = 25000;

  const HEDGE_OR_NEGATION_RE =
    /\b(maybe|perhaps|possibly|might|could also|not sure|unsure|uncertain|haven['’]?t finalized|have not finalized|haven['’]?t decided|not decided|no fixed|no specific|no concrete|don['’]?t have|do not have|without|if it['’]?s easy|if it is easy|if possible|or something|something similar|kind of|sort of|tbd|to be decided|not yet)\b/i;

  const EXPLICIT_EXCLUSION_PATTERNS = [
    {
      re: /\b(?:no|without|don['’]?t need|do not need|skip|omit|exclude|not looking for)\s+(?:a\s+|an\s+|any\s+)?(online ordering|blog|e-?commerce|cms|login|authentication|payments?|checkout|animations?|mobile app|backend|dark mode|multilingual|search|admin panel)\b/gi,
      category: 'Exclusion',
      dimension: 'scope',
      format: (m) => `Explicitly out of scope: ${m[0].trim()}`
    }
  ];

  const VAGUE_PATTERNS = [
    {
      re: /\b(modern|sleek|clean|minimal|minimalist|fresh|trendy|stylish|professional|nice|cool|good-looking|attractive|polished|premium|high-end|world[- ]class|best[- ]in[- ]class|cutting[- ]edge|make it pop|look good)\b/gi,
      category: 'Design / Aesthetic',
      reason: 'Subjective visual adjective — does not define layout, typography, colors, or reference examples.',
      questionTemplate: (q) => `You mentioned wanting a "${q}" look — can you share 2–3 reference sites or brand guidelines that show what you mean?`,
      priority: 'P2',
      dimension: 'design'
    },
    {
      re: /\b(quickly|asap|a\.s\.a\.p\.?|as soon as possible|urgent|urgently|right away|soon|rush|tight timeline|fast turnaround|fast|whenever possible)\b/gi,
      category: 'Timeline',
      reason: 'Unbounded urgency — does not state a concrete target launch date or milestone.',
      questionTemplate: (q) => `You noted "${q}" — what specific launch date or target week are you aiming for?`,
      priority: 'P1',
      dimension: 'timeline'
    },
    {
      re: /\b(simple|basic|lightweight|easy|straightforward|standard|typical|usual|normal|nothing too crazy|pretty easy)\b/gi,
      category: 'Scope Complexity',
      reason: 'Relative complexity term — different stakeholders interpret "simple" or "standard" very differently.',
      questionTemplate: (q) => `When you describe this as "${q}", which specific pages or features must be included vs. left out?`,
      priority: 'P1',
      dimension: 'scope'
    },
    {
      re: /\b(user[- ]friendly|intuitive|seamless|smooth|engaging|responsive feel|great UX|seo[- ]friendly)\b/gi,
      category: 'User Experience',
      reason: 'Aspirational quality — lacks measurable flows, accessibility targets, or concrete technical checks.',
      questionTemplate: (q) => `What measurable checks or user actions need to work to satisfy "${q}"?`,
      priority: 'P3',
      dimension: 'features'
    },
    {
      re: /\b(affordable|cheap|budget[- ]friendly|low[- ]cost|reasonable|inexpensive|cost[- ]effective|not too expensive|minimal budget|tight budget)\b/gi,
      category: 'Budget',
      reason: 'Vague pricing expectation — does not specify an actual budget ceiling or range.',
      questionTemplate: (q) => `You mentioned keeping it "${q}" — what budget range have you set aside for this project?`,
      priority: 'P2',
      dimension: 'budget'
    },
    {
      re: /\b(scalable|flexible|future[- ]proof|robust|extensible)\b/gi,
      category: 'Architecture',
      reason: 'Unspecified non-functional requirement — does not define expected traffic, growth, or future integrations.',
      questionTemplate: (q) => `What does "${q}" mean in practice for you (e.g., expected user volume, future features, or CMS self-editing)?`,
      priority: 'P3',
      dimension: 'technical'
    },
    {
      re: /\b(etc\.?|and more|and so on|and stuff|or something similar|something similar|some kind of|like [A-Z][a-z]+|a few|several|some pages|some features|various)\b/gi,
      category: 'Open-Ended Scope',
      reason: 'Open-ended quantifier or comparison — leaves the exact list of deliverables or features undefined.',
      questionTemplate: (q) => `You wrote "${q}" — can you list every concrete item you expect in this first release so nothing is assumed?`,
      priority: 'P1',
      dimension: 'scope'
    }
  ];

  const EXPLICIT_UNCERTAINTY_PATTERNS = [
    {
      re: /\b(?:not sure|unsure|haven['’]?t finalized|have not finalized|don['’]?t have|do not have|no fixed|no)\s+(?:about\s+)?(?:the\s+)?(photos|images|copy|text|content|budget|deadline|timeline|launch date|hosting|domain|design|branding|logo)\b(?:\s+yet)?/gi,
      category: 'Unresolved Input',
      reason: 'Client explicitly indicated this decision or asset is not settled yet.'
    },
    {
      re: /\bmaybe\s+(?:also\s+)?(?:add\s+)?([^.!?\n,;]{3,45})/gi,
      category: 'Tentative Scope',
      reason: 'Tentative/optional phrasing ("maybe") — must be confirmed as in-scope or deferred before quoting.'
    }
  ];

  const ARTIFACT_PATTERNS = [
    {
      re: /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s*[- ]?\s*(pages?|screens?|views?|sections?|landing pages?)\b/gi,
      category: 'Deliverable',
      dimension: 'pages',
      format: (m) => `Page/screen scope: ${m[0].trim()}`
    },
    {
      re: /\b((?:home|about|menu|pricing|contact|services?|portfolio|blog|faq|book a demo|demo|checkout|cart|landing|product|team|careers)\s+(?:page|screen|section|form))\b/gi,
      category: 'Deliverable',
      dimension: 'pages',
      format: (m) => `Named page/section: ${m[0].trim()}`
    },
    {
      re: /\b(marketing site|website redesign|site redesign|website|web app|web application|mobile app|e-?commerce store|online store|landing page|portfolio site|dashboard|MVP|prototype|CMS|admin panel)\b/gi,
      category: 'Deliverable',
      dimension: 'artifact',
      format: (m) => `Primary deliverable: ${m[0].trim()}`
    }
  ];

  const FEATURE_PATTERNS = [
    {
      re: /\b(contact form|catering inquiry form|inquiry form|lead capture|demo form|booking system|session scheduling|appointment scheduling|scheduling|online ordering|checkout|stripe payments?|payments?|user login|customer login|authentication|login|signup|sign up|search|filtering|newsletter|analytics|seo metadata|seo|multilingual|dark mode|hubspot(?: lead capture)?|crm integration|notifications?|push notifications?|chat)\b/gi,
      category: 'Feature',
      dimension: 'features',
      format: (m) => `Feature: ${m[0].trim()}`
    },
    {
      re: /\b(iOS and Android|iOS|Android|mobile viewports?|mobile[- ]friendly|desktop and mobile|cross[- ]platform)\b/gi,
      category: 'Constraint',
      dimension: 'technical',
      format: (m) => `Platform support: ${m[0].trim()}`
    }
  ];

  const TIMELINE_PATTERNS = [
    {
      re: /\b(?:by|before|target launch(?: is)?|launch(?:ing)?(?: on| by)?|live by|deadline(?: is)?|due(?: on| by)?)\s+([A-Z][a-z]+\s+\d{1,2}(?:,\s*\d{4})?|\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?|Q[1-4](?:\s*\d{4})?|end of [a-z]+|next [a-z]+)\b/gi,
      category: 'Timeline',
      dimension: 'timeline',
      format: (m) => `Target date stated: ${m[0].trim()}`
    },
    {
      re: /\b(?:in|within)\s+(\d+|one|two|three|four|six|eight)\s+(days?|weeks?|months?)\b/gi,
      category: 'Timeline',
      dimension: 'timeline',
      format: (m) => `Stated timeframe: ${m[0].trim()}`
    }
  ];

  const BUDGET_PATTERNS = [
    {
      re: /\b(?:fixed budget(?: of)?|max budget(?: is| of)?|budget(?: range)?(?: of| is| around| under| up to)?|cap(?:ped)? at|max(?:imum)?)\s*([\$£€₹]\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kK])?(?:\s*[-–]\s*[\$£€₹]?\s?\d[\d,]*(?:\s?[kK])?)?|\d[\d,]*(?:\s?[kK])?\s?(?:USD|EUR|GBP|INR))\b/gi,
      category: 'Budget',
      dimension: 'budget',
      format: (m) => `Stated budget: ${m[0].trim()}`
    },
    {
      re: /([\$£€₹]\s?\d[\d,]*(?:\s?[kK])?(?:\s*[-–]\s*[\$£€₹]?\s?\d[\d,]*(?:\s?[kK])?)?)/g,
      category: 'Budget',
      dimension: 'budget',
      format: (m) => `Budget figure: ${m[0].trim()}`
    }
  ];

  const RESPONSIBILITY_PATTERNS = [
    {
      re: /\b(?:we|client|our team|our manager)\s+(?:will\s+)?(?:provide|send(?: over)?|supply|handle|already have)\s+([^.!?\n,;]{3,65})/gi,
      category: 'Responsibility',
      dimension: 'content',
      format: (m) => `Client responsibility/asset: ${m[0].trim()}`
    },
    {
      re: /\b(?:you|freelancer|agency|developer|builder)\s+(?:will\s+)?(?:handle|manage|set up|setup|build|deliver)\s+([^.!?\n,;]{3,65})/gi,
      category: 'Responsibility',
      dimension: 'responsibilities',
      format: (m) => `Builder responsibility: ${m[0].trim()}`
    },
    {
      re: /\b(match our existing [a-z0-9 ]+|existing (?:figma(?: file)?|brand guidelines?|logo|brand colors?|domain|hosting))\b/gi,
      category: 'Constraint',
      dimension: 'assets',
      format: (m) => `Existing asset/reference: ${m[0].trim()}`
    },
    {
      re: /\b(Webflow|WordPress|Shopify|WooCommerce|Squarespace|Wix|React Native|Flutter|React|Next\.js|Tailwind(?: CSS)?|Node\.js|Python|PostgreSQL|Firebase|Supabase|Figma|HubSpot|Stripe|PayPal|Razorpay|Calendly|Zapier|Google Analytics|DNS cutover|clean handoff|GDPR|WCAG(?: 2\.\d(?: AA)?)?|SSL)\b/gi,
      category: 'Constraint',
      dimension: 'technical',
      format: (m) => `Tech / tool constraint: ${m[0].trim()}`
    },
    {
      re: /\b(\d+\s+(?:rounds? of )?revisions?)\b/gi,
      category: 'Constraint',
      dimension: 'dod',
      format: (m) => `Revision limit stated: ${m[0].trim()}`
    }
  ];

  const CONTEXT_PATTERNS = [
    {
      re: /\b(for (?:our|my|the|a)\s+(?!launch\b)(?:[a-z0-9'-]+)(?:\s+(?!with\b|by\b|in\b|on\b|to\b|and\b|that\b|which\b|asap\b|quickly\b)[a-z0-9'-]+){0,2}|for\s+(?:personal trainers|small businesses|startups|clinics|restaurants|agencies|students|freelancers))\b/gi,
      category: 'Business Context',
      dimension: 'context',
      format: (m) => `Target business/audience: ${m[0].trim()}`
    }
  ];

  function safeText(raw) {
    const str = String(raw || '').replace(/\r\n/g, '\n');
    return str.length > MAX_INPUT_CHARS ? str.slice(0, MAX_INPUT_CHARS) : str;
  }

  function getClausePrefix(text, index) {
    const windowStart = Math.max(0, index - 65);
    const slice = text.slice(windowStart, index);
    const boundary = Math.max(
      slice.lastIndexOf('.'),
      slice.lastIndexOf('!'),
      slice.lastIndexOf('?'),
      slice.lastIndexOf(';'),
      slice.lastIndexOf('\n')
    );
    return boundary >= 0 ? slice.slice(boundary + 1) : slice;
  }

  function isHedgedOrNegated(text, start, end) {
    const prefix = getClausePrefix(text, start);
    if (HEDGE_OR_NEGATION_RE.test(prefix)) return true;
    const suffix = text.slice(end, Math.min(text.length, end + 30));
    if (/^\s*(?:or something|if (?:it is|it's) easy|maybe|yet\b)/i.test(suffix)) return true;
    return false;
  }

  function overlaps(existingList, start, end) {
    return existingList.some((item) => start < item.end && end > item.start);
  }

  function makeId(prefix, idx) {
    return `${prefix}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
  }

  /**
   * Extract confirmed & unclear items from a single text block with exact character offsets.
   */
  function extractFindingsFromText(rawText, meta) {
    const text = safeText(rawText).trim();
    const confirmed = [];
    const unclear = [];
    const coveredDimensions = new Set();

    if (!text) return { text, confirmed, unclear, coveredDimensions };

    // 0. Capture explicit out-of-scope exclusions first
    EXPLICIT_EXCLUSION_PATTERNS.forEach((pat) => {
      pat.re.lastIndex = 0;
      let match;
      while ((match = pat.re.exec(text)) !== null) {
        const quote = match[0].trim();
        const start = match.index;
        const end = start + match[0].length;
        if (!overlaps(confirmed, start, end)) {
          confirmed.push({
            id: makeId('conf', confirmed.length + 1),
            status: 'Confirmed',
            category: pat.category,
            dimension: pat.dimension,
            summary: pat.format(match),
            quote,
            start,
            end,
            ...(meta || {})
          });
        }
      }
    });

    EXPLICIT_UNCERTAINTY_PATTERNS.forEach((pat) => {
      pat.re.lastIndex = 0;
      let match;
      while ((match = pat.re.exec(text)) !== null) {
        const quote = match[0].trim();
        const start = match.index;
        const end = start + match[0].length;
        if (!overlaps(unclear, start, end)) {
          unclear.push({
            id: makeId('unc', unclear.length + 1),
            status: 'Unclear',
            category: pat.category,
            quote,
            start,
            end,
            reason: pat.reason,
            dimension: inferDimensionFromQuote(quote),
            priority: 'P1',
            question: buildQuestionForUncertainty(quote),
            ...(meta || {})
          });
        }
      }
    });

    VAGUE_PATTERNS.forEach((pat) => {
      pat.re.lastIndex = 0;
      let match;
      while ((match = pat.re.exec(text)) !== null) {
        const quote = match[0].trim();
        const start = match.index;
        const end = start + match[0].length;
        if (!overlaps(unclear, start, end)) {
          unclear.push({
            id: makeId('unc', unclear.length + 1),
            status: 'Unclear',
            category: pat.category,
            quote,
            start,
            end,
            reason: pat.reason,
            dimension: pat.dimension,
            priority: pat.priority,
            question: pat.questionTemplate(quote),
            ...(meta || {})
          });
        }
      }
    });

    const extractionGroups = [
      ...TIMELINE_PATTERNS,
      ...BUDGET_PATTERNS,
      ...RESPONSIBILITY_PATTERNS,
      ...ARTIFACT_PATTERNS,
      ...FEATURE_PATTERNS,
      ...CONTEXT_PATTERNS
    ];

    extractionGroups.forEach((pat) => {
      pat.re.lastIndex = 0;
      let match;
      while ((match = pat.re.exec(text)) !== null) {
        const quote = match[0].trim();
        const start = match.index;
        const end = start + match[0].length;

        if (overlaps(unclear, start, end) || overlaps(confirmed, start, end)) continue;

        if (isHedgedOrNegated(text, start, end)) {
          if (!overlaps(unclear, start, end)) {
            unclear.push({
              id: makeId('unc', unclear.length + 1),
              status: 'Unclear',
              category: pat.category,
              quote,
              start,
              end,
              reason: 'Mentioned with hedging or negation — cannot be treated as a confirmed requirement.',
              dimension: pat.dimension,
              priority: 'P1',
              question: `You mentioned "${quote}" tentatively — should this be included in scope, or deferred?`,
              ...(meta || {})
            });
          }
          continue;
        }

        if (!overlaps(confirmed, start, end)) {
          confirmed.push({
            id: makeId('conf', confirmed.length + 1),
            status: 'Confirmed',
            category: pat.category,
            dimension: pat.dimension,
            summary: pat.format(match),
            quote,
            start,
            end,
            ...(meta || {})
          });
          coveredDimensions.add(pat.dimension);
        }
      }
    });

    confirmed.sort((a, b) => a.start - b.start);
    unclear.sort((a, b) => a.start - b.start);

    return { text, confirmed, unclear, coveredDimensions };
  }

  /**
   * Core single-message entry point (with optional domain & custom rules).
   */
  function analyzeRequest(rawText, options) {
    const opts = options || {};
    const text = safeText(rawText).trim();
    const domainId = opts.domainId || 'general';
    const domainRules = opts.domainRules || getActiveDomainRules(domainId, opts.customDomains);

    if (!text) {
      return emptyAnalysis('', domainId);
    }

    const extracted = extractFindingsFromText(text, {
      messageIndex: 1,
      messageLabel: 'Message 1',
      timestamp: opts.timestamp || ''
    });

    return finalizeAnalysis({
      originalText: text,
      mode: 'single',
      domainId,
      domainRules,
      threadMessages: [
        {
          id: 'msg-1',
          label: 'Message 1 · Client Request',
          timestamp: opts.timestamp || formatNowStamp(),
          text
        }
      ],
      threadDiffs: [],
      confirmed: extracted.confirmed,
      unclear: extracted.unclear
    });
  }

  /**
   * Improvement 1: Multi-Message Thread & Revision Diff Engine
   */
  function analyzeThread(messages, options) {
    const opts = options || {};
    const domainId = opts.domainId || 'general';
    const domainRules = opts.domainRules || getActiveDomainRules(domainId, opts.customDomains);

    const validMessages = (messages || [])
      .map((m, i) => ({
        id: m.id || `msg-${i + 1}`,
        label: m.label || `Message ${i + 1}`,
        timestamp: m.timestamp || formatNowStamp(),
        text: safeText(m.text).trim()
      }))
      .filter((m) => m.text.length > 0);

    if (validMessages.length === 0) {
      return emptyAnalysis('', domainId);
    }

    const allConfirmed = [];
    const allUnclear = [];
    const threadDiffs = [];

    // Track transcript offsets so highlights map onto combined transcript
    let combinedParts = [];
    let runningOffset = 0;

    let priorBudgets = [];
    let priorDeadlines = [];
    let priorPlatforms = [];
    let priorQuotes = new Set();
    let priorMissingKeys = new Set();

    validMessages.forEach((msg, idx) => {
      const msgNum = idx + 1;
      const header = `[${msg.label} · ${msg.timestamp}]\n`;
      const bodyStartInCombined = runningOffset + header.length;

      const res = extractFindingsFromText(msg.text, {
        messageId: msg.id,
        messageIndex: msgNum,
        messageLabel: msg.label,
        timestamp: msg.timestamp
      });

      // Remap start/end to combined transcript offsets for unified highlighting
      res.confirmed.forEach((item) => {
        item.localStart = item.start;
        item.localEnd = item.end;
        item.start = bodyStartInCombined + item.start;
        item.end = bodyStartInCombined + item.end;
        allConfirmed.push(item);
      });

      res.unclear.forEach((item) => {
        item.localStart = item.start;
        item.localEnd = item.end;
        item.start = bodyStartInCombined + item.start;
        item.end = bodyStartInCombined + item.end;
        allUnclear.push(item);
      });

      // Build combined text slice
      const block = header + msg.text;
      combinedParts.push(block);
      runningOffset += block.length + 2; // "\n\n" separator

      // Compare Message k >= 2 against cumulative prior messages
      const currentMissing = detectMissingDecisions(
        combinedParts.join('\n\n'),
        allConfirmed,
        allUnclear,
        domainId,
        domainRules
      );
      const currentMissingKeys = new Set(currentMissing.map((m) => m.ruleId || m.category));

      if (idx > 0) {
        // 1) Resolved gaps
        priorMissingKeys.forEach((key) => {
          if (!currentMissingKeys.has(key)) {
            threadDiffs.push({
              id: makeId('diff', threadDiffs.length + 1),
              type: 'resolved',
              messageIndex: msgNum,
              timestamp: msg.timestamp,
              title: `Resolved earlier gap: ${key}`,
              detail: `${msg.label} supplied information that was previously missing.`
            });
          }
        });

        // 2) New scope additions
        const addedItems = res.confirmed.filter(
          (c) => (c.category === 'Deliverable' || c.category === 'Feature') && !priorQuotes.has(c.quote.toLowerCase())
        );
        if (addedItems.length > 0) {
          threadDiffs.push({
            id: makeId('diff', threadDiffs.length + 1),
            type: 'addition',
            messageIndex: msgNum,
            timestamp: msg.timestamp,
            title: `Scope addition (+${addedItems.length} item${addedItems.length === 1 ? '' : 's'})`,
            detail: `Added in ${msg.label}: ${addedItems.map((i) => `"${i.quote}"`).join(', ')}.`
          });
        }

        // 3) Deadline contradiction check (earlier date or shorter duration)
        const newDeadlines = res.confirmed.filter((c) => c.category === 'Timeline');
        newDeadlines.forEach((dl) => {
          const parsedNew = parseDeadlineSignal(dl.quote);
          if (parsedNew !== null && priorDeadlines.length > 0) {
            const prev = priorDeadlines[priorDeadlines.length - 1];
            if (prev.value !== null && parsedNew < prev.value) {
              threadDiffs.push({
                id: makeId('diff', threadDiffs.length + 1),
                type: 'contradiction',
                messageIndex: msgNum,
                timestamp: msg.timestamp,
                title: 'Contradiction: Deadline moved earlier without scope reduction',
                detail: `Prior timeline "${prev.quote}" shifted earlier to "${dl.quote}" in ${msg.label}. Confirm scope trim or rush fee.`
              });
            }
          }
        });

        // 4) Budget contradiction check (lowered budget)
        const newBudgets = res.confirmed.filter((c) => c.category === 'Budget');
        newBudgets.forEach((bg) => {
          const valNew = parseBudgetAmount(bg.quote);
          if (valNew !== null && priorBudgets.length > 0) {
            const prev = priorBudgets[priorBudgets.length - 1];
            if (prev.value !== null && valNew < prev.value) {
              threadDiffs.push({
                id: makeId('diff', threadDiffs.length + 1),
                type: 'contradiction',
                messageIndex: msgNum,
                timestamp: msg.timestamp,
                title: 'Contradiction: Budget reduced while scope remains/grows',
                detail: `Budget dropped from "${prev.quote}" to "${bg.quote}" in ${msg.label}. Confirm which features to cut.`
              });
            }
          }
        });

        // 5) Tech/platform conflict check
        const newPlatforms = extractPlatforms(msg.text);
        newPlatforms.forEach((plat) => {
          if (priorPlatforms.length > 0 && !priorPlatforms.includes(plat)) {
            const conflicts = arePlatformsConflicting(priorPlatforms, plat);
            if (conflicts) {
              threadDiffs.push({
                id: makeId('diff', threadDiffs.length + 1),
                type: 'contradiction',
                messageIndex: msgNum,
                timestamp: msg.timestamp,
                title: 'Contradiction: Platform / tech stack changed',
                detail: `${msg.label} specifies "${plat}" which conflicts with prior "${priorPlatforms.join(', ')}".`
              });
            }
          }
        });

        // 6) Scope expansion under previously fixed budget or deadline
        if (addedItems.length > 0 && (priorBudgets.length > 0 || priorDeadlines.length > 0) &&
            !threadDiffs.some((d) => d.messageIndex === msgNum && d.type === 'contradiction')) {
          threadDiffs.push({
            id: makeId('diff', threadDiffs.length + 1),
            type: 'contradiction',
            messageIndex: msgNum,
            timestamp: msg.timestamp,
            title: 'Scope Creep Risk: New features added against fixed timeline/budget',
            detail: `${addedItems.map((i) => `"${i.quote}"`).join(', ')} added after constraints were set in earlier messages.`
          });
        }
      }

      // Update cumulative trackers
      res.confirmed.forEach((c) => {
        priorQuotes.add(c.quote.toLowerCase());
        if (c.category === 'Budget') priorBudgets.push({ quote: c.quote, value: parseBudgetAmount(c.quote) });
        if (c.category === 'Timeline') priorDeadlines.push({ quote: c.quote, value: parseDeadlineSignal(c.quote) });
      });
      extractPlatforms(msg.text).forEach((p) => {
        if (!priorPlatforms.includes(p)) priorPlatforms.push(p);
      });
      priorMissingKeys = currentMissingKeys;
    });

    const combinedText = combinedParts.join('\n\n');
    return finalizeAnalysis({
      originalText: combinedText,
      mode: 'thread',
      domainId,
      domainRules,
      threadMessages: validMessages,
      threadDiffs,
      confirmed: allConfirmed,
      unclear: allUnclear
    });
  }

  function finalizeAnalysis(ctx) {
    const missing = detectMissingDecisions(
      ctx.originalText,
      ctx.confirmed,
      ctx.unclear,
      ctx.domainId,
      ctx.domainRules
    );
    const brief = buildDraftBrief(ctx.originalText, ctx.confirmed, ctx.unclear, missing, ctx.domainRules);
    const checklist = buildChecklist(ctx.confirmed, missing, ctx.domainRules);
    const questions = buildQuestions(ctx.unclear, missing);
    const readiness = computeCompletenessAndRisk(ctx.confirmed, ctx.unclear, missing, ctx.domainRules, ctx.threadDiffs);

    return {
      originalText: ctx.originalText,
      mode: ctx.mode,
      domainId: ctx.domainId,
      threadMessages: ctx.threadMessages,
      threadDiffs: ctx.threadDiffs || [],
      confirmed: ctx.confirmed,
      unclear: ctx.unclear,
      missing,
      brief,
      checklist,
      questions,
      readiness,
      syncLog: []
    };
  }

  /**
   * Improvement 3: Domain-aware Missing Decisions & High-Risk Dependency Detector
   */
  function getActiveDomainRules(domainId, customDomains) {
    const Domains = global.BriefReady && global.BriefReady.Domains;
    if (!Domains) return [];
    const store = customDomains || Domains.cloneDefaultDomains();
    const generalRules = (store.general && store.general.rules) ? store.general.rules : [];
    if (!domainId || domainId === 'general' || !store[domainId]) {
      return generalRules.filter((r) => r.enabled !== false);
    }
    const domainSpecific = (store[domainId].rules || []).filter((r) => r.enabled !== false);
    // Combine general core rules (excluding scope duplicate if domain has pages/screens) with domain-specific rules
    const hasScopeInDomain = domainSpecific.some((r) => /page|screen|fidelity|role/i.test(r.title));
    const filteredGeneral = generalRules.filter((r) => {
      if (r.enabled === false) return false;
      if (hasScopeInDomain && r.id === 'gen-scope') return false;
      return true;
    });
    return [...domainSpecific, ...filteredGeneral];
  }

  function detectMissingDecisions(text, confirmed, unclear, domainId, domainRules) {
    const missing = [];
    const rules = Array.isArray(domainRules) ? domainRules : getActiveDomainRules(domainId);

    rules.forEach((rule) => {
      if (rule.enabled === false) return;
      let satisfied = false;
      if (rule.detectRe) {
        try {
          const re = new RegExp(rule.detectRe, 'i');
          const match = re.exec(text);
          if (match) {
            // Check it isn't negated/hedged
            if (!isHedgedOrNegated(text, match.index, match.index + match[0].length)) {
              satisfied = true;
            }
          }
        } catch (_) {
          // Ignore invalid user regex safely
        }
      }
      // Also check manually added/synced confirmed items matching category
      if (!satisfied && confirmed.some((c) => c.resolvedRuleId === rule.id || (c.dimension && inferDimensionFromMissing(rule.category) === c.dimension && c.dimension !== 'scope'))) {
        satisfied = true;
      }

      if (!satisfied) {
        missing.push({
          id: makeId('miss', missing.length + 1),
          ruleId: rule.id,
          status: 'Missing',
          category: rule.category || 'Scope',
          risk: rule.risk || 'Medium',
          title: rule.title,
          impact: rule.impact,
          priority: rule.risk === 'High' ? 'P1' : rule.risk === 'Low' ? 'P3' : 'P2',
          question: rule.question,
          acceptanceCriterion: rule.acceptanceCriterion || ''
        });
      }
    });

    // Sort High risk first
    missing.sort((a, b) => riskWeight(b.risk) - riskWeight(a.risk));
    return missing;
  }

  function riskWeight(risk) {
    if (risk === 'High') return 3;
    if (risk === 'Medium') return 2;
    return 1;
  }

  function computeCompletenessAndRisk(confirmed, unclear, missing, domainRules, threadDiffs) {
    const enabledRules = (domainRules || []).filter((r) => r.enabled !== false);
    const totalWeight = enabledRules.reduce((acc, r) => acc + riskWeight(r.risk), 0) || 1;
    const missingWeight = missing.reduce((acc, m) => acc + riskWeight(m.risk), 0);
    const satisfiedWeight = Math.max(0, totalWeight - missingWeight);

    const basePct = Math.round((satisfiedWeight / totalWeight) * 100);
    const penalty = Math.min(25, unclear.length * 4);
    const completeness = confirmed.length === 0 && missing.length === 0
      ? 0
      : Math.max(5, Math.min(100, basePct - Math.floor(penalty / 2)));

    const highMissing = missing.filter((m) => m.risk === 'High').length;
    const contradictions = (threadDiffs || []).filter((d) => d.type === 'contradiction').length;

    let riskLevel = 'Low Risk';
    let tone = 'success';
    if (contradictions > 0 || highMissing >= 2 || completeness < 45) {
      riskLevel = 'High Risk';
      tone = 'danger';
    } else if (highMissing === 1 || unclear.length >= 2 || completeness < 75) {
      riskLevel = 'Moderate Risk';
      tone = 'warning';
    }

    const drivers = [];
    if (contradictions > 0) drivers.push(`${contradictions} thread contradiction${contradictions === 1 ? '' : 's'}`);
    if (highMissing > 0) drivers.push(`${highMissing} high-risk gap${highMissing === 1 ? '' : 's'}`);
    if (unclear.length > 0) drivers.push(`${unclear.length} unclear phrase${unclear.length === 1 ? '' : 's'}`);
    if (drivers.length === 0 && confirmed.length > 0) drivers.push('Core dependencies grounded');

    return {
      score: completeness,
      completeness,
      riskLevel,
      label: `${completeness}% Complete · ${riskLevel}`,
      tone,
      drivers
    };
  }

  function joinConfirmed(items, predicate, emptyFallback) {
    const matches = items.filter(predicate).map((item) => `${item.summary} ("${item.quote}")`);
    return matches.length > 0 ? matches.join('\n') : emptyFallback;
  }

  function buildDraftBrief(originalText, confirmed, unclear, missing, domainRules) {
    const deliverables = confirmed.filter((c) => c.category === 'Deliverable');
    const titleDeliverable = deliverables.length > 0 ? deliverables[0].quote : 'Project Brief';
    const projectTitle = `${capitalize(titleDeliverable)} — Draft Scope Brief`;

    const summaryParts = [];
    if (deliverables.length > 0) {
      summaryParts.push(`Confirmed deliverable(s): ${deliverables.map((d) => `"${d.quote}"`).join(', ')}.`);
    } else {
      summaryParts.push(`Deliverable type: ${TBD}.`);
    }
    if (unclear.length > 0 || missing.length > 0) {
      summaryParts.push(
        `${unclear.length} unclear phrase(s) and ${missing.length} missing decision(s) must be confirmed before committing to scope or pricing.`
      );
    }

    // Tailored acceptance criteria from satisfied or active domain rules
    const missingRuleIds = new Set(missing.map((m) => m.ruleId));
    const tailoredCriteria = (domainRules || [])
      .filter((r) => r.enabled !== false && r.acceptanceCriterion)
      .map((r) => {
        const pending = missingRuleIds.has(r.id);
        return `• ${r.acceptanceCriterion}${pending ? ` [${TBD}]` : ''}`;
      });

    let dodValue;
    if (/\b(definition of done|acceptance criteria|sign[- ]?off|clean handoff)\b/i.test(originalText)) {
      dodValue = `Mentioned in request — confirm final sign-off owner.\n${tailoredCriteria.join('\n')}`;
    } else if (tailoredCriteria.length > 0) {
      dodValue = `${TBD} — baseline acceptance criteria pending confirmation:\n${tailoredCriteria.join('\n')}`;
    } else {
      dodValue = `${TBD} — acceptance criteria, revision count, and sign-off owner not stated.`;
    }

    return {
      projectTitle,
      overview: summaryParts.join(' '),
      deliverablesAndPages: joinConfirmed(
        confirmed,
        (c) => c.category === 'Deliverable',
        `${TBD} — no confirmed deliverables or page list stated.`
      ),
      confirmedFeatures: joinConfirmed(
        confirmed,
        (c) => c.category === 'Feature',
        `${TBD} — no confirmed features stated in request.`
      ),
      timelineAndMilestones: joinConfirmed(
        confirmed,
        (c) => c.category === 'Timeline',
        `${TBD} — no concrete launch date or timeline stated.`
      ),
      budgetAndCommercials: joinConfirmed(
        confirmed,
        (c) => c.category === 'Budget',
        `${TBD} — no budget figure or range stated.`
      ),
      responsibilitiesAndAssets: joinConfirmed(
        confirmed,
        (c) => c.category === 'Responsibility',
        `${TBD} — content, asset, and delivery ownership not stated.`
      ),
      technicalConstraints: joinConfirmed(
        confirmed,
        (c) => c.category === 'Constraint',
        `${TBD} — platform, hosting, and design constraints not stated.`
      ),
      definitionOfDone: dodValue
    };
  }

  function buildChecklist(confirmed, missing) {
    const items = [];

    confirmed
      .filter((c) => c.category === 'Deliverable' || c.category === 'Feature' || c.category === 'Constraint')
      .forEach((c) => {
        items.push({
          id: makeId('chk', items.length + 1),
          text: `${c.summary} (quoted: "${c.quote}")`,
          status: 'Confirmed',
          checked: false
        });
      });

    if (items.length === 0) {
      items.push({
        id: makeId('chk', items.length + 1),
        text: `Define core deliverable and page/screen list — ${TBD}`,
        status: TBD,
        checked: false
      });
    }

    missing.forEach((m) => {
      const riskPrefix = m.risk === 'High' ? '[High Risk] ' : '';
      items.push({
        id: makeId('chk', items.length + 1),
        ruleId: m.ruleId,
        text: `${riskPrefix}Confirm ${m.title.toLowerCase()} — ${TBD}`,
        status: TBD,
        checked: false
      });
    });

    return items;
  }

  function buildQuestions(unclear, missing) {
    const candidates = [];
    const seenDimensions = new Set();
    const seenPrompts = new Set();

    const sortedUnclear = [...unclear].sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));
    sortedUnclear.forEach((u) => {
      const normalized = (u.question || '').toLowerCase();
      if (normalized && !seenPrompts.has(normalized)) {
        seenPrompts.add(normalized);
        if (u.dimension) seenDimensions.add(u.dimension);
        candidates.push({
          id: makeId('q', candidates.length + 1),
          priority: u.priority || 'P2',
          dimension: u.dimension || 'scope',
          text: u.question,
          sourceTag: `Unclear phrase: "${u.quote}"`,
          included: true,
          resolved: false
        });
      }
    });

    const sortedMissing = [...missing].sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));
    sortedMissing.forEach((m) => {
      const dim = inferDimensionFromMissing(m.category);
      const alreadyAskedForDim = dim && seenDimensions.has(dim) && (dim === 'timeline' || dim === 'budget');
      if (!alreadyAskedForDim && m.question && !seenPrompts.has(m.question.toLowerCase())) {
        seenPrompts.add(m.question.toLowerCase());
        candidates.push({
          id: makeId('q', candidates.length + 1),
          priority: m.priority || 'P2',
          dimension: dim,
          ruleId: m.ruleId,
          text: m.question,
          sourceTag: `Missing (${m.risk || 'Medium'} Risk): ${m.category}`,
          included: true,
          resolved: false
        });
      }
    });

    candidates.sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));
    return candidates.slice(0, 8);
  }

  /**
   * Improvement 2A: Shareable Client Clarification URL Payload Encoder/Decoder
   */
  function encodeClarificationPayload(state) {
    const activeQuestions = (state.questions || [])
      .filter((q) => q.included !== false && !q.resolved && (q.text || '').trim())
      .map((q, idx) => ({
        i: idx + 1,
        id: q.id,
        p: q.priority || 'P2',
        d: q.dimension || 'scope',
        r: q.ruleId || '',
        t: q.text.trim(),
        s: q.sourceTag || ''
      }));

    const payload = {
      v: 1,
      title: (state.brief && state.brief.projectTitle) || 'Project Brief Clarification',
      quote: (state.originalText || '').slice(0, 1200),
      q: activeQuestions
    };

    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => {
      bin += String.fromCharCode(b);
    });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeClarificationPayload(hashOrToken) {
    try {
      let token = String(hashOrToken || '').trim();
      if (token.startsWith('#respond=')) token = token.slice('#respond='.length);
      if (token.startsWith('respond=')) token = token.slice('respond='.length);
      if (!token) return { error: 'Empty clarification link token.' };

      const b64 = token.replace(/-/g, '+').replace(/_/g, '/');
      const pad = b64.length % 4 === 0 ? '' : '='.repeat(4 - (b64.length % 4));
      const bin = atob(b64 + pad);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) {
        bytes[i] = bin.charCodeAt(i);
      }
      const json = new TextDecoder().decode(bytes);
      const parsed = JSON.parse(json);
      if (!parsed || !Array.isArray(parsed.q)) {
        return { error: 'Clarification link data is incomplete or invalid.' };
      }
      return { payload: parsed };
    } catch (_) {
      return { error: 'Could not read clarification link — the URL may have been truncated.' };
    }
  }

  /**
   * Improvement 2B: Auto-Sync Client Reply Parser
   * Parses structured or natural client replies and automatically promotes
   * matching Missing/Unclear items into Confirmed requirements + updates Draft Brief & Checklist.
   */
  function parseAndSyncClientReply(replyText, currentState, options) {
    const opts = options || {};
    const text = safeText(replyText).trim();
    if (!text) {
      return { error: 'Please paste a client reply before syncing.' };
    }

    const next = JSON.parse(JSON.stringify(currentState));
    const lines = splitReplyEntries(text);
    if (lines.length === 0) {
      return { error: 'No usable answer lines found in the client reply.' };
    }

    const activeQuestions = (next.questions || []).filter((q) => q.included !== false);
    let addedConfirmed = 0;
    let resolvedMissing = 0;
    let resolvedUnclear = 0;
    const syncDetails = [];

    lines.forEach((entry) => {
      const answerBody = entry.body.trim();
      if (!answerBody) return;

      // Match to numbered question if provided (1-based)
      let matchedQuestion = null;
      if (entry.num !== null && entry.num >= 1 && entry.num <= activeQuestions.length) {
        matchedQuestion = activeQuestions[entry.num - 1];
      }

      // Also run extraction on the answer itself
      const answerExtraction = extractFindingsFromText(answerBody, {
        messageLabel: 'Client Reply',
        timestamp: formatNowStamp()
      });

      const isExplicitExclusion = /\b(no |none|not needed|out of scope|skip|omit|defer|don['’]?t need|without)\b/i.test(answerBody);
      const detectedAnswerDim = inferAnswerDimension(answerBody, answerExtraction, true);
      const inferredDim = detectedAnswerDim || (matchedQuestion ? matchedQuestion.dimension : 'features');
      if (matchedQuestion && detectedAnswerDim && matchedQuestion.dimension !== detectedAnswerDim) {
        const betterQ = activeQuestions.find((q) => !q.resolved && q.dimension === detectedAnswerDim);
        if (betterQ) matchedQuestion = betterQ;
      }
      const category = mapDimensionToCategory(inferredDim);

      const confId = makeId('conf-sync', next.confirmed.length + 1);
      const summaryLabel = isExplicitExclusion
        ? `Confirmed exclusion: ${answerBody}`
        : `Confirmed via client reply (${category}): ${answerBody}`;

      // Avoid duplicate confirmed entries if user clicks Sync twice with same reply
      const alreadySynced = next.confirmed.some((c) => c.quote.toLowerCase() === answerBody.toLowerCase());
      if (!alreadySynced) {
        next.confirmed.push({
          id: confId,
          status: 'Confirmed',
          category,
          dimension: inferredDim,
          resolvedRuleId: matchedQuestion && matchedQuestion.ruleId ? matchedQuestion.ruleId : '',
          summary: summaryLabel,
          quote: answerBody,
          start: -1,
          end: -1,
          messageLabel: 'Client Reply',
          timestamp: formatNowStamp()
        });
        addedConfirmed += 1;
      }

      // Resolve matching Unclear items
      for (let i = next.unclear.length - 1; i >= 0; i -= 1) {
        const u = next.unclear[i];
        const quoteMatch = matchedQuestion && matchedQuestion.sourceTag && matchedQuestion.sourceTag.includes(`"${u.quote}"`);
        const dimMatch = u.dimension && u.dimension === inferredDim;
        if (quoteMatch || dimMatch) {
          next.unclear.splice(i, 1);
          resolvedUnclear += 1;
        }
      }

      // Resolve matching Missing items
      for (let i = next.missing.length - 1; i >= 0; i -= 1) {
        const m = next.missing[i];
        const ruleMatch = matchedQuestion && matchedQuestion.ruleId && m.ruleId === matchedQuestion.ruleId;
        const dimMatch = inferDimensionFromMissing(m.category) === inferredDim;
        if (ruleMatch || dimMatch) {
          next.missing.splice(i, 1);
          resolvedMissing += 1;
        }
      }

      // Mark question resolved
      if (matchedQuestion) {
        matchedQuestion.resolved = true;
        matchedQuestion.included = false;
        matchedQuestion.answerPreview = answerBody;
      } else {
        (next.questions || []).forEach((q) => {
          if (!q.resolved && q.dimension === inferredDim) {
            q.resolved = true;
            q.included = false;
            q.answerPreview = answerBody;
          }
        });
      }

      // Update Draft Brief fields directly (replace "To be confirmed")
      applyAnswerToBrief(next.brief, inferredDim, answerBody, isExplicitExclusion);

      // Update Checklist items
      updateChecklistFromAnswer(next.checklist, inferredDim, matchedQuestion && matchedQuestion.ruleId, answerBody, category);

      syncDetails.push(`${category}: "${answerBody.slice(0, 72)}${answerBody.length > 72 ? '…' : ''}"`);
    });

    // Recompute readiness score
    const domainRules = opts.domainRules || getActiveDomainRules(next.domainId || 'general', opts.customDomains);
    next.readiness = computeCompletenessAndRisk(next.confirmed, next.unclear, next.missing, domainRules, next.threadDiffs);
    next.syncLog = next.syncLog || [];
    next.syncLog.unshift({
      timestamp: formatNowStamp(),
      addedConfirmed,
      resolvedMissing,
      resolvedUnclear,
      summary: `Synced ${lines.length} answer(s): +${addedConfirmed} Confirmed, ${resolvedMissing} Missing resolved, ${resolvedUnclear} Unclear resolved.`
    });

    return {
      state: next,
      summary: next.syncLog[0].summary,
      details: syncDetails
    };
  }

  function splitReplyEntries(text) {
    const rawLines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const entries = [];
    rawLines.forEach((line) => {
      // Skip common greeting/intro lines
      if (/^(hi|hello|hey|thanks|thank you|here are)/i.test(line) && line.length < 70 && !/^\d+[\.\):]/.test(line)) {
        return;
      }
      const numMatch = line.match(/^(?:\[?Q?(\d+)\]?[\.\):\-]\s*)(.+)$/i);
      if (numMatch) {
        entries.push({ num: parseInt(numMatch[1], 10), body: numMatch[2].trim() });
      } else if (/^[-*•]\s+/.test(line)) {
        entries.push({ num: null, body: line.replace(/^[-*•]\s+/, '').trim() });
      } else {
        entries.push({ num: null, body: line });
      }
    });
    return entries;
  }

  function inferAnswerDimension(answerText, extraction, strictOnly) {
    if (extraction && extraction.confirmed && extraction.confirmed.length > 0) {
      return extraction.confirmed[0].dimension || 'scope';
    }
    const lower = answerText.toLowerCase();
    if (/\$|£|€|₹|budget|usd|eur|gbp|inr|\bfixed\b|\bhourly\b/.test(lower)) return 'budget';
    if (/launch|deadline|week|month|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}\/\d{1,2}/.test(lower)) return 'timeline';
    if (/copy|photo|image|logo|brand|content|manager will|we will provide/.test(lower)) return 'content';
    if (/page|screen|home|about|menu|contact|wireframe|figma/.test(lower)) return 'pages';
    if (/webflow|wordpress|shopify|stripe|hosting|domain|ios|android|api|cms/.test(lower)) return 'technical';
    if (/sign-?off|revision|approval|testing|qa/.test(lower)) return 'dod';
    return strictOnly ? null : 'features';
  }

  function mapDimensionToCategory(dim) {
    switch (dim) {
      case 'pages':
      case 'artifact':
      case 'scope':
        return 'Deliverable';
      case 'timeline':
        return 'Timeline';
      case 'budget':
        return 'Budget';
      case 'content':
      case 'assets':
      case 'responsibilities':
        return 'Responsibility';
      case 'technical':
        return 'Constraint';
      default:
        return 'Feature';
    }
  }

  function applyAnswerToBrief(brief, dim, answerBody) {
    if (!brief) return;
    const fieldMap = {
      pages: 'deliverablesAndPages',
      artifact: 'deliverablesAndPages',
      scope: 'deliverablesAndPages',
      features: 'confirmedFeatures',
      timeline: 'timelineAndMilestones',
      budget: 'budgetAndCommercials',
      content: 'responsibilitiesAndAssets',
      assets: 'responsibilitiesAndAssets',
      responsibilities: 'responsibilitiesAndAssets',
      technical: 'technicalConstraints',
      design: 'technicalConstraints',
      dod: 'definitionOfDone'
    };
    const key = fieldMap[dim] || 'confirmedFeatures';
    const current = (brief[key] || '').trim();
    const line = `Confirmed (client reply): ${answerBody}`;
    if (!current || current.startsWith(TBD)) {
      brief[key] = line;
    } else if (!current.includes(answerBody)) {
      brief[key] = `${current}\n${line}`;
    }
  }

  function updateChecklistFromAnswer(checklist, dim, ruleId, answerBody, category) {
    if (!Array.isArray(checklist)) return;
    let updatedExisting = false;
    checklist.forEach((item) => {
      if (item.status !== 'Confirmed' && ((ruleId && item.ruleId === ruleId) || matchesChecklistDim(item.text, dim))) {
        item.status = 'Confirmed';
        item.text = `${answerBody} (confirmed via client reply)`;
        updatedExisting = true;
      }
    });
    if (!updatedExisting && !checklist.some((c) => c.text.includes(answerBody))) {
      checklist.unshift({
        id: makeId('chk-sync', checklist.length + 1),
        text: `${category}: ${answerBody}`,
        status: 'Confirmed',
        checked: false
      });
    }
  }

  function matchesChecklistDim(text, dim) {
    const t = (text || '').toLowerCase();
    if (dim === 'pages' || dim === 'scope') return /page|screen|scope/.test(t);
    if (dim === 'timeline') return /launch date|timeline|deadline/.test(t);
    if (dim === 'budget') return /budget|commercial/.test(t);
    if (dim === 'content') return /content|copy|media|photo/.test(t);
    if (dim === 'technical') return /platform|hosting|domain|cms|tech|payment/.test(t);
    if (dim === 'features') return /feature|user action|form|ordering/.test(t);
    return false;
  }

  // --- Diff helper parsers ---
  function parseDeadlineSignal(quote) {
    const q = (quote || '').toLowerCase();
    const months = { jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4, may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8, sep: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12 };
    const mMatch = q.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})\b/);
    if (mMatch) {
      const m = months[mMatch[1]];
      const d = parseInt(mMatch[2], 10);
      return m * 31 + d;
    }
    const durMatch = q.match(/\b(\d+|one|two|three|four|six|eight)\s+(days?|weeks?|months?)\b/);
    if (durMatch) {
      const words = { one: 1, two: 2, three: 3, four: 4, six: 6, eight: 8 };
      const n = words[durMatch[1]] || parseInt(durMatch[1], 10);
      const mult = durMatch[2].startsWith('month') ? 30 : durMatch[2].startsWith('week') ? 7 : 1;
      return n * mult;
    }
    return null;
  }

  function parseBudgetAmount(quote) {
    const m = (quote || '').match(/(\d[\d,]*(?:\.\d+)?)\s*([kK])?/);
    if (!m) return null;
    let val = parseFloat(m[1].replace(/,/g, ''));
    if (m[2]) val *= 1000;
    return Number.isFinite(val) ? val : null;
  }

  function extractPlatforms(text) {
    const matches = (text || '').match(/\b(Webflow|WordPress|Shopify|WooCommerce|Squarespace|Wix|React Native|Flutter|iOS and Android|iOS only|Android only)\b/gi);
    return matches ? Array.from(new Set(matches.map((m) => m.toLowerCase()))) : [];
  }

  function arePlatformsConflicting(priorList, nextPlat) {
    const cmsGroup = ['webflow', 'wordpress', 'shopify', 'woocommerce', 'squarespace', 'wix'];
    if (cmsGroup.includes(nextPlat) && priorList.some((p) => cmsGroup.includes(p) && p !== nextPlat)) {
      return true;
    }
    const mobGroup = ['react native', 'flutter', 'ios only', 'android only', 'ios and android'];
    if (mobGroup.includes(nextPlat) && priorList.some((p) => mobGroup.includes(p) && p !== nextPlat)) {
      return true;
    }
    return false;
  }

  function inferDimensionFromQuote(quote) {
    const q = quote.toLowerCase();
    if (/photo|image|copy|text|content|logo|brand/.test(q)) return 'content';
    if (/budget/.test(q)) return 'budget';
    if (/deadline|timeline|launch/.test(q)) return 'timeline';
    if (/hosting|domain/.test(q)) return 'technical';
    return 'scope';
  }

  function buildQuestionForUncertainty(quote) {
    const q = quote.toLowerCase();
    if (/photo|image|copy|text|content/.test(q)) {
      return `You noted "${quote}" — will you supply these assets before build starts, or should we include content/photography in scope?`;
    }
    if (/budget/.test(q)) {
      return `You mentioned "${quote}" — do you have an approximate budget range so we can propose the right scope?`;
    }
    if (/deadline|timeline|launch/.test(q)) {
      return `You noted "${quote}" — what target launch window or key milestone date would you like us to plan around?`;
    }
    return `You mentioned "${quote}" — should we treat this as a required deliverable for launch or keep it out of Phase 1?`;
  }

  function inferDimensionFromMissing(category) {
    const c = (category || '').toLowerCase();
    if (c.includes('timeline')) return 'timeline';
    if (c.includes('budget')) return 'budget';
    if (c.includes('page') || c.includes('screen') || c.includes('scope')) return 'pages';
    if (c.includes('func') || c.includes('payment') || c.includes('catalog') || c.includes('billing') || c.includes('auth')) return 'features';
    if (c.includes('resp') || c.includes('content') || c.includes('handoff')) return 'content';
    if (c.includes('tech') || c.includes('platform') || c.includes('store') || c.includes('backend') || c.includes('infra')) return 'technical';
    return 'dod';
  }

  function priorityRank(p) {
    if (p === 'P1') return 1;
    if (p === 'P2') return 2;
    return 3;
  }

  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function formatNowStamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function emptyAnalysis(text, domainId) {
    return {
      originalText: text,
      mode: 'single',
      domainId: domainId || 'general',
      threadMessages: [],
      threadDiffs: [],
      confirmed: [],
      unclear: [],
      missing: [],
      brief: {
        projectTitle: 'Draft Scope Brief',
        overview: 'Paste a project request to generate an assumption-free draft brief.',
        deliverablesAndPages: TBD,
        confirmedFeatures: TBD,
        timelineAndMilestones: TBD,
        budgetAndCommercials: TBD,
        responsibilitiesAndAssets: TBD,
        technicalConstraints: TBD,
        definitionOfDone: TBD
      },
      checklist: [],
      questions: [],
      readiness: {
        score: 0,
        completeness: 0,
        riskLevel: 'Awaiting Request',
        label: 'Awaiting Request',
        tone: 'neutral',
        drivers: []
      },
      syncLog: []
    };
  }

  global.BriefReady = global.BriefReady || {};
  global.BriefReady.analyzeRequest = analyzeRequest;
  global.BriefReady.analyzeThread = analyzeThread;
  global.BriefReady.getActiveDomainRules = getActiveDomainRules;
  global.BriefReady.computeCompletenessAndRisk = computeCompletenessAndRisk;
  global.BriefReady.encodeClarificationPayload = encodeClarificationPayload;
  global.BriefReady.decodeClarificationPayload = decodeClarificationPayload;
  global.BriefReady.parseAndSyncClientReply = parseAndSyncClientReply;
  global.BriefReady.TBD = TBD;
})(window);
