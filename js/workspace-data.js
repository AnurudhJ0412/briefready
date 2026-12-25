/**
 * BriefReady — Inbox Feed, Integrations Catalog, and Landing Showcase Data
 * 100% client-side mock feeds and configurable state defaults.
 */
(function (global) {
  'use strict';

  const INBOX_THREADS = [
    {
      id: 'inbox-bakery-thread',
      source: 'Gmail',
      senderName: 'Maya Patel',
      senderHandle: 'maya@hearthcrumbbakery.com',
      subject: 'Website redesign + ordering update (3 replies)',
      domain: 'ecommerce',
      timestamp: '10:42 AM',
      unread: true,
      mode: 'thread',
      preview: 'Update: we also need online ordering with Stripe + launch moved up to June 10, max budget $2,000...',
      messages: [
        {
          id: 'inb-1a',
          label: 'Email 1 · Maya Patel',
          timestamp: '2026-12-10 09:30',
          text:
            'Hi! We need a 4-page website in Webflow (Home page, Menu page, Catering inquiry form, About page) for our bakery. ' +
            'Target launch is June 25 with a budget of $3,000.'
        },
        {
          id: 'inb-1b',
          label: 'Email 2 · Follow-up',
          timestamp: '2026-12-11 14:15',
          text:
            'Quick update — we also need online ordering with Stripe payments and a customer login added for launch. ' +
            'Also, our opening event moved up so we need everything live by June 10 instead.'
        },
        {
          id: 'inb-1c',
          label: 'Email 3 · Budget Note',
          timestamp: '2026-12-12 11:05',
          text:
            'Forgot to mention our max budget is $2,000 now because of store fit-out costs, and our manager will provide all logo, menu copy, and photos next Friday.'
        }
      ]
    },
    {
      id: 'inbox-vague-chat',
      source: 'WhatsApp',
      senderName: 'Daniel Brooks',
      senderHandle: '+1 (415) 555-0194',
      subject: 'Quick website request',
      domain: 'website',
      timestamp: 'Yesterday',
      unread: true,
      mode: 'single',
      preview: 'Build a modern website quickly.',
      messages: [
        {
          id: 'inb-2a',
          label: 'WhatsApp · Daniel Brooks',
          timestamp: '2026-12-14 17:12',
          text: 'Build a modern website quickly.'
        }
      ]
    },
    {
      id: 'inbox-saas-outlook',
      source: 'Outlook',
      senderName: 'Claire Vance',
      senderHandle: 'claire@metricpulse.io',
      subject: 'B2B SaaS marketing site (Webflow + HubSpot)',
      domain: 'website',
      timestamp: 'Dec 13',
      unread: false,
      mode: 'single',
      preview: 'Looking for a freelancer to build a 3-page marketing site in Webflow (Home, Pricing, Book a Demo)...',
      messages: [
        {
          id: 'inb-3a',
          label: 'Outlook · Claire Vance',
          timestamp: '2026-12-13 11:20',
          text:
            'Looking for a freelancer to build a 3-page marketing site in Webflow (Home, Pricing, Book a Demo) for our analytics tool. ' +
            'Must integrate HubSpot lead capture on the demo form, support mobile viewports, and match our existing Figma file. ' +
            'Target launch is May 30 with a fixed budget of $3,200. ' +
            'We will provide all copy and product screenshots; you will handle Webflow setup and DNS cutover. ' +
            'Timeline is tight so we need clean handoff and basic SEO metadata.'
        }
      ]
    },
    {
      id: 'inbox-mobile-slack',
      source: 'Slack',
      senderName: 'Rajesh Nair',
      senderHandle: '#client-intake · ApexFit',
      subject: 'Fitness coaching MVP app',
      domain: 'mobile',
      timestamp: 'Dec 11',
      unread: false,
      mode: 'single',
      preview: 'Hey, we want to launch a lightweight mobile app ASAP for personal trainers to manage clients...',
      messages: [
        {
          id: 'inb-4a',
          label: 'Slack · Rajesh Nair',
          timestamp: '2026-12-11 16:04',
          text:
            'Hey, we want to launch a lightweight mobile app ASAP for personal trainers to manage clients. ' +
            'It should feel user-friendly and sleek, with user login, session scheduling, Stripe payments, etc. ' +
            'No fixed deadline yet, just as soon as possible, and we haven’t finalized the budget. ' +
            'Could you build something scalable that works on iOS and Android?'
        }
      ]
    }
  ];

  const DEFAULT_INTEGRATIONS = [
    {
      id: 'gmail',
      name: 'Gmail',
      category: 'Email Intake',
      description: 'Pull client inquiry threads directly into your BriefReady Inbox Hub for one-click requirement extraction.',
      connected: false,
      autoScan: true,
      badge: 'Google OAuth'
    },
    {
      id: 'outlook',
      name: 'Microsoft Outlook',
      category: 'Email Intake',
      description: 'Sync Outlook / Microsoft 365 project threads and flag missing timelines or budgets before replying.',
      connected: false,
      autoScan: true,
      badge: 'Microsoft 365'
    },
    {
      id: 'slack',
      name: 'Slack',
      category: 'Messaging',
      description: 'Capture #client-intake messages and multi-reply threads with timestamped revision diff tracking.',
      connected: true,
      autoScan: true,
      badge: 'Channel Feed'
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp Import',
      category: 'Messaging',
      description: 'Paste or import exported WhatsApp chat snippets without losing multi-message chronology.',
      connected: true,
      autoScan: false,
      badge: 'Chat Parser'
    },
    {
      id: 'notion',
      name: 'Notion',
      category: 'Docs & Knowledge',
      description: 'Export Markdown briefs and Deliverables Checklists formatted cleanly for Notion project databases.',
      connected: false,
      autoScan: false,
      badge: 'Markdown Sync'
    },
    {
      id: 'linear',
      name: 'Linear / Jira',
      category: 'Issue Tracking',
      description: 'Map Confirmed requirements and Tailored Acceptance Criteria into engineering-ready issue checklists.',
      connected: false,
      autoScan: false,
      badge: 'Checklist Export'
    },
    {
      id: 'calendar',
      name: 'Google Calendar',
      category: 'Scheduling',
      description: 'Attach confirmed target launch dates and review milestones directly into your project timeline export.',
      connected: false,
      autoScan: false,
      badge: 'Milestones'
    }
  ];

  const USE_CASES = [
    {
      id: 'freelancer',
      tab: 'Solo Freelancers',
      headline: 'Stop quoting blind on vague WhatsApp or email enquiries.',
      summary: 'Turn a 2-sentence chat message into a verbatim-cited scope review, highlight subjective words like "modern" or "ASAP", and send polite P1–P3 questions before quoting.',
      sampleQuote: 'Build a modern website quickly.',
      caughtRisks: ['Page count & navigation unspecified', '"modern" lacks visual references', '"quickly" has no launch date', 'Copy & asset owner missing']
    },
    {
      id: 'agency',
      tab: 'Boutique Studios',
      headline: 'Standardize intake across account leads and delivery teams.',
      summary: 'Apply custom Agency Risk Rules per project type, track scope creep across multi-email client threads, and hand developers a clean, assumption-free brief.',
      sampleQuote: 'Update: add Stripe + customer login and move launch from June 25 to June 10, max budget $2,000.',
      caughtRisks: ['Contradiction: Deadline moved 15 days earlier', 'Contradiction: Budget cut $3,000 → $2,000', 'Scope creep: +2 new features added']
    },
    {
      id: 'ecommerce',
      tab: 'E-Commerce Builds',
      headline: 'Surface hidden store blockers before kickoff.',
      summary: 'Automatically flag missing payment gateway accounts, SKU/variant counts, shipping zones, tax rules, and policy pages with tailored acceptance criteria.',
      sampleQuote: 'Maybe also add online ordering or something similar if it is easy.',
      caughtRisks: ['Hedged scope ("maybe") not falsely confirmed', 'High Risk: Payment gateway & currency missing', 'High Risk: Product catalog size undefined']
    },
    {
      id: 'mobile',
      tab: 'Mobile App MVPs',
      headline: 'Catch Store & Backend API blind spots in seconds.',
      summary: 'Separate iOS/Android target confirmation from tentative features, and flag Apple/Google developer account ownership and backend API dependencies early.',
      sampleQuote: 'No fixed deadline yet, just as soon as possible, and we haven’t finalized the budget.',
      caughtRisks: ['Negation guard prevents false timeline confirmation', 'High Risk: App Store / Play Store ownership missing', 'High Risk: Backend API & auth scope undefined']
    }
  ];

  const FAQS = [
    {
      q: 'Does BriefReady invent requirements or guess missing details?',
      a: 'Never. Every Confirmed requirement cites an exact verbatim substring from the client’s message. Anything unstated defaults explicitly to "To be confirmed".'
    },
    {
      q: 'Do I need an account, API key, or backend server to use BriefReady?',
      a: 'No. BriefReady runs 100% client-side in your browser. You can use the full workflow immediately as Guest, or sign in locally to save briefs, connect mock inbox feeds, and auto-sign client messages.'
    },
    {
      q: 'How does the Client Clarification Link & Auto-Sync work?',
      a: 'BriefReady encodes only the open "To be confirmed" questions into a compact URL hash (#respond=...) or standalone HTML form. When the client replies and you paste their response into Auto-Sync, resolved items automatically promote to Confirmed.'
    },
    {
      q: 'How does Thread Timeline Mode catch scope creep?',
      a: 'When clients send follow-up replies, BriefReady diffs each new message against earlier messages—detecting scope additions, resolved gaps, earlier deadlines, lowered budgets, or conflicting tech stacks.'
    }
  ];

  global.BriefReady = global.BriefReady || {};
  global.BriefReady.WorkspaceData = {
    INBOX_THREADS,
    DEFAULT_INTEGRATIONS,
    USE_CASES,
    FAQS
  };
})(window);
