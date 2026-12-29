# Serhii Duzia, portfolio

**[googlebume.github.io](https://googlebume.github.io)** · [Українською](https://googlebume.github.io/uk/)

A bed of thousands of 3D pins behind the page builds a new sculpture for each project while you scroll. TypeScript, Vite and raw WebGL 2, without a 3D library or a UI framework. The full text is in the HTML, so the page also works without JavaScript or WebGL.

| Place | What is there |
|---|---|
| `src/field` | The pins: grid, springs, camera, renderer and shaders |
| `src/chapters` | One sculpture for each project |
| `src/ui` | The motion of buttons, links and the disclosure, ported from my own kit, Vidblysk UI |
| `src/content` | The texts in English and Ukrainian, and the CV |
| `scripts/cv.mjs` | Makes the one-page PDF of the CV |

```sh
pnpm install
pnpm dev
pnpm build
pnpm publish:page
```

`pnpm publish:page` builds the page and puts it on GitHub Pages.
