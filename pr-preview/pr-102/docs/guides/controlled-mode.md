# Controlled mode

> For agents: the full Inkbar documentation index is at https://inkbar.dev/pr-preview/pr-102/llms.txt. Every docs page is also available as Markdown: replace the trailing slash with `.md`, so https://inkbar.dev/pr-preview/pr-102/docs/quickstart/ becomes https://inkbar.dev/pr-preview/pr-102/docs/quickstart.md.

Hold the annotation list in your own state and let Inkbar propose each change.

By default Inkbar holds the annotations itself and gives you undo and redo. In controlled mode your app holds the list, and Inkbar proposes each change to you. Use it when the annotations belong in your own store, for example to save them as they change or to sync them between people.

Annotations another program put in the PDF stay inside Inkbar, and appear in your list only once the user edits or deletes one: see [Annotations from other programs](#annotations-from-other-programs).

In the examples, `loadAnnotations` stands for your own call to your server.

**Vue**

With `v-model:annotations`, Inkbar proposes each change through `update:annotations` and shows whatever list you pass back. To change annotations yourself, replace the array: `annotations.value = [...annotations.value, next]`. In-place mutation (`push`, `splice`, editing an item) is not observed, so the viewer never sees it.

Undo and redo are off in controlled mode unless you pass `:history="true"`. Inkbar then keeps a stack of your list's past values and applies undo and redo through `v-model`. Every change to the list is a step, including the list you load from your server when the document opens. Clear the history once that load has reached the viewer, so the first undo does not empty the list:

```vue
<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from 'vue'
import { InkRoot, InkViewport } from '@inkbar/vue'
import type { Annotation, InkDocument } from '@inkbar/core'
import { assets } from 'virtual:inkbar-assets'

defineProps<{ signedUrl: string; documentId: string }>()

const annotations = ref<Annotation[]>([])
const root = useTemplateRef<InstanceType<typeof InkRoot>>('root')

async function onReady(doc: InkDocument) {
  annotations.value = await loadAnnotations(doc.key)
  await nextTick()
  root.value?.history.clear()
}
</script>

<template>
  <InkRoot
    ref="root"
    v-model:annotations="annotations"
    :history="true"
    :src="{ url: signedUrl, key: documentId }"
    :assets="assets"
    @ready="onReady"
  >
    <InkViewport />
  </InkRoot>
</template>
```

Inside `InkRoot`, `useHistory()` returns the same object.

`key` identifies the document. Reuse the same key when only the signed URL changes and the document is not reloaded.

**React**

With `annotations` and `onAnnotationsChange`, Inkbar proposes each change through `onAnnotationsChange` and shows whatever list you pass back. To change annotations yourself, set a new array: `setAnnotations([...annotations, next])`. In-place mutation (`push`, `splice`, editing an item) is not observed, so the viewer never sees it.

Undo and redo are off in controlled mode unless you pass `history`. Inkbar then keeps a stack of your list's past values and applies undo and redo through `onAnnotationsChange`. Every change to the list is a step, including the list you load from your server when the document opens. Clear the history once that load has reached the viewer, so the first undo does not empty the list:

```tsx
import { useEffect, useRef, useState } from 'react'
import { InkRoot, InkViewport } from '@inkbar/react'
import type { InkRootHandle } from '@inkbar/react'
import type { Annotation, InkDocument } from '@inkbar/core'
import { assets } from 'virtual:inkbar-assets'

export function Review({
  signedUrl,
  documentId,
}: {
  signedUrl: string
  documentId: string
}) {
  const [annotations, setAnnotations] = useState<Annotation[]>([])
  const [loaded, setLoaded] = useState<string | null>(null)
  const root = useRef<InkRootHandle>(null)

  async function onReady(doc: InkDocument) {
    setAnnotations(await loadAnnotations(doc.key))
    setLoaded(doc.key)
  }

  // Runs after InkRoot has seen the loaded list.
  useEffect(() => {
    if (loaded) root.current?.history.clear()
  }, [loaded])

  return (
    <InkRoot
      ref={root}
      annotations={annotations}
      onAnnotationsChange={setAnnotations}
      history
      src={{ url: signedUrl, key: documentId }}
      assets={assets}
      onReady={onReady}
    >
      <InkViewport />
    </InkRoot>
  )
}
```

Inside `InkRoot`, `useHistory()` returns the same object.

`key` identifies the document. Reuse the same key when only the signed URL changes and the document is not reloaded.

**Svelte**

With `bind:annotations`, Inkbar proposes each change by writing the binding and shows whatever list it holds. To change annotations yourself, replace the array: `annotations = [...annotations, next]`. In-place mutation (`push`, `splice`, editing an item) is not observed, so the viewer never sees it. Declare the list with `$state.raw`, since Inkbar replaces it whole.

To decide on each proposal before it applies, use a function binding. The setter receives the proposed list; apply it, change it or drop it:

```svelte
<InkRoot
  src={{ url: signedUrl, key: documentId }}
  {assets}
  bind:annotations={() => annotations, (next) => (annotations = next.filter(allowed))}
>
  <InkViewport />
</InkRoot>
```

Undo and redo are off in controlled mode unless you pass `history={true}`. Inkbar then keeps a stack of your list's past values and applies undo and redo through the binding. Every change to the list is a step, including the list you load from your server when the document opens. Clear the history once that load has reached the viewer, so the first undo does not empty the list:

```svelte
<script lang="ts">
  import { tick } from 'svelte'
  import { InkRoot, InkViewport } from '@inkbar/svelte'
  import type { InkRootHandle } from '@inkbar/svelte'
  import type { Annotation, InkDocument } from '@inkbar/core'
  import { assets } from 'virtual:inkbar-assets'

  let { signedUrl, documentId }: { signedUrl: string; documentId: string } = $props()

  let annotations = $state.raw<Annotation[]>([])
  let root = $state<InkRootHandle | undefined>()

  async function onReady(doc: InkDocument) {
    annotations = await loadAnnotations(doc.key)
    await tick()
    root?.history.clear()
  }
</script>

<InkRoot
  bind:this={root}
  bind:annotations
  history={true}
  src={{ url: signedUrl, key: documentId }}
  {assets}
  {onReady}
>
  <InkViewport />
</InkRoot>
```

Inside `InkRoot`, `useHistory()` returns the same object.

`key` identifies the document. Reuse the same key when only the signed URL changes and the document is not reloaded.

## Without a framework

Pass `annotations: { mode: 'controlled', initial, onChange }` to [`createViewer`](https://inkbar.dev/pr-preview/pr-102/docs/frameworks/plain-dom.md#the-whole-viewer). `onChange` hears each proposed list, and nothing shows until you push a list back with `viewer.document.get()?.annotations.setControlledValue(next)`. `initial` applies to every document the viewer opens, including after `viewer.open()`, so push your own list in `onReady` for each new document:

```ts
import type { Annotation } from '@inkbar/core'
import { createViewer } from '@inkbar/core/dom'
import { assets } from 'virtual:inkbar-assets'

let annotations: Annotation[] = []

const viewer = createViewer(el, {
  source: { url: signedUrl, key: documentId },
  assets,
  annotations: {
    mode: 'controlled',
    initial: [],
    onChange: (next) => {
      annotations = next
      viewer.document.get()?.annotations.setControlledValue(next)
    },
  },
  onReady: async (doc) => {
    annotations = await loadAnnotations(doc.key)
    doc.annotations.setControlledValue(annotations)
  },
})
```

To refuse a change, call `doc.annotations.refuse()` in place of the push, as [Turning a change down](#turning-a-change-down) describes. With `createViewer`, undo and redo do nothing in controlled mode: your app owns the list, so it owns undo too.

## Turning a change down

Each change reaches you as a proposal, with the change that made it: the second argument of `update:annotations` in Vue, of `onAnnotationsChange` in React and Svelte, and of `onChange` without a framework. To turn one down, leave your list as it is and call `refuse()` on the document's annotations:

```ts
function onProposal(next: Annotation[], change: AnnotationChange) {
  if (allowed(change)) annotations = next
  else doc.annotations.refuse()
}
```

`doc` is the document the `ready` event (`onReady`) gives you. A refused move, edit or deletion leaves the annotation as your list holds it. A refused add goes away, and the next change starts from your list. Your undo history gets no step, since your list did not change.

Call `refuse()` in the handler or later, when a server says no. It drops every proposal you have not answered. A proposal you neither apply nor refuse logs `ControlledMutationIgnored` in a development build.

In Vue, handle `update:annotations` yourself in place of `v-model`. In Svelte, give `bind:annotations` a setter that does nothing, as in `bind:annotations={() => annotations, () => undefined}`, and decide in `onAnnotationsChange`.

## Files Inkbar saved

When a file holds annotations that Inkbar [saved into it](https://inkbar.dev/pr-preview/pr-102/docs/guides/saving.md#opening-a-saved-file), Inkbar proposes them once after the document opens: your list with the saved annotations added, with the reason `'file'`. Apply that proposal as you apply any other. Until you pass a list back, the viewer does not show them, and each save still keeps them in the file. After that, a save writes the list you passed, so a list without them removes them from the saved file.

## Annotations from other programs

Annotations another program put in the file are not in your list until the user changes one. An edit is proposed as an entry under the annotation's id, `pdf:<page>:<object>`, and a deletion as that entry with `removed: true`. The marker is viewer state and never goes into an export. While your list holds the entry, the viewer shows it. Drop the entry and the file's own copy comes back, which is how undo works for these.

- An entry applies only when its id names an annotation in the open file and its type, page and reply link are that annotation's, and only when the annotation's lock allows the change. Anything else is ignored: not shown, not saved, and left out of later proposals.
- Inkbar holds these entries back, and shows the file's own copies, until it has read the file a moment after `ready`.
- Push a new list, with new entry objects, for each change. An entry changed in place is not seen.
- Ids like `pdf:0:12R` exist in countless files, so key the list you store by document. `initial` applies to every document a viewer opens: keep these entries out of it, and push them in `onReady` for their own document.
- A save writes the edits into the file. When you open the saved bytes, drop these entries.

[Saving](https://inkbar.dev/pr-preview/pr-102/docs/guides/saving.md#annotations-from-other-programs) says which annotations stay locked and what an edit writes.

## Form fields

Form field values work the same way. Pass `fields` (`v-model:fields` in Vue, `bind:fields` in Svelte) to hold them in your own state. Inkbar keeps no undo history for controlled fields, and fields join the annotation history only when both are uncontrolled. [Forms](https://inkbar.dev/pr-preview/pr-102/docs/guides/forms.md#controlled-fields) has the examples.
