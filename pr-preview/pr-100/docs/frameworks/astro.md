# Astro

> For agents: the full Inkbar documentation index is at https://inkbar.dev/pr-preview/pr-100/llms.txt. Every docs page is also available as Markdown: replace the trailing slash with `.md`, so https://inkbar.dev/pr-preview/pr-100/docs/quickstart/ becomes https://inkbar.dev/pr-preview/pr-100/docs/quickstart.md.

Add Inkbar's PDF viewer and editor to an Astro site as a Svelte, Vue or React island, with the Vite plugin serving its files.

Astro renders Svelte, Vue and React components as islands, so you use Inkbar in Astro through one of those packages. Pick the framework your site already has. If it has none, Svelte adds the least JavaScript.

## Setup

Install Astro's integration for your framework, then Inkbar's packages as the [Quickstart](https://inkbar.dev/pr-preview/pr-100/docs/quickstart.md) shows:

```sh
pnpm astro add svelte
pnpm add @inkbar/svelte @inkbar/core @inkbar/theme
```

Astro builds with Vite, so the Vite plugin from `@inkbar/core/vite` serves Inkbar's engine, fonts and form script sandbox. Add it under `vite` in your Astro config:

```js
// astro.config.mjs
import svelte from '@astrojs/svelte'
import { inkbar } from '@inkbar/core/vite'
import { defineConfig } from 'astro/config'

export default defineConfig({
  integrations: [svelte()],
  vite: { plugins: [inkbar()] },
})
```

For TypeScript, add the virtual module's types to `src/env.d.ts`:

```ts
/// <reference types="@inkbar/core/vite/client" />
```

## The viewer component

Build the viewer in your framework, as its page shows ([Svelte](https://inkbar.dev/pr-preview/pr-100/docs/frameworks/svelte.md), [Vue](https://inkbar.dev/pr-preview/pr-100/docs/frameworks/vue.md), [React](https://inkbar.dev/pr-preview/pr-100/docs/frameworks/react.md)), and import `assets` from `virtual:inkbar-assets` inside the component:

```svelte
<!-- src/components/Editor.svelte -->
<script lang="ts">
  import {
    InkRoot,
    InkThreadPopover,
    InkToolbar,
    InkToolButton,
    InkViewport,
  } from '@inkbar/svelte'
  import { highlightTool, noteTool } from '@inkbar/core/dom'
  import type { Annotation } from '@inkbar/core'
  import { assets } from 'virtual:inkbar-assets'
  import '@inkbar/theme/theme.css'

  let { src }: { src: string } = $props()

  let annotations = $state.raw<Annotation[]>([])
  const tools = [highlightTool(), noteTool()]
</script>

<InkRoot src={{ url: src, key: src }} {assets} {tools} bind:annotations>
  <InkToolbar>
    <InkToolButton tool="select-text" />
    <InkToolButton tool="highlight" />
    <InkToolButton tool="note" />
  </InkToolbar>
  <InkViewport />
  <InkThreadPopover />
</InkRoot>
```

## Rendering it on a page

Render the component as an island with a client directive:

```astro
---
// src/pages/review.astro
import Editor from '../components/Editor.svelte'
---

<Editor client:only="svelte" src="/contract.pdf" />
```

`client:only` skips rendering on the server, where the viewer has nothing to show. `client:load` also works, and renders the component's markup on the server first.

Keep `onChange`, saving and your other handlers inside the component. Astro passes only serializable props to an island, so a function you write in a `.astro` file never reaches it. Pass the island data instead, such as the file's URL or your document's ID.

## Builds and deploys

In `astro dev` the plugin serves the files from `node_modules`. In a build it copies them into the client output under `inkbar/<version>/`: that is `dist/` for a static site and `dist/client/` with a server adapter, which serves them with the rest of your client files. The asset URLs follow Astro's `base`, so a site under `/docs/` loads them from `/docs/inkbar/<version>/`. [Loading assets](https://inkbar.dev/pr-preview/pr-100/docs/loading-assets.md) has the details, and how to serve the files without the plugin.

## Why there is no Astro package

You don't need one. Astro runs the Vite plugin unchanged and renders the framework packages as they are. A `.astro` wrapper component would run only on the server, so it couldn't take your handlers, and you would end up writing a framework component anyway.
