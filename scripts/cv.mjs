// Makes public/cv/*.pdf and public/img/og.jpg. Run: pnpm cv. The picture needs the dev server on port 5180; `pnpm cv --pdf` makes only the PDFs.
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { cv } from '../src/content/cv.ts';
import { en } from '../src/content/en.ts';

const root = new URL('../', import.meta.url), file = (p) => fileURLToPath(new URL(p, root)), b64 = async (p) => (await readFile(new URL(p, root))).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), rich = (s) => esc(s).replace(/[\p{L}\d]+(-[\p{L}\d]+)+/gu, '<span class="whole">$&</span>').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
// Static copies of Geologica: Chrome writes variable and CFF fonts as Type 3 glyphs, not as a usual TrueType font
const faces = (await Promise.all([400, 700].flatMap((w) => [['latin', ''], ['cyrillic', ';unicode-range:U+0400-045F,U+0490-0491']].map(async ([set, range]) =>
  `@font-face{font-family:F;src:url(data:font/woff2;base64,${await b64(`assets/fonts/geologica-${set}-${w}.woff2`)});font-weight:${w}${range}}`)))).join('');
const link = (href) => `<a href="${href}">${esc(href.replace(/^(https:\/\/(www\.)?|mailto:)/, '').replace(/\/$/, ''))}</a>`;
const profile = (name) => link(en.contact.links.find((l) => l.label === name).href);
const list = (points) => `<ul>${points.map((x) => `<li>${rich(x)}</li>`).join('')}</ul>`;
const project = (c, p) => `<h4>${esc(p.name)} <span>– ${esc(p.kind)}</span></h4>${list(p.points)}<p class="stack">${esc(c.heads.stack)}: ${esc(p.stack)}</p>`;
const job = (c, j) => `<h3>${esc(j.title)}${j.company ? `, ${esc(j.company)}` : ''} <span>| ${esc(j.when)}</span></h3>${j.text ? `<p>${rich(j.text)}</p>` : ''}${j.projects.map((p) => project(c, p)).join('')}`;
// One column, usual headings, no photo, no tables: people scan it from the top, parsers read it in the same order
const html = (lang, c) => `<!doctype html><html lang="${lang}"><meta charset="utf-8"><title>${esc(`${c.name} – ${c.title} – CV`)}</title><style>
${faces}
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}html{font-size:10pt}body{font:400 1rem/1.36 F;font-variant-ligatures:none;color:#1c1016;width:210mm;height:297mm;padding:11mm 15mm}
h1{font:700 2.5rem/1 F;letter-spacing:-.02em}.title{font-size:1.4rem;font-weight:700;color:#8a1746;margin:.25rem 0 .35rem}a{color:inherit;text-decoration:none}
h2{font:700 1.12rem/1.2 F;color:#8a1746;border-bottom:.75pt solid #8a1746;padding-bottom:.15rem;margin:.75rem 0 .35rem}h3{font:700 1.08rem/1.3 F}h4{font:700 1rem/1.3 F;margin-top:.42rem}h3 span,h4 span{font-weight:400}
.stack+h3{margin-top:.5rem}.whole,a{white-space:nowrap}ul{padding-left:1.1em}strong{font-weight:700}.stack{color:#55474e;font-size:.93rem}</style>
<h1>${esc(c.name)}</h1><p class="title">${esc(c.title)}</p>
<p>${[c.place && esc(c.place), link('mailto:duzasergej@gmail.com'), '<a href="tel:+380673874243">+380 67 387 4243</a>', profile('Telegram')].filter(Boolean).join(' | ')}</p><p>${profile('LinkedIn')} | ${profile('GitHub')}</p>
<h2>${esc(c.heads.summary)}</h2><p>${rich(c.summary)}</p>
<h2>${esc(c.heads.work)}</h2>${c.jobs.map((j) => job(c, j)).join('')}
<h2>${esc(c.heads.open)}</h2>${c.open.map((o) => `<p><strong>${esc(o.name)}</strong> – ${rich(o.text)} ${link(o.url)}</p>`).join('')}
<h2>${esc(c.heads.skills)}</h2>${c.skills.map((s) => `<p><strong>${esc(s.name)}:</strong> ${esc(s.list)}</p>`).join('')}
<h2>${esc(c.heads.study)}</h2>${c.study.map((s) => `<p><strong>${esc(s.degree)}</strong>, ${esc(s.school)}${s.when ? ` | ${esc(s.when)}` : ''}</p>`).join('')}
<h2>${esc(c.heads.languages)}</h2><p>${esc(c.languages)}</p></html>`;

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/usr/bin/google-chrome-stable', args: ['--use-angle=gl', '--enable-gpu', '--ignore-gpu-blocklist'] });
await mkdir(file('public/cv/'), { recursive: true });
await Promise.all([
  ...Object.entries(cv).map(async ([lang, c]) => {
    const p = await browser.newPage(); await p.setContent(html(lang, c)); await p.evaluate(() => document.fonts.ready);
    // Always one page: the text gets smaller down to 9pt. If it is still too long, stop: cut the text, not the size
    const size = await p.evaluate(() => {
      const end = document.body.getBoundingClientRect().bottom - parseFloat(getComputedStyle(document.body).paddingBottom);
      for (let pt = 10; pt >= 9; pt -= 0.1) { document.documentElement.style.fontSize = `${pt}pt`; if (document.body.lastElementChild.getBoundingClientRect().bottom <= end) return pt; }
      return 0;
    });
    if (!size) throw new Error(`CV ${lang}: the text does not fit on one page at 9pt. Make src/content/cv.ts shorter.`);
    console.log(`CV ${lang}: one page, ${size.toFixed(1)}pt`);
    await p.pdf({ path: file(`public/cv/serhii-duzia-cv-${lang}.pdf`), preferCSSPageSize: true, printBackground: true, tagged: true });
  }),
  process.argv.includes('--pdf') || (async () => {
    // The picture for social networks is a photo of the real page
    const p = await browser.newPage({ viewport: { width: 1200, height: 630 } }); await p.goto('http://localhost:5180/'); await p.addStyleTag({ content: '.top,.actions{display:none!important}.hero h1{font-size:140px!important}.role{font-size:38px!important;margin-top:10px!important}.hero .lead{font-size:25px!important;margin-top:0!important}' });
    await p.waitForTimeout(4000); await p.screenshot({ path: file('public/img/og.jpg'), type: 'jpeg', quality: 84 });
  })(),
]);
await browser.close();
