# Plain DOM

> For agents: the full Inkbar documentation index is at https://inkbar.dev/pr-preview/pr-102/llms.txt. Every docs page is also available as Markdown: replace the trailing slash with `.md`, so https://inkbar.dev/pr-preview/pr-102/docs/quickstart/ becomes https://inkbar.dev/pr-preview/pr-102/docs/quickstart.md.

Use Inkbar without a framework package, with createViewer and its toolbar controls, or mountViewer for your own chrome.

`@inkbar/core` has these entry points:

- `@inkbar/core` holds the document model and annotation store. It is safe to import during server rendering.
- `@inkbar/core/dom` renders pages, text layers and annotation layers into the DOM.
- `@inkbar/core/vite` is a Vite plugin that serves Inkbar's files: the engine, the fallback fonts and the form script sandbox.
- `@inkbar/core/locales/fr` and `@inkbar/core/locales/de` hold the French and German [translations](https://inkbar.dev/pr-preview/pr-102/docs/guides/translations.md).

Install `@inkbar/core` and `@inkbar/theme`, and set up the assets as [Loading assets](https://inkbar.dev/pr-preview/pr-102/docs/loading-assets.md) describes.

## The whole viewer

`createViewer` opens a document and renders it into an element, with a thread popover for notes and text markup. You build the toolbars from controls that use the same markup as the framework packages, so `@inkbar/theme` styles them.

A viewer registers only the `select-text` and `select` tools until you pass `tools`. Import the creation tools you offer from `@inkbar/core/dom`, or pass `allTools()` for all eight. [Choosing tools](https://inkbar.dev/pr-preview/pr-102/docs/guides/toolbars.md#choosing-tools) lists them.

```ts
import {
  createViewer,
  highlightTool,
  redactAreaTool,
  noteTool,
  createToolbar,
  createToolButton,
  createToolbarSeparator,
  createUndo,
  createRedo,
  createPrevPage,
  createPageInput,
  createPageCount,
  createNextPage,
  createZoomSelect,
} from '@inkbar/core/dom'
import { assets } from 'virtual:inkbar-assets'
import '@inkbar/theme/theme.css'

const viewer = createViewer(el, {
  source: file,
  assets,
  zoom: 'fit-width',
  tools: [highlightTool(), redactAreaTool(), noteTool()],
})

const tools = createToolbar()
tools.append(
  createToolButton(viewer, 'select-text'),
  createToolButton(viewer, 'select'),
  createToolButton(viewer, 'highlight'),
  createToolButton(viewer, 'redact-area'),
  createToolButton(viewer, 'note'),
  createToolbarSeparator(),
  createUndo(viewer),
  createRedo(viewer)
)

const pages = createToolbar({ label: 'Page and zoom' })
pages.append(
  createPrevPage(viewer),
  createPageInput(viewer),
  createPageCount(viewer),
  createNextPage(viewer),
  createZoomSelect(viewer)
)

viewer.element.prepend(tools) // above the document
viewer.element.append(pages) // below it

viewer.open(otherFile) // destroys the current document; the latest call wins
viewer.open(lockedFile, { password }) // this password applies to this load only
viewer.destroy()
```

Each control disables itself while no document is ready and lives as long as its viewer. `createZoomIn` and `createZoomOut` are there too. `createToolButton` takes `{ label }` as a third argument to rename a tool. For a tool the viewer doesn't have, `createToolButton` and the highlight, shape and signature menus log `InkError('UnknownTool')`. The button renders disabled and hidden, and the menus render nothing.

Buttons show an icon from `@inkbar/icons`; replace their children with your own icon and the accessible name stays. `createIcon` draws any `@inkbar/icons` icon for your own buttons.

`createToolbar` gives one Tab stop to all its buttons, with arrow keys between them. A button you append joins that order, so your own buttons need no wrapper. An input, select or textarea you add keeps its arrow keys and its own `tabindex`: it is a Tab stop unless you give it `tabindex="-1"`.

`createViewer` takes the [`mountViewer` options](#your-own-chrome) except `container` and `document`, plus `source` and `assets` (both required), `password`, `passwordPrompt`, `messages`, `locale`, `defaults`, `fileKeys`, `history`, `annotations`, `fields`, `fileAnnotations`, `plugins`, `redactionConfirm`, `onRedacted`, `onReady` and `onError`. `fileAnnotations: 'locked'` keeps the annotations other programs put in the file as they are; the default, `'editable'`, lets people edit and delete them ([Saving](https://inkbar.dev/pr-preview/pr-102/docs/guides/saving.md#annotations-from-other-programs)). `redactionConfirm` and `onRedacted` go with [applying redactions](https://inkbar.dev/pr-preview/pr-102/docs/guides/redaction.md). Set `threads` to `false` to leave threads out. `viewer.status`, `viewer.document`, `viewer.engine`, `viewer.viewport` and `viewer.tools` are readables; the last two change when the engine rebuilds. `viewer.textSelection` is a readable of the text selected in the pages; see [Text selection](https://inkbar.dev/pr-preview/pr-102/docs/guides/text-selection.md). `viewer.setMessages(set)` and `viewer.setLocale(tag)` switch language without a remount, and `viewer.messages` is the set in use; see [Translations](https://inkbar.dev/pr-preview/pr-102/docs/guides/translations.md). `viewer.activated` is a readable too: the id of the annotation the user last clicked or activated with Enter or Space, or `null`. `viewer.setActivated(id)` activates one from your code without calling `onActivate`. It ignores an id the document doesn't have, and `setActivated(null)` clears it. A password you pass to `open` replaces the `createViewer` one for that load. A locked file opens a password dialog unless you pass `passwordPrompt: false`; see [Locked files](https://inkbar.dev/pr-preview/pr-102/docs/guides/locked-files.md).

`plugins` takes plugins from `definePlugin`, set up once for the viewer's life. Their tools join the viewer's without `tools`. Place a plugin command with `createCommandButton(viewer, 'review.suggest')` and a plugin tool with `createToolButton(viewer, 'review.box')`. `viewer.commands.get(id)` returns a command for a control of your own. [Plugins](https://inkbar.dev/pr-preview/pr-102/docs/guides/plugins.md) has the details.

`createSearchButton(viewer)` opens the find bar from `createFindBar(viewer)`, which you append to `[data-ink-viewport-root]`. `viewer.search` holds the search state and actions. [Search](https://inkbar.dev/pr-preview/pr-102/docs/guides/search.md) has the details.

`createShapeMenu`, `createLineStyleMenu`, `createColorMenu` and `createTextStyleMenu` add the drawing controls (the shape menu needs `shapeTool()` in `tools`), and `viewer.engine.get()?.toolStyle` reads and sets the style they show. [Drawing](https://inkbar.dev/pr-preview/pr-102/docs/guides/drawing.md) has the details.

The viewer fills the PDF's form fields and runs the form's scripts. `viewer.form` is a readable that holds the open document's form, or `null` before one is ready. `onAction` receives each submit, link, mail and print request, since the form never acts on them itself. `formHighlight: false` turns off the field tint, and `viewer.setFormHighlight(on)` changes it later. [Forms](https://inkbar.dev/pr-preview/pr-102/docs/guides/forms.md) has the details.

`createSignatureMenu(viewer)` lists the saved signatures and turns on the `signature` tool with the chosen one. It needs `signatureTool()` in `tools`. The signature dialog and signature form fields work without it; the dialog then only saves the signature. Pass `storage` and `signatureFonts` to `createViewer` to say where templates live and which handwriting fonts the dialog offers. [Signatures](https://inkbar.dev/pr-preview/pr-102/docs/guides/signatures.md) has the details.

`createViewer` reads the theme's colours from the element you pass, so that element needs to be in the page when you call it. Like the framework packages, the viewer fills its parent, so give the element a height.

## Your own chrome

`mountViewer` wires the viewport, page layers, tools, and zoom and page keys onto a scroll container. You render everything around it.

```ts
import { openDocument } from '@inkbar/core'
import { mountViewer, highlightTool } from '@inkbar/core/dom'

const doc = await openDocument(file, { assets })
await doc.ready

const engine = mountViewer({
  container, // a focusable, scrollable element
  document: doc,
  zoom: 'fit-width',
  tools: [highlightTool()],
  onPageError: (page, error) => console.warn(page, error),
})
engine.tools.set('highlight')
engine.viewport.setZoom(1.5)
engine.viewport.scrollToPage(4)
engine.rebuild({ gap: 32 }) // construction-only options; zoom, page, tool and scroll position carry over
engine.destroy()
```

Options:

- `container` and `document`, both required.
- `tools`: the creation tools to register, from `allTools()` or the factories in `@inkbar/core/dom`. `select-text` and `select` are always present.
- `zoom` (a number, `'fit-width'` or `'fit-page'`; default `'fit-width'`), `page`, `mode` (`'continuous'` or `'single'`), `rotation` (0, 90, 180 or 270) and `tool` set the starting view. Change them later through `engine.viewport` and `engine.tools`.
- `gap`, `buffer`, `pinchZoom`, `customAnnotations`, `customDrafts`, `links` and `forms` are fixed for a build. Change them with `engine.rebuild`.
- `fitPadding` is the space the fit zooms keep between a page and the edges of the scroll area, in CSS pixels. A number covers every side, and `{ x, y }` sets the sides apart from above and below. It defaults to `gap`. `engine.setFitPadding` changes it in place.
- `links` (default `true`): `false` leaves the file's links out, with no link elements and no Tab stops. The outline and `engine.navigation` still work.
- `forms` (default `'editable'`): `'readonly'` shows the fields with their values and gives them no input, focus or Tab stop. `'off'` mounts no field controls, and the page shows the fields as the file draws them, so values set from outside the file do not show.
- `customDrafts` (default `false`) leaves the box you drag out for an area redaction or a text box empty, for you to draw. While a drag is live, `engine.draft` holds `{ page, tool, rect, element }`, and `null` otherwise: render into `element`, which sits in the page. `rect` is in CSS pixels relative to the page. The box takes no pointer events, and content you put in it inherits that.
- `pinchZoom` (default `true`) zooms the document when two fingers pinch over the container, and on a trackpad pinch or ctrl+wheel. Set it to `false` to leave pinching to the browser, which then zooms the whole page.
- `decorateAnnotation(annotation)` returns your own `data`, `classes`, `description` and `title` for an annotation's element, or `undefined`. `{ data: { 'my-flag': 'on' } }` writes `data-my-flag="on"`, `description` becomes the element's `aria-description`, and `title` becomes its `title`, which shows on hover. An annotation the viewer keeps locked shows its own title, which says why. Data keys are lower-case kebab case. Inkbar applies them again whenever the annotations change. Call `engine.redecorate()` when they depend on anything else. Core's own attributes and `ink-` classes always win.
- `onActivate(id)` fires when the user activates an annotation.
- `onBuild(viewport, tools)` fires after every build, the first one included, before `mountViewer` returns. Subscribe to the new viewport and tool controller here.
- `onPageMount(page, mount, host)` and `onPageUnmount(page)` fire as pages enter and leave the mounted range.
- `onPageError(page, error)` reports a page whose canvas or text layer failed, and `onPageError(page, null)` once every failed layer renders again. Unmounting a failed page emits no `null`, so clear any per-page error in `onPageUnmount`.

The viewport mounts pages synchronously, so a build's page callbacks fire before its `onBuild`. During a rebuild, `engine.viewport` and `engine.tools` still point at the destroyed objects while those callbacks run. Read the arguments instead, or wait for `onBuild`.

## Your own popovers

`decorateAnnotation` tags your marks, and `createPopover` opens your own card next to one. The panel goes on `<body>` with `role="dialog"` and `data-ink-popover`, so `@inkbar/theme` gives it the viewer's colour tokens. It follows the annotation's element as pages mount and unmount, hiding while the page is gone. Tab stays inside the panel. Escape pressed in the panel or the viewer calls your `onDismiss`, as does a press outside the panel. A press on another annotation hands over to it instead.

```ts
import { createFocusReturn, createPopover, createViewer } from '@inkbar/core/dom'

const viewer = createViewer(el, {
  source: file,
  assets,
  decorateAnnotation: (a) =>
    a.custom?.review === 'open'
      ? { data: { review: 'open' }, description: 'Needs review' }
      : undefined,
})
const root = viewer.element // the [data-ink-root] element

const focusReturn = createFocusReturn({
  root: () => root,
  activated: () => viewer.activated.get(),
})
const card = createPopover({
  root,
  attrs: { class: 'review-card', 'aria-label': 'Review' },
  focusReturn,
  onDismiss: () => viewer.setActivated(null),
})

viewer.activated.subscribe((id) => {
  const a = id ? viewer.document.get()?.annotations.get(id) : undefined
  if (a?.custom?.review !== 'open') return card.hide()
  card.panel.textContent = a.contents ?? 'No comment'
  card.show(a.id)
})
```

Style the marks from the attributes you set, for example `[data-annotation][data-review="open"]`.

- `createFocusReturn({ root, activated })` decides where focus goes when the panel hides: back to the annotation, or to the next one on the page when you removed it. Call `focusReturn.beforeRemove(card.anchor)` just before you remove the anchored annotation. Its optional second argument is a selector, such as `'[data-review]'`, that sends focus to the next of your own marks first.
- `card.anchor` is the anchored annotation's element, or `null` while its page is unmounted. `card.destroy()` removes the panel and its listeners.
- `placePanel(panel, rect)` positions a fixed panel below a `DOMRect`, or above it when only that fits, inside the window. Use it for a panel anchored to something other than an annotation.
- `observeAnnotationElement(root, id, onChange)` calls `onChange` with the element for annotation `id` now and whenever it changes, and returns a function that stops observing. `createPopover` uses it to follow the anchor.
- `createSelectionMenu(viewer)` shows a panel of your own buttons next to the text selection. For a panel you build yourself, `bindSelectionMenu(root, panel, { onEscape })` gives it the same press and keyboard behaviour, and `observeSelectionAnchor(root, onChange)` reports the element on the selection's last page to place it against. [Text selection](https://inkbar.dev/pr-preview/pr-102/docs/guides/text-selection.md) has the details.

A plugin's marks and cards are built on these APIs. For a complete example, see the sandbox's [suggestions plugin](https://github.com/inkbar/inkbar/blob/main/apps/sandbox/src/plugin/suggestions.ts). It keeps its own data under `custom.sandbox`.

## The document model on its own

`openDocument` works without any DOM, for example to read annotations or page text:

```ts
import { openDocument } from '@inkbar/core'

const doc = await openDocument(file, { assets })
await doc.ready

doc.annotations.add({ type: 'highlight', page: 0, quads })
const json = doc.exportAnnotations('json')
```

[Annotations](https://inkbar.dev/pr-preview/pr-102/docs/guides/annotations.md) covers the store, saving and the keyboard.
