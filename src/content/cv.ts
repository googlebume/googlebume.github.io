import type { Lang } from './types';

/**
 * The text of the PDF. It is not the text of the page: a recruiter reads it in seconds and a parser reads it line by line.
 * Rules: each number has a basis in `en.ts`/`uk.ts`, a benchmark is called a benchmark, team work is called team work, no hidden text.
 * `**text**` makes bold text.
 */
export interface CvProject { name: string; kind: string; points: string[]; stack: string }
export interface Cv {
  name: string; title: string; summary: string;
  /** City and work format, for example `Kyiv, Ukraine · Remote`. Recruiters filter by it. Empty: not shown */ place: string;
  heads: { summary: string; work: string; open: string; skills: string; study: string; languages: string; stack: string };
  /** `when` must be `MM/YYYY – Present` when the months are known */
  jobs: { title: string; company?: string; when: string; projects: CvProject[]; text?: string }[];
  open: { name: string; text: string; url: string }[];
  skills: { name: string; list: string }[];
  study: { degree: string; school: string; when?: string }[];
  languages: string;
}

export const cv: Record<Lang, Cv> = {
  en: {
    name: 'Serhii Duzia', title: 'Full-Stack Engineer', place: 'Kyiv, Ukraine (remote)',
    summary: 'Mid-level full-stack engineer with **2 years of experience** in **TypeScript, React, Node.js, Python and Go**. I specialise in real-time **voice AI** and take products from architecture to release on web, iOS and Android.',
    heads: { summary: 'Summary', work: 'Work Experience', open: 'Open Source', skills: 'Skills', study: 'Education', languages: 'Languages', stack: 'Stack' },
    jobs: [
      {
        title: 'Full-Stack Engineer', company: 'Applic LLC, ToDo LTD', when: '02/2024 – Present',
        projects: [
          {
            name: 'Marichka', kind: 'AI assistant that answers customers in chats', stack: 'Python, FastAPI, LiveKit, Gemini Live, SIP, MongoDB, Redis, Next.js',
            points: [
              'Co-developed an **AI chat assistant** that answers customers about products and services, using data scraped from the client’s website or taken from a CRM (Odoo); built in a team, with MCP connectors for setup.',
              'Also co-developed the AI voice calls, which work at a pace of **1,000 cold leads in 5 working days**; by hand it took 3–4 months.',
            ],
          },
          {
            name: 'Perekonai', kind: 'AI voice trainer for sales teams', stack: 'React, TypeScript, Go, Python, LiveKit, OpenAI Realtime, PostgreSQL, Qdrant, Capacitor',
            points: [
              '**Built the full product**, from microservice architecture to release: live AI calls in the browser and by phone, call scoring, an AI coach, answers from company documents (RAG) and paid subscriptions.',
              'Cut the queries that load a 200-person list **from 201 to 2** (local benchmark).',
              'Cut server memory during 50 simultaneous sign-ins **from 3.3 GB to 300 MB** (local load test).',
            ],
          },
          {
            name: 'Birdmember', kind: 'private social network for airline crews', stack: 'Angular, Ionic, Capacitor, Node.js, Socket.IO, PostgreSQL, Redis',
            points: [
              '**Main developer** of the server and of the iOS, Android and web apps, all built from one codebase.',
              'Built offline-tolerant chat with automatic retries and in-app purchases with server-side checks (StoreKit, Google Play Billing).',
            ],
          },
          {
            name: 'AVG', kind: 'lead automation for an architecture bureau', stack: 'n8n, JavaScript, Meta Lead Ads, Odoo, Telegram Bot API, Webhooks',
            points: ['Designed and built the path from a Facebook ad form to Odoo CRM and Telegram; missed requests are found and resent **within 3 minutes**.'],
          },
        ],
      },
      { title: 'Freelance Developer', when: 'Earlier', projects: [], text: 'Independent projects for clients.' },
    ],
    open: [
      { name: 'voice-call-core', text: 'engine for AI calls in the browser and by phone, covered by **721 automated tests**.', url: 'https://github.com/googlebume/voice-call-core' },
      { name: 'Vidblysk', text: 'desktop shell for Linux in QML, Qt 6 and C++, based on end-4/dots-hyprland.', url: 'https://github.com/googlebume/vidblysk-arch' },
    ],
    skills: [
      { name: 'Languages', list: 'TypeScript, JavaScript, Python, Go, SQL' },
      { name: 'Frontend and mobile', list: 'React, Next.js, Angular, Tailwind CSS, React Native, Ionic, Capacitor' },
      { name: 'Backend and data', list: 'Node.js, NestJS, FastAPI, WebSocket, PostgreSQL, MongoDB, Redis' },
      { name: 'AI and voice', list: 'LLM, AI agents, RAG, MCP, OpenAI API, Claude API, Gemini Live, LiveKit, WebRTC, SIP' },
      { name: 'DevOps and testing', list: 'Docker, GitHub Actions, Linux, Vitest, Playwright, pytest' },
    ],
    study: [
      { degree: 'Bachelor in Software Engineering', school: 'Igor Sikorsky Kyiv Polytechnic Institute' },
      { degree: 'Professional Junior Bachelor in Computer Engineering', school: 'Nizhyn Applied College, NUBiP of Ukraine' },
    ],
    languages: 'English (B2), Ukrainian (native)',
  },
  uk: {
    name: 'Сергій Дузя', title: 'Full-Stack Engineer', place: 'Київ, віддалено',
    summary: 'Middle full-stack інженер із **2 роками досвіду**: **TypeScript, React, Node.js, Python і Go**. Спеціалізуюся на **голосовому ШІ** в реальному часі та веду продукти від архітектури до релізу у вебі, на iOS та Android.',
    heads: { summary: 'Про мене', work: 'Досвід роботи', open: 'Open Source', skills: 'Навички', study: 'Освіта', languages: 'Мови', stack: 'Стек' },
    jobs: [
      {
        title: 'Full-Stack Engineer', company: 'Applic LLC, ToDo LTD', when: '02/2024 – дотепер',
        projects: [
          {
            name: 'Marichka', kind: 'ШІ-асистентка, яка відповідає клієнтам у чатах', stack: 'Python, FastAPI, LiveKit, Gemini Live, SIP, MongoDB, Redis, Next.js',
            points: [
              'У команді розробляв **ШІ-асистентку для чатів**: вона відповідає клієнтам про товари й послуги за даними, зібраними скрапером із сайту або взятими з CRM (Odoo). Налаштування через MCP-конектори.',
              'Також розробляв голосові дзвінки ШІ: темп – **1000 холодних лідів за 5 робочих днів**, вручну на це йшло 3–4 місяці.',
            ],
          },
          {
            name: 'Perekonai', kind: 'голосовий ШІ-тренажер для відділів продажу', stack: 'React, TypeScript, Go, Python, LiveKit, OpenAI Realtime, PostgreSQL, Qdrant, Capacitor',
            points: [
              '**Зробив увесь продукт** від мікросервісної архітектури до релізу: живі дзвінки з ШІ у браузері й телефоном, оцінювання розмов, ШІ-наставник, відповіді з документів компанії (RAG), платні підписки.',
              'Зменшив кількість запитів до бази для списку з 200 людей **з 201 до 2** (локальний тест).',
              'Зменшив пам’ять сервера під час 50 одночасних входів **із 3,3 ГБ до 300 МБ** (локальний тест навантаження).',
            ],
          },
          {
            name: 'Birdmember', kind: 'приватна соцмережа для авіаекіпажів', stack: 'Angular, Ionic, Capacitor, Node.js, Socket.IO, PostgreSQL, Redis',
            points: [
              '**Основний розробник** сервера та застосунків для iOS, Android і вебу, які збираються з одного коду.',
              'Зробив чати, що переживають втрату зв’язку, і покупки в застосунку з перевіркою на сервері (StoreKit, Google Play Billing).',
            ],
          },
          {
            name: 'AVG', kind: 'автоматизація заявок для архітектурного бюро', stack: 'n8n, JavaScript, Meta Lead Ads, Odoo, Telegram Bot API, Webhooks',
            points: ['Спроєктував і зробив шлях від форми у Facebook до Odoo CRM і Telegram; пропущені заявки система знаходить і надсилає знову **за 3 хвилини**.'],
          },
        ],
      },
      { title: 'Freelance Developer', when: 'Раніше', projects: [], text: 'Самостійні проєкти для клієнтів.' },
    ],
    open: [
      { name: 'voice-call-core', text: 'рушій для ШІ-дзвінків у браузері й телефоном, **721 автоматичний тест**.', url: 'https://github.com/googlebume/voice-call-core' },
      { name: 'Vidblysk', text: 'оболонка для Linux на QML, Qt 6 і C++, на базі end-4/dots-hyprland.', url: 'https://github.com/googlebume/vidblysk-arch' },
    ],
    skills: [
      { name: 'Мови програмування', list: 'TypeScript, JavaScript, Python, Go, SQL' },
      { name: 'Frontend і mobile', list: 'React, Next.js, Angular, Tailwind CSS, React Native, Ionic, Capacitor' },
      { name: 'Backend і дані', list: 'Node.js, NestJS, FastAPI, WebSocket, PostgreSQL, MongoDB, Redis' },
      { name: 'ШІ та голос', list: 'LLM, AI agents, RAG, MCP, OpenAI API, Claude API, Gemini Live, LiveKit, WebRTC, SIP' },
      { name: 'DevOps і тестування', list: 'Docker, GitHub Actions, Linux, Vitest, Playwright, pytest' },
    ],
    study: [
      { degree: 'Бакалавр інженерії програмного забезпечення', school: 'КПІ ім. Ігоря Сікорського' },
      { degree: 'Фаховий молодший бакалавр з комп’ютерної інженерії', school: 'Ніжинський фаховий коледж НУБіП України' },
    ],
    languages: 'Англійська (B2), українська (рідна)',
  },
};
