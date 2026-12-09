/**
 * The rendering comparison's data, shaped for its page at /rendering/ and the page's Markdown
 * twin. Both read every number and every sentence about the data from here, so the two say the
 * same thing. Plain TypeScript with no imports, so the unit tests run it under Node.
 */

export const RENDERERS = ['inkbar', 'pdfjs', 'poppler', 'ghostscript', 'quartz'] as const
export type Renderer = (typeof RENDERERS)[number]
export type SetName = 'outside' | 'fixtures'
export type Group = 'comparable' | 'standard-fonts' | 'other-fonts' | 'no-appearance'

export interface PageResult {
  set: SetName
  file: string
  page: number
  group: Group
  drawn: Renderer[]
  blank: boolean
  /** `a|b` with a before b in RENDERERS order; present only when both drew. */
  agree: Record<string, boolean>
}
export interface RendererCount {
  agreesWithMost: number
  standsAlone: number
  agreesWithInkbar: number
  notDrawn: number
}
export interface Counts {
  pages: number
  blank: number
  split: number
  byRenderer: Record<Renderer, RendererCount>
  groups: Record<Group, number>
}
export interface Results {
  date: string
  inkbar: string
  versions: Record<Renderer, string>
  machines: { linux: string; mac: string }
  constants: Record<string, number>
  counts: Record<SetName, Counts>
  pages: PageResult[]
}

export interface ShownEntry {
  set: SetName
  file: string
  page: number
  title: string
  cause?: string
  source: string
  group: Group
  /** The renderer the difference picture compares Inkbar with; absent when there is none. */
  diffWith?: Renderer
}
export interface ShownFile {
  images: { maxWidth: number; pixelsPerPoint: number; format: string }
  differs: ShownEntry[]
  split: ShownEntry[]
  hard: ShownEntry[]
  leftOut: ShownEntry[]
}

export const LABELS: Record<Renderer, string> = {
  inkbar: 'Inkbar',
  pdfjs: 'PDF.js',
  poppler: 'Poppler',
  ghostscript: 'Ghostscript',
  quartz: 'Quartz',
}

/** The sets in the order the page shows them: the outside files carry the headline. */
export const SETS: readonly SetName[] = ['outside', 'fixtures']
export const SET_NAMES: Record<SetName, string> = {
  outside: 'Outside files',
  fixtures: "Inkbar's test files",
}

/** The groups left out of the counts, in the order the page lists them. */
export const LEFT_OUT_GROUPS = ['standard-fonts', 'other-fonts', 'no-appearance'] as const
export const GROUP_NAMES: Record<Group, string> = {
  comparable: 'Everything is in the file (counted)',
  'standard-fonts': 'A standard font is not in the file',
  'other-fonts': 'Another font is not in the file',
  'no-appearance': 'An annotation has no appearance',
}
/** Why a page of a group outside the counts is left out, as the end of a sentence. */
const GROUP_REASONS: Record<Group, string> = {
  comparable: 'everything the drawing needs is in the file',
  'standard-fonts': 'the file names a standard font without carrying it',
  'other-fonts': 'the file names another font without carrying it',
  'no-appearance': 'an annotation in the file has no appearance of its own',
}

export const TITLE = 'How Inkbar draws PDFs, compared'
export const TOOL_URL = 'https://github.com/inkbar/inkbar/tree/main/comparison'

/** "A", "A and B", "A, B and C". */
export function list(words: readonly string[]): string {
  if (words.length <= 1) return words.join('')
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`
}

/** "1 page", "3 pages". */
export function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`
}

