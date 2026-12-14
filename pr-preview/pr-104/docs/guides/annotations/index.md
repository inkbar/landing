# Annotations

> For agents: the full Inkbar documentation index is at https://inkbar.dev/pr-preview/pr-104/llms.txt. Every docs page is also available as Markdown: replace the trailing slash with `.md`, so https://inkbar.dev/pr-preview/pr-104/docs/quickstart/ becomes https://inkbar.dev/pr-preview/pr-104/docs/quickstart.md.

Which annotations Inkbar creates and displays, how to save them, how to follow changes and how the tools work from the keyboard.

Annotations are plain typed objects. Every coordinate is in PDF user space: points, origin bottom-left, before the page's `/Rotate`. The numbers stay the same at any zoom, rotation or screen size.

## Types

The model knows 16 annotation types. Every one displays, whether it comes from a tool, your own code, a JSON import or the PDF itself.

| Type                                 | Created by                                                       |
| ------------------------------------ | ---------------------------------------------------------------- |
| `highlight`                          | The `highlight` tool                                             |
| `underline`, `strikeout`, `squiggly` | The `highlight` tool, with the kind picked in `InkHighlightMenu` |
| `redact`                             | The `redact-area` tool                                           |
| `text` (a note)                      | The `note` tool                                                  |
| `ink`                                | The `draw` and `sketch` tools, and a drawn signature             |
| `square`, `circle`                   | The `shape` tool's rectangles and ellipses, and `sketch`         |
| `line`, `polyline`                   | The `shape` tool's lines and arrows, and `sketch`                |
| `polygon`                            | The `shape` tool's stars and polygons, and `sketch`              |
| `freetext`                           | The `freetext` tool, and the `shape` tool's speech bubble        |
| `loupe`, `mask`                      | The `shape` tool                                                 |
| `stamp`                              | The `signature` tool, for a typed or uploaded signature          |

