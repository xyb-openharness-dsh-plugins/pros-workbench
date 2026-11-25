import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Workbench } from '../dsh/workbench.js'
import { createHandler, serveStandalone } from '../dsh/server.js'
import { version, displayVersion, build as buildDate } from '../lib/version.js'

const PUBLIC_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')

test('HTTP 服务与 REST API 闭环：health / bootstrap / trials / subjects / records', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'pros-http-'))
  const wb = new Workbench({ root: dir })
  wb.open()
  const handler = createHandler({
    apiBase: '',
    publicDir: PUBLIC_DIR,
    services: {
      version, displayVersion, buildDate,
      capabilities: ['bootstrap', 'health', 'trials', 'subjects', 'records'],
      bootstrap: () => wb.bootstrap(),
      trialMatch: (q) => wb.trialMatch(q),
      listSubjects: () => wb.listSubjects(),
      createSubject: (i) => wb.createSubject(i),
      deleteSubject: (k) => wb.deleteSubject(k),
      addRecord: (i) => wb.addRecord(i),
    },
  })
  const server = await serveStandalone({ port: 0, handler })
  try {
    const port = server.address().port
    const base = `http://127.0.0.1:${port}`
    const h = await fetch(`${base}/api/health`).then((r) => r.json())
    assert.equal(h.ok, true)

    const b = await fetch(`${base}/api/bootstrap`).then((r) => r.json())
    assert.equal(b.profiles.length, 3)

    const t = await fetch(`${base}/api/trials`).then((r) => r.json())
    assert.equal(t.available, true)
    assert.equal(t.total, 56)

    const sub = await fetch(`${base}/api/subjects`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'HTTP测试档案', ageYears: 7 }),
    }).then((r) => r.json())
    assert.ok(sub.profileKey.startsWith('local-'))
  } finally {
    server.close()
    wb.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