const WORDS = [
  'no',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
]
/** "three pages", for counts small enough to read better as words. */
export function countInWords(n: number, one: string, many = `${one}s`): string {
  return `${WORDS[n] ?? n} ${n === 1 ? one : many}`
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export interface CountRow {
  renderer: Renderer
  label: string
  agreesWithMost: number
  of: number
  standsAlone: number
}

/** One row per renderer, in RENDERERS order, out of the set's counted pages. */
export function countRows(results: Results, set: SetName): CountRow[] {
  const counts = results.counts[set]
  return RENDERERS.map((renderer) => ({
    renderer,
    label: LABELS[renderer],
    agreesWithMost: counts.byRenderer[renderer].agreesWithMost,
    of: counts.pages,
    standsAlone: counts.byRenderer[renderer].standsAlone,
  }))
}

export interface SetFacts {
  /** Files in the set. */
  files: number
  /** Pages drawn, in every group. */
  pages: number
  /** Comparable pages all five drew: the pages the table counts. */
  counted: number
  blank: number
  split: number
  groups: Record<Group, number>
  notDrawn: { renderer: Renderer; pages: number }[]
}

export function setFacts(results: Results, set: SetName): SetFacts {
  const pages = results.pages.filter((page) => page.set === set)
  const counts = results.counts[set]
  return {
    files: new Set(pages.map((page) => page.file)).size,
    pages: pages.length,
    counted: counts.pages,
    blank: counts.blank,
    split: counts.split,
    groups: counts.groups,
    notDrawn: RENDERERS.map((renderer) => ({
      renderer,
      pages: counts.byRenderer[renderer].notDrawn,
    })).filter(({ pages }) => pages > 0),
  }
}

/** How many of a file's pages were drawn, from the highest page number in the results. */
export function pagesPerFile(results: Results): number {
  return Math.max(...results.pages.map((page) => page.page))
}

export interface Picture {
  renderer: Renderer
  label: string
  /** The picture's path under src/assets/rendering/. */
  name: string
  alt: string
}

export interface PageBlock {
  entry: ShownEntry
  id: string
  pictures: Picture[]
  diff?: { with: Renderer; label: string; name: string; alt: string }
  /** The renderers whose drawing agrees with Inkbar's, in RENDERERS order. */
  agreeWithInkbar: Renderer[]
  /** No renderer agrees with three of the other four. */
  noMajority: boolean
  /** Inkbar agrees with none of the others, and the other four all agree. */
  standsAlone: boolean
}

/** Where the export put a picture: `<set>/<file>-<page>-<renderer>.webp`. */
export function pictureName(entry: ShownEntry, kind: Renderer | 'diff'): string {
  const suffix = kind === 'diff' ? 'inkbar-diff' : kind
  return `${entry.set}/${entry.file}-${entry.page}-${suffix}.webp`
}

const pairKey = (a: Renderer, b: Renderer) =>
  RENDERERS.indexOf(a) < RENDERERS.indexOf(b) ? `${a}|${b}` : `${b}|${a}`

function where(entry: Pick<ShownEntry, 'set' | 'file' | 'page'>): string {
  return `${entry.set}/${entry.file} page ${entry.page}`
}

/** One shown page: its five pictures, its difference picture, and who agrees with Inkbar. */
export function pageBlock(
  results: Results,
  entry: ShownEntry,
  split: ReadonlySet<string>
): PageBlock {
  const result = results.pages.find(
    (page) =>
      page.set === entry.set && page.file === entry.file && page.page === entry.page
  )
  if (!result) throw new Error(`no result: ${where(entry)}`)
  const agrees = (a: Renderer, b: Renderer) => result.agree[pairKey(a, b)] === true
  const others = RENDERERS.filter((renderer) => renderer !== 'inkbar')
  const agreeWithInkbar = others.filter((renderer) => agrees('inkbar', renderer))
  const standsAlone =
    agreeWithInkbar.length === 0 &&
    others.every((a) => others.every((b) => a === b || agrees(a, b)))
  const page = `${entry.title}, page ${entry.page}`
  return {
    entry,
    id: `${entry.set}-${entry.file}-${entry.page}`,
    pictures: RENDERERS.map((renderer) => ({
      renderer,
      label: LABELS[renderer],
      name: pictureName(entry, renderer),
      alt: `${LABELS[renderer]}: ${page}`,
    })),
    diff: entry.diffWith && {
      with: entry.diffWith,
      label: `Inkbar against ${LABELS[entry.diffWith]}`,
      name: pictureName(entry, 'diff'),
      alt: `Where Inkbar and ${LABELS[entry.diffWith]} differ: ${page}`,
    },
    agreeWithInkbar,
    noMajority: split.has(where(entry)),
    standsAlone,
  }
}

/**
 * Every page where Inkbar differs, each once, grouped by set with the outside files first. A
 * split page is a differing page too, so it is marked in place and never shown twice.
 */
export function differingSets(
  results: Results,
  shown: ShownFile
): { set: SetName; blocks: PageBlock[] }[] {
  const differs = new Set(shown.differs.map(where))
  for (const entry of shown.split) {
    if (!differs.has(where(entry))) {
      throw new Error(`split page not in differs: ${where(entry)}`)
    }
  }
  const split = new Set(shown.split.map(where))
  return SETS.map((set) => ({
    set,
    blocks: shown.differs
      .filter((entry) => entry.set === set)
      .map((entry) => pageBlock(results, entry, split)),
  })).filter(({ blocks }) => blocks.length > 0)
}

/** The blocks of a hand-picked list, `hard` or `leftOut`, in the list's order. */
export function pickedBlocks(results: Results, shown: ShownFile, entries: ShownEntry[]) {
  const split = new Set(shown.split.map(where))
  return entries.map((entry) => pageBlock(results, entry, split))
}

/** Every shown page needs its cause sentence before anything is drawn. */
export function checkCauses(shown: ShownFile): void {
  for (const entry of [...shown.differs, ...shown.hard, ...shown.leftOut]) {
    if (!entry.cause?.trim())
      throw new Error(`missing cause: ${entry.file} page ${entry.page}`)
  }
}

// The copy shared by the page and its twin. Every number in it comes from the data.

export function lede(results: Results): string {
  return `Inkbar draws PDF pages with its own build of PDFium, compiled to WebAssembly. To compare its drawings with those of other renderers, we drew the first ${countInWords(pagesPerFile(results), 'page')} of every file in two sets with five renderers: ${list(RENDERERS.map((r) => LABELS[r]))}. A pixel check then compared each pair of drawings of a page. It allows for anti-aliasing and for thin lines drawn at another weight, and two drawings agree when it finds no difference. The counts treat no renderer as the reference: they show which renderers draw a page alike, and say nothing about which drawing is right.`
}

export const DEFINITIONS =
  'A page counts when everything needed to draw it is in the file and all five renderers drew it. On a counted page, a renderer agrees with most when its drawing agrees with at least three of the other four. It stands alone when its drawing agrees with none of the others and those four all agree with each other.'

export function setIntro(results: Results, set: SetName): string {
  const facts = setFacts(results, set)
  const size = `${count(facts.pages, 'page')} drawn, ${facts.counted} of them counted`
  return set === 'outside'
    ? `${count(facts.files, 'file')} from GovDocs1, a public collection of documents from United States government web sites, picked by a fixed rule: ${size}.`
    : `The ${count(facts.files, 'file')} Inkbar's own tests open: ${size}. Some come from PDFium's tests, and Inkbar's own tools generate the rest. Many are small files written to exercise one feature of the format, so they are harder than ordinary documents.`
}

export function caption(results: Results, set: SetName): string {
  return `${SET_NAMES[set]}: ${count(results.counts[set].pages, 'counted page')}`
}

/** What sits under a set's table: split and blank pages, pages not drawn, groups left out. */
export function afterTable(results: Results, set: SetName): string[] {
  const facts = setFacts(results, set)
  const lines = [
    `On ${facts.split} of the ${facts.counted} counted pages no renderer agrees with three of the others. ${facts.blank === 0 ? 'None of the counted pages is blank.' : `${capital(count(facts.blank, 'counted page'))} ${facts.blank === 1 ? 'is' : 'are'} blank, and every renderer agrees on ${facts.blank === 1 ? 'it' : 'them'}.`}`,
  ]
  lines.push(
    facts.notDrawn.length === 0
      ? 'Every renderer drew every page.'
      : `${capital(list(facts.notDrawn.map(({ renderer, pages }) => `${LABELS[renderer]} could not draw ${count(pages, 'page')}`)))}; a page a renderer could not draw is left out of the counts.`
  )
  lines.push(
    `Left out of the counts: ${list(
      LEFT_OUT_GROUPS.map(
        (group) => `${count(facts.groups[group], 'page')} where ${GROUP_REASONS[group]}`
      )
    )}.`
  )
  return lines
}

export function differsIntro(results: Results, shown: ShownFile): string[] {
  const blocks = differingSets(results, shown).flatMap(({ blocks }) => blocks)
  const noMajority = blocks.filter((block) => block.noMajority).length
  const alone = blocks.filter((block) => block.standsAlone).length
  return [
    `Every counted page, in either set, where Inkbar's drawing agrees with fewer than three of the other four: ${count(blocks.length, 'page')}. On ${noMajority} of the ${blocks.length} there is no majority: no renderer agrees with three of the others. Inkbar stands alone on ${alone === 0 ? 'none of them' : `${alone} of them`}.`,
  ]
}

export const DIFF_KEY =
  "The picture after the five drawings marks where Inkbar's drawing and one other differ, over a faded copy of Inkbar's: red where they differ after a blur, blue where a pixel has nothing like it within a pixel in the other drawing, and orange where flat areas differ in colour."

export function setSummary(blocks: PageBlock[]): string {
  const n = blocks.length
  const some = (k: number) => (k < n ? `${k} of them` : n === 1 ? 'it' : 'all of them')
  const noMajority = blocks.filter((block) => block.noMajority).length
  const alone = blocks.filter((block) => block.standsAlone).length
  const parts = [`${capital(count(n, 'page'))}.`]
  if (noMajority > 0) {
    parts.push(`No renderer agrees with three of the others on ${some(noMajority)}.`)
  }
  if (alone > 0) parts.push(`Inkbar stands alone on ${some(alone)}.`)
  return parts.join(' ')
}

export const HARD_INTRO =
  'Pages we picked by hand for features that are hard to draw, whether or not the renderers agree on them. Since we picked them, they say nothing about how often renderers agree. A page outside the counted group says why.'

export function leftOutIntro(): string {
  return 'Some files leave part of the drawing to the renderer. A file can name a font without carrying it, either one of the standard fonts such as Helvetica or Times, or another font. Each renderer then sets the text in its own substitute. An annotation can come without an appearance of its own, and each renderer then draws it its own way, or leaves it out. Drawings of such pages differ for reasons outside the drawing code, so the counts leave them out. The table counts them by group:'
}

/** The line under a block's drawings: who agrees with Inkbar, and how the page stands. */
export function agreementLine(block: PageBlock): string {
  const who = block.agreeWithInkbar.map((r) => LABELS[r])
  return `Drawings that agree with Inkbar's: ${who.length === 0 ? 'none' : list(who)}.`
}

/** Labels for a block: no majority, Inkbar alone, or the group that keeps it out of the counts. */
export function blockNotes(block: PageBlock): string[] {
  const notes: string[] = []
  if (block.noMajority) notes.push('No majority')
  if (block.standsAlone) notes.push('Inkbar stands alone')
  if (block.entry.group !== 'comparable') {
    notes.push(`Not counted: ${GROUP_REASONS[block.entry.group]}`)
  }
  return notes
}

/** Which file and page, and where the file comes from. Starts in lower case. */
export function fileLine(entry: ShownEntry): string {
  const file =
    entry.set === 'outside' ? `GovDocs1 file ${entry.file}` : `test file ${entry.file}`
  return `${file}, page ${entry.page}. Source: ${entry.source}`
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
})
export function runDate(results: Results): string {
  return dateFormat.format(new Date(`${results.date}T00:00:00Z`))
}

