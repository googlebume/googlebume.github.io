import type { ProjectId } from './types';

/** Patterns that are in the code of each project: name, then the reason in one line */
type Row = [name: string, en: string, uk: string];
export const patterns: Record<ProjectId, Row[]> = {
  marichka: [
    ['Transactional outbox', 'Odoo can be down. No lead is lost.', 'Odoo може не працювати. Жоден лід не губиться.'],
    ['Dead-letter queue', 'An event that fails many times goes to a person.', 'Подію, яка багато разів не пройшла, бачить людина.'],
    ['Lease + claim token', 'A campaign continues after a crash and calls nobody two times.', 'Кампанія продовжується після збою й нікому не телефонує двічі.'],
    ['First-wins race', 'Two managers answer together. Only one gets the call.', 'Два менеджери відповіли разом. Дзвінок отримає один.'],
    ['Idempotency keys', 'A repeated webhook changes nothing.', 'Повторний вебхук нічого не змінює.'],
    ['Self-repairing parser', 'If a parser finds no price, AI writes it again.', 'Якщо парсер не бачить ціни, ШІ пише його заново.'],
  ],
  perekonai: [
    ['CQRS + hexagonal core', 'Go services keep the rules apart from the database and the network.', 'Go-сервіси тримають правила окремо від бази й мережі.'],
    ['FOR UPDATE SKIP LOCKED', 'PostgreSQL is the job queue. Workers do not wait for each other.', 'PostgreSQL працює як черга. Воркери не чекають один на одного.'],
    ['Advisory locks', 'Two requests cannot take the last free call seat.', 'Два запити не займуть останнє вільне місце для дзвінка.'],
    ['Singleflight', 'Many equal requests become one.', 'Багато однакових запитів стають одним.'],
    ['Content-addressed scores', 'SHA-256 of the full input: the same call, the same score.', 'SHA-256 від усіх вхідних даних: той самий дзвінок – та сама оцінка.'],
    ['OAuth 2.1 reuse detection', 'A stolen refresh token closes all its sessions.', 'Викрадений refresh-токен закриває всі свої сесії.'],
  ],
  birdmember: [
    ['Offline-first outbox', 'Messages wait on the phone and survive a restart.', 'Повідомлення чекають у телефоні й переживають перезапуск.'],
    ['Idempotent writes', 'UUID + partial UNIQUE index: a retry makes no copy.', 'UUID і частковий UNIQUE-індекс: повтор не створює копії.'],
    ['Clock offset', 'NTP idea: correct order with a wrong phone clock.', 'Ідея NTP: правильний порядок, навіть коли годинник телефона помиляється.'],
    ['Distributed lock', 'Redis + Lua: one job for the full cluster.', 'Redis і Lua: одне завдання на весь кластер.'],
    ['Purchase reconciliation', 'App, restore and store webhook give one subscription.', 'Застосунок, відновлення й вебхук магазину дають одну підписку.'],
  ],
  avg: [
    ['Reconciliation loop', 'A timer finds what the webhook lost.', 'Таймер знаходить те, що загубив вебхук.'],
    ['Tolerant reader', 'A new question in the ad form breaks nothing.', 'Нове питання в рекламній формі нічого не ламає.'],
    ['Upsert by natural key', 'One phone number, one contact.', 'Один номер телефону – один контакт.'],
  ],
  vidblysk: [
    ['Closed-form springs', 'The exact solution of the oscillator. The same speed at 60 and 144 Hz.', 'Точний розв’язок рівняння коливань. Однакова швидкість на 60 і 144 Гц.'],
    ['Compositor-side lens', 'GLSL bends the pixels that a client cannot read.', 'GLSL заломлює пікселі, які клієнт не може прочитати.'],
    ['OffscreenCanvas worker', 'GPU readback does not stop the page.', 'Читання з GPU не зупиняє сторінку.'],
    ['Shared atomic cancel', 'A late cancel cannot write to freed memory.', 'Пізнє скасування не пише у звільнену пам’ять.'],
  ],
};
