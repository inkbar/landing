# Text selection

> For agents: the full Inkbar documentation index is at https://inkbar.dev/pr-preview/pr-104/llms.txt. Every docs page is also available as Markdown: replace the trailing slash with `.md`, so https://inkbar.dev/pr-preview/pr-104/docs/quickstart/ becomes https://inkbar.dev/pr-preview/pr-104/docs/quickstart.md.

Read the text a person selects in the pages, mark it as a highlight or a redaction, and show a menu of your own buttons next to it.

You can read the text a person selects in the pages, mark it as a highlight or a redaction from your own code, and show a menu of your own buttons next to it.

## The selection

The selection is `null` while nothing is selected. Otherwise it holds:

- `pages`: one entry per page, each with `page`, `quads` in PDF points and `text`.
- `text`: every page's text, joined with line breaks.
- `rect`: the selection's box in window pixels when it settled. It goes stale after a scroll or zoom.
- `touch`: `true` for a selection made by touch or pen.

It changes once the selection settles: when the reader releases the mouse button, after each keyboard change, and on touch once the selection handles stop moving. It is `null` too while a tool other than `select-text` is active, while Inkbar applies redactions, and while no document is ready.

In Vue, React and Svelte, `useTextSelection()` returns `{ selection, markAs, clear }`. In plain DOM, `viewer.textSelection` is a readable: `viewer.textSelection.get()` returns the selection, and `viewer.textSelection.subscribe(fn)` calls `fn` each time it changes.

## Marking the selection

`markAs(type, overrides)` marks the selection as `'redact'` or as a markup kind: `'highlight'`, `'underline'`, `'strikeout'` or `'squiggly'`. It adds one annotation per page, styled as the tool would style it, with `overrides` such as `{ color }` on top. A redaction also takes its own fields, such as `{ interiorColor, overlayText }`. Then it clears the selection, selects the new annotations and returns their ids. With nothing selected it returns an empty list.

All the marks from one call are a single undo step. Plain DOM has the same call as `viewer.markSelection(type, overrides)`, and `viewer.clearTextSelection()` clears the selection. A redaction mark removes nothing until you apply it: see [Redaction](https://inkbar.dev/pr-preview/pr-104/docs/guides/redaction.md).

## A menu next to the selection

`InkSelectionMenu` is a toolbar for your own buttons. It shows next to the selection while there is one. Its content receives `{ selection, markAs, clear }`.

Vue:

```vue
<InkRoot :src="src" :assets="assets">
  <InkViewport />
  <InkSelectionMenu v-slot="{ markAs }">
    <button type="button" @click="markAs('redact')">Redact</button>
    <button type="button" @click="markAs('highlight')">Highlight</button>
  </InkSelectionMenu>
</InkRoot>
```

React:

```tsx
<InkRoot src={src} assets={assets}>
  <InkViewport />
  <InkSelectionMenu>
    {({ markAs }) => (
      <>
        <button type="button" onClick={() => markAs('redact')}>
          Redact
        </button>
        <button type="button" onClick={() => markAs('highlight')}>
          Highlight
        </button>
      </>
    )}
  </InkSelectionMenu>
</InkRoot>
```

Svelte:

```svelte
<InkRoot {src} {assets}>
  <InkViewport />
  <InkSelectionMenu>
    {#snippet children({ markAs })}
      <button type="button" onclick={() => markAs('redact')}>Redact</button>
      <button type="button" onclick={() => markAs('highlight')}>Highlight</button>
    {/snippet}
  </InkSelectionMenu>
</InkRoot>
```

In plain DOM, `createSelectionMenu(viewer)` makes the toolbar and you fill its `panel`:

```ts
import { createSelectionMenu } from '@inkbar/core/dom'

const menu = createSelectionMenu(viewer)
const highlight = document.createElement('button')
highlight.textContent = 'Highlight'
highlight.onclick = () => viewer.markSelection('highlight')
const copy = document.createElement('button')
copy.textContent = 'Copy'
copy.onclick = () => navigator.clipboard.writeText(viewer.textSelection.get()?.text ?? '')
menu.panel.append(highlight, copy)
```

## How the menu behaves

The menu shows only under the `select-text` tool. The highlight and redaction tools mark a selection as soon as the reader makes it, so a menu has nothing to offer there.

It sits above the selection with a mouse. With touch it sits below the selection, clear of the system's own menu, and waits until the handles stop moving. It follows the selection as the pages scroll and zoom. Set `placement` to `"bottom"` on `InkSelectionMenu`, or in the options of `createSelectionMenu`, to put it below a mouse or keyboard selection too, for an app that shows something of its own above the text.

It does not take focus when it shows, and pressing it keeps the selection, so a button's click still marks what the reader selected. Tab from the pages moves to its first button, Shift+Tab goes back, the arrow keys move between its buttons, and Escape clears the selection. A press anywhere else clears the selection too, which closes the menu.

Fill it with buttons and other controls that act on click. A text field won't work there: focusing it clears the selection. Its accessible name is "Text selection actions" (`selection.menu` in `messages`). In the components, attributes such as `class` and `aria-label` go to the panel. Inkbar positions the panel, so leave `top` and `left` out of its `style`. In plain DOM, pass `attrs` to `createSelectionMenu` for your own label, a class or `data-*` attributes.
