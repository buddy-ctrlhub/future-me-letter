// Ritual e2e: drives the real open ritual in a browser.
// Needs a running dev server (npm run dev). Not part of test:static.
import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:8080'
const outDir = path.join(process.cwd(), 'test-results', 'ritual')
await fs.mkdir(outDir, { recursive: true })

const browser = await chromium.launch({ headless: true })
const results = []

async function newPage({ width = 390, height = 844, locale = 'de', reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  await page.addInitScript((lang) => {
    window.localStorage.setItem('mfm-language', lang)
    // The consent banner has its own e2e; keep it out of the ritual shots.
    window.localStorage.setItem('mfm-cookie-consent', 'accepted')
  }, locale)
  return { context, page, errors }
}

const dialog = (page) => page.getByTestId('time-key-ritual')
const headline = (page) => page.locator('#ritual-headline').innerText()
const advance = (page) => page.getByTestId('ritual-accessible-advance').click()

async function openRitual(page) {
  await page.goto(`${baseUrl}/capsule/demo-delivered-01?test=1`, { waitUntil: 'networkidle' })
  await dialog(page).waitFor({ state: 'visible', timeout: 20_000 })
}

// The demo delivered capsule arrived yesterday: the seal must show the
// arrival date, never today's date.
const yesterday = new Date()
yesterday.setDate(yesterday.getDate() - 1)
yesterday.setHours(9, 0, 0, 0)
const expectedSealDate = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' }).format(yesterday)

async function finishViaContinue(page) {
  for (let step = 0; step < 3; step++) {
    await advance(page)
    await page.waitForTimeout(step === 2 ? 1400 : 500)
  }
}

// ── 1. Full open at 390 and 900 px, screenshots before/after ─────────────
for (const [name, viewport] of [['mobile-390', { width: 390, height: 844 }], ['desktop-900', { width: 900, height: 900 }]]) {
  const { context, page, errors } = await newPage(viewport)
  await openRitual(page)

  const box = await dialog(page).boundingBox()
  assert.ok(box && box.width > 0 && box.height > 0, `${name}: ritual must fill the screen`)

  const attrs = await dialog(page).evaluate((node) => ({
    role: node.getAttribute('role'),
    modal: node.getAttribute('aria-modal'),
    labelled: node.getAttribute('aria-labelledby'),
    live: !!node.querySelector('[aria-live="polite"]'),
  }))
  assert.equal(attrs.role, 'dialog', `${name}: ritual is a dialog`)
  assert.equal(attrs.modal, 'true', `${name}: ritual is modal`)
  assert.equal(attrs.labelled, 'ritual-headline', `${name}: dialog is labelled by the headline`)
  assert.equal(attrs.live, true, `${name}: phase changes are announced`)

  const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  assert.equal(focused, 'ritual-accessible-advance', `${name}: focus must move into the ritual`)

  const overflowing = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  assert.equal(overflowing, false, `${name}: ritual must not overflow horizontally`)

  await page.screenshot({ path: path.join(outDir, `before-${name}.png`) })
  results.push({ name, stage: 'before', headline: await headline(page) })

  await finishViaContinue(page)
  await page.getByText('Eine Nachricht von letzter Woche').waitFor({ state: 'visible', timeout: 5000 })
  // Playwright counts opacity-0 text as visible: wait until the letter is
  // actually legible, then until the dust burst has cleared.
  await page.waitForFunction(() => {
    const letter = document.querySelector('.mfm-print-letter-content')
    return letter && Number(getComputedStyle(letter).opacity) > 0.95
  }, { timeout: 5000 })
  await page.waitForTimeout(3600)
  await page.screenshot({ path: path.join(outDir, `after-${name}.png`), fullPage: true })
  results.push({ name, stage: 'after', headline: await headline(page).catch(() => '(ritual closed)') })

  assert.deepEqual(errors, [], `${name}: no browser errors`)
  await context.close()
}

// ── 2. One phase can never complete twice (fast triple click) ───────────
{
  const { context, page, errors } = await newPage()
  await openRitual(page)
  assert.equal(await headline(page), 'Löse das Siegel.')
  await page.getByTestId('ritual-accessible-advance').click({ clickCount: 3, delay: 20 })
  await page.waitForTimeout(800)
  assert.equal(await headline(page), 'Öffne den Umschlag.', 'exactly one phase advances, not three')
  assert.deepEqual(errors, [])
  await context.close()
}

// ── 3. Skip: button and Escape, never blocking ───────────────────────────
{
  const { context, page, errors } = await newPage()
  await openRitual(page)
  await page.getByTestId('ritual-skip').click()
  await page.getByText('Eine Nachricht von letzter Woche').waitFor({ state: 'visible', timeout: 5000 })
  assert.deepEqual(errors, [])

  // Revisit: remembered as opened, ritual replayable, Escape leaves it again.
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByText('Bereits geöffnet').waitFor({ state: 'visible', timeout: 10_000 })
  assert.equal(await dialog(page).count(), 0, 'an opened letter does not force the ritual again')
  await page.getByRole('button', { name: 'Ritual erneut ansehen' }).click()
  await dialog(page).waitFor({ state: 'visible', timeout: 10_000 })
  await page.keyboard.press('Escape')
  await page.getByText('Eine Nachricht von letzter Woche').waitFor({ state: 'visible', timeout: 5000 })
  assert.equal(await dialog(page).count(), 0, 'Escape leaves the ritual')
  // No reload: the already-opened line must return on its own after a replay.
  await page.getByText('Bereits geöffnet').waitFor({ state: 'visible', timeout: 3000 })
  assert.deepEqual(errors, [])
  await context.close()
}

// ── 3b. The seal carries the arrival date, not today ────────────────────
{
  const { context, page, errors } = await newPage()
  await openRitual(page)
  const sealDate = (await page.getByTestId('seal-date-chip').innerText()).trim()
  assert.equal(sealDate, expectedSealDate, 'the seal shows the arrival date')
  assert.deepEqual(errors, [])
  await context.close()
}

// ── 4. Reduced motion: taps advance, no long animation is required ──────
{
  const { context, page, errors } = await newPage({ reducedMotion: 'reduce' })
  await openRitual(page)
  const start = Date.now()
  await finishViaContinue(page)
  await page.getByText('Eine Nachricht von letzter Woche').waitFor({ state: 'visible', timeout: 5000 })
  const elapsed = Date.now() - start
  assert.ok(elapsed < 6000, `reduced motion stays quick (${elapsed}ms)`)
  assert.deepEqual(errors, [])
  await context.close()
}

// ── 5. RTL: Arabic mirrors the document and localizes the ritual ────────
{
  const { context, page, errors } = await newPage({ locale: 'ar' })
  await openRitual(page)
  assert.equal(await page.evaluate(() => document.documentElement.dir), 'rtl', 'Arabic must set document rtl')
  assert.equal(await headline(page), 'أزل الختم.', 'ritual headline is Arabic')
  assert.equal((await page.getByTestId('ritual-skip').innerText()).trim(), 'تخطي', 'skip is Arabic')
  await page.screenshot({ path: path.join(outDir, 'rtl-before.png') })
  await page.keyboard.press('Escape')
  await page.getByText('رسالة من الأسبوع الماضي').waitFor({ state: 'visible', timeout: 5000 })
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  assert.equal(overflow, false, 'RTL must not overflow horizontally')
  assert.deepEqual(errors, [])
  await context.close()
}

// ── 6. Gesture paths: scratch the wax, then drag flap and letter out ────
{
  const { context, page, errors } = await newPage({ width: 900, height: 900 })
  await openRitual(page)

  const wax = page.getByTestId('wax-break-target')
  const waxBox = await wax.boundingBox()
  await page.mouse.move(waxBox.x + waxBox.width * 0.35, waxBox.y + waxBox.height * 0.45)
  await page.mouse.down()
  for (let i = 0; i < 36; i++) {
    await page.mouse.move(
      waxBox.x + waxBox.width * (0.35 + 0.18 * Math.sin(i / 2)),
      waxBox.y + waxBox.height * (0.45 + 0.14 * Math.cos(i / 2)),
      { steps: 1 },
    )
  }
  await page.mouse.up()
  await page.waitForFunction(
    () => document.querySelector('#ritual-headline')?.textContent === 'Öffne den Umschlag.',
    { timeout: 5000 },
  )

  const stage = await page.getByTestId('key-stage').boundingBox()
  for (const [expected, travel] of [['Hol dein Schreiben heraus.', -150], ['Geöffnet.', -150]]) {
    await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2)
    await page.mouse.down()
    await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2 + travel, { steps: 10 })
    await page.mouse.up()
    await page.waitForFunction(
      (text) => document.querySelector('#ritual-headline')?.textContent === text,
      expected,
      { timeout: 5000 },
    )
  }
  await page.getByText('Eine Nachricht von letzter Woche').waitFor({ state: 'visible', timeout: 5000 })
  assert.deepEqual(errors, [])
  await context.close()
}

// ── 7. Not due yet: honest locked state, no ritual ──────────────────────
{
  const { context, page, errors } = await newPage()
  await page.goto(`${baseUrl}/capsule/demo-scheduled-01?test=1`, { waitUntil: 'networkidle' })
  await page.getByText('Das Siegel hält noch').waitFor({ state: 'visible', timeout: 15_000 })
  assert.equal(await dialog(page).count(), 0, 'a sealed capsule must not open early')
  assert.deepEqual(errors, [])
  await context.close()
}

await browser.close()
await fs.writeFile(path.join(outDir, 'report.json'), JSON.stringify(results, null, 2))
console.log('ritual e2e passed')