[Drawing](https://inkbar.dev/pr-preview/pr-104/docs/guides/drawing.md) covers the drawing tools and [Signatures](https://inkbar.dev/pr-preview/pr-104/docs/guides/signatures.md) the signature tool.

Each annotation has an `id`, a 0-based `page`, a bounding `rect`, a `#RRGGBB` `color` and an `opacity`. Optional fields are `author`, `contents`, `inReplyTo` for note replies, and `custom` for your own data. Inkbar keeps `custom` as it is, except the `inkbar` key, which it writes and reads itself. Keep your own data under a key of your own, such as `custom.myapp`.

## Usage

```ts
import { openDocument } from '@inkbar/core'
import { assets } from 'virtual:inkbar-assets' // from the Vite plugin, see Loading assets

const doc = await openDocument(file, { assets })
await doc.ready

doc.annotations.add({ type: 'highlight', page: 0, quads })
```

`file` can be a `File`, `Blob`, `ArrayBuffer`, `Uint8Array`, a URL string, `{ url, key }` when the URL is signed and changes between loads, or `{ data, key }` for bytes you want to identify. `quads` is a list of quads in PDF user space. `add` fills in the id, colour, timestamps and bounding box.

In a framework app, `useAnnotations()` gives you the same `add`, `update` and `remove` for the nearest `InkRoot`.

## Saving annotations

There are two ways to keep annotations. [Saving](https://inkbar.dev/pr-preview/pr-104/docs/guides/saving.md) writes them into the PDF. Or store them as JSON in your own backend, and import them the next time the document opens:

```ts
const data = doc.exportAnnotations('json')
await saveToYourBackend(doc.key, data)

// On the next open
doc.importAnnotations(await loadFromYourBackend(doc.key), { mode: 'replace' })
```

`doc.key` stays the same between opens only when you open with a key: a URL string, `{ url, key }` or `{ data, key }`. A `File`, `Blob` or raw bytes get a new random key each time, so pass `{ data, key }` with your own document id.

The export is a [Gloss](https://gloss-format.org) document, `{ format: 'gloss', version: 1, documentKey, annotations }`, and holds the annotations made in the session. Of the annotations already in the file, it holds only those the user edited, under their file ids, and leaves out the rest and the deletions. Gloss is an open JSON format for PDF annotations, and its [JSON Schema](https://gloss-format.org/schema/v1.json) lets your backend validate what it stores. The [Gloss format](https://inkbar.dev/pr-preview/pr-104/docs/reference/gloss.md) reference covers what Inkbar adds to Gloss and what it leaves out.

`importAnnotations` takes the object or a JSON string. `replace` drops the current session annotations first. `merge` overwrites by id and keeps the rest. Items with a type this version does not know come back in the result's `unknown` list, and the next export writes them out again. An item under a file id (`pdf:<page>:<object>`) applies as an edit of that annotation of the open file. The import skips it, and reports it in `errors`, when it names none of the file's annotations, when its type, page or reply link is not that annotation's, when it changes what the annotation's lock forbids, or when the export's `documentKey` is not the open document's key. A document opened from raw bytes gets a new key each time, so its export, imported into the same file opened with a key, skips those items: pass `{ data, key }`.

In a framework app, `useDocument()` returns `exportAnnotations()` and `importAnnotations()` for the open document. In controlled mode your app already holds the list, so you can save that directly.

## Annotations from the PDF

Annotations already in the file are drawn on the page canvas. Inkbar adds them to the list with `source: 'pdf'` and ids of the form `pdf:<page>:<object>`. People can move, resize, restyle and delete them like their own, unless one stays locked: [Saving](https://inkbar.dev/pr-preview/pr-104/docs/guides/saving.md#annotations-from-other-programs) lists when, and what an edit writes into the file. Read `source`, not `locked`, to tell them from the session's. `hasAppearance` says whether the file carries its own appearance for one, and Inkbar draws the icon of a note without one. A text box from the file can also carry `textOffset`, how far the file starts its first line from where Inkbar's layout would: [Saving](https://inkbar.dev/pr-preview/pr-104/docs/guides/saving.md#annotations-from-other-programs) describes it. Exports leave out `source`, `locked`, `lockReason`, `deletable`, `textLocked`, `hasAppearance` and `textOffset`. `doc.embedded`, or `useEmbedded()`, counts them by subtype, including subtypes Inkbar does not model.

Annotations that Inkbar itself saved into the file are the exception. They come back as session annotations with their original ids, ready to edit, and `doc.embedded` stops counting them. [Saving](https://inkbar.dev/pr-preview/pr-104/docs/guides/saving.md#opening-a-saved-file) covers when they arrive and which ones stay locked.

## Annotation changes

`doc.annotations.on('change', fn)`, and `onChange(next, change)` in controlled mode, describe each mutation:

- `{ kind: 'add', annotation }`
- `{ kind: 'update', id, before, after }`
- `{ kind: 'remove', annotation, removed }`. Removing a note also removes its replies, so `removed` lists everything that went: `annotation` first, then the replies. A host that syncs by change should delete every id in `removed`.
- `{ kind: 'replace', reason }` for an import, a history step or a controlled sync. Read the whole list.

`add` throws if `input.id` is already in the list, and for an id that starts `pdf:`. A locked annotation refuses changes to its geometry, `page` and `contents`. One from the file never changes its `page` or `inReplyTo`, and refuses a change to its text while `textLocked` is true.

## Undo and redo

Inkbar records history when it holds the annotations, and in controlled mode when you turn `history` on. Put `InkUndo` and `InkRedo` in a toolbar to give people the buttons; each disables itself when there is nothing to undo or redo. Ctrl or Cmd with Z undoes, and Ctrl or Cmd with Shift and Z, or Ctrl with Y, redoes.

To drive history from your own UI, `useHistory()` returns `canUndo`, `canRedo`, `undo`, `redo`, `clear` and `batch` for the nearest `InkRoot`. Without a framework, `doc.history` has `undo`, `redo`, `clear` and `batch`, with `canUndo` and `canRedo` as readables, and `createUndo` and `createRedo` build buttons for a `createViewer` viewer.

`history.batch(fn)` records everything `fn` changes as one undo step, so a host that adds many annotations at once can undo them together. Change events still fire once per annotation. `fn` must be synchronous, and nested calls join the outer batch. The default limit is 200 steps. In controlled mode `doc.history` records nothing, so in a framework app call `batch` from `useHistory()`, which works in both modes.

## Tools and keyboard

`createToolController` from `@inkbar/core/dom` routes pointer and key events on the viewport to the active tool. `select-text` and `select` are always there. The creation tools, `highlight`, `redact-area`, `sketch`, `draw`, `shape`, `freetext`, `signature` and `note`, are there when you pass them in `tools`: [Toolbars](https://inkbar.dev/pr-preview/pr-104/docs/guides/toolbars.md#choosing-tools) shows how. Highlights, text redactions, notes, shapes, text boxes and signatures can be made from the keyboard. Area redactions, freehand drawing, loupes and masks need a pointer.

| Where focus is               | Key                                           | Effect                                                                                              |
| ---------------------------- | --------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Viewport, `highlight` tool   | `Enter`                                       | Turns the text selection into a highlight                                                           |
| Viewport, `redact-area` tool | `Enter`                                       | Turns the text selection into text redactions                                                       |
| Viewport, `note` tool        | `Enter`                                       | Places a note at the centre of the current page and focuses it                                      |
| Viewport, `shape` tool       | `Enter`                                       | Places the current kind at the centre of the current page, except a loupe or mask                   |
| Viewport, `freetext` tool    | `Enter`                                       | Places a text box at the centre of the current page and opens it for typing                         |
| Viewport, `signature` tool   | `Enter`                                       | Places the chosen signature at the centre of the current page                                       |
| Viewport                     | `+` or `=`, `-`                               | Zoom in, zoom out                                                                                   |
| Viewport                     | `Home`, `End`, `PageUp`, `PageDown`           | First, last, previous, next page                                                                    |
| Anywhere in the viewer       | `Ctrl` or `Cmd` + `Z`                         | Undo                                                                                                |
| Anywhere in the viewer       | `Ctrl` or `Cmd` + `Shift` + `Z`, `Ctrl` + `Y` | Redo                                                                                                |
| Annotation                   | `Enter` or `Space`                            | Selects and activates it                                                                            |
| Annotation                   | `ArrowUp`, `ArrowDown`                        | Previous or next annotation on the page, in reading order                                           |
| Annotation                   | `Shift` + arrow                               | Moves it 1 pt (`Shift` + `Alt` + arrow: 10 pt)                                                      |
| Annotation                   | `Ctrl` or `Cmd` + `Shift` + arrow             | Resizes an area redaction, text box or shape by 1 pt. Right and Down grow it, Left and Up shrink it |
| Annotation                   | `Delete` or `Backspace`                       | Removes it                                                                                          |
| Annotation                   | `Escape`                                      | Clears the selection                                                                                |
| Anywhere, mid-drag           | `Escape`                                      | Drops an area redaction or text box being dragged out                                               |

Pinching zooms the document around your fingers: two fingers on a touch screen, a trackpad pinch, or `Ctrl` + scroll wheel. Pages sharpen when the pinch ends. Two fingers also scroll the document, and under a drawing tool they are how you scroll, because one finger draws. The viewport handles pinching itself, and its `pinchZoom` option turns it off.

The framework packages and `createViewer` install all of these. If you build on `createToolController` directly, it and the overlay handle the tool and annotation keys. The zoom and page keys come from `attachViewportKeys`, which the tool controller does not install. Attach it to the same container:

```ts
import { attachViewportKeys } from '@inkbar/core/dom'

const detach = attachViewportKeys(container, {
  viewport,
  pageCount: () => doc.pages.length,
})
// later: detach()
```

On a focused annotation, `Enter` or `Space` selects it and calls `onActivate`. In the framework packages, a note or text markup opens its thread.

Locked annotations ignore move and resize, and delete unless they may still be deleted. Without a text selection, `Enter` in the `highlight` and `redact-area` tools does nothing.

`redact-area` draws an area mark when you drag. To redact text instead, select the text with the `select-text` tool, switch to `redact-area`, then click inside the selection or press `Enter`. The tool keeps the press from starting a new text selection, so it cannot select text itself. The tool makes one box and hands back to `select-text`; [Redaction](https://inkbar.dev/pr-preview/pr-104/docs/guides/redaction.md#drawing-marks) shows how to keep it on for several.

With either select tool, or on what a `shape` or `freetext` tool just made, a selected area redaction, text box, shape or drawing shows four corner handles (`.ink-handle[data-handle="nw|ne|sw|se"]`), and a line shows one at each end (`data-handle="start|end"`). An area redaction, a square and a circle have four more, one in the middle of each side (`data-handle="n|e|s|w"`): dragging one moves that side and leaves the other three where they are. Dragging a corner resizes it, and `Shift` keeps its aspect ratio; the store records a single update on release. Drag the annotation itself to move it. Drag a box over empty space to select several annotations, and hold `Shift` to add to the selection.

### Marks as one Tab stop

By default every annotation, and every plugin mark, is a Tab stop of its own, so a page with many marks takes many Tab presses to get past. Set `markFocus` to `'roving'` to make all the marks one Tab stop. It is a prop of `InkRoot` (`mark-focus` in Vue) and an option of `createViewer`:

```ts
const viewer = createViewer(host, { source, markFocus: 'roving' })

viewer.setMarkFocus('tab') // change it later, for the open document and the ones after
```

`'none'` gives the marks no Tab stop at all, for an app that lists them beside the document. Tab passes through the scroll area, the fields and the links, as on a page with no marks. A press on a mark, or your own code, puts focus on one, and from there the keys work as in `'roving'` mode.

In `'roving'` mode, Tab lands on one mark, the entry. The entry is the first of these that exists:

1. The mark that has focus.
2. The last mark that had focus, if it is still in view.
3. The selected mark in view. When several are selected, the first in reading order.
4. The first mark in view.

A mark is in view when some of it shows in the scroll area. If no mark shows, every mark on the pages in view counts. With none of these, the scroll area is the Tab stop, as it is on a page with no marks. Reading order is by page, then top to bottom, then left to right.

From a mark, `ArrowDown` and `ArrowUp` move to the next and previous mark in reading order. They cross annotations, plugin marks and pages, and stop at the first and last mark without wrapping. If the next mark is on a page that has not mounted yet, the viewer scrolls there and focuses it once it mounts. The page and zoom keys work from a focused mark. If one of them moves that mark out of sight, focus goes to the new entry, else the scroll area. `Enter`, `Space`, `Delete`, `Escape` and `Shift` + arrow do what they do in `'tab'` mode.

Form fields and links stay Tab stops in their own right. Tab from a mark goes to the first field or link on the mounted pages, then through the rest, then out of the viewer. `Shift` + `Tab` from the first field or link goes back to the mark.

When the focused mark goes away, focus stays in the viewer and the view does not scroll. If the mark was removed, focus goes to the next mark in view, else the previous one, else the scroll area.
