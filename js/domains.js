/**
 * BriefReady — Domain-Specific Risk Rules & Custom Agency Checklist Templates
 *
 * Each domain defines:
 *   - label: Display name
 *   - detectRe: Heuristic regex to suggest the domain from pasted text
 *   - rules: High/Medium/Low-risk dependency checks with detection regexes,
 *            follow-up questions, and tailored acceptance criteria.
 */
(function (global) {
  'use strict';

  const DEFAULT_DOMAINS = {
    general: {
      id: 'general',
      label: 'General Project',
      detectRe: null,
      rules: [
        {
          id: 'gen-scope',
          title: 'Scope boundaries & deliverables list',
          category: 'Scope',
          risk: 'High',
          detectRe: '\\b(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)\\s*[- ]?\\s*(pages?|screens?|views?|sections?|deliverables?|modules?)\\b|\\b(?:home|about|menu|pricing|contact|blog|faq|demo)\\s+(?:page|screen|form)\\b',
          impact: 'Without explicit deliverable counts or boundaries, scope can expand indefinitely.',
          question: 'Which exact deliverables, pages, or modules must be included in this release?',
          acceptanceCriterion: 'All agreed deliverables in the confirmed scope list are delivered and reviewed.',
          enabled: true
        },
        {
          id: 'gen-timeline',
          title: 'Target launch date & review milestones',
          category: 'Timeline',
          risk: 'High',
          detectRe: '\\b(?:by|before|target launch(?: is)?|deadline(?: is)?|due(?: on| by)?)\\s+(?:[A-Z][a-z]+\\s+\\d{1,2}|\\d{1,2}[\\/\\-]\\d{1,2}|Q[1-4]|end of [a-z]+|next [a-z]+)|\\b(?:in|within)\\s+(?:\\d+|one|two|three|four|six|eight)\\s+(?:days?|weeks?|months?)\\b',
          impact: 'No firm deadline or client feedback turnaround window is established.',
          question: 'What is your target launch date, and are there fixed events or milestones driving it?',
          acceptanceCriterion: 'Final deliverables are handed over by the confirmed target date following client sign-off.',
          enabled: true
        },
        {
          id: 'gen-content',
          title: 'Content, copy & brand assets ownership',
          category: 'Responsibilities',
          risk: 'Medium',
          detectRe: '\\b(?:we|client|our team|our manager)\\s+(?:will\\s+)?(?:provide|send(?: over)?|supply|handle|already have)\\s+[^.!?\\n,;]{3,45}|\\bexisting\\s+(?:figma|brand|logo|copy|content)\\b',
          impact: 'Delivery stalls when it is unclear who supplies copy, media, or brand guidelines.',
          question: 'Who will provide written copy, imagery, and brand assets, and when will they be ready?',
          acceptanceCriterion: 'Client-supplied copy and brand assets are integrated with placeholder-free final content.',
          enabled: true
        },
        {
          id: 'gen-budget',
          title: 'Budget range or commercial model',
          category: 'Budget',
          risk: 'Medium',
          detectRe: '(?:[\\$£€₹]\\s?\\d[\\d,]*(?:\\.\\d{1,2})?(?:\\s?[kK])?|\\d[\\d,]*(?:\\s?[kK])?\\s?(?:USD|EUR|GBP|INR))',
          impact: 'No budget ceiling is stated to calibrate effort, custom work, or revision rounds.',
          question: 'What budget range or pricing structure (fixed vs. hourly) are you targeting?',
          acceptanceCriterion: 'Work stays within the confirmed budget and agreed revision round cap.',
          enabled: true
        },
        {
          id: 'gen-dod',
          title: 'Acceptance criteria & sign-off owner',
          category: 'Definition of Done',
          risk: 'Low',
          detectRe: '\\b(definition of done|acceptance criteria|sign[- ]?off|approval|launch checklist|clean handoff)\\b',
          impact: 'Final approval process and revision limits are undefined.',
          question: 'Who holds final sign-off, and what checks must pass before you consider the work complete?',
          acceptanceCriterion: 'Named sign-off owner approves staging build against all confirmed acceptance criteria.',
          enabled: true
        }
      ]
    },

    website: {
      id: 'website',
      label: 'Website / Marketing',
      detectRe: /\b(website|marketing site|landing page|bakery|menu page|catering|webflow|wordpress|seo|cms|redesign)\b/i,
      rules: [
        {
          id: 'web-pages',
          title: 'Exact page count & navigation structure',
          category: 'Pages & Scope',
          risk: 'High',
          detectRe: '\\b(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)\\s*[- ]?\\s*(pages?|sections?|landing pages?)\\b|\\b(?:home|about|menu|pricing|contact|services?|portfolio|blog|faq|demo)\\s+(?:page|section|form)\\b',
          impact: 'Page count directly drives design, build, and QA hours.',
          question: 'How many pages or sections are required, and what is the primary goal of each?',
          acceptanceCriterion: 'Every confirmed page renders cleanly across desktop and mobile viewports.',
          enabled: true
        },
        {
          id: 'web-cms',
          title: 'CMS / self-editing & hosting ownership',
          category: 'Technical & Hosting',
          risk: 'High',
          detectRe: '\\b(webflow|wordpress|shopify|squarespace|wix|cms|dns|hosting|domain|static)\\b',
          impact: 'Platform choice, DNS access, and whether the client needs to edit content later are unknown.',
          question: 'Do you require a CMS to edit content yourself, and do you already own the domain and hosting?',
          acceptanceCriterion: 'Site is deployed to the confirmed hosting/DNS with verified SSL and CMS editor access.',
          enabled: true
        },
        {
          id: 'web-forms',
          title: 'Lead capture, forms & integrations',
          category: 'Functionality',
          risk: 'Medium',
          detectRe: '\\b(contact form|inquiry form|lead capture|demo form|hubspot|crm|newsletter|booking|scheduling|analytics|seo)\\b',
          impact: 'Unclear where form submissions route or which third-party tools must connect.',
          question: 'What interactive features are needed (forms, booking, CRM sync, analytics), and where should leads go?',
          acceptanceCriterion: 'All forms submit reliably, trigger expected notifications/CRM sync, and pass spam checks.',
          enabled: true
        },
        {
          id: 'web-seo',
          title: 'SEO metadata, redirects & launch QA',
          category: 'Definition of Done',
          risk: 'Low',
          detectRe: '\\b(seo|redirects?|301|sitemap|metadata|open graph|accessibility|wcag)\\b',
          impact: 'Redesigns without redirect plans risk losing search rankings at launch.',
          question: 'If replacing an existing site, do we need URL 301 redirects, SEO metadata, and analytics preserved?',
          acceptanceCriterion: 'Meta titles/descriptions, 404/301 redirects, and Lighthouse mobile/accessibility checks pass.',
          enabled: true
        }
      ]
    },

    ecommerce: {
      id: 'ecommerce',
      label: 'E-Commerce Store',
      detectRe: /\b(e-?commerce|online store|online ordering|shopify|woocommerce|checkout|cart|products?|catalog|inventory|shipping)\b/i,
      rules: [
        {
          id: 'ecom-payments',
          title: 'Payment gateway, currencies & checkout flow',
          category: 'Payments & Checkout',
          risk: 'High',
          detectRe: '\\b(stripe|paypal|razorpay|square|shopify payments|payment gateway|checkout|currency|currencies)\\b',
          impact: 'Payment gateway selection, merchant account readiness, and checkout UX are critical launch blockers.',
          question: 'Which payment gateway(s) and currencies must be supported, and are merchant accounts already active?',
          acceptanceCriterion: 'End-to-end test order succeeds through the confirmed payment gateway in sandbox and live mode.',
          enabled: true
        },
        {
          id: 'ecom-catalog',
          title: 'Product catalog size, variants & inventory sync',
          category: 'Catalog & Inventory',
          risk: 'High',
          detectRe: '\\b(\\d+\\s*(?:products?|skus?|items?)|catalog|inventory|variants?|categories|csv import)\\b',
          impact: '10 products vs. 500 SKUs with size/color variants changes data entry and filtering effort dramatically.',
          question: 'How many products/SKUs and variants will launch initially, and who will upload or supply the product CSV?',
          acceptanceCriterion: 'Confirmed initial catalog and variants display accurate pricing, stock counts, and filtering.',
          enabled: true
        },
        {
          id: 'ecom-shipping',
          title: 'Shipping zones, tax rules & order notifications',
          category: 'Fulfillment & Tax',
          risk: 'Medium',
          detectRe: '\\b(shipping|delivery|pickup|tax|vat|gst|fulfillment|order confirmation)\\b',
          impact: 'Local pickup, flat-rate shipping, and live carrier rates require different setup and tax rules.',
          question: 'What shipping/pickup methods and tax rules apply, and what order emails should customers receive?',
          acceptanceCriterion: 'Checkout calculates configured shipping/tax rates accurately and sends order confirmation emails.',
          enabled: true
        },
        {
          id: 'ecom-legal',
          title: 'Refund, privacy & terms policy pages',
          category: 'Compliance',
          risk: 'Low',
          detectRe: '\\b(refund policy|return policy|privacy policy|terms|gdpr|legal pages?)\\b',
          impact: 'Payment processors often reject live activation without published refund and privacy policies.',
          question: 'Will you supply your refund, shipping, and privacy policy text required by payment gateways?',
          acceptanceCriterion: 'Published policy pages are linked in the footer and checkout before payment activation.',
          enabled: true
        }
      ]
    },

    mobile: {
      id: 'mobile',
      label: 'Mobile App',
      detectRe: /\b(mobile app|ios|android|react native|flutter|app store|play store|push notifications?|personal trainers?)\b/i,
      rules: [
        {
          id: 'mob-platforms',
          title: 'Target OS platforms & minimum device versions',
          category: 'Platform Scope',
          risk: 'High',
          detectRe: '\\b(ios and android|ios|android|react native|flutter|swift|kotlin|tablet)\\b',
          impact: 'Single-platform vs. dual-platform (and phone vs. tablet) doubles QA and release scope.',
          question: 'Must v1 launch on both iOS and Android, and are tablets in scope or phones only?',
          acceptanceCriterion: 'Release candidate passes smoke and layout checks on confirmed iOS/Android target devices.',
          enabled: true
        },
        {
          id: 'mob-stores',
          title: 'App Store & Google Play developer accounts',
          category: 'Store Release',
          risk: 'High',
          detectRe: '\\b(app store|play store|developer account|testflight|store submission|release)\\b',
          impact: 'Store account verification and Apple/Google review guidelines frequently delay launches by weeks.',
          question: 'Do you already own active Apple Developer and Google Play accounts, and who handles store submission?',
          acceptanceCriterion: 'Signed build is uploaded to TestFlight / Play Internal Testing under the client developer account.',
          enabled: true
        },
        {
          id: 'mob-backend',
          title: 'Backend API, authentication & data storage',
          category: 'Backend & API',
          risk: 'High',
          detectRe: '\\b(backend|api|database|firebase|supabase|auth|login|sign up|oauth|offline)\\b',
          impact: 'Mobile apps rarely stand alone; missing backend/API ownership hides 50%+ of total build effort.',
          question: 'Is there an existing backend/API and authentication system, or must the backend be built from scratch?',
          acceptanceCriterion: 'App authenticates securely against the confirmed API and handles network/offline error states.',
          enabled: true
        },
        {
          id: 'mob-push',
          title: 'Push notifications, deep links & analytics',
          category: 'Features',
          risk: 'Medium',
          detectRe: '\\b(push notifications?|notifications?|deep link|analytics|crashlytics|sentry)\\b',
          impact: 'Notification triggers and permission prompts need clear product rules.',
          question: 'Are push notifications or crash/usage analytics required for v1?',
          acceptanceCriterion: 'Confirmed notification triggers and crash reporting operate cleanly in staging builds.',
          enabled: true
        }
      ]
    },

    uiux: {
      id: 'uiux',
      label: 'UI/UX Design',
      detectRe: /\b(ui\/ux|ux design|ui design|wireframes?|figma|prototype|design system|brand guidelines?|mockup)\b/i,
      rules: [
        {
          id: 'ux-fidelity',
          title: 'Deliverable fidelity (wireframes vs. hi-fi vs. prototype)',
          category: 'Design Scope',
          risk: 'High',
          detectRe: '\\b(wireframes?|high[- ]fidelity|hi[- ]fi|clickable prototype|prototype|design system|style guide|figma)\\b',
          impact: 'Clients often confuse rough wireframes with full clickable UI systems.',
          question: 'Are you looking for wireframes, high-fidelity UI screens, a clickable Figma prototype, or a component library?',
          acceptanceCriterion: 'Design files include agreed fidelity layers, styles, and organized components ready for review.',
          enabled: true
        },
        {
          id: 'ux-screens',
          title: 'Screen count & responsive breakpoints',
          category: 'Screens & States',
          risk: 'High',
          detectRe: '\\b(\\d+|one|two|three|four|five|six|eight|ten)\\s*[- ]?\\s*(screens?|flows?|views?|breakpoints?)\\b|\\b(desktop and mobile|mobile viewports?)\\b',
          impact: 'Design effort scales per unique screen and per desktop/mobile breakpoint plus empty/error states.',
          question: 'Roughly how many unique screens/flows are needed, and should both desktop and mobile sizes be designed?',
          acceptanceCriterion: 'All confirmed screens include desktop/mobile frames plus loading, empty, and error states.',
          enabled: true
        },
        {
          id: 'ux-handoff',
          title: 'Developer handoff & revision rounds',
          category: 'Handoff & Revisions',
          risk: 'Medium',
          detectRe: '\\b(handoff|revisions?|iterations?|developer specs?|tokens)\\b',
          impact: 'Unlimited design revisions without milestone sign-off cause runaway timelines.',
          question: 'How many revision rounds should be included per milestone, and what format do your developers need for handoff?',
          acceptanceCriterion: 'Final Figma/design specs include spacing, typography tokens, and exported assets for engineering.',
          enabled: true
        }
      ]
    },

    saas: {
      id: 'saas',
      label: 'SaaS / Web App',
      detectRe: /\b(saas|web app|web application|dashboard|admin panel|roles?|permissions?|sso|subscription|multi-?tenant|crm|portal)\b/i,
      rules: [
        {
          id: 'saas-roles',
          title: 'User roles, permissions & authentication',
          category: 'Auth & Access',
          risk: 'High',
          detectRe: '\\b(roles?|permissions?|admin|rbac|sso|oauth|login|authentication|multi-?tenant)\\b',
          impact: 'Multi-role permissions and SSO/team workspaces significantly increase data-model complexity.',
          question: 'What user roles exist (e.g., Admin, Member, Client), and what login methods (email, Google, SSO) are needed?',
          acceptanceCriterion: 'Role-based access controls enforce permissions on both UI routes and backend endpoints.',
          enabled: true
        },
        {
          id: 'saas-billing',
          title: 'Subscription plans, billing & webhooks',
          category: 'Billing',
          risk: 'High',
          detectRe: '\\b(subscription|billing|stripe|pricing tiers?|seats?|trial|webhooks?|invoices?)\\b',
          impact: 'Trials, seat billing, upgrades, and cancellation webhooks are non-trivial integrations.',
          question: 'Does v1 require paid subscriptions or trials, and which billing provider should manage plans?',
          acceptanceCriterion: 'Checkout, subscription status webhooks, and plan gating update user entitlements reliably.',
          enabled: true
        },
        {
          id: 'saas-env',
          title: 'Hosting, database & staging environment',
          category: 'Infrastructure',
          risk: 'Medium',
          detectRe: '\\b(hosting|aws|vercel|supabase|postgres|database|staging|ci\/cd|docker)\\b',
          impact: 'Unclear who owns cloud accounts, database backups, and production deployment.',
          question: 'Where will the app and database be hosted, and who owns the cloud accounts and environment secrets?',
          acceptanceCriterion: 'Application runs in a verified staging environment with documented env vars and deploy steps.',
          enabled: true
        }
      ]
    }
  };

  function cloneDefaultDomains() {
    const out = {};
    Object.keys(DEFAULT_DOMAINS).forEach((key) => {
      const dom = DEFAULT_DOMAINS[key];
      out[key] = {
        id: dom.id,
        label: dom.label,
        detectRe: dom.detectRe,
        rules: dom.rules.map((r) => ({ ...r }))
      };
    });
    return out;
  }

  function suggestDomain(text) {
    if (!text) return 'general';
    const order = ['ecommerce', 'mobile', 'saas', 'uiux', 'website'];
    for (let i = 0; i < order.length; i += 1) {
      const key = order[i];
      const d = DEFAULT_DOMAINS[key];
      if (d && d.detectRe && d.detectRe.test(text)) {
        return key;
      }
    }
    return 'general';
  }

  global.BriefReady = global.BriefReady || {};
  global.BriefReady.Domains = {
    DEFAULT_DOMAINS,
    cloneDefaultDomains,
    suggestDomain
  };
})(window);
