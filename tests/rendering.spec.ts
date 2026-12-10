import { expect, test } from '@playwright/test'

import resultsFile from '../src/data/rendering/results.json' with { type: 'json' }
import shownFile from '../src/data/rendering/shown.json' with { type: 'json' }
import {
  countRows,
  LABELS,
  RENDERERS,
  type Results,
  type ShownFile,
} from '../src/lib/rendering'

import { expectNoAxeViolations, expectNoHorizontalScroll } from './helpers'

const results = resultsFile as Results
const shown = shownFile as ShownFile

test('the rendering comparison is served with its title', async ({ page }) => {
  expect((await page.goto('/rendering/'))?.status()).toBe(200)
  await expect(page).toHaveTitle('How Inkbar draws PDFs, compared | Inkbar')
  await expect(page.locator('h1')).toHaveText('How Inkbar draws PDFs, compared')
})

test('the first table counts the outside files as the results do', async ({ page }) => {
  await page.goto('/rendering/')
  const table = page.locator('main table').first()
  await expect(table).toHaveAttribute('data-set', 'outside')
  const rows = table.locator('tbody tr')
  await expect(rows).toHaveCount(RENDERERS.length)
  for (const [i, row] of countRows(results, 'outside').entries()) {
    const cells = rows.nth(i)
    await expect(cells.locator('th')).toHaveText(row.label)
    await expect(cells.locator('[data-agrees]')).toHaveText(String(row.agreesWithMost))
    await expect(cells.locator('[data-of]')).toHaveText(String(row.of))
    await expect(cells.locator('[data-alone]')).toHaveText(String(row.standsAlone))
  }
  await expect(page.locator('main table[data-set="fixtures"] tbody tr')).toHaveCount(
    RENDERERS.length
  )
})

test('every differing page is shown once, with its five drawings', async ({ page }) => {
  await page.goto('/rendering/')
  const blocks = page.locator('[data-section="differs"] .page-row')
  await expect(blocks).toHaveCount(shown.differs.length)
  for (const entry of shown.differs) {
    const block = page.locator(`#${entry.set}-${entry.file}-${entry.page}`)
    await expect(block).toHaveCount(1)
    await expect(block).toContainText(entry.cause ?? '')
    for (const renderer of RENDERERS) {
      await expect(
        block.getByRole('img', {
          name: `${LABELS[renderer]}: ${entry.title}, page ${entry.page}`,
          exact: true,
        })
      ).toHaveCount(1)
    }
    const tooFine = 'diffTooFine' in entry && entry.diffTooFine === true
    const hidden = 'diffHidden' in entry && entry.diffHidden === true
    await expect(block.locator('img')).toHaveCount(
      RENDERERS.length + (entry.diffWith && !tooFine ? 1 : 0)
    )
    if (tooFine && !hidden) {
      // A reduced picture would look blank, so a note links the difference picture.
      const note = block.locator('a.diff-note')
      await expect(note).toHaveText(
        /^The difference picture, \d+ px wide; its marks are faint there and too small to show in this row\.$/
      )
      await expect(note).toHaveAttribute('href', /\.webp$/)
    }
  }
  const noMajority = page.locator('[data-section="differs"] .notes li', {
    hasText: 'No majority',
  })
  await expect(noMajority).toHaveCount(shown.split.length)
})

test('every picture on the page loads', async ({ page }) => {
  await page.goto('/rendering/')
  const images = page.locator('main img')
  const total =
    (shown.differs.length + shown.hard.length + shown.leftOut.length) * RENDERERS.length +
    shown.differs.filter((entry) => entry.diffWith && !('diffTooFine' in entry)).length
  await expect(images).toHaveCount(total)
  // The pictures load lazily, so bring each into view first.
  for (const image of await images.all()) {
    await image.scrollIntoViewIfNeeded()
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0)
  }
  // Each drawing links to its picture, which is served.
  const href = await page.locator('main figure a').first().getAttribute('href')
  expect((await page.request.get(href ?? '')).status()).toBe(200)
})

test('the full results are served beside the page', async ({ page, request }) => {
  await page.goto('/rendering/')
  const href = await page.getByRole('link', { name: 'results file' }).getAttribute('href')
  const response = await request.get(href ?? '')
  expect(response.status()).toBe(200)
  expect(await response.json()).toEqual(results)
})

test('the rendering comparison is served as Markdown and listed in llms.txt', async ({
  request,
}) => {
  const response = await request.get('/rendering.md')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('text/markdown')
  expect(await response.text()).toMatch(/^# How Inkbar draws PDFs, compared\n/)
  expect(await (await request.get('/llms.txt')).text()).toContain(
    'https://inkbar.dev/rendering.md'
  )
})

test('the footer and the docs introduction link to the comparison', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.locator('footer').getByRole('link', { name: 'Rendering comparison' })
  ).toHaveAttribute('href', /\/rendering\/$/)
  await page.goto('/docs/')
  await expect(
    page.locator('main').getByRole('link', { name: 'How Inkbar draws PDFs, compared' })
  ).toHaveAttribute('href', /\/rendering\/$/)
})

test('the rendering comparison fits the screen, carries the note for agents and has no accessibility violations', async ({
  page,
}) => {
  await page.goto('/rendering/')
  await expect(page.locator('[data-agent-note]')).toContainText('llms.txt')
  await expectNoHorizontalScroll(page)
  // The body hides sideways overflow, so check the text itself stays on the screen.
  const width = page.viewportSize()?.width ?? 0
  const overflowing = await page
    .locator('main p, main h1, main h2, main table')
    .evaluateAll(
      (all, right) =>
        // A row of drawings scrolls sideways by design; what is in it may sit past the edge.
        all.filter(
          (el) => !el.closest('.drawings') && el.getBoundingClientRect().right > right
        ).length,
      width
    )
  expect(overflowing, 'text runs past the screen').toBe(0)
  await expectNoAxeViolations(page)
})

test('tabbing along a row of drawings keeps each focused drawing on the screen', async ({
  page,
}) => {
  await page.goto('/rendering/')
  const row = page.locator('[data-section="differs"] .page-row').first()
  const links = row.locator('figure a')
  await links.first().focus()
  const count = await links.count()
  for (let i = 0; i < count; i++) {
    const link = links.nth(i)
    await expect(link).toBeFocused()
    // The row scrolls the focused drawing into view.
    await expect
      .poll(
        () =>
          link.evaluate((el) => {
            const box = el.getBoundingClientRect()
            const scroller = el.closest('.drawings')!.getBoundingClientRect()
            return box.left >= scroller.left - 1 && box.right <= scroller.right + 1
          }),
        { message: `drawing ${i + 1} is cut off` }
      )
      .toBe(true)
    await page.keyboard.press('Tab')
  }
})

test('the outside files link from their introduction to how they were chosen', async ({
  page,
}) => {
  await page.goto('/rendering/')
  const link = page.locator('[data-set="outside"] a[href="#chosen"]')
  await expect(link).toHaveCount(1)
  await link.click()
  await expect(page.locator('#chosen')).toBeInViewport()
  await expect(page.locator('#chosen ~ p').first()).toContainText('size limit')
})

test('no fixture name carrying another product name is on the page or its twin', async ({
  page,
  request,
}) => {
  await page.goto('/rendering/')
  expect(await page.content()).not.toMatch(/embedpdf/i)
  const twin = await request.get('/rendering.md')
  expect(await twin.text()).not.toMatch(/embedpdf/i)
})
