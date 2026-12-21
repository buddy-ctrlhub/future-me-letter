// Runs every *.test.mjs in this folder. The hand-kept list in package.json had
// drifted (13 of 16 files were never run), so two stale tests stayed hidden.
import { readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const here = new URL('.', import.meta.url)
const files = readdirSync(here).filter((f) => f.endsWith('.test.mjs')).sort()
let failed = 0
for (const f of files) {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL(f, here))], { stdio: 'inherit' })
  if (r.status !== 0) {
    failed++
    console.error(`FAIL ${f}`)
  }
}
if (failed) {
  console.error(`${failed} of ${files.length} static test files failed`)
  process.exit(1)
}
console.log(`all ${files.length} static test files passed`)
