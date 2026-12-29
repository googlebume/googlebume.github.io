import { defineConfig, runnerImport, type Plugin, type ViteDevServer } from 'vite';
import { resolve } from 'node:path';

type Page = { renderPage(html: string, lang: 'en' | 'uk'): string };
/** Puts the full text of the page into the HTML, thus it is readable without JavaScript */
const prerender = (): Plugin => {
  let server: ViteDevServer | undefined;
  return {
    name: 'prerender',
    configureServer(s) { server = s; },
    transformIndexHtml: { order: 'post', handler: async (html, ctx) => {
      // The page is not a static import: a change of the text must reload the page, and not restart the server
      const page = server ? ((await server.ssrLoadModule('/src/page.ts')) as Page) : (await runnerImport<Page>(resolve(import.meta.dirname, 'src/page.ts'))).module;
      const lang = ctx.path.startsWith('/uk') ? 'uk' : 'en', out = page.renderPage(html, lang);
      // main.ts imports the text of one language: load it together with main.ts, and not after it
      const text = Object.values(ctx.bundle ?? {}).find((f) => f.type === 'chunk' && f.facadeModuleId?.endsWith(`/content/${lang}.ts`));
      return text ? out.replace('</head>', `<link rel="modulepreload" crossorigin href="/${text.fileName}">\n</head>`) : out;
    } },
    handleHotUpdate({ file, server: s }) { if (/\/src\/(page|content\/|lib\/html)/.test(file)) { s.moduleGraph.invalidateAll(); s.ws.send({ type: 'full-reload' }); return []; } return undefined; },
  };
};
export default defineConfig({
  plugins: [prerender()],
  build: { target: 'es2022', assetsInlineLimit: 0, rolldownOptions: { input: { en: resolve(import.meta.dirname, 'index.html'), uk: resolve(import.meta.dirname, 'uk/index.html') } } },
});
