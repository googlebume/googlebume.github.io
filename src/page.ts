import { en } from './content/en';
import { uk } from './content/uk';
import type { Content, Fact, Lang, Project } from './content/types';
import { patterns } from './content/patterns';
import { mainTools, tools, ukNames } from './content/stack';
import { esc, map } from './lib/html';

export type { Lang };
/** Previews in messengers and search engines need full addresses */
const site = 'https://googlebume.github.io';
const phone = { href: 'tel:+380673874243', text: '+380 67 387 4243' }, mail = 'duzasergej@gmail.com';
/** Ukrainian and English: a short word stays with the next word */
const t = (s: string): string => esc(s).replace(/(^|[\s(«“])([\p{L}]{1,2}) (?=\S)/gu, '$1$2\u00a0').replace(/ –/g, '\u00a0–').replace(/(\d) (?=\p{L})/gu, '$1\u00a0');

const head = (c: Content): string => `<title>${esc(c.meta.title)}</title>
<meta name="description" content="${esc(c.meta.description)}">
<meta name="theme-color" content="#abaeb3">
<meta property="og:type" content="profile"><meta property="og:title" content="${esc(c.meta.title)}"><meta property="og:description" content="${esc(c.meta.description)}"><meta property="og:image" content="${site}/img/og.jpg"><meta property="og:url" content="${site}${c.lang === 'en' ? '/' : '/uk/'}"><meta name="twitter:card" content="summary_large_image"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<script>document.documentElement.classList.add('js',window.WebGL2RenderingContext?'field-wait':'field-off');if(window.WebGL2RenderingContext)for(const f of[innerWidth*devicePixelRatio<900?'portrait-s':'portrait','portrait-depth'])document.head.append(Object.assign(document.createElement('link'),{rel:'preload',as:'fetch',crossOrigin:'anonymous',href:'/field/'+f+'.webp'}))</script>
${map(['latin', ...(c.lang === 'uk' ? ['cyrillic'] : [])], (f) => `<link rel="preload" href="/fonts/geologica-${f}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>`)}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" hreflang="${c.meta.otherLang}" href="${site}${c.meta.otherHref}"><link rel="alternate" hreflang="${c.lang}" href="${site}${c.lang === 'en' ? '/' : '/uk/'}"><link rel="canonical" href="${site}${c.lang === 'en' ? '/' : '/uk/'}">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: c.hero.name, jobTitle: c.hero.role, email: `mailto:${mail}`, alumniOf: ['Igor Sikorsky Kyiv Polytechnic Institute', 'Nizhyn Applied College, NUBiP of Ukraine'], sameAs: c.contact.links.map((l) => l.href) }).replace(/</g, '\\u003c')}</script>`;

/** After a change of the language the page opens at the same place, before the first picture. main.ts writes the place */
const restore = `try{const s=JSON.parse(sessionStorage.at||'0');delete sessionStorage.at;if(s){const r=document.querySelectorAll('.opening,.plate,.sheet>section,.contact')[s[0]].getBoundingClientRect();scrollTo({top:r.top+scrollY+s[1]*r.height-innerHeight/2,behavior:'instant'})}}catch{}`;

/** A new letter with a draft: for the mail program, and for Gmail in the browser */
const letter = (c: Content): { app: string; gmail: string } => { const s = encodeURIComponent(c.contact.draft.subject), b = encodeURIComponent(c.contact.draft.body); return { app: `mailto:${mail}?subject=${s}&amp;body=${b}`, gmail: `https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=${mail}&amp;su=${s}&amp;body=${b}` }; };

const header = (c: Content): string => `<a class="skip" href="#main">${esc(c.meta.skip)}</a>
<header class="top"><nav aria-label="${esc(c.nav.label)}"><a href="#path">${esc(c.nav.path)}</a><a href="#tools">${esc(c.nav.tools)}</a><button type="button" class="work" popovertarget="work" data-to="#marichka">${esc(c.nav.work)}</button></nav><div class="menu" id="work" popover><ul class="menu-panel" aria-label="${esc(c.nav.work)}">${map(c.projects, (p) => `<li><a class="liquid" href="#${p.id}"><i class="ground-${p.id}" aria-hidden="true"></i><span><b>${esc(p.name)}</b> <span class="kind">${t(p.kind)}</span></span></a></li>`)}</ul></div><button type="button" class="sound" aria-pressed="true" title="${esc(c.nav.sound)}" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5V5.500L7.5 9.5z"/><path class="wave" pathLength="1" d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path class="wave" pathLength="1" d="M18 6.500a7.8 7.8 0 0 1 0 11"/><path class="mute" pathLength="1" d="m16 9.5 5 5m0-5-5 5"/></svg><span class="sr">${esc(c.nav.sound)}</span></button><a class="lang" href="${c.meta.otherHref}" hreflang="${c.meta.otherLang}" lang="${c.meta.otherLang}" aria-label="${esc(c.meta.other)}">${esc(c.meta.otherShort)}</a><a class="to-contact liquid" href="#contact">${esc(c.nav.contact)}</a></header>`;

