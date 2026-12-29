import type { Content } from './types';

export const en: Content = {
  lang: 'en',
  meta: {
    title: 'Serhii Duzia, full-stack engineer: web, mobile, desktop, voice AI',
    description: 'Serhii Duzia builds complete products for web, mobile and desktop. His AI voice calls reached 1,000 leads in 5 working days, not in 3 to 4 months.',
    other: 'Українська', otherShort: 'УКР', otherHref: '/uk/', otherLang: 'uk', skip: 'Go to the main text',
  },
  nav: { path: 'Experience', tools: 'Skills', work: 'Projects', contact: 'Contact', label: 'Main', sound: 'Sound' },
  hero: {
    name: 'Serhii Duzia', role: 'Middle full-stack engineer', years: '2 years of experience',
    lead: 'I build complete products for web, mobile and desktop. My strongest work is AI that talks with people on the phone.',
    result: { value: '1,000 leads', text: 'called by my voice AI in 5 days, not in 3–4 months' },
    write: 'Write to me', cv: 'Download CV', photoAlt: 'Portrait of Serhii Duzia in a white T-shirt against a grey wall',
  },
  brief: {
    title: 'In short',
    items: [
      { term: 'Now', text: 'Full-stack engineer at Applic LLC and ToDo LTD, 2 years' },
      { term: 'I build', text: 'Websites, iOS and Android apps, desktop software, AI voice systems' },
      { term: 'Degree', text: 'Bachelor in Software Engineering, Igor Sikorsky KPI' },
      { term: 'Languages', text: 'Ukrainian (native), English (B2)' },
    ],
  },
  labels: { part: 'My part', numbers: 'Numbers', engineers: 'For engineers', stack: 'Technology', before: 'Before', after: 'After' },
  projects: [
    {
      id: 'marichka', name: 'Marichka', kind: 'AI assistant that answers customers in chats', claim: 'It knows your products. It answers your customers.',
      main: { from: '3–4 months', value: '5 days', text: 'to call each 1,000 cold leads with AI voice calls', note: 'The speed of AI voice calls, not the total number of leads. Before, sales managers made the calls by hand.' },
      phases: ['1,000 people wait for a call.', 'By hand in 5 days: about 70 people.', 'With Marichka in 5 days: all 1,000.', 'In chats: it answers from the website and the CRM.'], legend: 'One figure is one person. 70 is an estimate: by hand, 1,000 calls take 3–4 months. The days are working days.',
      value: 'Marichka answers customers in chats about products and services. It takes the data from the client’s website or from a CRM. It also books meetings and calls leads.',
      part: 'I work in a team. These are the parts that I worked on.',
      did: [
        { what: 'AI assistant', text: 'Answers questions about products and services in chats, and books meetings.' },
        { what: 'AI scraper', text: 'Reads a client’s website and collects products, prices and services for the assistant.' },
        { what: 'CRM', text: 'The assistant takes products and services from a CRM. Leads, chats and results of calls go to Odoo.' },
        { what: 'AI connectors', text: 'A manager sets up the assistant from Claude or a different AI tool, in usual words.' },
        { what: 'AI voice calls', text: 'The AI calls a list of leads, talks with them and writes down the result. If a person is necessary, it connects a manager.' },
        { what: 'Support', text: 'I find and correct problems that clients report.' },
      ],
      facts: [
        { from: '12–16', value: '200', text: 'leads for each working day of voice calls', note: 'Estimate from the same speed: 1,000 leads in 63 to 84 working days, against 1,000 in 5.' },
        { from: '10', value: '1', text: 'booking for one time slot', note: 'By design. If ten people select the same time together, only one gets it.' },
      ],
      stack: ['Python', 'FastAPI', 'LiveKit', 'Gemini Live', 'SIP', 'MongoDB', 'Redis', 'Next.js', 'Capacitor'],
    },
    {
      id: 'perekonai', name: 'Perekonai', kind: 'Voice trainer for sales teams', claim: 'Practise with a difficult customer. Lose no real one.',
      main: { from: '5 h', value: '0 h', text: 'of manager time for role-play each week', note: 'Estimate for a team of ten: two practice calls of 15 minutes for each person. The AI plays the customer.' },
      phases: ['A phone call: the AI customer objects.', 'The salesperson answers by voice.', 'After the call, the AI gives a score: 84 of 100.'], legend: 'An example of a call and of a score.',
      value: 'A salesperson talks with an AI customer before a real call. The AI listens, objects, and then shows what to improve.',
      part: 'I built the full product, from the architecture to the release.',
      did: [
        { what: 'Architecture', text: 'Separate services for calls, courses, accounts and AI. Web and mobile apps.' },
        { what: 'Voice calls', text: 'A live talk with an AI customer in the browser.' },
        { what: 'Telephony', text: 'The system calls salespeople on their phones, one after the other or on a schedule.' },
        { what: 'AI features', text: 'Scores, an AI coach, courses made from a voice interview, answers from company documents.' },
        { what: 'Paid subscriptions', text: 'Plans, payments and renewals through WayForPay.' },
        { what: 'AI connector', text: 'A manager controls courses and reports from an AI assistant.' },
      ],
      facts: [
        { from: 'up to 16', value: '0', text: 'points of difference when the same call gets a second score', note: 'Before: ten calls, three scores for each. Now the system keeps the first result for the same call.' },
        { from: '201', value: '2', text: 'database queries to load a list of 200 people', note: 'Measured in a local test on the old code and on the new code.' },
        { from: '3.3 GB', value: '300 MB', text: 'of server memory during 50 sign-in attempts at the same time', note: 'Measured in a local quality test.' },
      ],
      stack: ['React 19', 'TypeScript', 'Go', 'Python', 'LiveKit', 'OpenAI Realtime', 'PostgreSQL', 'Qdrant', 'Capacitor'],
    },
    {
      id: 'birdmember', name: 'Birdmember', kind: 'Private network for airline crews', claim: 'No signal. No lost message.',
      main: { from: '1 code', value: '3 apps', text: 'for iPhone, Android and web', note: 'One codebase makes all three.' },
      phases: ['Each pin is a message.', 'No signal: the messages wait.', 'The signal is back: all messages arrive.'], legend: 'The gap in the route is a place without a signal.',
      value: 'Pilots and cabin crew find colleagues in the same city and talk with them. If the connection stops, the app keeps the messages and sends them later.',
      part: 'I am the main developer of the iPhone, Android and web app and of the server.',
      did: [
        { what: 'Social network', text: 'Profiles, connections and search for colleagues in the same city.' },
        { what: 'Chats', text: 'Private and group messages that wait for the signal.' },
        { what: 'Paid membership', text: 'Native payments in the App Store and Google Play. The server checks each purchase.' },
        { what: 'Release', text: 'Builds for both stores, notifications and support requests.' },
      ],
      facts: [
        { from: '8,640', value: '15', text: 'database rows read to show 15 support requests', note: 'Measured in a model of the problem, not in the live app.' },
        { value: '3 s', text: 'to the first automatic retry of a message', note: 'By design. The next retries come after 10 and 30 seconds.' },
      ],
      stack: ['Angular 21', 'Ionic', 'Capacitor', 'Node.js', 'Socket.IO', 'PostgreSQL', 'Redis', 'StoreKit', 'Google Play Billing'],
    },
    {
      id: 'avg', name: 'AVG', kind: 'Lead automation for an architecture bureau', claim: 'From an ad to the team. No manual copies.',
      main: { from: '3 min', value: '0 min', text: 'of manual work for each request', note: 'Estimate: 8 fields, 15 seconds each, and one minute to find the contact and tell the team.' },
      phases: ['A person completes a form in an ad.', 'Odoo keeps the request.', 'The team gets a message in Telegram.'], legend: 'Three towers: Facebook, Odoo and Telegram.',
      value: 'A person completes a form in a Facebook ad. The request goes to Odoo, and the team gets a message in Telegram.',
      part: 'I designed and built the full path.',
      did: [
        { what: 'Request', text: 'Takes the form from the Facebook ad and corrects the fields.' },
        { what: 'CRM', text: 'Finds the contact in Odoo or makes a new one.' },
        { what: 'Second check', text: 'Finds requests that the chat did not get, and sends them again.' },
      ],
      facts: [
        { value: '3 min', text: 'to find a request that the chat did not get', note: 'By design. The check starts each minute and looks for requests older than two minutes.' },
        { value: '3', text: 'systems work as one: Facebook ads, Odoo and Telegram', note: 'Counted in the project.' },
      ],
      stack: ['n8n', 'JavaScript', 'Meta Lead Ads', 'Odoo', 'Telegram Bot API', 'Webhooks'],
    },
    {
      id: 'vidblysk', name: 'Vidblysk', kind: 'A full shell for Linux', claim: 'My own system shell, to the last button.',
      main: { from: 'Config files', value: '33 pages', text: 'of settings for daily changes', note: 'Counted in the code.' },
      phases: ['One window.', 'Three windows.', 'Five windows. One shell.'], legend: 'A model of a screen with a bar, windows and a dock.',
      value: 'A shell is all that a person sees and clicks in the system: the bar, the dock, widgets, settings, notifications and the lock screen.',
      part: 'I designed and built the shell on the base of end-4/dots-hyprland: my own design, components and settings.',
      did: [
        { what: 'Design system', text: 'One set of components for the full shell.' },
        { what: 'Settings', text: 'Pages in place of config files.' },
        { what: 'Glass', text: 'Shaders that bend light at the edge of a panel.' },
      ],
      facts: [
        { value: '274', text: 'files of interface components in the design system', note: 'Counted in the code. The same design also has versions for web and mobile.' },
        { value: '1', text: 'command installs the shell', note: 'By design, on a new Arch Linux system.' },
      ],
      stack: ['QML', 'Qt 6', 'C++', 'GLSL', 'Hyprland', 'Wayland', 'React Native', 'WebGL 2'],
      credit: 'Based on end-4/dots-hyprland (GPL-3.0).', link: { label: 'Vidblysk on GitHub', href: 'https://github.com/googlebume/vidblysk-arch' },
    },
  ],
  numbers: {
    title: 'A good system does less work.', intro: 'I measure, change one thing, and measure again.', next: 'Next number',
    items: [
      { from: '201', value: '2', text: 'database queries to load a list of 200 people', note: 'Perekonai. Local test, December 2026.' },
      { from: '16', value: '0', text: 'points of difference between two scores of the same call', note: 'Perekonai. Largest difference in ten calls, before the change.' },
      { from: '1.25', value: '0.3', text: 'seconds of fixed pause before the AI says hello', note: 'Voice call core. Values from the code.' },
    ],
  },
  more: {
    title: 'More work',
    items: [
      { name: 'SaaS templates: web and mobile', text: 'Two full bases for a new SaaS product. SaaS Template is for web platforms on React, with card payments. Mobile Template is for iOS and Android apps on React Native, with subscriptions through the App Store and Google Play. The two have organizations, roles, invitations, plans, an admin panel, analytics, an API, webhooks and a connector for AI assistants. Only the product itself is left to add.' },
      { name: 'Voice call core', text: 'The engine for AI calls in a browser and on the phone. 721 automatic tests passed. The code is public.', link: { label: 'See the code', href: 'https://github.com/googlebume/voice-call-core' } },
      { name: 'Connectors for AI assistants', text: 'An AI assistant can work with a bank, a phone system, Odoo, WhatsApp and a job site. 59 actions in five systems.' },
      { name: 'Telegram memory', text: 'The service saves approved work chats and changes voice messages into text. An AI assistant can search them.' },
      { name: 'Company knowledge base', text: 'Employees ask a question and get an answer from company documents and meetings. In a team, I worked on the meetings: the system takes Google Meet recordings from Fathom, finds the project and keeps private talks out.' },
    ],
  },
  method: { title: 'AI agents write code with me. I am responsible for the result.', text: ['I write the plan, set the rules and divide the work. AI agents write a large part of the code.', 'I test the result and decide what goes to the user. Thus one engineer can deliver a product for web, mobile and desktop.'] },
  path: {
    title: 'Experience',
    items: [
      { when: 'Now', what: 'Applic LLC and ToDo LTD', text: 'Full-stack engineer, 2 years of experience. AI voice products, mobile apps and business systems.' },
      { when: 'Before', what: 'Freelance', text: 'Independent projects for clients.' },
      { when: 'Before', what: 'INTITA hackathons', text: 'Team projects with a short deadline.' },
      { when: 'Community', what: 'NGO “Місце сили громади”', text: 'Civic work for the community.' },
      { when: 'Degree', what: 'Igor Sikorsky Kyiv Polytechnic Institute', text: 'Bachelor in Software Engineering, Faculty of Informatics and Computer Engineering.' },
      { when: 'Degree', what: 'Nizhyn Applied College, NUBiP of Ukraine', text: 'Professional Junior Bachelor in Computer Engineering.' },
    ],
  },
  tools: { title: 'Skills' },
  contact: {
    title: 'Your turn.', text: 'Tell me about your product or your team.',
    emailLabel: 'Email', phoneLabel: 'Phone', copy: 'Copy the address', copied: 'Copied', gmail: 'Write in Gmail', draft: { subject: 'A job for you', body: 'Hello Serhii,\n\nI am writing about…\n\n' },
    links: [
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/serhii-duzia-257809348/' }, { label: 'Telegram', href: 'https://t.me/googlebume' },
      { label: 'GitHub', href: 'https://github.com/googlebume' }, { label: 'Instagram', href: 'https://www.instagram.com/googlebume/' },
    ],
  },
};