export function machinesLine(results: Results): string {
  return `${list(RENDERERS.filter((r) => r !== 'quartz').map((r) => LABELS[r]))} ran on ${results.machines.linux}, Inkbar and PDF.js in headless Chromium, and Quartz ran on ${results.machines.mac}. Quartz is how macOS draws PDFs in Preview, through PDFKit. We made the run on ${runDate(results)}.`
}

export function sizeLine(shown: ShownFile): string {
  const ppp = shown.images.pixelsPerPoint
  // A US Letter page is 612 points wide.
  const ratio = shown.images.maxWidth / (612 * ppp)
  const share = ratio === 0.5 ? 'half' : `${Math.round(ratio * 100)}% of`
  return `We drew every page at ${count(ppp, 'pixel')} per point, on white, at the page's own rotation, with annotations and form fields as each renderer draws them by default. The pictures on this page are at most ${shown.images.maxWidth} pixels wide: ${share} the size the check compared for a US Letter page, and less for a larger one. Select a drawing to open it at that size.`
}

/** One of the check's constants, as the run recorded it. */
function constant(results: Results, name: string): number {
  const value = results.constants[name]
  if (value === undefined) throw new Error(`missing constant: ${name}`)
  return value
}

/** The check, in plain words, with its constants from the results. */
export function checkLines(results: Results, shown: ShownFile): string[] {
  const c = (name: string) => constant(results, name)
  const run = c('MAX_UNMATCHED_RUN') / shown.images.pixelsPerPoint
  return [
    `Both drawings are blurred over ${count(c('BLUR_RADIUS'), 'pixel')}, so anti-aliasing washes out. Pixels that still differ by more than ${c('CHANNEL_TOLERANCE')} of 255 on a channel must be few, and must not crowd into one small area.`,
    `Without the blur, a straight run of pixels with nothing like them nearby in the other drawing may be at most ${run} points long. This catches a missing rule.`,
    `Where both drawings are one flat colour, the colours may differ by at most ${c('FLAT_TOLERANCE')} of 255. This catches a missing pale fill.`,
    'A thin line drawn at another weight, or half a pixel over, counts as the same line.',
    `Drawings whose sizes differ by at most ${count(c('FIT_TOLERANCE'), 'pixel')} are compared over their common area, and a larger difference counts as disagreement. Poppler and Quartz ignore a page's /UserUnit, so they draw a page that sets it at another size.`,
  ]
}

