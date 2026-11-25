import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, tableNames } from '../lib/db.mjs'

test('Schema 迁移建立 25 张 PROS 规范表', () => {
  const db = openStore(':memory:')
  try {
    const tables = tableNames(db)
    assert.equal(tables.length, 25)
    for (const req of ['subjects', 'pros_genetics', 'mri_volume_assessments', 'treatment_courses', 'pain_vas_logs', 'lic_coag_logs', 'alpelisib_safety_logs', 'sirolimus_tdm_logs', 'trials_matches']) {
      assert.ok(tables.includes(req), `缺少表 ${req}`)
    }
  } finally {
    closeStore(db)
  }
})
