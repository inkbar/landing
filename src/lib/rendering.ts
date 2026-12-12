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
  /** The file was added to its set by hand, outside the selection rule. */
  byHand?: boolean
  /** The difference picture shows no mark at the size a row shows it. */
  diffTooFine?: boolean
  /** Nor at the size the page copies, so the picture was not copied. */
  diffHidden?: boolean
}
/** One pass of the selection rule. */
export interface Pass {
  picked: number
  leftOut: number
  /** Read for whether it is fit to publish before the comparison drew it; false when after. */
  readBeforeDrawing: boolean
  /**
   * The files it left out after drawing included pages where a renderer other than Inkbar stood
   * alone and pages where Inkbar differed.
   */
  leftOutShowedDifferences: boolean
  /** The pass's counted pages now, and those where Inkbar agrees with most. */
  counted?: Tally
}
export interface Tally {
  pages: number
  inkbarAgreesWithMost: number
}
/** The fixtures' counted pages and files, and those from PDFium's own tests. */
export interface PdfiumShare {
  pages: number
  files: number
  fromPdfium: { pages: number; files: number }
}
/** How the outside set was chosen. */
export interface Selection {
  /** Files the selection rule chose, in all its passes. */
  picked: number
  /** Files added outside the rule. */
  byHand: number
  /** Of the files added by hand, those later left out. */
  byHandLeftOut: number
  /** Files left out after a read-through, from those picked or added. */
  removed: number
  passes: Pass[]
  byHandCounted?: Tally
}
export interface ShownFile {
  images: { maxWidth: number; pixelsPerPoint: number; format: string }
  selection?: Selection
  fixtures?: PdfiumShare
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
export const SOURCES_URL =
  'https://github.com/inkbar/inkbar/blob/main/comparison/SOURCES.md'
export const README_URL =
  'https://github.com/inkbar/inkbar/blob/main/comparison/README.md'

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
  /** In place of a difference picture not copied. */
  diffNote?: string
  /** The difference picture's marks are too small to show in a row: link it, with a note. */
  diffTooFine?: true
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
    ...(entry.diffWith &&
      entry.diffTooFine &&
      entry.diffHidden && { diffNote: DIFF_HIDDEN }),
    ...(entry.diffWith &&
      entry.diffTooFine &&
      !entry.diffHidden && { diffTooFine: true as const }),
    ...(entry.diffWith &&
      !entry.diffHidden && {
        diff: {
          with: entry.diffWith,
          label: `Inkbar against ${LABELS[entry.diffWith]}`,
          name: pictureName(entry, 'diff'),
          alt: `Where Inkbar and ${LABELS[entry.diffWith]} differ: ${page}`,
        },
      }),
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

// The copy shared by the page and its twin. Every number in it comes from the data, except the
// figures in RECORDED and the eye-check samples in blindSpots, which earlier runs recorded.

/**
 * Figures from earlier runs that the current results cannot give, as the comparison tool's
 * README records them ("The counts now" and "Inkbar on the outside files, pass by pass"). The
 * first pass's come from the run of 2026-12-08 with Inkbar 0.20.0, after the thin-line rule, and
 * the same drawings less the files each read-through left out (`results-before-larger.json`).
 */
export const RECORDED = {
  /** With Inkbar 0.20.0 Inkbar stood alone on one counted fixture page; 0.21.0 fixed it. */
  fixedFault: { engine: '0.20.0', fixedIn: '0.21.0' },
  /** With Inkbar 0.21.0 Inkbar stood alone on one counted outside page; 0.22.0 fixed it. */
  fixedOutsideFault: { engine: '0.21.0', fixedIn: '0.22.0' },
  firstPass: {
    engine: '0.20.0',
    /** The first pass's 122 files before any was left out. */
    before: { pages: 90, inkbarAgreesWithMost: 78 },
    /** The 48 files the read-through of the text left out. */
    textLeftOut: { files: 48, pages: 41, inkbarAgreesWithMost: 40 },
    /** The 21 files the look at the drawings left out. */
    drawingsLeftOut: { files: 21, pages: 17, inkbarAgreesWithMost: 10 },
    /** The 53 files kept, drawn with 0.20.0; the results give them with the current engine. */
    kept: { pages: 32, inkbarAgreesWithMost: 28 },
  },
} as const

/**
 * The first pass's recorded figures, checked against `counted`, the results' figures for the
 * files kept. Throws unless the files left out account for the difference and the files kept
 * give the same figures as with the earlier engine.
 */
function firstPassFigures(counted: Tally) {
  const { before, textLeftOut, drawingsLeftOut, kept, engine } = RECORDED.firstPass
  const differs = (t: Tally) => t.pages - t.inkbarAgreesWithMost
  if (
    before.pages - textLeftOut.pages - drawingsLeftOut.pages !== kept.pages ||
    before.inkbarAgreesWithMost -
      textLeftOut.inkbarAgreesWithMost -
      drawingsLeftOut.inkbarAgreesWithMost !==
      kept.inkbarAgreesWithMost ||
    counted.pages !== kept.pages ||
    counted.inkbarAgreesWithMost !== kept.inkbarAgreesWithMost
  ) {
    throw new Error(
      `the recorded first-pass figures do not lead to the ${counted.inkbarAgreesWithMost} of ${counted.pages} the results give`
    )
  }
  return {
    engine,
    before,
    textLeftOut,
    drawingsLeftOut: { ...drawingsLeftOut, differs: differs(drawingsLeftOut) },
    /** Pages where Inkbar differed before the look at the drawings. */
    differedBeforeLook: differs(before) - differs(textLeftOut),
    kept: counted,
  }
}

export function lede(results: Results): string {
  return `Inkbar draws PDF pages with its own build of PDFium, compiled to WebAssembly. Five renderers drew the first ${countInWords(pagesPerFile(results), 'page')} of every file in two sets: ${list(RENDERERS.map((r) => LABELS[r]))}. A pixel check then compared each pair of drawings of a page. It allows for anti-aliasing and for thin lines drawn at another weight, and two drawings agree when it finds no difference. The counts treat no renderer as the reference: they show which renderers draw a page alike, and say nothing about which drawing is right.`
}

export const DEFINITIONS =
  'A page counts when the file carries every font it uses and an appearance for every annotation, and all five renderers drew it. On a counted page, a renderer agrees with most when its drawing agrees with at least three of the other four. It stands alone when its drawing agrees with none of the others and those four all agree with each other.'

/**
 * A set's introduction, as paragraphs. For the outside set: its size, how its files were picked
 * and left out in brief, and when each pass was read; `selectionDetails` gives the rest. Throws
 * when the selection does not add up to the set's files.
 */
export function setIntro(
  results: Results,
  set: SetName,
  selection: Selection | undefined,
  fixtures?: PdfiumShare
): string[] {
  const facts = setFacts(results, set)
  const size = `${count(facts.pages, 'page')} drawn, ${facts.counted} of them counted`
  if (set === 'fixtures') {
    if (!fixtures) throw new Error('no PDFium share for the fixtures')
    if (fixtures.pages !== facts.counted) {
      throw new Error(
        `the PDFium share does not match the counts: ${fixtures.pages} counted pages, not ${facts.counted}`
      )
    }
    const fault = RECORDED.fixedFault
    return [
      `The ${count(facts.files, 'file')} Inkbar's own tests open: ${size}. Some come from PDFium's own regression tests: Inkbar is built on PDFium, so PDFium's developers made those files to test the code Inkbar runs, and ${fixtures.fromPdfium.pages} of the ${fixtures.pages} counted pages, on ${fixtures.fromPdfium.files} of the ${fixtures.files} files with a counted page, come from them. Inkbar's own tools generate the rest, to test Inkbar. The check's limits were first set on these files, comparing two renderers. Many are small files written to exercise one feature of the format, so they are harder than ordinary documents. An earlier run with Inkbar ${fault.engine} found Inkbar standing alone on one of these pages; that fault was fixed in ${fault.fixedIn} before this run.`,
    ]
  }
  if (!selection) throw new Error('no selection for the outside set')
  const { picked, byHand, byHandLeftOut, removed, passes } = selection
  if (picked + byHand - removed !== facts.files) {
    throw new Error(
      `selection does not add up: ${picked} + ${byHand} - ${removed} is not ${facts.files} files`
    )
  }
  if (
    sum(passes.map((pass) => pass.picked)) !== picked ||
    sum(passes.map((pass) => pass.leftOut)) + byHandLeftOut !== removed
  ) {
    throw new Error('the passes do not add up to the selection')
  }
  const numbered = passes.map((pass, i) => ({ ...pass, name: ordinal(i) }))
  const before = numbered.filter((pass) => pass.readBeforeDrawing)
  const added =
    byHand === 0
      ? ''
      : `, and ${count(byHand, 'file')} ${byHand === 1 ? 'was' : 'were'} added by hand and ${byHand === 1 ? 'is' : 'are'} marked where shown`
  const timing = numbered
    .filter((pass) => !pass.readBeforeDrawing)
    .map(
      (pass) =>
        `Of the ${pass.name} pass's ${pass.picked} files, ${pass.leftOut} ${pass.leftOut === 1 ? 'was' : 'were'} left out after all five renderers had drawn them${pass.leftOutShowedDifferences ? ', and those files included pages where a renderer other than Inkbar stood alone and pages where Inkbar differed' : ''}.`
    )
  const [first] = passes
  if (first?.counted && !first.readBeforeDrawing) {
    const { drawingsLeftOut } = firstPassFigures(first.counted)
    timing.push(
      `${drawingsLeftOut.files} of them were left out after a look at their drawings; they held ${drawingsLeftOut.pages} counted pages, and Inkbar differed on ${drawingsLeftOut.differs} of those.`
    )
  }
  if (before.length > 0) {
    timing.push(
      `The files of the ${list(before.map((pass) => pass.name))} ${before.length === 1 ? 'pass' : 'passes'} were read, with Poppler's drawings of their pages, before any other renderer drew them or any comparison was made: ${list(before.map((pass) => `${pass.leftOut} of the ${pass.name} pass's ${pass.picked}`))} ${before.length === 1 && before[0]?.leftOut === 1 ? 'was' : 'were'} left out then.`
    )
    if (before.every((pass) => pass.counted)) {
      const pages = sum(before.map((pass) => pass.counted?.pages ?? 0))
      const most = sum(before.map((pass) => pass.counted?.inkbarAgreesWithMost ?? 0))
      timing.push(
        `On ${before.length === 1 ? 'that pass' : 'those passes'}' files kept, Inkbar agrees with most on ${most} of their ${pages} counted pages.`
      )
    }
  }
  const fault = RECORDED.fixedOutsideFault
  timing.push(
    `An earlier run with Inkbar ${fault.engine} found Inkbar standing alone on one of these pages, where the dots of a dotted rule sat too far apart; that fault was fixed in ${fault.fixedIn} before this run.`
  )
  return [
    `${count(facts.files, 'file')} from GovDocs1, a public collection of documents from United States government web sites: ${size}. A fixed rule picked the files from PDF files on federal sites, in ${countInWords(passes.length, 'pass', 'passes')}${added}. ${capital(count(removed, 'file'))} ${removed === 1 ? 'was' : 'were'} left out for what the documents contain and who wrote them.`,
    timing.join(' '),
  ]
}

/** How the outside files were chosen, in full, for the section on how this was measured. */
export function selectionDetails(selection: Selection): string[] {
  const { byHand, byHandLeftOut, passes } = selection
  const [first] = passes
  const figures: string[] = []
  if (first?.counted && !first.readBeforeDrawing) {
    const was = firstPassFigures(first.counted)
    figures.push(
      `Before any file was left out, Inkbar ${was.engine} agreed with most on ${was.before.inkbarAgreesWithMost} of the first pass's ${was.before.pages} counted pages. The read-through of the text left out ${was.textLeftOut.pages} counted pages, and Inkbar agreed with most on ${was.textLeftOut.inkbarAgreesWithMost} of them. The look at the drawings left out ${was.drawingsLeftOut.pages} more, and Inkbar differed on ${was.drawingsLeftOut.differs} of them, ${was.drawingsLeftOut.differs} of the ${was.differedBeforeLook} pages where it differed before that look. On the ${was.kept.pages} that remain it agrees with most on ${was.kept.inkbarAgreesWithMost}, with Inkbar ${was.engine} and with the version measured here. The tool's list of sources, below, gives the reason for each file left out, and how a renderer drew a file was not one of them.`
    )
  }
  const handLeftOut =
    byHandLeftOut === 0
      ? ''
      : `, and ${byHandLeftOut} of them ${byHandLeftOut === 1 ? 'was' : 'were'} left out`
  const added =
    byHand === 0
      ? ''
      : ` To these, ${count(byHand, 'file')} ${byHand === 1 ? 'was' : 'were'} added by hand, for a feature the rule's picks lacked${handLeftOut}.`
  return [
    `The rule takes the PDF files on federal sites that are under a size limit, not encrypted and carry no copyright notice, and picks among them at even intervals by name. It ran ${countInWords(passes.length, 'time')}, each time from a different starting point, and picked ${list(passes.map((pass) => String(pass.picked)))} files.${added}`,
    'Files were left out when they are not works of the federal government or their authorship was unclear, when they name private individuals, when they name members of staff, most with direct contact details, when they show photographs of people, when they carry third-party material or a restrictive marking, and when they could not be confirmed fit to publish.',
    'Federal Register notices whose only finding was the official contact block every notice carries were kept, because the agency prints that contact for the public to use.',
    ...figures,
  ]
}

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']
const ordinal = (i: number) => ORDINALS[i] ?? `pass ${i + 1}`

export function caption(results: Results, set: SetName): string {
  return capital(count(results.counts[set].pages, 'counted page'))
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
  const groups = LEFT_OUT_GROUPS.filter((group) => facts.groups[group] > 0)
  lines.push(
    groups.length === 0
      ? 'No pages are left out of the counts.'
      : `Left out of the counts: ${list(
          groups.map(
            (group) =>
              `${count(facts.groups[group], 'page')} where ${GROUP_REASONS[group]}`
          )
        )}.`
  )
  return lines
}

export function differsIntro(results: Results, shown: ShownFile): string[] {
  const sets = differingSets(results, shown)
  const blocks = sets.flatMap(({ blocks }) => blocks)
  const noMajority = blocks.filter((block) => block.noMajority).length
  const alone = blocks.filter((block) => block.standsAlone)
  const inkbar = SETS.map((set) => results.counts[set])
  const expected = inkbar.reduce(
    (n, c) => n + c.pages - c.byRenderer.inkbar.agreesWithMost,
    0
  )
  const expectedAlone = inkbar.reduce((n, c) => n + c.byRenderer.inkbar.standsAlone, 0)
  if (blocks.length !== expected || alone.length !== expectedAlone) {
    throw new Error(
      `the differing pages do not match the counts: ${blocks.length} pages and ${alone.length} alone, not ${expected} and ${expectedAlone}`
    )
  }
  const none = sets.map(({ set, blocks }) => ({
    set,
    n: blocks.filter((block) => block.agreeWithInkbar.length === 0).length,
  }))
  const noneTotal = sum(none.map(({ n }) => n))
  const noneLine =
    noneTotal > alone.length
      ? ` Inkbar's drawing agrees with none of the others on ${noneTotal} of them (${list(none.filter(({ n }) => n > 0).map(({ set, n }) => `${n} ${set === 'outside' ? 'in the outside files' : 'in the test files'}`))}). It stands alone where the other four all agree with each other, on ${alone.length} of those ${noneTotal}.`
      : ''
  const aloneWhere = alone.map(
    ({ entry }) => `${fileLocation(entry)}, shown as “${entry.title}”`
  )
  return [
    `Every counted page, in either set, where Inkbar's drawing agrees with fewer than three of the other four: ${count(blocks.length, 'page')}. On ${noMajority} of the ${blocks.length} there is no majority: no renderer agrees with three of the others. ${alone.length === 0 ? 'Inkbar stands alone on none of them.' : `Inkbar stands alone on ${alone.length === 1 ? 'one of them' : `${alone.length} of them`}: ${list(aloneWhere)}.`}${noneLine}`,
  ]
}

export const CMYK_NOTE =
  'A file can give colours in CMYK, the four inks of a printing press. There is no single conversion from CMYK to screen colours, and each renderer uses its own, so a CMYK page can differ between renderers that all follow the file.'

export const CHOSEN_HEADING = 'How the outside files were chosen'
/** Under the outside set's introduction in the twin; the page links to the section. */
const CHOSEN_POINTER = `The rule, every reason a file was left out, the figures for each read-through and the list of sources are under "${CHOSEN_HEADING}" below.`

export const DIFF_HIDDEN =
  'The difference shows at the size the check compared and not in a reduced picture, so no picture of it is shown.'

/** Links a difference picture whose marks are too small to show in a row. */
export const diffTooFineNote = (width: number) =>
  `The difference picture, ${width} px wide; its marks are faint there and too small to show in this row.`

export const DIFF_KEY =
  "The picture after the five drawings marks where Inkbar's drawing and one other differ, over a faded copy of Inkbar's: red where they differ after a blur, blue where a pixel has nothing like it within a pixel in the other drawing, and orange where flat areas differ in colour. The marks can be a few pixels wide, too small to see here, so open the picture to look for them."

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

/** The hard cases' introduction. Throws if Inkbar is not in the majority on one of them. */
export function hardIntro(results: Results, shown: ShownFile): string {
  for (const block of pickedBlocks(results, shown, shown.hard)) {
    if (block.agreeWithInkbar.length < 3) {
      throw new Error(
        `hard case where Inkbar is not in the majority: ${where(block.entry)}`
      )
    }
  }
  return 'These pages were chosen by hand to show features that are hard to draw. Inkbar is in the majority on every one of them, so they say nothing about how often it is. A page outside the counted group says why.'
}

export function leftOutIntro(): string {
  return 'Some files leave part of the drawing to the renderer. A file can name a font without carrying it, either one of the standard fonts such as Helvetica or Times, or another font. Each renderer then sets the text in its own substitute. An annotation can come without an appearance of its own, and each renderer then draws it its own way, or leaves it out. Drawings of such pages differ for reasons outside the drawing code, so the counts leave them out. The table counts them by group:'
}

/** The line under a block's drawings: who agrees with Inkbar, or nothing when all four do. */
export function agreementLine(block: PageBlock): string {
  const who = block.agreeWithInkbar.map((r) => LABELS[r])
  // Every other renderer agrees, which the page's own sentence says.
  if (who.length === RENDERERS.length - 1) return ''
  return `Drawings that agree with Inkbar's: ${who.length === 0 ? 'none' : list(who)}.`
}

/** Labels for a block: no majority, Inkbar alone, or the group that keeps it out of the counts. */
export function blockNotes(block: PageBlock): string[] {
  const notes: string[] = []
  if (block.noMajority) notes.push('No majority')
  if (block.standsAlone) notes.push('Inkbar stands alone')
  if (block.entry.byHand) notes.push('Added by hand')
  if (block.entry.group !== 'comparable') {
    notes.push(`Not counted: ${GROUP_REASONS[block.entry.group]}`)
  }
  return notes
}

/** Which file and page: "GovDocs1 file 002867, page 2" or "test file shapes, page 1". */
export function fileLocation(entry: Pick<ShownEntry, 'set' | 'file' | 'page'>): string {
  const file =
    entry.set === 'outside' ? `GovDocs1 file ${entry.file}` : `test file ${entry.file}`
  return `${file}, page ${entry.page}`
}

/** Which file and page, and where the file comes from. Starts in lower case. */
export function fileLine(entry: ShownEntry): string {
  return `${fileLocation(entry)}. Source: ${entry.source}`
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
})
export function runDate(results: Results): string {
  return dateFormat.format(new Date(`${results.date}T00:00:00Z`))
}