const hero = (c: Content): string => `<section class="chapter hero" id="top" data-scene="hero" aria-labelledby="name"><div class="opening"><div class="stay">
<picture class="hero-photo"><source type="image/avif" srcset="/img/half-560.avif 560w, /img/half-900.avif 900w" sizes="(max-width: 56.24rem) 100vw, 50vw"><img src="/img/half-900.jpg" loading="lazy" width="900" height="1199" alt="${esc(c.hero.photoAlt)}"></picture>
<div class="say"><h1 id="name">${map(c.hero.name.split(' '), (w) => `<span>${esc(w)}</span> `)}</h1><p class="role">${esc(c.hero.role)}, <span>${t(c.hero.years)}</span></p><p class="lead">${t(c.hero.lead)}</p><p class="result"><strong>${t(c.hero.result.value)}</strong> ${t(c.hero.result.text)}</p>
<p class="actions"><a class="button liquid" href="${letter(c).gmail}" data-app="${letter(c).app}" target="_blank" rel="noopener">${esc(c.hero.write)}</a><a class="button second liquid" href="/cv/serhii-duzia-cv-${c.lang}.pdf" download>${esc(c.hero.cv)}</a></p></div></div></div></section>`;

const change = (c: Content, f: Fact): string => `${f.from ? `<span class="from"><span class="sr">${esc(c.labels.before)}: </span>${t(f.from)}</span> <span class="arrow" aria-hidden="true">→</span> <span class="sr">${esc(c.labels.after)}: </span>` : ''}<strong>${t(f.value)}</strong>`;
const fact = (c: Content, f: Fact): string => `<li><p class="change">${change(c, f)}</p><p class="fact-text">${t(f.text)}</p><p class="note">${t(f.note)}</p></li>`;

const engineers = (c: Content, p: Project): string => `<details class="tech"><summary class="liquid">${esc(c.labels.engineers)}</summary><div class="tech-body"><div><dl class="patterns">${map(patterns[p.id], ([name, en, uk]) => `<div><dt>${esc(name)}</dt><dd>${t(c.lang === 'uk' ? uk : en)}</dd></div>`)}</dl><p class="used"><b>${esc(c.labels.stack)}:</b> ${esc(p.stack.join(', '))}</p></div></div></details>`;

/** The lines that change while the sculpture changes. src/chapters/<id>.ts selects the line */
const phases = (p: Project): string => (p.phases ? `<div class="live"><ol class="phases">${map(p.phases, (x, i) => `<li${i ? '' : ' class="is-on"'}>${t(x)}</li>`)}</ol><p class="note">${t(p.legend ?? '')}</p></div>` : '');
const project = (c: Content, p: Project): string => `<article class="chapter project" id="${p.id}" data-scene="${p.id}" aria-labelledby="${p.id}-title"><div class="opening"><div class="stay"><div class="say">
<header class="name"><h2 id="${p.id}-title" data-split>${esc(p.name)}</h2><p>${t(p.kind)}</p></header><p class="claim">${t(p.claim)}</p>
<div class="main"><p class="change">${change(c, p.main)}</p><p class="fact-text">${t(p.main.text)}</p></div>${phases(p)}</div></div></div>
<div class="plate"><p class="value">${t(p.value)}</p><h3>${esc(c.labels.part)}</h3><p>${t(p.part)}</p><dl class="did">${map(p.did, (d) => `<div><dt>${t(d.what)}</dt><dd>${t(d.text)}</dd></div>`)}</dl><h3>${esc(c.labels.numbers)}</h3><ul class="facts">${map(p.facts, (f) => fact(c, f))}</ul>
${p.link ? `<p><a href="${p.link.href}">${esc(p.link.label)}</a></p>` : ''}${p.credit ? `<p class="note">${esc(p.credit)}</p>` : ''}${engineers(c, p)}</div></article>`;

