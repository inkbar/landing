# Loading assets

> For agents: the full Inkbar documentation index is at https://inkbar.dev/pr-preview/pr-100/llms.txt. Every docs page is also available as Markdown: replace the trailing slash with `.md`, so https://inkbar.dev/pr-preview/pr-100/docs/quickstart/ becomes https://inkbar.dev/pr-preview/pr-100/docs/quickstart.md.

Serve Inkbar's engine, fallback fonts and form script sandbox with the Vite plugin or from your own server.

Inkbar loads its own files at runtime: the engine's binary and worker, which read and draw every file, fallback fonts for text a file does not embed, and the sandbox that runs a form's scripts. It loads them from URLs you pass as the `assets` option. The option has no default, because the right URLs depend on how you deploy your app.

Opening a file loads about 735 KB of JavaScript (240 KB gzipped), the engine's worker included, and the engine's 7.1 MB binary (3.0 MB gzipped). A font is fetched only when a page needs it, and the sandbox only when a file has scripts.

## With Vite

Add the plugin:

```ts
// vite.config.ts
import { inkbar } from '@inkbar/core/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [inkbar()],
})
```

Then import the URLs from the virtual module:

```ts
import { assets } from 'virtual:inkbar-assets'
```

In development the plugin serves the files from `node_modules`. In a build it copies them into `<outDir>/inkbar/<version>/`, where `<version>` is the installed `@inkbar/core` version, so a file a browser has cached is never served for a later release. The URLs respect your `base`. A `base` on another origin, such as a CDN, works when that origin sends CORS headers for the files (see [Files on another origin](#files-on-another-origin)). With a relative `base` such as `./`, the plugin resolves the URLs at runtime from the location of your bundle, so the build works from any path. Pass `inkbar({ assetsDir: 'pdf' })` to use a different directory name in place of `inkbar`. On an Astro site, add the plugin under `vite` in your Astro config, as [Astro](https://inkbar.dev/pr-preview/pr-100/docs/frameworks/astro.md) shows.

For TypeScript, reference the module declaration once, for example in `env.d.ts`:

```ts
/// <reference types="@inkbar/core/vite/client" />
```

## Behind a backend

If a backend such as Laravel, Rails or Django sends the page and Vite serves only your scripts, the page and the dev server sit on two origins. Set Vite's [`server.origin`](https://vite.dev/config/server-options#server-origin) to the dev server's address, and in development the plugin gives the files' URLs on that origin:

```ts
// vite.config.ts
export default defineConfig({
  plugins: [inkbar()],
  server: { origin: 'http://localhost:5173' },
})
```

laravel-vite-plugin sets `server.origin` for you. The browser then fetches the files from another origin than the page's, so Vite's [`server.cors`](https://vite.dev/config/server-options#server-cors) must allow the page's origin. Vite's default allows pages on `localhost` and `127.0.0.1`. laravel-vite-plugin also allows your `APP_URL` and `*.test` hosts, unless you set `server.origin` yourself; then set `server.cors` too. Builds ignore `server.origin`: the plugin copies the files into your `outDir` and your backend serves them.

## Without Vite

Copy these files to a path your server exposes. Take each from the package `@inkbar/core` depends on, at the version it installs. A package manager that does not hoist dependencies, such as pnpm, keeps those packages beside `@inkbar/core` rather than at the top of `node_modules`.

| File                                                                                                                                                         | From             | Copy to    |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------- | ---------- |
| `dist/inkbar-pdfium.wasm`                                                                                                                                    | `@inkbar/engine` | `./`       |
| `dist/worker.mjs`                                                                                                                                            | `@inkbar/engine` | `./`       |
| `files/NotoSans-Regular.ttf`, `files/NotoSansJP-Regular.otf`, `files/NotoSansKR-Regular.otf`, `files/NotoSansSC-Regular.otf`, `files/NotoSansTC-Regular.otf` | `@inkbar/fonts`  | `fonts/`   |
| `wasm/quickjs-eval.js`, `wasm/quickjs-eval.wasm`                                                                                                             | `pdfjs-dist`     | `sandbox/` |

Put them under a directory named for the installed `@inkbar/core` version, as the plugin does, so a cached file is never stale after an upgrade. `import { version } from '@inkbar/core'` gives that version, and so does the `version` field of the installed package's `package.json`. Serve `worker.mjs` with a JavaScript MIME type, such as `text/javascript`: a browser refuses to start a module worker from a script served as anything else. Then pass their URLs:

```ts
const base = '/inkbar/<version>/' // the installed @inkbar/core version

const assets = {
  engine: `${base}inkbar-pdfium.wasm`,
  worker: `${base}worker.mjs`,
  fonts: `${base}fonts/`,
  sandbox: `${base}sandbox/`,
}
```

- `engine` is the URL of `inkbar-pdfium.wasm`.
- `worker` is the URL of `worker.mjs`.
- `fonts` is the URL of the directory holding the five fonts. Pass one URL per font instead, as `{ default, japanese, 'simplified-chinese', 'traditional-chinese', korean }`, to name each file yourself or to leave some out. Pass `false` for no fallback fonts: Latin text in the standard fonts still draws, but Chinese, Japanese, Korean, Cyrillic or Greek text in a font the file does not embed draws wrong or not at all. Each Chinese, Japanese or Korean font is 4 to 8 MB.
- `sandbox` is the URL of the directory holding `quickjs-eval.js` and `quickjs-eval.wasm`.

## When a file cannot load

- A key that is missing or of the wrong type fails the open with `AssetConfigMissing`, and `details.key` names it.
- When the engine's binary or worker cannot be fetched or started, the open fails with `AssetLoadFailed`.
- A font that cannot be fetched is reported with `console.warn`, and its text draws with a substitute.
- When the sandbox cannot be loaded, the form stays fillable and its scripts do not run. Your error handler hears a `FormScriptError`.

In Node (22.3 or later), `engine` may be a file path or a `file:` URL, and `worker` is not used, since the engine runs in the calling thread; it must still be a non-empty string. Form scripts do not run in Node.

## Files on another origin

The files may be on another origin than the page, such as a CDN or a Vite dev server behind a backend, when that origin sends CORS headers (`Access-Control-Allow-Origin`) for them. A browser does not start a worker from another origin's script, so the engine then starts it from a small `blob:` module of the page's own that imports `worker.mjs`.

## Content security policy

With the files on the page's origin, Inkbar works under this policy:

```
default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; img-src 'self' data: blob:; frame-src blob:
```

- `script-src 'wasm-unsafe-eval'`: the engine compiles its binary with WebAssembly in its worker, and the sandbox that runs a form's scripts compiles its own on the page. Neither needs `'unsafe-eval'`: the sandbox runs a form's scripts inside WebAssembly, not with `eval`.
- `script-src 'self'`: the page imports `quickjs-eval.js` from the `sandbox` directory.
- `worker-src 'self'`: the engine starts its worker from `worker.mjs`. Without `worker-src` the browser applies `script-src`.
- `connect-src`, here given by `default-src 'self'`: the engine fetches its binary and the fallback fonts, and the sandbox fetches its binary. The fallback fonts are fetched as data, so they need no `font-src`.
- `img-src 'self' data: blob:`: the theme draws a native select's chevron, such as the zoom select's, from a `data:` URL. A signature or stamp made from an image is kept and drawn as a `data:` URL. An image chosen for a signature is read through a `blob:` URL; that one use is not covered by Inkbar's own test of this policy.
- `frame-src blob:`: Print loads the file into a hidden frame from a `blob:` URL. Download needs nothing.
- `font-src`: typed signatures use fonts your page loads with `@font-face`, so a font on another origin needs that origin in `font-src`.

Safari before 16.4 has no adopted style sheets, so a plugin's layer adds a `<style>` element there, which needs `style-src-elem 'unsafe-inline'`.

When the files are on another origin, allow that origin in `script-src`, for the sandbox, and in `connect-src`, for the binaries and fonts. Add `blob:` and that origin to `worker-src`: the engine starts its worker from a `blob:` module of the page's own, which runs under the page's policy and imports `worker.mjs`, and the browser checks a module worker's imports against `worker-src`.

A worker started from its own URL runs under the policy its server sends with `worker.mjs`, so that response needs `script-src 'wasm-unsafe-eval'` and the `connect-src` as well.

## Licences

Each file keeps the licence of its package. The engine's binary is PDFium and the libraries linked into it, listed in `dist/THIRD-PARTY-NOTICES` of `@inkbar/engine`. The fonts are under the SIL Open Font License, in `OFL.txt` of `@inkbar/fonts`. The sandbox files come with `pdfjs-dist` under the Apache License 2.0, in its `LICENSE`. They also contain QuickJS (MIT licence, Fabrice Bellard and Charlie Gordon), built by Mozilla's `pdf.js.quickjs` (MIT licence). `pdfjs-dist` carries neither notice, so `@inkbar/core` ships both, as `licences/quickjs.txt` and `licences/pdfjs-quickjs.txt`. The Vite plugin copies each licence beside the files it covers, as `THIRD-PARTY-NOTICES`, `fonts/OFL.txt`, `sandbox/LICENSE`, `sandbox/LICENSE-quickjs` and `sandbox/LICENSE-pdfjs-quickjs`. Copy them the same way when you copy the files by hand.
