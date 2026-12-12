# Theme tokens

> For agents: the full Inkbar documentation index is at https://inkbar.dev/pr-preview/pr-100/llms.txt. Every docs page is also available as Markdown: replace the trailing slash with `.md`, so https://inkbar.dev/pr-preview/pr-100/docs/quickstart/ becomes https://inkbar.dev/pr-preview/pr-100/docs/quickstart.md.

The shadcn-compatible tokens and the annotation colour variables that Inkbar's stylesheet reads.

The stylesheet is compatible with shadcn token names. It reads these when your page defines them, and uses its own values when it does not:

- `--background`
- `--foreground`
- `--muted`
- `--muted-foreground`
- `--border`
- `--primary`
- `--primary-foreground`
- `--ring`
- `--radius`

Dark values apply under `prefers-color-scheme: dark` or inside a `.dark` ancestor. Add `.light` to the root or an ancestor to keep the light values, including inside a `.dark` ancestor.

Colour tokens must hold complete CSS colour values. Tokens written as bare HSL channels (`--muted: 210 40% 96%`) do not work. Write the full colour instead:

```css
--muted: hsl(210 40% 96%);
```

## Interface tokens

The stylesheet maps those names onto its own tokens. Set these on `[data-ink-root]` to style Inkbar without touching the rest of your page:

| Variable               | Reads                  | Used for                                          |
| ---------------------- | ---------------------- | ------------------------------------------------- |
| `--ink-bg`             | `--muted`              | The area around the pages and status messages     |
| `--ink-fg`             | `--foreground`         | Text                                              |
| `--ink-muted-fg`       | `--muted-foreground`   | Secondary text                                    |
| `--ink-surface`        | `--background`         | Toolbar, popovers, cards and resize handles       |
| `--ink-border`         | `--border`             | Borders                                           |
| `--ink-accent`         | `--primary`            | Active tools, selection boxes and primary buttons |
| `--ink-accent-fg`      | `--primary-foreground` | Text on the accent colour                         |
| `--ink-ring`           | `--ring`               | Focus rings                                       |
| `--ink-radius`         | `--radius`             | Corner radius                                     |
| `--ink-page-shadow`    |                        | The shadow under each page                        |
| `--ink-text-selection` |                        | Text selection on the page                        |

Some parts can render outside the root, so they read the same tokens from their own element: the thread popover from `[data-ink-thread-popover]`, a panel made by `createPopover` from `[data-ink-popover]`, the zoom select's list from `[data-ink-select-content]`, the signature and password dialogs from `[data-ink-signature-dialog]` and `[data-ink-password-dialog]`, and form alerts from `[data-ink-form-alert]`. Sidebars read them from `[data-ink-sidebar]` too.

## Control sizes

Set these on an `InkToolbar`, or any ancestor, to size its controls:

| Variable             | Default    | Used for                                      |
| -------------------- | ---------- | --------------------------------------------- |
| `--ink-control-size` | `2.25rem`  | Height of buttons, fields and the zoom select |
| `--ink-icon-size`    | `1.125rem` | Size of the icons inside them                 |

## Form fields

Set these on `[data-ink-root]` to style fillable fields:

| Variable                   | Used for                                       |
| -------------------------- | ---------------------------------------------- |
| `--ink-form-field-bg`      | The tint on fillable fields                    |
| `--ink-form-field-focus`   | The focus ring and a signature field's Sign    |
| `--ink-form-field-invalid` | The outline on a field whose value was refused |

Fields sit on the white page, so these change little in dark mode. To turn the tint off, pass `formHighlight: false`. See [Forms](https://inkbar.dev/pr-preview/pr-100/docs/guides/forms.md#theming).

## Outline and links

Set these on `[data-ink-root]`. See [Outline and links](https://inkbar.dev/pr-preview/pr-100/docs/guides/outline-and-links.md#theming):

| Variable                    | Used for                                 |
| --------------------------- | ---------------------------------------- |
| `--ink-outline-indent`      | The indent for each level of the outline |
| `--ink-outline-item-height` | The minimum height of an outline item    |
| `--ink-outline-current-bg`  | The tint behind the current outline item |
| `--ink-link-hover`          | The tint over a link under the pointer   |

## Sidebars, thumbnails and marks

| Variable                      | Default                         | Used for                                                                                                                                                                                          |
| ----------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--ink-sidebar-width`         | `320px`                         | The open sidebar's width. The sidebar sets it on itself, so pass `defaultWidth` to change it. See [Sidebars](https://inkbar.dev/pr-preview/pr-100/docs/guides/sidebars.md#in-css)                                                       |
| `--ink-sidebar-rail-width`    | `48px`                          | The width of a sidebar's rail                                                                                                                                                                     |
| `--ink-thumbnail-width`       | Unset                           | A thumbnail's width in px when you pass no `width`. A thumbnail list caps it at its own width less a 16px gutter on each side. Unset, a list fills its width and a single thumbnail is 120px wide |
| `--ink-thumbnail-shadow`      | A hairline edge and a soft lift | The shadow around thumbnails and search result cards                                                                                                                                              |
| `--ink-mark-selected-outline` | `2px solid #2740f5`             | The outline on the mark of a plugin record selected in a list, on the page or by your app                                                                                                         |

## Annotation colours

Set these variables on `[data-ink-root]` to change the default colour for new annotations:

| Variable                                                                  | Used for                           |
| ------------------------------------------------------------------------- | ---------------------------------- |
| `--ink-highlight`, `--ink-underline`, `--ink-strikeout`, `--ink-squiggly` | Text markup                        |
| `--ink-note`                                                              | New notes                          |
| `--ink-free-text`                                                         | New text boxes (text colour)       |
| `--ink-shape`, `--ink-ink`                                                | Shapes, lines and freehand drawing |
| `--ink-redact`, `--ink-redact-fill`                                       | Redaction outline and fill         |

The theme declares these on `[data-ink-root]` itself, so a value on `:root` or another ancestor does not reach them. Target `[data-ink-root]`, or pass colours through the `defaults` option on `InkRoot` or `createViewer`.

Inkbar reads a colour when you create the annotation and stores it on the annotation. Changing a variable later affects new annotations only, and dark mode does not change annotation colours.

Inkbar draws an annotation from its data. A text box's fill, border, corner radius, alignment and text style come from the annotation, and `--ink-free-text` sets only the text colour a new text box starts with. A note keeps its own colour whatever `--ink-note` says, and the theme adds a drop shadow to it on screen.

## Search highlights

Set these on `[data-ink-root]` to colour the matches of a [search](https://inkbar.dev/pr-preview/pr-100/docs/guides/search.md):

| Variable               | Used for          |
| ---------------------- | ----------------- |
| `--ink-search-hit`     | Every match       |
| `--ink-search-current` | The current match |

The theme draws the matches in a layer that multiplies with the page, so the text shows through the colour. Pages stay white in dark mode, so one pair of values serves both.
