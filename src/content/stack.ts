/** A group of technologies. The names are the same in both languages, only the group label changes */
export interface Tech { en: string; uk: string; list: string[] }
const g = (en: string, uk: string, list: string): Tech => ({ en, uk, list: list.split(', ') });

/** Every tool from all repositories, on the disk and on GitHub */
export const tools: Tech[] = [
  g('Languages', 'Мови', 'TypeScript, JavaScript, Go, Python, SQL, QML, GLSL, C++, Swift, Java, Bash, Lua, HTML, CSS, SCSS'),
  g('Web', 'Веб', 'React, Next.js, Angular, Vite, Tailwind CSS, Radix UI, TanStack Query, Redux Toolkit, React Router, React Hook Form, RxJS, Angular Material, GSAP, Framer Motion, Recharts, WebGL 2, Webpack, PWA'),
  g('Mobile', 'Мобільні', 'Capacitor, Ionic, React Native, Expo, Skia, Reanimated, iOS, Android, Xcode, Gradle, App Store Connect, Google Play Console'),
  g('Desktop', 'Десктоп', 'Qt 6, Qt Quick, Quickshell, Hyprland, Wayland, D-Bus, systemd, PipeWire, CMake, Arch Linux'),
  g('Server', 'Сервер', 'Node.js, NestJS, Express, Fastify, FastAPI, Pydantic, GORM, gRPC, Protocol Buffers, Socket.IO, WebSocket, grammY, OpenAPI, OAuth 2.1, JWT, Zod'),
  g('Data', 'Дані', 'PostgreSQL, MongoDB, Redis, Qdrant, SQLite, IndexedDB, Prisma, Drizzle, Sequelize, SQLAlchemy, Alembic, Convex, Cloudflare R2, S3'),
  g('Voice and AI', 'Голос і ШІ', 'LiveKit, WebRTC, SIP, Gemini Live, OpenAI Realtime, OpenAI API, Claude API, Silero VAD, MCP, RAG, LangGraph, LangChain, AI agents'),
  g('Cloud and delivery', 'Хмара й запуск', 'Docker, Docker Swarm, GitHub Actions, Dokploy, Traefik, nginx, PM2, Fly.io, Vercel, Cloudflare, Google Cloud, Firebase, Linux'),
  g('Payments and business', 'Оплата й бізнес', 'n8n, Odoo ERP, Meta Lead Ads, WayForPay, StoreKit, Google Play Billing, Google Analytics, Google Calendar API, Telegram Bot API, WhatsApp, Instagram, Messenger, Viber'),
  g('Quality', 'Якість', 'Vitest, Jest, Playwright, Testing Library, pytest, Jasmine, Karma, Ruff, mypy, oxlint, ESLint, Steiger, govulncheck, Qt Test'),
  g('Architecture', 'Архітектура', 'Hexagonal architecture, Microservices, Micro-frontends, Monorepo, CQRS, Feature-Sliced Design'),
  g('Study projects', 'Навчальні проєкти', 'Kotlin, Jetpack Compose, Dart, Flutter, Assembly'),
];

/** The tools of daily work. The page shows them larger */
export const mainTools = new Set('TypeScript, Go, Python, QML, React, Next.js, Angular, Capacitor, React Native, Qt 6, Node.js, NestJS, FastAPI, PostgreSQL, MongoDB, Redis, LiveKit, Gemini Live, OpenAI Realtime, MCP, Docker, GitHub Actions, n8n, Odoo ERP, Vitest, Hexagonal architecture'.split(', '));

/** Names that are usual words, and not trade marks */
export const ukNames: Record<string, string> = {
  'AI agents': 'ШІ-агенти', 'Hexagonal architecture': 'Гексагональна архітектура', Microservices: 'Мікросервіси', 'Micro-frontends': 'Мікрофронтенди', Monorepo: 'Монорепозиторій', Webhooks: 'Вебхуки',
};
