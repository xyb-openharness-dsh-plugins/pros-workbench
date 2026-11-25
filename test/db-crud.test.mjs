import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, createSubject, deleteSubject, addRecord, saveHospital } from '../lib/db.mjs'

test('SQLite 真实持久化 CRUD：新建档案、写入治疗事件与影像/化验、删除真实档案保护演示档案', () => {
  const db = openStore(':memory:')
  try {
    const seeded = seedDemoData(db)
    assert.equal(seeded.profiles, 3)

    const created = createSubject(db, { name: '测试随访档案', ageYears: 9, meta: 'CLOVES · PIK3CA H1047R 随访' })
    assert.ok(created.profileKey.startsWith('local-'))
    assert.equal(created.isDemo, false)

    const labRes = addRecord(db, {
      kind: 'lab',
      profileKey: created.profileKey,
      payload: { metricKey: 'FPG', date: '2026-11-22', value: 5.1, unit: 'mmol/L', carePhase: 'Alpelisib靶向期', org: '检验科' },
    })
    assert.equal(labRes.ok, true)

    const trRes = addRecord(db, {
      kind: 'treatment',
      profileKey: created.profileKey,
      payload: { courseKind: 'alpelisib', title: 'Alpelisib 50mg QD', startDate: '2026-11-23', regimenText: '50mg 每日一次随餐口服', statusText: '进行中' },
    })
    assert.equal(trRes.ok, true)

    const hospRes = saveHospital(db, { profileKey: created.profileKey, name: '示例脉管畸形中心', dept: '整复外科 MDT', contact: '3楼' })
    assert.equal(hospRes.ok, true)

    const boot = readBootstrap(db)
    const subj = boot.profiles.find((p) => p.id === created.profileKey)
    assert.ok(subj)
    assert.equal(subj.labs.length, 1)
    assert.equal(subj.labs[0].value, 5.1)
    assert.equal(subj.treatments.length, 1)
    assert.equal(subj.treatments[0].title, 'Alpelisib 50mg QD')
    assert.equal(subj.hospitals.length, 1)

    const denyDemo = deleteSubject(db, 'pros-a-cloves')
    assert.equal(denyDemo.deleted, null)

    const delReal = deleteSubject(db, created.profileKey)
    assert.equal(delReal.deleted, created.profileKey)
  } finally {
    closeStore(db)
  }
})
