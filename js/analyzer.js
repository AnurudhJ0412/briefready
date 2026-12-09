/**
 * BriefReady — Deterministic Brief Analysis Engine
 *
 * Separates a pasted project request into:
 *   1. Confirmed requirements (explicitly stated, with verbatim quote + offsets)
 *   2. Unclear wording (vague, subjective, or hedged phrases, with verbatim quote + offsets)
 *   3. Missing decisions (critical scoping dimensions absent or unresolved)
 *   4. Draft brief (built strictly from confirmed details; unresolved fields = "To be confirmed")
 *   5. Deliverables checklist (confirmed items + explicitly tagged pending confirmations)
 *   6. Prioritised client questions (P1 / P2 / P3)
 *
 * Runs 100% client-side with zero external API calls.
 */
(function (global) {
  'use strict';

  const TBD = 'To be confirmed';

  const HEDGE_OR_NEGATION_RE =
    /\b(maybe|perhaps|possibly|might|could also|not sure|unsure|uncertain|haven['’]?t finalized|have not finalized|haven['’]?t decided|not decided|no fixed|no specific|no concrete|don['’]?t have|do not have|without|if it['’]?s easy|if it is easy|if possible|or something|something similar|kind of|sort of|tbd|to be decided|not yet)\b/i;

  const VAGUE_PATTERNS = [
    {
      re: /\b(modern|sleek|clean|minimal|minimalist|fresh|trendy|stylish|professional|nice|cool|good-looking|attractive|polished|premium|high-end)\b/gi,
      category: 'Design / Aesthetic',
      reason: 'Subjective visual adjective — does not define layout, typography, colors, or reference examples.',
      questionTemplate: (q) => `You mentioned wanting a "${q}" look — can you share 2–3 reference sites or brand guidelines that show what you mean?`,
      priority: 'P2',
      dimension: 'design'
    },
    {
      re: /\b(quickly|asap|a\.s\.a\.p\.?|as soon as possible|urgent|urgently|right away|soon|rush|tight timeline|fast turnaround|fast)\b/gi,
      category: 'Timeline',
      reason: 'Unbounded urgency — does not state a concrete target launch date or milestone.',
      questionTemplate: (q) => `You noted "${q}" — what specific launch date or target week are you aiming for?`,
      priority: 'P1',
      dimension: 'timeline'
    },
    {
      re: /\b(simple|basic|lightweight|easy|straightforward|standard|typical|usual|normal)\b/gi,
      category: 'Scope Complexity',
      reason: 'Relative complexity term — different stakeholders interpret "simple" or "standard" very differently.',
      questionTemplate: (q) => `When you describe this as "${q}", which specific pages or features must be included vs. left out?`,
      priority: 'P1',
      dimension: 'scope'
    },
    {
      re: /\b(user[- ]friendly|intuitive|seamless|smooth|engaging|responsive feel|great UX)\b/gi,
      category: 'User Experience',
      reason: 'Aspirational UX quality — lacks measurable flows, accessibility targets, or device requirements.',
      questionTemplate: (q) => `What key user actions need to work smoothly to satisfy "${q}" (e.g., mobile checkout, quick booking, WCAG accessibility)?`,
      priority: 'P3',
      dimension: 'features'
    },
    {
      re: /\b(affordable|cheap|budget[- ]friendly|low[- ]cost|reasonable|inexpensive|cost[- ]effective|not too expensive)\b/gi,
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
      re: /\b(etc\.?|and more|and so on|or something similar|something similar|a few|several|some pages|some features|various)\b/gi,
      category: 'Open-Ended Scope',
      reason: 'Open-ended quantifier — leaves the exact list of deliverables or features undefined.',
      questionTemplate: (q) => `You wrote "${q}" — can you list every concrete item you expect in this first release so nothing is assumed?`,
      priority: 'P1',
      dimension: 'scope'
    }
  ];

  // Explicit negative/uncertainty statements that should be surfaced as Unclear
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
      re: /\b(contact form|catering inquiry form|inquiry form|lead capture|demo form|booking system|session scheduling|appointment scheduling|scheduling|online ordering|checkout|stripe payments?|payments?|user login|authentication|login|signup|sign up|search|filtering|newsletter|analytics|seo metadata|seo|multilingual|dark mode|hubspot(?: lead capture)?|crm integration|notifications?|chat)\b/gi,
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
      re: /\b(?:by|before|target launch(?: is)?|launch(?:ing)?(?: on| by)?|deadline(?: is)?|due(?: on| by)?)\s+([A-Z][a-z]+\s+\d{1,2}(?:,\s*\d{4})?|\d{1,2}[\/\-]\d{1,2}(?:[\/\-]\d{2,4})?|Q[1-4](?:\s*\d{4})?|end of [a-z]+|next [a-z]+)\b/gi,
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
      re: /\b(?:fixed budget(?: of)?|budget(?: of| is| around| under| up to)?|cap(?:ped)? at|max(?:imum)?)\s*([\$£€₹]\s?\d[\d,]*(?:\.\d{1,2})?(?:\s?[kK])?|\d[\d,]*(?:\s?[kK])?\s?(?:USD|EUR|GBP|INR))\b/gi,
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
      re: /\b(?:we|client|our team|our manager)\s+(?:will\s+)?(?:provide|send(?: over)?|supply|handle|already have)\s+([^.!?\n,;]{3,55})/gi,
      category: 'Responsibility',
      dimension: 'content',
      format: (m) => `Client responsibility/asset: ${m[0].trim()}`
    },
    {
      re: /\b(?:you|freelancer|agency|developer|builder)\s+(?:will\s+)?(?:handle|manage|set up|setup|build|deliver)\s+([^.!?\n,;]{3,55})/gi,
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
      re: /\b(Webflow|WordPress|Shopify|Squarespace|Wix|React|Next\.js|Figma|HubSpot|Stripe|DNS cutover|clean handoff|GDPR|WCAG)\b/gi,
      category: 'Constraint',
      dimension: 'technical',
      format: (m) => `Tech / tool constraint: ${m[0].trim()}`
    }
  ];

  /**
   * Returns the clause surrounding `index` inside `text` to detect negation/hedging.
   */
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
   * Core analysis entry point.
   * @param {string} rawText
   */
  function analyzeRequest(rawText) {
    const text = (rawText || '').replace(/\r\n/g, '\n').trim();
    if (!text) {
      return emptyAnalysis('');
    }

    const confirmed = [];
    const unclear = [];
    const coveredDimensions = new Set();

    // 1. Detect explicit uncertainty / negation statements first so their spans are reserved as Unclear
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
            question: buildQuestionForUncertainty(quote)
          });
        }
      }
    });

    // 2. Detect vague/subjective wording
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
            question: pat.questionTemplate(quote)
          });
        }
      }
    });

    // 3. Extract explicit deliverables, features, timeline, budget, responsibilities
    const extractionGroups = [
      ...TIMELINE_PATTERNS,
      ...BUDGET_PATTERNS,
      ...RESPONSIBILITY_PATTERNS,
      ...ARTIFACT_PATTERNS,
      ...FEATURE_PATTERNS
    ];

    extractionGroups.forEach((pat) => {
      pat.re.lastIndex = 0;
      let match;
      while ((match = pat.re.exec(text)) !== null) {
        const quote = match[0].trim();
        const start = match.index;
        const end = start + match[0].length;

        // Skip if already flagged inside an explicit uncertainty span
        if (overlaps(unclear, start, end)) continue;

        // Guard: if preceded by hedging/negation ("maybe...", "not sure about..."), classify as Unclear instead of Confirmed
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
              question: `You mentioned "${quote}" tentatively — should this be included in scope, or deferred?`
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
            end
          });
          coveredDimensions.add(pat.dimension);
        }
      }
    });

    // Sort confirmed and unclear by order of appearance
    confirmed.sort((a, b) => a.start - b.start);
    unclear.sort((a, b) => a.start - b.start);

    // 4. Identify missing critical decisions
    const missing = detectMissingDecisions(text, confirmed, unclear, coveredDimensions);

    // 5. Generate Draft Brief strictly from Confirmed items (unresolved = "To be confirmed")
    const brief = buildDraftBrief(text, confirmed, unclear, missing);

    // 6. Generate Deliverables Checklist
    const checklist = buildChecklist(confirmed, missing);

    // 7. Generate short, prioritised Client Questions
    const questions = buildQuestions(unclear, missing);

    // 8. Readiness summary
    const readiness = computeReadiness(confirmed, unclear, missing);

    return {
      originalText: text,
      confirmed,
      unclear,
      missing,
      brief,
      checklist,
      questions,
      readiness
    };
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

  function detectMissingDecisions(text, confirmed, unclear, coveredDimensions) {
    const missing = [];
    const hasPages = confirmed.some((c) => c.dimension === 'pages');
    const hasFeatures = confirmed.some((c) => c.dimension === 'features');
    const hasTimeline = confirmed.some((c) => c.dimension === 'timeline');
    const hasBudget = confirmed.some((c) => c.dimension === 'budget');
    const hasContentOwner = confirmed.some((c) => c.dimension === 'content');
    const hasTechnical = confirmed.some((c) => c.dimension === 'technical');
    const hasBuilderResp = confirmed.some((c) => c.dimension === 'responsibilities');
    const hasDoD = /\b(definition of done|acceptance criteria|sign[- ]?off|approval|launch checklist|qa|testing)\b/i.test(text);

    if (!hasPages) {
      missing.push({
        id: makeId('miss', missing.length + 1),
        status: 'Missing',
        category: 'Pages & Scope',
        title: 'Exact page / screen count and structure',
        impact: 'Without a defined page or screen list, scope can expand indefinitely during build.',
        priority: 'P1',
        question: 'How many pages or screens are needed, and what is the purpose of each one?'
      });
    }

    if (!hasFeatures) {
      missing.push({
        id: makeId('miss', missing.length + 1),
        status: 'Missing',
        category: 'Functionality',
        title: 'Core features & user actions',
        impact: 'The request does not state what visitors/users must be able to do (forms, bookings, payments, CMS, etc.).',
        priority: 'P1',
        question: 'What specific features or user actions must work at launch (e.g., contact form, booking, payments, CMS)?'
      });
    }

    if (!hasTimeline) {
      missing.push({
        id: makeId('miss', missing.length + 1),
        status: 'Missing',
        category: 'Timeline',
        title: 'Target launch date & review milestones',
        impact: 'No firm deadline or feedback turnaround window is established.',
        priority: 'P1',
        question: 'What is your target launch date, and are there fixed milestones or external events driving it?'
      });
    }

    if (!hasContentOwner) {
      missing.push({
        id: makeId('miss', missing.length + 1),
        status: 'Missing',
        category: 'Responsibilities',
        title: 'Content, copy & media ownership',
        impact: 'Projects frequently stall when it is unclear who writes copy, supplies photos, or provides branding.',
        priority: 'P2',
        question: 'Who will provide the final written copy, images, and brand assets, and when will they be ready?'
      });
    }

    if (!hasBudget) {
      missing.push({
        id: makeId('miss', missing.length + 1),
        status: 'Missing',
        category: 'Budget',
        title: 'Budget range or commercial terms',
        impact: 'No budget boundary is stated to align effort, custom design vs. template, and revision rounds.',
        priority: 'P2',
        question: 'What budget range or pricing structure (fixed vs. hourly) are you targeting for this work?'
      });
    }

    if (!hasTechnical) {
      missing.push({
        id: makeId('miss', missing.length + 1),
        status: 'Missing',
        category: 'Technical & Hosting',
        title: 'Platform, hosting, domain & device constraints',
        impact: 'Preferred CMS/tech stack, hosting access, and browser/device targets are unspecified.',
        priority: 'P2',
        question: 'Do you have a preferred platform/CMS, existing domain/hosting, or specific device/accessibility requirements?'
      });
    }

    if (!hasDoD || !hasBuilderResp) {
      missing.push({
        id: makeId('miss', missing.length + 1),
        status: 'Missing',
        category: 'Definition of Done',
        title: 'Acceptance criteria, revisions & sign-off owner',
        impact: 'Launch readiness, revision limits, and final approval ownership are not defined.',
        priority: 'P3',
        question: 'What defines "done" for launch (revisions included, testing, training/handoff), and who gives final sign-off?'
      });
    }

    return missing;
  }

  function joinConfirmed(items, predicate, emptyFallback) {
    const matches = items.filter(predicate).map((item) => `${item.summary} ("${item.quote}")`);
    return matches.length > 0 ? matches.join('\n') : emptyFallback;
  }

  function buildDraftBrief(originalText, confirmed, unclear, missing) {
    const deliverables = confirmed.filter((c) => c.category === 'Deliverable');
    const features = confirmed.filter((c) => c.category === 'Feature');
    const timeline = confirmed.filter((c) => c.category === 'Timeline');
    const budget = confirmed.filter((c) => c.category === 'Budget');
    const constraints = confirmed.filter((c) => c.category === 'Constraint');
    const responsibilities = confirmed.filter((c) => c.category === 'Responsibility');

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
        `${unclear.length} unclear phrase(s) and ${missing.length} missing decision(s) must be confirmed with the client before committing to scope or pricing.`
      );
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
      definitionOfDone: /\b(definition of done|acceptance criteria|sign[- ]?off|clean handoff)\b/i.test(originalText)
        ? 'Mentioned in request — confirm exact launch sign-off checklist.'
        : `${TBD} — acceptance criteria, revision count, and sign-off owner not stated.`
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
      items.push({
        id: makeId('chk', items.length + 1),
        text: `Confirm ${m.title.toLowerCase()} — ${TBD}`,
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

    // Prioritize P1 unclear items first (they tie directly to client's exact words)
    const sortedUnclear = [...unclear].sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));
    sortedUnclear.forEach((u) => {
      const normalized = u.question.toLowerCase();
      if (!seenPrompts.has(normalized)) {
        seenPrompts.add(normalized);
        if (u.dimension) seenDimensions.add(u.dimension);
        candidates.push({
          id: makeId('q', candidates.length + 1),
          priority: u.priority || 'P2',
          text: u.question,
          sourceTag: `Unclear phrase: "${u.quote}"`,
          included: true
        });
      }
    });

    // Add missing decisions that aren't already fully covered by an unclear question on the same dimension
    const sortedMissing = [...missing].sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));
    sortedMissing.forEach((m) => {
      const dim = inferDimensionFromMissing(m.category);
      const alreadyAskedForDim = dim && seenDimensions.has(dim) && (dim === 'timeline' || dim === 'budget');
      if (!alreadyAskedForDim && !seenPrompts.has(m.question.toLowerCase())) {
        seenPrompts.add(m.question.toLowerCase());
        candidates.push({
          id: makeId('q', candidates.length + 1),
          priority: m.priority || 'P2',
          text: m.question,
          sourceTag: `Missing: ${m.category}`,
          included: true
        });
      }
    });

    candidates.sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));
    return candidates.slice(0, 8);
  }

  function inferDimensionFromMissing(category) {
    const c = (category || '').toLowerCase();
    if (c.includes('timeline')) return 'timeline';
    if (c.includes('budget')) return 'budget';
    if (c.includes('page')) return 'pages';
    if (c.includes('func')) return 'features';
    if (c.includes('resp')) return 'content';
    if (c.includes('tech')) return 'technical';
    return 'dod';
  }

  function priorityRank(p) {
    if (p === 'P1') return 1;
    if (p === 'P2') return 2;
    return 3;
  }

  function computeReadiness(confirmed, unclear, missing) {
    const confScore = Math.min(confirmed.length * 10, 60);
    const penalty = unclear.length * 7 + missing.length * 8;
    const raw = Math.max(8, Math.min(95, 35 + confScore - penalty + (confirmed.length > 3 ? 20 : 0)));
    let label = 'Needs Clarification First';
    let tone = 'danger';
    if (raw >= 75) {
      label = 'Mostly Clear — Minor Checks';
      tone = 'success';
    } else if (raw >= 45) {
      label = 'Partial Brief — Clarify Gaps';
      tone = 'warning';
    }
    return {
      score: raw,
      label,
      tone
    };
  }

  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function emptyAnalysis(text) {
    return {
      originalText: text,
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
        label: 'Awaiting Request',
        tone: 'neutral'
      }
    };
  }

  global.BriefReady = global.BriefReady || {};
  global.BriefReady.analyzeRequest = analyzeRequest;
  global.BriefReady.TBD = TBD;
})(window);
