import assert from 'node:assert/strict'
import { test } from 'node:test'

import resultsFile from '../data/rendering/results.json' with { type: 'json' }
import shownFile from '../data/rendering/shown.json' with { type: 'json' }

import {
  afterTable,
  agreementLine,
  blindSpots,
  blockNotes,
  countRows,
  hardIntro,
  differingSets,
  differsIntro,
  LABELS,
  markdown,
  pageBlock,
  RECORDED,
  diffTooFineNote,
  pictureName,
  RENDERERS,
  setFacts,
  selectionDetails,
  setIntro,
  fileLocation,
  type PageResult,
  type Results,
  type ShownEntry,
  type ShownFile,
} from './rendering.ts'

/** Stands in for the built site's picture addresses. */
const picture = (name: string) => ({ src: `/_astro/${name}`, width: 612 })

const results = resultsFile as Results
const shown = shownFile as ShownFile

const agreeAll = (value: boolean): Record<string, boolean> =>
  Object.fromEntries(
    RENDERERS.flatMap((a, i) => RENDERERS.slice(i + 1).map((b) => [`${a}|${b}`, value]))
  )

const page = (overrides: Partial<PageResult> = {}): PageResult => ({
  set: 'outside',
  file: '000001',
  page: 1,
  group: 'comparable',
  drawn: [...RENDERERS],
  blank: false,
  agree: agreeAll(true),
  ...overrides,
})

const entry = (overrides: Partial<ShownEntry> = {}): ShownEntry => ({
  set: 'outside',
  file: '000001',
  page: 1,
  title: 'A page',
  cause: 'Why it differs.',
  source: 'http://example.gov/a.pdf',
  group: 'comparable',
  diffWith: 'pdfjs',
  ...overrides,
})

test('countRows gives a row per renderer in order, out of the counted pages', () => {
  for (const set of ['outside', 'fixtures'] as const) {
    const rows = countRows(results, set)
    assert.deepEqual(
      rows.map((row) => row.renderer),
      [...RENDERERS]
    )
    for (const row of rows) {
      const counts = results.counts[set].byRenderer[row.renderer]
      assert.equal(row.label, LABELS[row.renderer])
      assert.equal(row.of, results.counts[set].pages)
      assert.equal(row.agreesWithMost, counts.agreesWithMost)
      assert.equal(row.standsAlone, counts.standsAlone)
    }
  }
})

test('LABELS names the five renderers', () => {
  assert.deepEqual(Object.values(LABELS), [
    'Inkbar',
    'PDF.js',
    'Poppler',
    'Ghostscript',
    'Quartz',
  ])
})

test('setFacts counts files and pages from the page list', () => {
  const facts = setFacts(
    {
      ...results,
      pages: [
        page(),
        page({ page: 2 }),
        page({ file: '000002', group: 'other-fonts' }),
        page({ set: 'fixtures', file: 'x' }),
      ],
    },
    'outside'
  )
  assert.equal(facts.files, 2)
  assert.equal(facts.pages, 3)
  assert.equal(facts.counted, results.counts.outside.pages)
})

test('pictureName follows the export layout', () => {
  assert.equal(pictureName(entry(), 'quartz'), 'outside/000001-1-quartz.webp')
  assert.equal(
    pictureName(entry({ page: 3 }), 'diff'),
    'outside/000001-3-inkbar-diff.webp'
  )
})

test('pageBlock reads which renderers agree with Inkbar from the pair verdicts', () => {
  const agree = agreeAll(true)
  agree['inkbar|pdfjs'] = false
  agree['inkbar|quartz'] = false
  const block = pageBlock({ ...results, pages: [page({ agree })] }, entry(), new Set())
  assert.deepEqual(block.agreeWithInkbar, ['poppler', 'ghostscript'])
  assert.equal(block.standsAlone, false)
  assert.equal(block.noMajority, false)
  assert.equal(block.diff?.name, 'outside/000001-1-inkbar-diff.webp')
  assert.deepEqual(
    block.pictures.map((picture) => picture.name),
    RENDERERS.map((renderer) => `outside/000001-1-${renderer}.webp`)
  )
})

test('pageBlock marks a page where Inkbar stands alone', () => {
  const agree = agreeAll(true)
  for (const other of RENDERERS.slice(1)) agree[`inkbar|${other}`] = false
  const block = pageBlock(
    { ...results, pages: [page({ agree })] },
    entry({ diffWith: undefined }),
    new Set()
  )
  assert.equal(block.standsAlone, true)
  assert.deepEqual(block.agreeWithInkbar, [])
  assert.equal(block.diff, undefined)
})

