import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:8080'
const testDir = path.join(process.cwd(), 'test-results')
await fs.mkdir(testDir, { recursive: true })

const uploadPath = path.join(testDir, 'upload-sample.png')
await fs.writeFile(uploadPath, Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=',
  'base64'
))

const browser = await chromium.launch({
  headless: true,
  args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
})

const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  permissions: ['microphone'],
})

const page = await context.newPage()
const consoleErrors = []
const pageErrors = []
page.on('console', (msg) => {
  if (msg.type() === 'error') {
    consoleErrors.push({ text: msg.text(), location: msg.location() })
  }
})
page.on('pageerror', (error) => pageErrors.push(error.message))

await page.goto(`${baseUrl}/capsule/new?test=1`, { waitUntil: 'networkidle' })
await page.evaluate(() => window.localStorage.setItem('mfm-language', 'de'))
await page.reload({ waitUntil: 'networkidle' })
await page.getByTestId('letter-title').fill('E2E Zukunftsbrief')
await page.getByTestId('letter-content').fill('Hey späteres Ich, dieser Brief wurde im echten Browser geschrieben.')

const tomorrow = new Date()
tomorrow.setDate(tomorrow.getDate() + 7)
const isoDate = tomorrow.toISOString().slice(0, 10)
await page.locator('#delivery-date').fill(isoDate)

await page.getByText('Fotos & Videos hochladen').waitFor({ state: 'visible', timeout: 10_000 })
const fileChooserPromise = page.waitForEvent('filechooser')
await page.getByText('Fotos & Videos hochladen').click()
const fileChooser = await fileChooserPromise
await fileChooser.setFiles(uploadPath)
await page.locator('[data-testid="media-preview"]').first().waitFor({ state: 'visible', timeout: 10_000 })
assert.equal(await page.locator('[data-testid="media-preview"]').count(), 1, 'media preview should appear after upload')

await page.getByTestId('voice-memo-open').click()
await page.getByTestId('voice-record-toggle').click()
await page.waitForTimeout(1200)
await page.getByTestId('voice-record-toggle').click()
await page.getByTestId('voice-save').click()
await expectVisibleText(page, 'voice-memo')

await page.getByText('Vorschau anzeigen').click()
await page.locator('#preview-section').waitFor({ state: 'attached', timeout: 10_000 })

await page.screenshot({ path: path.join(testDir, 'editor-flow-e2e.png'), fullPage: true })

await browser.close()

assert.deepEqual(pageErrors, [], `Browser page errors: ${pageErrors.join('\n')}`)
const actionableConsoleErrors = consoleErrors.filter((error) => {
  if (error.text === 'Invalid or unexpected token' && !error.location?.url) return false
  return true
})
assert.deepEqual(actionableConsoleErrors, [], `Browser console errors: ${JSON.stringify(actionableConsoleErrors, null, 2)}`)
console.log('editor flow e2e passed')

async function expectVisibleText(page, text) {
  await page.getByText(text, { exact: false }).waitFor({ state: 'visible', timeout: 10_000 })
}