export function machinesLine(results: Results): string {
  return `${list(RENDERERS.filter((r) => r !== 'quartz').map((r) => LABELS[r]))} ran on ${results.machines.linux}, Inkbar and PDF.js in headless Chromium, and Quartz ran on ${results.machines.mac}. Quartz is how macOS draws PDFs in Preview, through PDFKit, which draws some annotations with its own look in place of the one the file stores. Results dated ${runDate(results)}.`
}

export function sizeLine(shown: ShownFile): string {
  const ppp = shown.images.pixelsPerPoint
  // A US Letter page is 612 points wide.
  const ratio = shown.images.maxWidth / (612 * ppp)
  const share = ratio === 0.5 ? 'half' : `${Math.round(ratio * 100)}% of`
  return `Every page was drawn at ${count(ppp, 'pixel')} per point, on white, at the page's own rotation, with annotations and form fields as each renderer draws them by default. The drawings on this page are reduced. Select one to open it at up to ${shown.images.maxWidth} pixels wide, ${share} the size the check compared for a US Letter page, and less for a larger page.`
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
): { misses: string; overcalls: string; samples: string; caveat: string } {
  const c = (name: string) => constant(results, name)
  const run = c('MAX_UNMATCHED_RUN') / shown.images.pixelsPerPoint
  const window = 2 * c('BLUR_RADIUS') + 1
  return {
    misses: `A drawing that leaves out one of these can still agree: a rule shorter than ${run} points, a diagonal rule or a dashed one; a line touching other dark content, such as an underline touching letters; a line where a paler stripe of the same hue touches it; a pale hairline; a thin rule drawn paler, such as grey in place of black; a pale shape narrower than ${window} pixels; a flat tint within ${c('FLAT_TOLERANCE')} of 255 of the other drawing's; a small mark such as the dot on an i.`,
    overcalls:
      "The check calls some pairs different that a person would call the same: a thick line drawn at another weight, the edge of a large letter a pixel over, a pale seam where two fills meet, an image resampled with softer edges, or a one-pixel line along the page's edge.",
    samples:
      'A person checked two samples of pairs by eye. Of 30 pairs the check marked the same, the person called 1 different: Ghostscript leaves out two small pale marks on one page. Of 20 pairs still marked different after the check began treating thin lines at another weight as the same line, the person called all 20 different; 19 of the 20 are on test files. Both samples were taken before the outside set changed, and 21 of the 30 and 19 of the 20 are on files still in the two sets.',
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

function blockMarkdown(block: PageBlock, site: string, picture?: PictureAddress): string {
  const { entry } = block
  const parts = [...blockNotes(block).map((note) => `${note}.`), entry.cause ?? '']
  const agreement = agreementLine(block)
  if (agreement) parts.push(agreement)
  if (block.diffNote) parts.push(block.diffNote)
  if (block.diffTooFine && block.diff) {
    if (!picture) throw new Error(`the twin needs the address of ${block.diff.name}`)
    const { src, width } = picture(block.diff.name)
    parts.push(
      `The difference picture is ${width} px wide, and its marks are faint there: ${new URL(src, site).href}`
    )
  }
  return `- **${entry.title}**, ${fileLine(entry)}. ${parts.join(' ')}`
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

/** Where the built site serves a picture the export wrote, and its width. */
export type PictureAddress = (name: string) => { src: string; width: number }

export interface MarkdownOptions {
  /** The built pictures' addresses; needed to link a difference picture too fine for a row. */
  picture?: PictureAddress
  /** The site's absolute URL, ending in a slash. */
  site?: string
  /** The note for agents, quoted under the heading. */
  note?: string
}

/** The whole page as Markdown, for agents. */
export function markdown(
  results: Results,
  shown: ShownFile,
  { site = 'https://inkbar.dev/', note, picture }: MarkdownOptions = {}
): string {
  checkCauses(shown)
  const parts: string[] = [`# ${TITLE}`]
  if (note) parts.push(`> ${note}`)
  parts.push(lede(results), '## The count', DEFINITIONS)
  for (const set of SETS) {
    parts.push(
      `### ${SET_NAMES[set]}`,
      ...setIntro(results, set, shown.selection, shown.fixtures),
      ...(set === 'outside' ? [CHOSEN_POINTER] : []),
      countTable(results, set),
      ...afterTable(results, set)
    )
  }
  parts.push(
    '## Where Inkbar differs',
    ...differsIntro(results, shown),
    CMYK_NOTE,
    'The page shows the five drawings of each, and a picture of where Inkbar and one other differ.'
  )
  for (const { set, blocks } of differingSets(results, shown)) {
    parts.push(
      `### ${SET_NAMES[set]}`,
      setSummary(blocks),
      blocks.map((block) => blockMarkdown(block, site, picture)).join('\n')
    )
  }
  parts.push(
    '## Hard cases',
    hardIntro(results, shown),
    pickedBlocks(results, shown, shown.hard)
      .map((block) => blockMarkdown(block, site, picture))
      .join('\n'),
    '## Fonts and appearances the file leaves out',
    leftOutIntro(),
    groupTable(results),
    'Examples:',
    pickedBlocks(results, shown, shown.leftOut)
      .map((block) => blockMarkdown(block, site, picture))
      .join('\n'),
    '## How this was measured',
    [
      '| Renderer | Version |',
      '| -------- | ------- |',
      ...RENDERERS.map((r) => `| ${LABELS[r]} | ${cell(results.versions[r])} |`),
    ].join('\n'),
    machinesLine(results),
    sizeLine(shown),
    `### ${CHOSEN_HEADING}`,
    ...(shown.selection ? selectionDetails(shown.selection) : []),
    `The tool's SOURCES.md names every file in the set and every file left out, with the reason: ${SOURCES_URL}.`,
    '### The check',
    checkLines(results, shown)
      .map((line) => `- ${line}`)
      .join('\n'),
    '### What the check cannot see',
    ...Object.values(blindSpots(results, shown)),
    `The tool's README gives both samples in full: ${README_URL}.`,
    `The comparison tool, with a full account of the method, is in the Inkbar repository: ${TOOL_URL}. The results file has the verdict for every pair of drawings of every page: ${site}rendering/results.json.`
  )
  return `${parts.join('\n\n')}\n`
}