test('pageBlock refuses an entry with no result', () => {
  assert.throws(
    () => pageBlock({ ...results, pages: [] }, entry(), new Set()),
    /no result: outside\/000001 page 1/
  )
})

test('differingSets shows every differing page once, outside files first', () => {
  const sets = differingSets(results, shown)
  assert.deepEqual(
    sets.map(({ set }) => set),
    ['outside', 'fixtures']
  )
  const blocks = sets.flatMap(({ blocks }) => blocks)
  assert.equal(blocks.length, shown.differs.length)
  assert.equal(blocks.filter((block) => block.noMajority).length, shown.split.length)
})

test('differingSets refuses a split page that is not listed as differing', () => {
  assert.throws(
    () =>
      differingSets(results, {
        ...shown,
        split: [...shown.split, entry({ file: 'nowhere' })],
      }),
    /split page not in differs: outside\/nowhere page 1/
  )
})

test('markdown carries the heading, both tables, every differing page and the versions', () => {
  const text = markdown(results, shown, { picture })
  assert.match(text, /^# How Inkbar draws PDFs, compared\n/)
  for (const set of ['outside', 'fixtures'] as const) {
    for (const row of countRows(results, set)) {
      assert.ok(
        text.includes(
          `| ${row.label} | ${row.agreesWithMost} of ${row.of} | ${row.standsAlone} |`
        ),
        `${set} ${row.label}`
      )
    }
  }
  for (const item of shown.differs) {
    const lines = text
      .split('\n')
      .filter((line) => line.includes(`page ${item.page}`) && line.includes(item.file))
    assert.ok(
      lines.some((line) => line.includes(item.cause ?? '')),
      `${item.file} page ${item.page}`
    )
  }
  for (const renderer of RENDERERS) {
    assert.ok(text.includes(results.versions[renderer]), renderer)
  }
})

test('markdown refuses a differing page with no cause', () => {
  const [first, ...rest] = shown.differs
  assert.ok(first)
  assert.throws(
    () =>
      markdown(
        results,
        { ...shown, differs: [{ ...first, cause: '' }, ...rest] },
        { picture }
      ),
    new RegExp(`missing cause: ${first.file} page ${first.page}`)
  )
})

test('the outside set leads with how its files were chosen, pass by pass, from the data', () => {
  const selection = shown.selection
  assert.ok(selection)
  const paragraphs = setIntro(results, 'outside', selection)
  assert.ok(paragraphs.length >= 2)
  const text = paragraphs.join(' ')
  for (const n of [selection.byHand, selection.removed]) {
    assert.match(text, new RegExp(`\\b${n}\\b`))
  }
  for (const pass of selection.passes) {
    assert.match(text, new RegExp(`\\b${pass.leftOut}\\b`))
  }
  // Kept only beside the figures for each read-through, where a reader can weigh it.
  assert.doesNotMatch(text, /how a renderer drew|never for how/)
  assert.doesNotMatch(text, /Federal Register|restrictive marking|size limit/)
})

test('how the outside files were chosen gives the rule, every reason and the Federal Register exception', () => {
  const selection = shown.selection
  assert.ok(selection)
  const text = selectionDetails(selection).join(' ')
  for (const pass of selection.passes) {
    assert.match(text, new RegExp(`\\b${pass.picked}\\b`))
  }
  assert.match(text, /size limit, not encrypted and carry no copyright notice/)
  for (const reason of [
    /not works of the federal government/,
    /authorship was unclear/,
    /private individuals/,
    /members of staff, most with direct contact details/,
    /photographs of people/,
    /third-party material/,
    /restrictive marking/,
    /could not be confirmed fit to publish/,
  ]) {
    assert.match(text, reason)
  }
  assert.match(text, /how a renderer drew a file was not one of them/)
  assert.doesNotMatch(text, /those reasons alone/)
  assert.match(
    text,
    /Federal Register notices whose only finding was the official contact block every notice carries were kept/
  )
})

/** A selection that fits the outside set: the passes pick its files and three more. */
function fitted(
  passes: {
    leftOut: number
    readBeforeDrawing: boolean
    leftOutShowedDifferences: boolean
  }[],
  byHand = 0,
  byHandLeftOut = 0
) {
  const files = setFacts(results, 'outside').files
  const leftOut = passes.reduce((sum, pass) => sum + pass.leftOut, 0) + byHandLeftOut
  const picked = files + leftOut - byHand
  const withPicked = passes.map((pass, i) => ({
    ...pass,
    picked: i === 0 ? picked - (passes.length - 1) * 3 : 3,
  }))
  return { picked, byHand, byHandLeftOut, removed: leftOut, passes: withPicked }
}

test('the outside set says which passes were left out after drawing and which before', () => {
  const selection = fitted([
    { leftOut: 2, readBeforeDrawing: false, leftOutShowedDifferences: true },
    { leftOut: 1, readBeforeDrawing: true, leftOutShowedDifferences: false },
  ])
  const text = setIntro(results, 'outside', selection).join(' ')
  assert.match(
    text,
    /first pass's \d+ files, 2 were left out after all five renderers had drawn them/
  )
  assert.match(text, /stood alone and pages where Inkbar differed/)
  assert.match(
    text,
    /second pass were read, with Poppler's drawings of their pages, before any other renderer drew them or any comparison was made: 1 of the second pass's 3 was left out then/
  )
})

test('only a pass recorded as such claims what the drawings of its left-out files showed', () => {
  const selection = fitted([
    { leftOut: 2, readBeforeDrawing: false, leftOutShowedDifferences: true },
    { leftOut: 1, readBeforeDrawing: false, leftOutShowedDifferences: false },
  ])
  const text = setIntro(results, 'outside', selection).join(' ')
  assert.equal(text.match(/stood alone/g)?.length, 1)
  assert.match(
    text,
    /second pass's 3 files, 1 was left out after all five renderers had drawn them\./
  )
})

test('the outside set counts files added by hand and later left out', () => {
  const selection = fitted(
    [{ leftOut: 2, readBeforeDrawing: false, leftOutShowedDifferences: false }],
    2,
    1
  )
  assert.doesNotThrow(() => setIntro(results, 'outside', selection))
  assert.match(selectionDetails(selection).join(' '), /1 of them was left out/)
})

test('the outside set refuses a selection that does not add up', () => {
  assert.throws(() => setIntro(results, 'outside', undefined), /no selection/)
  const selection = shown.selection
  assert.ok(selection)
  assert.throws(
    () => setIntro(results, 'outside', { ...selection, removed: selection.removed + 1 }),
    /selection does not add up/
  )
  const [first, ...rest] = selection.passes
  assert.ok(first)
  assert.throws(
    () =>
      setIntro(results, 'outside', {
        ...selection,
        passes: [{ ...first, picked: first.picked + 1 }, ...rest],
      }),
    /passes do not add up/
  )
})

test("the fixtures' introduction does not name the renderers the limits were set with", () => {
  const text = setIntro(results, 'fixtures', shown.selection, shown.fixtures).join(' ')
  assert.match(text, /comparing two renderers/)
  assert.doesNotMatch(text, /PDF\.js|Poppler|Ghostscript|Quartz/)
})

test('the differing pages say where Inkbar stands alone', () => {
  const alone = differingSets(results, shown)
    .flatMap(({ blocks }) => blocks)
    .filter((block) => block.standsAlone)
  const text = differsIntro(results, shown).join(' ')
  if (alone.length === 0) assert.match(text, /Inkbar stands alone on none of them\./)
  for (const { entry } of alone) {
    assert.ok(text.includes(entry.title), entry.title)
    assert.match(text, new RegExp(`${entry.file}, page ${entry.page}`))
  }
})

test('each set says which fault an earlier run found and which version fixed it', () => {
  const fixtures = setIntro(results, 'fixtures', shown.selection, shown.fixtures).join(
    ' '
  )
  assert.match(
    fixtures,
    /Inkbar 0\.20\.0 found Inkbar standing alone on one of these pages/
  )
  assert.match(fixtures, /fixed in 0\.21\.0 before this run/)
  const outside = setIntro(results, 'outside', shown.selection, shown.fixtures).join(' ')
  assert.match(
    outside,
    /Inkbar 0\.21\.0 found Inkbar standing alone on one of these pages/
  )
  assert.match(outside, /fixed in 0\.22\.0 before this run/)
})

test('the eye-check paragraph says the samples predate the change to the set', () => {
  const { samples, misses } = blindSpots(results, shown)
  assert.match(samples, /before the outside set changed/)
  assert.match(samples, /21 of the 30/)
  assert.match(samples, /19 of the 20/)
  assert.match(misses, /of the same hue/)
  assert.match(
    blindSpots(results, shown).overcalls,
    /a one-pixel line along the page's edge/
  )
})

test('the line under a table leaves out groups with no pages', () => {
  const zero = {
    ...results,
    counts: {
      ...results.counts,
      outside: {
        ...results.counts.outside,
        groups: {
          ...results.counts.outside.groups,
          'no-appearance': 0,
          'other-fonts': 3,
        },
      },
    },
  }
  const line = afterTable(zero, 'outside').at(-1) ?? ''
  assert.doesNotMatch(line, /appearance/)
  assert.match(line, /3 pages where the file names another font/)
  const all = {
    ...zero,
    counts: {
      ...zero.counts,
      outside: {
        ...zero.counts.outside,
        groups: {
          comparable: 1,
          'standard-fonts': 0,
          'other-fonts': 0,
          'no-appearance': 0,
        },
      },
    },
  }
  assert.equal(afterTable(all, 'outside').at(-1), 'No pages are left out of the counts.')
})

test('a hard case says it is hand-picked, and refuses one where Inkbar is not in the majority', () => {
  assert.match(hardIntro(results, shown), /Inkbar is in the majority on every one/)
  const [first] = shown.hard
  assert.ok(first)
  const agree = agreeAll(true)
  for (const other of RENDERERS.slice(1, 3)) agree[`inkbar|${other}`] = false
  const pages = results.pages.map((p) =>
    p.set === first.set && p.file === first.file && p.page === first.page
      ? { ...p, agree }
      : p
  )
  assert.throws(
    () => hardIntro({ ...results, pages }, shown),
    new RegExp(`not in the majority: ${first.set}/${first.file} page ${first.page}`)
  )
})

test('the agreement line is left out where every renderer agrees with Inkbar', () => {
  const block = pageBlock({ ...results, pages: [page()] }, entry(), new Set())
  assert.equal(agreementLine(block), '')
})

test('a page whose file was added by hand says so', () => {
  const block = pageBlock(
    { ...results, pages: [page()] },
    entry({ byHand: true }),
    new Set()
  )
  assert.ok(blockNotes(block).includes('Added by hand'))
})

test('fileLocation names the file and page without the source', () => {
  assert.equal(
    fileLocation(entry({ file: '002867', page: 2 })),
    'GovDocs1 file 002867, page 2'
  )
})

test("the fixtures' introduction gives the share of counted pages from PDFium's tests, from the data", () => {
  const share = shown.fixtures
  assert.ok(share)
  assert.equal(share.pages, setFacts(results, 'fixtures').counted)
  const text = setIntro(results, 'fixtures', shown.selection, share).join(' ')
  assert.ok(
    text.includes(
      `${share.fromPdfium.pages} of the ${share.pages} counted pages, on ${share.fromPdfium.files} of the ${share.files} files with a counted page, come from them`
    ),
    text
  )
  assert.match(
    text,
    /An earlier run with Inkbar 0\.20\.0 found Inkbar standing alone on one of these pages; that fault was fixed in 0\.21\.0 before this run\./
  )
  assert.throws(
    () => setIntro(results, 'fixtures', shown.selection, undefined),
    /no PDFium share/
  )
  assert.throws(
    () =>
      setIntro(results, 'fixtures', shown.selection, {
        ...share,
        pages: share.pages + 1,
      }),
    /PDFium share does not match/
  )
})

test("the first pass's figures: recorded before any file left, and from the data after", () => {
  const selection = shown.selection
  assert.ok(selection)
  // The tallies the export wrote add up to the counts in the results.
  const tallies = [
    ...selection.passes.map((pass) => pass.counted),
    selection.byHandCounted,
  ]
  const sum = (key: 'pages' | 'inkbarAgreesWithMost') =>
    tallies.reduce((total, tally) => total + (tally?.[key] ?? Number.NaN), 0)
  assert.equal(sum('pages'), results.counts.outside.pages)
  assert.equal(
    sum('inkbarAgreesWithMost'),
    results.counts.outside.byRenderer.inkbar.agreesWithMost
  )
  const [first, ...later] = selection.passes
  assert.ok(first?.counted)
  const laterPages = later.reduce((n, pass) => n + (pass.counted?.pages ?? 0), 0)
  const laterMost = later.reduce(
    (n, pass) => n + (pass.counted?.inkbarAgreesWithMost ?? 0),
    0
  )
  const was = RECORDED.firstPass
  const lead = setIntro(results, 'outside', selection).join(' ')
  for (const figure of [
    `${was.drawingsLeftOut.files} of them were left out after a look at their drawings; they held ${was.drawingsLeftOut.pages} counted pages, and Inkbar differed on ${was.drawingsLeftOut.pages - was.drawingsLeftOut.inkbarAgreesWithMost} of those.`,
    `Inkbar agrees with most on ${laterMost} of their ${laterPages} counted pages.`,
  ]) {
    assert.ok(lead.includes(figure), figure)
  }
  assert.doesNotMatch(lead, /on \d+ of their \d+ counted pages, and on/)
  const details = selectionDetails(selection).join(' ')
  for (const figure of [
    `Before any file was left out, Inkbar ${was.engine} agreed with most on ${was.before.inkbarAgreesWithMost} of the first pass's ${was.before.pages} counted pages.`,
    `The read-through of the text left out ${was.textLeftOut.pages} counted pages, and Inkbar agreed with most on ${was.textLeftOut.inkbarAgreesWithMost} of them.`,
    `The look at the drawings left out ${was.drawingsLeftOut.pages} more, and Inkbar differed on 7 of them, 7 of the 11 pages where it differed before that look.`,
    `On the ${first.counted.pages} that remain it agrees with most on ${first.counted.inkbarAgreesWithMost}, with Inkbar ${was.engine} and with the version measured here.`,
  ]) {
    assert.ok(details.includes(figure), figure)
  }
  assert.match(details, /how a renderer drew a file was not one of them/)
  // The recorded figures must lead to what the results give for the files kept.
  assert.throws(
    () =>
      selectionDetails({
        ...selection,
        passes: selection.passes.map((pass, i) =>
          i === 0 ? { ...pass, counted: { pages: 33, inkbarAgreesWithMost: 28 } } : pass
        ),
      }),
    /recorded first-pass figures do not lead to/
  )
})

test('the differing pages say where Inkbar agrees with none but does not stand alone', () => {
  const text = differsIntro(results, shown).join(' ')
  let none = 0
  for (const page of results.pages) {
    const counts = page.group === 'comparable' && page.drawn.length === RENDERERS.length
    const agreeing = RENDERERS.slice(1).filter((r) => page.agree[`inkbar|${r}`]).length
    if (counts && agreeing === 0) none += 1
  }
  assert.ok(text.includes(`agrees with none of the others on ${none} of them`), text)
})

test('the differing pages refuse a list that does not match the counts', () => {
  const [, ...rest] = shown.differs
  assert.throws(
    () => differsIntro(results, { ...shown, differs: rest, split: [] }),
    /do not match the counts/
  )
})

test('the samples sentence says where the still-different pairs come from', () => {
  assert.match(blindSpots(results, shown).samples, /19 of the 20 are on test files/)
})

test('a difference too fine for a row links the difference picture, saying how wide it is', () => {
  const blocks = differingSets(results, shown).flatMap(({ blocks }) => blocks)
  const fine = blocks.find((block) => block.entry.diffTooFine)
  assert.ok(fine)
  assert.ok(fine.diff)
  assert.equal(fine.diffTooFine, true)
  assert.equal(fine.diffNote, undefined)
  assert.equal(
    diffTooFineNote(612),
    'The difference picture, 612 px wide; its marks are faint there and too small to show in this row.'
  )
  const text = markdown(results, shown, { picture, site: 'https://inkbar.dev/' })
  assert.ok(
    text.includes(
      `The difference picture is 612 px wide, and its marks are faint there: https://inkbar.dev/_astro/${fine.diff.name}`
    ),
    'the twin links the difference picture'
  )
  assert.doesNotMatch(
    text,
    /reduced picture shows no mark|Open the full-size picture|in this row/
  )
  assert.throws(() => markdown(results, shown), /needs the address of/)
  const hidden = pageBlock(
    { ...results, pages: [page({ agree: agreeAll(false) })] },
    entry({ diffWith: 'pdfjs', diffTooFine: true, diffHidden: true }),
    new Set()
  )
  assert.equal(hidden.diff, undefined)
  assert.match(
    hidden.diffNote ?? '',
    /at the size the check compared and not in a reduced picture/
  )
})

test('no shown fixture name carries another product name', () => {
  const text = markdown(results, shown, { picture })
  assert.doesNotMatch(text, /embedpdf/i)
})
