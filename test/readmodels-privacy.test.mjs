import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, bootstrapForExit } from '../lib/db.mjs'

test('私密记录三出口隔离：dashboard / export / ai 强制过滤 is_private=1', () => {
  const db = openStore(':memory:')
  try {
    seedDemoData(db)
    const full = bootstrapForExit(db, 'full')
    assert.ok((full.profiles[0].feelings || []).length > 0)

    for (const exit of ['dashboard', 'export', 'ai']) {
      const out = bootstrapForExit(db, exit)
      for (const p of out.profiles) {
        assert.equal((p.feelings || []).length, 0, `${exit} 出口不得泄露 feelings`)
        assert.ok(p.privateCount >= 0)
      }
    }
  } finally {
    closeStore(db)
  }
})
