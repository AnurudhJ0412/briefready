/**
 * BriefReady — Sample client requests for one-click evaluation.
 * Includes the exact problem-statement example plus realistic chat/email requests.
 */
(function (global) {
  'use strict';

  const SAMPLES = [
    {
      id: 'modern-website-quickly',
      label: 'Vague chat: "Modern website quickly"',
      channel: 'Chat message',
      text: 'Build a modern website quickly.'
    },
    {
      id: 'mixed-bakery-email',
      label: 'Mixed email: Local bakery redesign',
      channel: 'Client email',
      text:
        'Hi! We need a simple, clean redesign of our bakery website by June 15 because we are opening a second location. ' +
        'We definitely need a Home page, Menu page, Catering inquiry form, and an About page. ' +
        'We already have our logo and brand colors, and our manager will send over the menu text next week, ' +
        'though we are not sure about photos yet. Maybe also add online ordering or something similar if it is easy. ' +
        'Please keep it affordable and let us know when you can start!'
    },
    {
      id: 'saas-landing-detailed',
      label: 'Detailed: B2B SaaS landing page',
      channel: 'Project email',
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
      text:
        'Hey, we want to launch a lightweight mobile app ASAP for personal trainers to manage clients. ' +
        'It should feel user-friendly and sleek, with user login, session scheduling, Stripe payments, etc. ' +
        'No fixed deadline yet, just as soon as possible, and we haven’t finalized the budget. ' +
        'Could you build something scalable that works on iOS and Android?'
    }
  ];

  global.BriefReady = global.BriefReady || {};
  global.BriefReady.SAMPLES = SAMPLES;
})(window);