export function blindSpots(
  results: Results,
  shown: ShownFile
): { misses: string; overcalls: string; caveat: string } {
  const c = (name: string) => constant(results, name)
  const run = c('MAX_UNMATCHED_RUN') / shown.images.pixelsPerPoint
  const window = 2 * c('BLUR_RADIUS') + 1
  return {
    misses: `A drawing that leaves out one of these can still agree: a rule shorter than ${run} points, a diagonal rule or a dashed one; a pale hairline; a thin rule drawn paler, such as grey in place of black; a pale shape narrower than ${window} pixels; a flat tint within ${c('FLAT_TOLERANCE')} of 255 of the other drawing's; a small mark such as the dot on an i.`,
    overcalls:
      'The check calls some pairs different that a person would call the same: a thick line drawn at another weight, the edge of a large letter a pixel over, a pale seam where two fills meet, or an image resampled with softer edges. We checked samples of pairs by eye, and the notes with the tool say what we found.',
    caveat:
      'Agreeing with most is evidence that renderers draw a page alike. Four renderers can share a mistake, and a renderer that stands alone can be the only one that follows the file.',
  }
}

// The Markdown twin.

const cell = (text: string) => text.replace(/\|/g, '\\|')

function countTable(results: Results, set: SetName): string {
  return [
    `**${caption(results, set)}**`,
    '',
    '| Renderer | Agrees with most | Stands alone |',
    '| -------- | ---------------- | ------------ |',
    ...countRows(results, set).map(
      (row) =>
        `| ${row.label} | ${row.agreesWithMost} of ${row.of} | ${row.standsAlone} |`
    ),
  ].join('\n')
}

