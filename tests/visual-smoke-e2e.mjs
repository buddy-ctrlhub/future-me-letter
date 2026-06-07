import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const baseUrl = process.env.E2E_BASE_URL || 'http://127.0.0.1:8080'
const outDir = path.join(process.cwd(), 'test-results', 'visual-smoke')
await fs.mkdir(outDir, { recursive: true })

const pages = [
  ['home', '/'],
  ['auth', '/auth'],
  ['dashboard', '/dashboard?test=1'],
  ['editor', '/capsule/new?test=1'],
  ['ritual-open', '/capsule/demo-delivered-01?test=1'],
  ['faq', '/faq'],
  ['privacy', '/privacy'],
]

const viewports = [
  ['desktop', { width: 1280, height: 900 }],
  ['mobile', { width: 390, height: 844 }],
]

const browser = await chromium.launch({ headless: true })
const report = []

for (const [viewportName, viewport] of viewports) {
  for (const [pageName, route] of pages) {
    const page = await browser.newPage({ viewport })
    const errors = []

    page.on('pageerror', error => errors.push(`pageerror: ${error.message}`))
    page.on('response', response => {
      if (response.status() >= 400 && !response.url().includes('favicon')) {
        errors.push(`${response.status()}: ${response.url()}`)
      }
    })

    await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle', timeout: 30_000 })
    await page.screenshot({
      path: path.join(outDir, `${pageName}-${viewportName}.png`),
      fullPage: true,
    })

    const metrics = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      h1: document.querySelector('h1')?.textContent?.trim() || '',
    }))

    report.push({ pageName, route, viewportName, errors, metrics })
    await page.close()
  }
}

await browser.close()
await fs.writeFile(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2))

for (const result of report) {
  assert.deepEqual(result.errors, [], `${result.pageName} ${result.viewportName} should not have browser errors`)
  if (result.viewportName === 'mobile') {
    assert.ok(
      result.metrics.scrollWidth <= result.metrics.clientWidth && result.metrics.bodyScrollWidth <= result.metrics.clientWidth,
      `${result.pageName} mobile should not overflow horizontally`
    )
  }
}

console.log('visual smoke e2e passed')
