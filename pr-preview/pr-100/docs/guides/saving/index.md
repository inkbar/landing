# Saving

> For agents: the full Inkbar documentation index is at https://inkbar.dev/pr-preview/pr-100/llms.txt. Every docs page is also available as Markdown: replace the trailing slash with `.md`, so https://inkbar.dev/pr-preview/pr-100/docs/quickstart/ becomes https://inkbar.dev/pr-preview/pr-100/docs/quickstart.md.

Write annotations and form values into the PDF, so Download, Print and doc.save() give the file as it looks on screen.

Inkbar writes a session's annotations and changed form values into the PDF. Download, Print and `doc.save()` then give a file that looks as it does on screen, and other programs can read what was added. Open that file in Inkbar again and its annotations come back ready to edit.

Inkbar's engine, a build of PDFium that runs in the browser, writes the file. It is the same engine that reads and draws every file, so there is nothing to install or turn on: the engine's files come with the [assets](https://inkbar.dev/pr-preview/pr-100/docs/loading-assets.md) you already pass.

The download and print buttons, Ctrl or Cmd+S and Ctrl or Cmd+P hand over the file with the session's changes written into it. `doc.save()` resolves with the same bytes.

With no changes, a save gives the bytes the file was opened from. With changes, it writes through the document's engine. While the viewer has [stopped working](#when-the-viewer-stops-working), it starts an engine of its own for that one write, and rejects with `EngineUnavailable` only when that engine cannot start or stops too. `doc.getData()` always gives the bytes the file was opened from.

`doc.changed` is a readable that is true while the session differs from the file: its annotations from those it opened with, or a form value from the file's. The file's values are the ones the form holds when `ready` resolves. A value you set after that is a change, and so is one you pass at open. An edit or deletion of an annotation another program made is a change too, until it is undone.

## Opening documents yourself

A host that calls `openDocument` itself passes one more option, `pictures`. In a browser, `savePictures(document)` from `@inkbar/core/dom` supplies it. `createViewer` and the framework packages pass it for you.

```ts
import { openDocument } from '@inkbar/core'
import { savePictures } from '@inkbar/core/dom'

const doc = await openDocument(file, {
  assets,
  pictures: savePictures(document),
})
```

`pictures` gives a save three things from the browser: a picture of each line of text the standard fonts cannot set, a PNG copy of an image that is neither PNG nor JPEG, and the text widths the screen uses. Without it, a save lays text out with the standard fonts' own widths, so a line can break at a different word in the file than on screen. A text box with Chinese, Arabic or emoji text then fails the save with `SaveFailed`, and so does a stamp whose image is WebP.

## What goes into the file

- Each annotation becomes a standard PDF annotation that other programs can list, select and delete. A highlight is a Highlight, a note a Text annotation, a text box a FreeText and a drawing an Ink annotation. A loupe or a mask becomes a Stamp. A comment goes in the annotation's contents, and replies are saved as replies.
- Each annotation's look is drawn from the same description the screen uses, so it matches what you see in Inkbar, apart from [the differences below](#where-the-saved-file-differs-from-the-screen).
- The edits and deletions of annotations another program made, written in place: see [Annotations from other programs](#annotations-from-other-programs).
- Changed form values. Fields you did not change keep the look they came with.
- A redaction mark becomes a Redact annotation. A save does not apply it.

> **Caution:** Saving does not redact. The text and images under a redaction mark are still in the saved file, and anyone can copy them. Applying the marks removes them: see [Redaction](https://inkbar.dev/pr-preview/pr-100/docs/guides/redaction.md).

An encrypted file keeps its password. The open document holds the password until it closes, because a save, and a restart after the engine stops, open the file again in the engine.

### Signed files

A file with a digital signature is saved by appending the changes after the signed bytes, so the signature still verifies. Other viewers report that the file changed after signing. Any other file is rewritten.

Appending keeps the earlier versions of a signed file inside it. If you delete or edit an annotation that was already in a signed file, a reader can still recover the old one from the earlier version. A rewrite drops it.

### Loupes

A saved loupe holds a copy of its whole page's content, fonts and images included, and shows the part under the lens. If you redact that page later in another tool, the original content stays in the file inside the loupe. When Inkbar [applies redactions](https://inkbar.dev/pr-preview/pr-100/docs/guides/redaction.md), every loupe it writes gets a copy of the redacted page. A loupe that stays locked keeps its old copy, and the apply then fails ([the limits](https://inkbar.dev/pr-preview/pr-100/docs/guides/redaction.md#limits) say what to do). On a page with large images the copy also adds to the file's size.

## Opening a saved file

Annotations Inkbar saved come back as session annotations, with the same ids, ready to edit. Saving again replaces them, so each one is in the file once. They are not an undo step and do not count as a change.

They arrive a moment after `ready`, as one `replace` change with `reason: 'file'`. Until then the file's copy shows, locked. A signature saved on a signature field comes back on the field, and the field shows as signed.

In [controlled mode](https://inkbar.dev/pr-preview/pr-100/docs/guides/controlled-mode.md), `onChange` proposes them once, with `reason: 'file'`: your list with the saved annotations added. Apply that proposal as you apply any other, by pushing the list back. Until you push a list, the viewer does not show the saved annotations, and each save still keeps them in the file. The framework packages' undo history takes your answer as its starting point, so undo does not remove them.

Some annotations Inkbar saved stay locked:

- An annotation Inkbar saved that another program has since moved, edited, replied to or given a pop-up window.
- An annotation Inkbar saved that the page's annotation list holds written inline, as a direct object.
- An annotation Inkbar saved on a page that holds more annotations than the engine reports in full.

Inkbar's own replies to a note that stays locked stay locked with it.

An annotation Inkbar saved that another program changed since comes back as one of that program's: see the next section.

An unapplied Redact annotation from another program opens as an editable redaction mark. It looks like Inkbar's own marks and counts in the [apply confirmation](https://inkbar.dev/pr-preview/pr-100/docs/guides/redaction.md). The mark keeps its area, fill colour and overlay text. The apply draws that text as it draws the text of Inkbar's own marks, so the other program's font, size and repeat setting do not carry over. A save with changes, or an apply, removes the other program's copy and its pop-up window from the file and writes Inkbar's mark.

Such a mark stays locked when:

- The page's annotation list holds it written inline, as a direct object.
- An annotation that stays in the file replies to it.
- Its pop-up window is not listed on the same page, or does not name the mark as its parent.
- Inkbar cannot read it as a mark, as when it holds saved data from Inkbar that has since been changed.
- Its page holds more annotations than the engine reports in full.

The page draws a locked mark as the other program left it, and the apply skips it and counts it in `foreignMarks`.

## Annotations from other programs

People can edit and delete the annotations another program put in the file: highlights, underlines, strikeouts, squiggly underlines, notes, text boxes, squares, circles, lines, polygons, polylines and ink drawings. They move, resize, restyle and retype them with the same tools as Inkbar's own, and undo works on them. These annotations keep `source: 'pdf'` and their ids, `pdf:<page>:<object>`. Pass `fileAnnotations: 'locked'` to keep them as they are.

An annotation nobody edits is never written: a save leaves it as the other program wrote it. Inkbar draws one itself only from the first edit that changes how it looks, such as a move or a new colour. Until then the page draws the other program's drawing. A change to a note's text, a comment, an author or a reply changes the text and leaves the drawing alone. Deleting an annotation deletes its pop-up window and its replies too, and undo brings them all back.

They arrive locked, and get their lock state a moment after `ready`, in one `replace` change with `reason: 'file'`. Some stay locked, and the viewer says why in one sentence on the annotation and in its thread:

- It holds something Inkbar would lose if it drew it again, or did not read, such as rich text in more than one style, a measurement, a cloud border, leader lines, an optional layer, an appearance with several states, a blend mode, set in its drawing or in a form the drawing paints (multiply is allowed on highlights, underlines, strikeouts and squiggly underlines), an opacity set there that is not the annotation's own, a drawing Inkbar could not read to its end, a CMYK colour, a beveled or inset border, rounded corners, a line ending or note icon Inkbar does not draw, a text box whose border colour is set only in its text style, a bordered text box with coloured text whose border colour is not stated and whose drawing does not show it as a plain rectangle stroked in one colour, a text box with no border whose drawing has one, a callout with a filled ending, a font Inkbar cannot match by name, a text box whose drawing shows its text in another font than the one it names or in an embedded font, a text box whose drawing starts its text outside the box or where Inkbar's layout cannot start it and keep it inside the box, an opacity its drawing does not show, a dash or line the file states badly, a text box on a rotated page, an annotation that should not turn with a rotated page, or a key the PDF standard does not define, such as a program's private key. People can still delete it, and reply to a note or highlight.
- Its author locked it. Read-only locks all of it. A lock against moving still lets its text change. A lock on its contents stops only its text from changing. A note or highlight with a reply its author made read-only or locked cannot be deleted, since the reply would go with it.
- It is written inline in the page's annotation list, or its page holds more annotations than the engine reports in full. Inkbar cannot address it in a save, so it cannot be deleted either.
- It is a Redact annotation that did not open as a mark. It can be deleted.

Each annotation carries `locked`, `lockReason` (`'unsupported'`, `'author'`, `'inline'`, `'cut'`, `'mark'` or `'host'`), `deletable` and `textLocked`. `locked` no longer means "from the file": read `source` for that. To ask what people may do with one, call `doc.annotations.canEdit(a)`, `canEditText(a)` or `canRemove(a)`. Each takes the annotation or its id.

A text box from the file also gets `textOffset` in that change: `{ x, y, textAlign }`. `x` and `y` are in points: how far along the text and down the page the file starts the first line from where Inkbar's layout would start it. Inkbar lays the text out as if the box had that much padding, so a redraw leaves the first line where the file had it, and lines still wrap and the box still grows so that the text stays inside it. `textAlign` is the alignment `x` was measured with. While the box is aligned another way, by the user's change or by your entry in controlled mode, `x` is not applied and `y` still is. Left-aligned and justified text both start at the left edge, so a change between those two keeps `x`.

Inkbar keeps an offset only after checking it: the file's text, laid out with the offset, has to start where the file started it, stay inside the box on every line, still fit the box's height if it did before, and stay on one line if it was one. A box that fails the check stays locked with `lockReason: 'unsupported'`. Centred and right-aligned text of several lines fails it more often than left-aligned text. A text box Inkbar saved itself is never locked this way.

`textOffset` is absent when the file shows no text for the box, when the file starts the text where Inkbar would, on a rotated page, and when the read after `ready` failed. Like the lock state it is viewer state: Inkbar works it out again each time the file opens, a patch to it is ignored, it stays through every edit and undo, and it is never exported or passed to `onChange`. It is measured with the text widths in `pictures`, which `createViewer` and the framework packages pass. If you call `openDocument` without `pictures` and still show the document in the viewer, a centred or right-aligned first line with characters outside the standard fonts can start a little off.

### What an edit writes

A save changes each edited annotation where it is. It keeps its object, so the pop-up window and the replies the other program attached still point at it.

- A text edit writes the new text and modification date, and removes the rich text, which would disagree with it.
- The first edit that changes the look replaces the drawing with Inkbar's, sets the annotation's rectangle to the new drawing, and writes the colours, border, geometry and the rest of what Inkbar draws. The annotation moves to the end of the page's list, so other viewers draw it on top, as Inkbar does. Its pop-up window moves with it. Every entry Inkbar does not draw stays as the other program wrote it.
- Inkbar also stores its own data with an annotation it drew, so the next open reads back what no PDF entry holds, such as a square's corner radius. It uses that data only where it agrees with the file, so an annotation another program changed since is read from the file, and may come back locked.
- A deleted annotation goes with its pop-up window and its replies.

An edited annotation appears in `exportAnnotations` under its file id. Untouched ones and deletions do not.

### Limits

- The first redraw draws an annotation Inkbar's way, which can change its look. A note's icon becomes Inkbar's square icon, 22 points wide. A line's arrowhead takes Inkbar's size.
- A text box keeps the colour the file stroked its border's rectangle in. Its first line starts where the file drew it, for as long as the box keeps the alignment the file gave it (left-aligned and justified count as one). Aligned another way, the text keeps its height in the box and takes Inkbar's place across it. The lines after the first take Inkbar's line height, 1.2 times the font size, and Inkbar wraps the text by its own measure, so later lines can sit a little higher or lower than they did and can break at other words. In centred and right-aligned text only the first line is sure to keep its place. A box whose first line Inkbar cannot start where the file drew it stays locked. A text box saved with no text has no place to read: words typed into it after the file is reopened start where Inkbar starts them.
- A highlight or other text markup that another program drew with a multiply blend keeps that blend when Inkbar redraws it, on screen and in the saved file, so the text under it stays readable. On screen it sits under every annotation drawn in Inkbar.
- An ink drawing from another program is redrawn through exactly its points at an even width, so it keeps its shape. A dashed one keeps its dashes.
- The pop-up window of a line or drawing whose stroke reaches past its rectangle can move by up to half the stroke's width on the first redraw.
- Redrawing a text box adds a form dictionary to a file that has none, as writing a new text box does.
- A reply of a type Inkbar does not read, such as a stamp, stays in the file when its note is deleted, pointing at nothing.
- A certified file gets no rule of its own: an edit is saved as in any signed file.

## Where the saved file differs from the screen

- Text with characters outside the standard fonts, such as Chinese, Arabic or emoji, is saved as a picture of the line, at four pixels per point. It blurs at high zoom and cannot be selected. The annotation's contents keep the text.
- The standard fonts (Helvetica, Times and Courier) are not embedded, so each viewer draws them with its own equivalent. Widths match, and letter shapes can differ slightly.
- A note's drop shadow is not saved.
- A loupe in the saved file magnifies the page's content only. It leaves out the annotations and form fields under it.
- Form fields look as the engine draws them, which can differ from how Inkbar draws them on screen.
- Another viewer may redraw an annotation its user edits there.

XFA forms are not supported.

## When a save fails

When the engine cannot write the file, `doc.save()` rejects with `SaveFailed`:

- `details.stage` is `'write'`: the engine could not open or write this file, or an annotation could not be drawn for it.
- `details.annotation` holds an annotation's id when that annotation is the cause.

Download and Print then hand over nothing. The viewer says why in its message box, and your error handler (`onError`, or the `error` event in Vue) hears the error.

While a copy is being written, the download and print buttons show they are busy, and another press does nothing. Inkbar keeps the written copy until the next change, so Print after Download does not write the file twice.

The three messages are `saveFailed`, `saveUnavailable` and `preparingFile`, in the `viewer` group. [Translations](https://inkbar.dev/pr-preview/pr-100/docs/guides/translations.md) shows how to change them.

## When the viewer stops working

The engine runs in a worker. If it stops while a file is open, Inkbar starts a new one and opens the file in it again, and the reader sees nothing. When that fails, or the engine has stopped three times within 60 seconds, the document is stopped: `doc.engineStopped`, a readable, is true, every read rejects with `EngineUnavailable`, and the status stays `ready`.

The viewer then shows a notice over the pages: "The viewer stopped working. Your changes are kept.", with a Try again button. While it is up, annotating pauses, but scrolling, zooming and the sidebars keep working, and pages already drawn keep their image. A save with changes and an apply of redactions start an engine of their own for that one write and destroy it after. A write draws no pages, so it often finishes where the reads kept stopping the engine. Only when that engine cannot start or stops too do they fail with `EngineUnavailable`, and the download and print buttons then say saving is not available. The notice stays up either way. Your error handler (`onError`, or the `error` event in Vue) hears `EngineUnavailable` once each time the document stops.

Try again calls `doc.restartEngine()`, which you can also call from your own code. It starts a new engine and opens the file in it again, resolving once the document reads again and rejecting with `EngineUnavailable` when it does not. Either way the session's annotations, form values and history stay as they were.

The notice's words are `engineStopped`, `engineRetry` and `engineRestarting`, in the `viewer` group. [Translations](https://inkbar.dev/pr-preview/pr-100/docs/guides/translations.md) shows how to change them.

## Keeping a session outside the file

You can also keep a session without writing into the PDF. Store the annotations and form values as JSON in your own backend and import them on the next open: [Annotations](https://inkbar.dev/pr-preview/pr-100/docs/guides/annotations.md#saving-annotations) and [Forms](https://inkbar.dev/pr-preview/pr-100/docs/guides/forms.md#save-values-as-gloss) show how.