function blockMarkdown(block: PageBlock): string {
  const { entry } = block
  return `- **${entry.title}**, ${fileLine(entry)}. ${[...blockNotes(block).map((note) => `${note}.`), entry.cause ?? '', agreementLine(block)].join(' ')}`
}

function groupTable(results: Results): string {
  return [
    `| Pages drawn, by what the file carries | ${SETS.map((set) => SET_NAMES[set]).join(' | ')} |`,
    `| ----- | ${SETS.map(() => '---').join(' | ')} |`,
    ...(['comparable', ...LEFT_OUT_GROUPS] as const).map(
      (group) =>
        `| ${cell(GROUP_NAMES[group])} | ${SETS.map((set) => results.counts[set].groups[group]).join(' | ')} |`
    ),
  ].join('\n')
}

export interface MarkdownOptions {
  /** The site's absolute URL, ending in a slash. */
  site?: string
  /** The note for agents, quoted under the heading. */
  note?: string
}

/** The whole page as Markdown, for agents. */
export function markdown(
  results: Results,
  shown: ShownFile,
  { site = 'https://inkbar.dev/', note }: MarkdownOptions = {}
): string {
  checkCauses(shown)
  const parts: string[] = [`# ${TITLE}`]
  if (note) parts.push(`> ${note}`)
  parts.push(lede(results), '## The count', DEFINITIONS)
  for (const set of SETS) {
    parts.push(
      `### ${SET_NAMES[set]}`,
      setIntro(results, set),
      countTable(results, set),
      ...afterTable(results, set)
    )
  }
  parts.push(
    '## Where Inkbar differs',
    ...differsIntro(results, shown),
    'The page shows the five drawings of each, and a picture of where Inkbar and one other differ.'
  )
  for (const { set, blocks } of differingSets(results, shown)) {
    parts.push(
      `### ${SET_NAMES[set]}`,
      setSummary(blocks),
      blocks.map(blockMarkdown).join('\n')
    )
  }
  parts.push(
    '## Hard cases',
    HARD_INTRO,
    pickedBlocks(results, shown, shown.hard).map(blockMarkdown).join('\n'),
    '## Fonts and appearances the file leaves out',
    leftOutIntro(),
    groupTable(results),
    'Examples:',
    pickedBlocks(results, shown, shown.leftOut).map(blockMarkdown).join('\n'),
    '## How this was measured',
    [
      '| Renderer | Version |',
      '| -------- | ------- |',
      ...RENDERERS.map((r) => `| ${LABELS[r]} | ${cell(results.versions[r])} |`),
    ].join('\n'),
    machinesLine(results),
    sizeLine(shown),
    '### The check',
    checkLines(results, shown)
      .map((line) => `- ${line}`)
      .join('\n'),
    '### What the check cannot see',
    ...Object.values(blindSpots(results, shown)),
    `The comparison tool, with a full account of the method, is in the Inkbar repository: ${TOOL_URL}. The results file has the verdict for every pair of drawings of every page: ${site}rendering/results.json.`
  )
  return `${parts.join('\n\n')}\n`
}
