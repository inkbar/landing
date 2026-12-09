import assert from 'node:assert/strict'
import { test } from 'node:test'

import resultsFile from '../data/rendering/results.json' with { type: 'json' }
import shownFile from '../data/rendering/shown.json' with { type: 'json' }

import {
  afterTable,
  agreementLine,
  blockNotes,
  countRows,
  hardIntro,
  differingSets,
  LABELS,
  markdown,
  pageBlock,
  pictureName,
  RENDERERS,
  setFacts,
  setIntro,
  type PageResult,
  type Results,
  type ShownEntry,
  type ShownFile,
} from './rendering.ts'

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
  const text = markdown(results, shown)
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
    () => markdown(results, { ...shown, differs: [{ ...first, cause: '' }, ...rest] }),
    new RegExp(`missing cause: ${first.file} page ${first.page}`)
  )
})

test('the outside set says how its files were chosen, from the data', () => {
  const selection = shown.selection
  assert.ok(selection)
  const text = setIntro(results, 'outside', selection)
  for (const n of [selection.picked, selection.byHand, selection.removed]) {
    assert.match(text, new RegExp(`\\b${n}\\b`))
  }
  assert.match(text, /after they had been drawn/)
  assert.match(text, /never for how any renderer drew them/)
})

test('the outside set refuses a selection that does not add up to its files', () => {
  assert.throws(() => setIntro(results, 'outside', undefined), /no selection/)
  const selection = shown.selection
  assert.ok(selection)
  assert.throws(
    () => setIntro(results, 'outside', { ...selection, removed: selection.removed + 1 }),
    /selection does not add up/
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
