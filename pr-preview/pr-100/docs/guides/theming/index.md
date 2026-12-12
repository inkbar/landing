# Theming

> For agents: the full Inkbar documentation index is at https://inkbar.dev/pr-preview/pr-100/llms.txt. Every docs page is also available as Markdown: replace the trailing slash with `.md`, so https://inkbar.dev/pr-preview/pr-100/docs/quickstart/ becomes https://inkbar.dev/pr-preview/pr-100/docs/quickstart.md.

Import Inkbar's default stylesheet, then restyle the PDF viewer with your own design tokens and CSS.

`@inkbar/theme` holds the default styles for the Inkbar components: one stylesheet, no JavaScript.

Install it as the [Quickstart](https://inkbar.dev/pr-preview/pr-100/docs/quickstart.md) shows.

Import the stylesheet once in your app:

```ts
import '@inkbar/theme/theme.css'
```

Every rule sits in `@layer inkbar` and inside `:where()`, so each selector has zero specificity. Your unlayered CSS overrides it without `!important`.

Annotations are the exception. Inkbar draws each one from its data and locks the paint, so a stylesheet cannot change an annotation's fill, stroke or text. It can still hide, move or filter the annotation's element.

## Layer order

Cascade layers win by order, whatever the specificity. The browser orders layers by first appearance, so if your stylesheet declares its own layers before this file loads, `inkbar` comes later and beats them. Declare `inkbar` first, at the top of your main stylesheet:

```css
@layer inkbar, utilities;
```

Put `inkbar` ahead of your own layer names, and your utility classes override the theme.

## Tokens

The stylesheet is compatible with shadcn token names. It reads `--background`, `--foreground`, `--muted`, `--muted-foreground`, `--border`, `--primary`, `--primary-foreground`, `--ring` and `--radius` when your page defines them, and uses its own values when it does not. Dark values apply under `prefers-color-scheme: dark` or inside a `.dark` ancestor. Add `.light` to the root or an ancestor to keep the light values, including inside a `.dark` ancestor.

Colour tokens must hold complete CSS colour values. Tokens written as bare HSL channels (`--muted: 210 40% 96%`) do not work. Write the full colour instead:

```css
--muted: hsl(210 40% 96%);
```

## Layout

The root and viewport fill their parent as a column, and the scroll area takes the remaining height. Give the parent a height and the document scrolls inside it.

## Toolbars

The theme gives each toolbar a background and padding and styles the controls in it. You decide where the toolbar sits and what separates it from the document. `--ink-control-size` and `--ink-icon-size` set the size of a toolbar's controls and icons:

```css
.my-page-bar {
  --ink-control-size: 2rem;
  --ink-icon-size: 1rem;
  border-top: 1px solid var(--border);
}
```

## Your own controls

Two classes give your own controls the look of the built-in ones. Add `ink-select` to a `<select>` to give it the zoom select's box and chevron. To put an icon in a field, wrap the input in `ink-input-group` and add an `ink-input-accessory` before it for an icon at the start, or after it for one at the end. The icon lets clicks through to the field, and the input makes room for it. The find bar and the search results field use this for their search icon.

```html
<select class="ink-select">
  …
</select>

<div class="ink-input-group">
  <span class="ink-input-accessory"><svg aria-hidden="true">…</svg></span>
  <input type="text" aria-label="Filter notes" />
</div>
```

## Annotation colours

The annotation colours have their own variables, such as `--ink-highlight` and `--ink-redact`. The theme declares them on the root element, so set yours there too:

```css
[data-ink-root] {
  --ink-highlight: #e4ff4a;
}
```

[Theme tokens](https://inkbar.dev/pr-preview/pr-100/docs/reference/theme-tokens.md) lists them all, along with the interface tokens.
