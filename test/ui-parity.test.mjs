import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FILES, expected } from '../scripts/migrate-public.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

test('public/ 10 件与 prototypes/v0.1 定点移植产物逐字节一致且全局名为 window.PROS_APP', () => {
  for (const f of FILES) {
    const cur = readFileSync(join(ROOT, 'public', f), 'utf8')
    assert.equal(cur, expected(f), `public/${f} 与定点移植预期不一致`)
  }
  const appJs = readFileSync(join(ROOT, 'public/app.js'), 'utf8')
  assert.ok(appJs.includes('window.PROS_APP'))
  assert.ok(appJs.includes('[prospal]'))
})
