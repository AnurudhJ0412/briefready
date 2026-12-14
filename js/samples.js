/**
 * BriefReady — Sample client requests (single messages + multi-message thread + sample client reply).
 */
(function (global) {
  'use strict';

  const SAMPLES = [
    {
      id: 'modern-website-quickly',
      label: 'Vague chat: "Modern website quickly"',
      channel: 'Chat message',
      domain: 'website',
      text: 'Build a modern website quickly.'
    },
    {
      id: 'mixed-bakery-email',
      label: 'Mixed email: Bakery redesign',
      channel: 'Client email',
      domain: 'ecommerce',
      text:
        'Hi! We need a simple, clean redesign of our bakery website by June 15 because we are opening a second location. ' +
        'We definitely need a Home page, Menu page, Catering inquiry form, and an About page. ' +
        'We already have our logo and brand colors, and our manager will send over the menu text next week, ' +
        'though we are not sure about photos yet. Maybe also add online ordering or something similar if it is easy. ' +
        'Please keep it affordable and let us know when you can start!'
    },
    {
      id: 'saas-landing-detailed',
      label: 'Detailed: B2B SaaS site',
      channel: 'Project email',
      domain: 'website',
      text:
        'Looking for a freelancer to build a 3-page marketing site in Webflow (Home, Pricing, Book a Demo) for our analytics tool. ' +
        'Must integrate HubSpot lead capture on the demo form, support mobile viewports, and match our existing Figma file. ' +
        'Target launch is May 30 with a fixed budget of $3,200. ' +
        'We will provide all copy and product screenshots; you will handle Webflow setup and DNS cutover. ' +
        'Timeline is tight so we need clean handoff and basic SEO metadata.'
    },
    {
      id: 'app-mvp-unclear',
      label: 'Hedged: Fitness booking MVP',
      channel: 'Slack / WhatsApp',
      domain: 'mobile',
      text:
        'Hey, we want to launch a lightweight mobile app ASAP for personal trainers to manage clients. ' +
        'It should feel user-friendly and sleek, with user login, session scheduling, Stripe payments, etc. ' +
        'No fixed deadline yet, just as soon as possible, and we haven’t finalized the budget. ' +
        'Could you build something scalable that works on iOS and Android?'
    }
  ];

  const SAMPLE_THREAD = {
    id: 'bakery-thread-diff',
    label: 'Thread (3 msgs): Scope creep & contradiction',
    domain: 'ecommerce',
    messages: [
      {
        id: 'msg-1',
        label: 'Message 1 · Initial Email',
        timestamp: '2026-12-10 09:30',
        text:
          'Hi! We need a 4-page website in Webflow (Home page, Menu page, Catering inquiry form, About page) for our bakery. ' +
          'Target launch is June 25 with a budget of $3,000.'
      },
      {
        id: 'msg-2',
        label: 'Message 2 · WhatsApp Follow-up',
        timestamp: '2026-12-11 14:15',
        text:
          'Quick update — we also need online ordering with Stripe payments and a customer login added for launch. ' +
          'Also, our opening event moved up so we need everything live by June 10 instead.'
      },
      {
        id: 'msg-3',
        label: 'Message 3 · Budget & Content Note',
        timestamp: '2026-12-12 11:05',
        text:
          'Forgot to mention our max budget is $2,000 now because of store fit-out costs, and our manager will provide all logo, menu copy, and photos next Friday.'
      }
    ]
  };

  const SAMPLE_CLIENT_REPLY = [
    'Hi! Here are our answers to your questions:',
    '',
    '1. We need 5 pages total: Home, Menu, Catering, About, and Contact.',
    '2. Target launch date is July 15 (before our second store opens).',
    '3. Our budget range is $2,800 - $3,200.',
    '4. Our manager will provide all copy, logo, and high-res bakery photos by June 20.',
    '5. No online ordering for v1 — just a Catering inquiry form sent to orders@bakery.com, built in Webflow.'
  ].join('\n');

  global.BriefReady = global.BriefReady || {};
  global.BriefReady.SAMPLES = SAMPLES;
  global.BriefReady.SAMPLE_THREAD = SAMPLE_THREAD;
  global.BriefReady.SAMPLE_CLIENT_REPLY = SAMPLE_CLIENT_REPLY;
})(window);