const numbers = (c: Content): string => `<section class="chapter numbers" id="numbers" data-scene="numbers" aria-labelledby="numbers-title"><div class="opening"><div class="stay"><div class="say"><h2 id="numbers-title" data-split>${t(c.numbers.title)}</h2><p class="lead">${t(c.numbers.intro)}</p></div>
<ol class="reading">${map(c.numbers.items, (f, i) => `<li data-item="${i}"${i ? '' : ' class="is-on"'}><p class="change">${change(c, f)}</p><p class="fact-text">${t(f.text)}</p><p class="note">${t(f.note)}</p></li>`)}</ol></div></div></section>`;

const toolName = (c: Content, x: string): string => esc((c.lang === 'uk' && ukNames[x]) || x);
/** Directly after the hero: the experience and the tools, thus a recruiter finds them first */
const profile = (c: Content): string => { const lang = c.brief.items.at(-1)!; return `<div class="chapter profile"><div class="sheet">
<section id="path" aria-labelledby="path-title"><h2 id="path-title">${esc(c.path.title)}</h2><ol class="path">${map([...c.path.items, { when: lang.term, what: lang.text, text: '' }], (i) => `<li><p class="when">${esc(i.when)}</p><h3>${t(i.what)}</h3><p>${t(i.text)}</p></li>`)}</ol></section>
<section id="tools" aria-labelledby="tools-title"><h2 id="tools-title">${esc(c.tools.title)}</h2><dl class="kit">${map(tools, (g) => { const main = g.list.filter((x) => mainTools.has(x)), rest = g.list.filter((x) => !mainTools.has(x)); return `<div><dt>${esc(g[c.lang])}</dt><dd>${main.length ? `<b>${main.map((x) => toolName(c, x)).join(', ')}</b>` : ''}${rest.length ? `<span>${rest.map((x) => toolName(c, x)).join(', ')}</span>` : ''}</dd></div>`; })}</dl></section></div></div>`; };
const about = (c: Content): string => `<div class="chapter about"><div class="sheet">
<section aria-labelledby="more-title"><h2 id="more-title">${esc(c.more.title)}</h2><ul class="more">${map(c.more.items, (m) => `<li><h3>${esc(m.name)}</h3><p>${t(m.text)}${m.link ? ` <a href="${m.link.href}">${esc(m.link.label)}</a>` : ''}</p></li>`)}</ul></section>
<section aria-labelledby="method-title" class="method"><h2 id="method-title" data-split>${t(c.method.title)}</h2><div>${map(c.method.text, (x) => `<p>${t(x)}</p>`)}</div></section></div></div>`;

const contact = (c: Content): string => `<footer class="chapter contact" id="contact" data-scene="contact" aria-labelledby="contact-title"><div class="say"><h2 id="contact-title" data-split>${t(c.contact.title)}</h2><p class="lead">${t(c.contact.text)}</p>
<address><p><span>${esc(c.contact.emailLabel)}</span><a class="big" href="${letter(c).app}">${mail}</a><span class="mail"><button type="button" class="link" data-copy="${mail}" data-copied="${esc(c.contact.copied)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="sheets" d="M7.5 7.5h9v9h-9zM12.5 4.5v-1h-9v9h1"/><path class="tick" pathLength="1" d="m4 10.5 4 4 8-9"/></svg><span class="swap"><span>${esc(c.contact.copy)}</span><span aria-hidden="true">${esc(c.contact.copied)}</span></span></button><span class="sr" aria-live="polite"></span><a class="link" href="${letter(c).gmail}" target="_blank" rel="noopener">${esc(c.contact.gmail)}</a></span></p><p><span>${esc(c.contact.phoneLabel)}</span><a class="big" href="${phone.href}">${phone.text.replace(/ /g, '\u00a0')}</a></p><ul>${map(c.contact.links, (l) => `<li><a href="${l.href}">${esc(l.label)}</a></li>`)}</ul></address></div></footer>`;

export function renderPage(html: string, lang: Lang): string {
  const c = lang === 'uk' ? uk : en;
  return html.replace('%lang%', lang).replace('<!--head-->', () => head(c)).replace('<!--app-->', () => `<canvas id="field" aria-hidden="true"></canvas>${header(c)}<main id="main">${hero(c)}${profile(c)}${map(c.projects, (p) => project(c, p))}${numbers(c)}${about(c)}</main>${contact(c)}<script>${restore}</script>`);
}
