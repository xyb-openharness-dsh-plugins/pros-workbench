#!/usr/bin/env node
/**
 * fetch-pros-trials-2026.mjs
 *
 * 从 ClinicalTrials.gov API v2 (https://clinicaltrials.gov/api/v2/studies) 实采
 * PIK3CA 相关过度生长综合征（PROS）、CLOVES 综合征、Klippel-Trenaunay 综合征（KTS）、
 * 巨脑-毛细血管畸形（MCAP）及淋巴管/静脉/低流速脉管畸形（LM/VM）临床试验快照，严格过滤：
 *   - 健康受试者研究（healthyVolunteers === true 或标题/适应症为健康志愿者药代研究）
 *   - 预防性疫苗/免疫原性研究
 *   - 纯实体瘤肿瘤学研究与非 PROS/非脉管畸形杂项研究
 *
 * 产出：
 *   - data/trials.json
 *   - research/pros/trials.jsonl
 *   - research/pros/trials.sqlite
 *   - research/pros/manifest.json
 *   - research/pros/SUMMARY.md
 *   - research/trials-snapshot.json
 */
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DATA_DIR = join(ROOT, 'data')
const DATA_TRIALS_JSON = join(DATA_DIR, 'trials.json')
const OUT_DIR = join(ROOT, 'research', 'pros')
const SNAPSHOT_JSON = join(ROOT, 'research', 'trials-snapshot.json')

const SNAPSHOT_DATE = new Date().toISOString().slice(0, 10)
const RETRIEVED_AT = new Date().toISOString()

const QUERIES = [
  { id: 'ctgov-pros', params: { 'query.cond': 'PIK3CA-Related Overgrowth Spectrum' }, query: 'PIK3CA-Related Overgrowth Spectrum', pageSize: 50, maxPages: 2 },
  { id: 'ctgov-cloves', params: { 'query.cond': 'CLOVES Syndrome' }, query: 'CLOVES Syndrome', pageSize: 50, maxPages: 1 },
  { id: 'ctgov-kts', params: { 'query.cond': 'Klippel-Trenaunay Syndrome' }, query: 'Klippel-Trenaunay Syndrome', pageSize: 50, maxPages: 1 },
  { id: 'ctgov-pik3ca-overgrowth', params: { 'query.term': '"PIK3CA" AND ("Overgrowth" OR "Vascular Malformation" OR "Macrodactyly" OR "Megalencephaly")' }, query: 'PIK3CA Overgrowth / Vascular Malformation', pageSize: 50, maxPages: 1 },
  { id: 'ctgov-sirolimus-vm-lm', params: { 'query.cond': 'Vascular Malformations', 'query.intr': 'Sirolimus' }, query: 'Vascular Malformations + Sirolimus', pageSize: 50, maxPages: 1 },
  { id: 'ctgov-lm', params: { 'query.cond': 'Lymphatic Malformations', 'query.term': 'Sirolimus OR Alpelisib OR Sclerotherapy OR Bleomycin' }, query: 'Lymphatic Malformations (Targeted/Sclerotherapy)', pageSize: 40, maxPages: 1 },
  { id: 'ctgov-vm', params: { 'query.cond': 'Venous Malformations', 'query.term': 'Sirolimus OR Alpelisib OR Sclerotherapy OR Anticoagulants OR Bleomycin' }, query: 'Venous Malformations (Targeted/Sclerotherapy/LIC)', pageSize: 40, maxPages: 1 },
]

// Strict title + conditions + interventions check (avoid loose substring matches in general background summary)
const STRICT_PROS_RE =
  /pik3ca[-\s]?related|overgrowth\s+spectrum|\bcloves\b|klippel[-\s]?trenaunay|megalencephaly[-\s]?capillary|\bmcap\b|fibroadipose\s+(?:overgrowth|vascular)|infiltrating\s+lipomatosis|macrodactyly|segmental\s+overgrowth|hypertrophic\s+syndromes\s+related\s+gene\s+pik3ca|alpelisib|vijoice|byl719|miransertib|arq\s*092|rly[-\s]?2608|cyh33|epik[-\s]?p[1-4]/i

const STRICT_LM_VM_RE =
  /lymphatic\s+malformation|venous\s+malformation|venolymphatic\s+malformation|lymphangioma|slow[-\s]?flow\s+vascular\s+malformation|complex\s+vascular\s+anomal|generalized\s+lymphatic\s+anomaly|kaposiform\s+hemangioendothelioma|vascular\s+malformation|extracranial\s+vascular\s+anomal|tie2\/pik3ca/i

const HEALTHY_OR_VACCINE_RE =
  /\bhealthy\s+(?:volunteer|subject|participant|adult|male|female|men|women|individual)s?\b|\bbioequivalence\s+in\s+healthy\b|\bprophylactic\s+vaccin|\bimmunogenicity\s+of\s+.*vaccin|\bvaccin(?:e|ation)\b/i

const EXCLUDE_OTHER_DISEASE_RE =
  /\b(sphingomyelin|niemann[-\s]?pick|sturge[-\s]?weber|epileptogenic\s+lesions|focal\s+drug[-\s]?resistant\s+epileps|tuberous\s+sclerosis|cerebral\s+cavernous|cavernous\s+angioma|brain\s+arteriovenous|intracranial\s+aneurysm|subarachnoid\s+hemorrhage|gastric\s+varices|chronic\s+venous\s+insufficiency|incompetent\s+veins|venous\s+leg\s+ulcers|hereditary\s+hemorrhagic\s+telangiectasia|pulmonary\s+arterial\s+hypertension)\b/i

const SOLID_TUMOR_ONLY_RE = // leftover-allow: negative filter excluding non-PROS solid-tumor oncology studies
  /\b(breast\s+cancer|breast\s+neoplasm|ovarian\s+cancer|endometrial\s+cancer|colorectal\s+cancer|colon\s+cancer|rectal\s+cancer|gastric\s+cancer|lung\s+cancer|nsclc|prostate\s+cancer|head\s+and\s+neck\s+squamous|hnscc|pancreatic\s+cancer|urothelial\s+carcinoma|hepatocellular\s+carcinoma|multiple\s+myeloma)\b/i

function sha256File(filePath) {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex')
}

async function fetchQuery({ id, params, query, pageSize, maxPages = 1 }) {
  const allStudies = []
  let nextPageToken = null
  let totalCount = 0
  let page = 0

  while (page < maxPages) {
    const url = new URL('https://clinicaltrials.gov/api/v2/studies')
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v)
    }
    url.searchParams.set('pageSize', String(pageSize))
    url.searchParams.set('countTotal', 'true')
    if (nextPageToken) url.searchParams.set('pageToken', nextPageToken)

    const res = await fetch(url.toString(), {
      headers: { Accept: 'application/json', 'User-Agent': 'ProsPal-Workbench/0.1.0' },
    })
    if (!res.ok) {
      throw new Error(`ClinicalTrials.gov API v2 HTTP ${res.status} for "${query}"`)
    }
    const data = await res.json()
    if (page === 0) {
      totalCount = Number(data.totalCount ?? (data.studies?.length || 0))
    }
    const batch = Array.isArray(data.studies) ? data.studies : []
    allStudies.push(...batch)
    nextPageToken = data.nextPageToken || null
    page += 1
    if (!nextPageToken || batch.length === 0) break
  }

  return {
    id,
    query,
    totalCount,
    studies: allStudies,
  }
}

function isEligibleProsOrVascularTrial(study) {
  const p = study?.protocolSection || {}
  const idMod = p.identificationModule || {}
  const condMod = p.conditionsModule || {}
  const eligMod = p.eligibilityModule || {}
  const armsMod = p.armsInterventionsModule || {}

  // 1. Hard filter out healthyVolunteers === true
  if (eligMod.healthyVolunteers === true) return false

  const title = `${idMod.briefTitle || ''} ${idMod.officialTitle || ''}`
  const conds = (condMod.conditions || []).join(' ; ')
  const intervs = (armsMod.interventions || []).map((i) => `${i.type || ''} ${i.name || ''}`).join(' ; ')
  const titleAndConds = `${title} | ${conds}`
  const coreText = `${titleAndConds} | ${intervs}`

  // 2. Hard filter out healthy volunteer text & prophylactic vaccines
  if (HEALTHY_OR_VACCINE_RE.test(coreText)) return false

  // 3. Hard filter out unrelated diseases (ASMD, Sturge-Weber, epilepsy surgery, CVI, HHT, intracranial AVM/CCM)
  if (EXCLUDE_OTHER_DISEASE_RE.test(titleAndConds) && !STRICT_PROS_RE.test(titleAndConds)) {
    return false
  }

  const isProsCore = STRICT_PROS_RE.test(coreText) && (STRICT_PROS_RE.test(titleAndConds) || /overgrowth|vascular\s+malformation|lymphatic|venous/i.test(titleAndConds))
  const isVascularMalf = STRICT_LM_VM_RE.test(titleAndConds)

  if (!isProsCore && !isVascularMalf) return false

  // 4. Exclude solid-tumor oncology trials unless PROS / overgrowth / vascular malformation is explicitly a target condition
  if (SOLID_TUMOR_ONLY_RE.test(coreText) && !/pik3ca[-\s]?related\s+overgrowth|overgrowth\s+spectrum|\bcloves\b|klippel[-\s]?trenaunay/i.test(titleAndConds)) {
    return false
  }

  return true
}

function normalizeStudy(study, matchedQueries) {
  const p = study.protocolSection || {}
  const idMod = p.identificationModule || {}
  const statusMod = p.statusModule || {}
  const designMod = p.designModule || {}
  const sponsorMod = p.sponsorCollaboratorsModule || {}
  const condMod = p.conditionsModule || {}
  const armsMod = p.armsInterventionsModule || {}
  const eligMod = p.eligibilityModule || {}
  const locMod = p.contactsLocationsModule || {}
  const descMod = p.descriptionModule || {}

  const nctId = idMod.nctId
  if (!nctId) return null

  const title = idMod.briefTitle || idMod.officialTitle || nctId
  const studyType = designMod.studyType || 'UNKNOWN'
  const leadSponsor = sponsorMod.leadSponsor?.name || null
  const collaborators = (sponsorMod.collaborators || []).map((c) => c.name).filter(Boolean)
  const sponsors = [leadSponsor, ...collaborators].filter(Boolean)

  const secondaryIds = (idMod.secondaryIdInfos || []).map((s) => s.id).filter(Boolean)
  const registryNumbers = [nctId, ...secondaryIds]

  const dates = {
    startDate: statusMod.startDateStruct?.date || null,
    primaryCompletionDate: statusMod.primaryCompletionDateStruct?.date || null,
    completionDate: statusMod.completionDateStruct?.date || null,
    lastUpdatePostDate: statusMod.lastUpdatePostDateStruct?.date || null,
  }

  const overallStatus = statusMod.overallStatus || 'UNKNOWN'
  const phases = Array.isArray(designMod.phases) ? designMod.phases : []
  const conditions = Array.isArray(condMod.conditions) ? condMod.conditions : []
  const interventions = (armsMod.interventions || []).map((iv) => ({
    type: iv.type || null,
    name: iv.name || null,
  }))
  const locations = (locMod.locations || []).slice(0, 20).map((loc) => ({
    facility: loc.facility || null,
    city: loc.city || null,
    country: loc.country || null,
    status: loc.status || null,
  }))
  const countries = [...new Set((locMod.locations || []).map((l) => l.country).filter(Boolean))]

  const statusNote = [
    overallStatus,
    phases.length ? phases.join('/') : null,
    matchedQueries.join(','),
  ].filter(Boolean).join(' | ')

  return {
    recordId: nctId,
    mergedSources: ['clinicaltrials.gov'],
    sourceId: 'clinicaltrials.gov',
    title,
    studyType,
    sponsor: sponsors,
    registryNumbers,
    dates,
    sourceUrl: `https://clinicaltrials.gov/study/${nctId}`,
    retrievedAt: RETRIEVED_AT,
    statusNote,
    snapshotDate: SNAPSHOT_DATE,
    nctId,
    briefTitle: idMod.briefTitle || title,
    officialTitle: idMod.officialTitle || null,
    overallStatus,
    phases,
    conditions,
    interventions,
    countries,
    locations,
    briefSummary: descMod.briefSummary || null,
    eligibility: {
      criteria: eligMod.eligibilityCriteria || null,
      sex: eligMod.sex || 'ALL',
      minimumAge: eligMod.minimumAge || null,
      maximumAge: eligMod.maximumAge || null,
      healthyVolunteers: false,
    },
    matchedQueries,
  }
}

function priorityScore(rec) {
  let score = 0
  const text = `${rec.title} ${(rec.conditions || []).join(' ')} ${(rec.interventions || []).map((i) => i.name).join(' ')}`
  if (/pik3ca|overgrowth\s+spectrum|\bcloves\b|vijoice|alpelisib|epik[-\s]?p/i.test(text)) score += 120
  if (/klippel[-\s]?trenaunay|megalencephaly|\bmcap\b|miransertib|rly[-\s]?2608|cyh33/i.test(text)) score += 80
  if ((rec.countries || []).some((c) => /china|hong kong|taiwan/i.test(c))) score += 50
  if (/sirolimus|rapamycin|sclerotherapy|bleomycin|anticoagulant/i.test(text)) score += 30
  if (['RECRUITING', 'NOT_YET_RECRUITING', 'ACTIVE_NOT_RECRUITING', 'ENROLLING_BY_INVITATION', 'AVAILABLE'].includes(rec.overallStatus)) {
    score += 25
  } else if (rec.overallStatus === 'COMPLETED') {
    score += 10
  }
  if (rec.studyType === 'INTERVENTIONAL') score += 10
  return score
}

async function main() {
  mkdirSync(DATA_DIR, { recursive: true })
  mkdirSync(OUT_DIR, { recursive: true })

  const studyMap = new Map()
  const queryMatches = new Map()
  const sourceStatuses = []
  let rawUniqueCount = 0
  let filteredOutCount = 0

  for (const q of QUERIES) {
    console.log(`Fetching "${q.query}" ...`)
    const res = await fetchQuery(q)
    console.log(`  -> returned ${res.studies.length} / totalCount=${res.totalCount}`)
    sourceStatuses.push({
      query: q.query,
      source_id: q.id,
      state: 'ok',
      total_count: res.totalCount,
      fetched_count: res.studies.length,
    })
    for (const st of res.studies) {
      const nctId = st?.protocolSection?.identificationModule?.nctId
      if (!nctId) continue
      if (!studyMap.has(nctId)) studyMap.set(nctId, st)
      if (!queryMatches.has(nctId)) queryMatches.set(nctId, [])
      const arr = queryMatches.get(nctId)
      if (!arr.includes(q.query)) arr.push(q.query)
    }
  }

  rawUniqueCount = studyMap.size
  const eligible = []
  for (const [nctId, st] of studyMap.entries()) {
    if (!isEligibleProsOrVascularTrial(st)) {
      filteredOutCount += 1
      continue
    }
    const norm = normalizeStudy(st, queryMatches.get(nctId) || [])
    if (norm) eligible.push(norm)
  }

  eligible.sort((a, b) => priorityScore(b) - priorityScore(a) || a.recordId.localeCompare(b.recordId))
  const records = eligible.slice(0, 56).sort((a, b) => a.recordId.localeCompare(b.recordId))

  console.log(`Raw unique=${rawUniqueCount}, filteredOut=${filteredOutCount}, eligible=${eligible.length}, selected=${records.length}`)
  if (records.length < 25 || records.length > 60) {
    throw new Error(`Expected 25-60 real PROS/vascular trials, got ${records.length}`)
  }

  const jsonlPath = join(OUT_DIR, 'trials.jsonl')
  const sqlitePath = join(OUT_DIR, 'trials.sqlite')
  const manifestPath = join(OUT_DIR, 'manifest.json')
  const summaryPath = join(OUT_DIR, 'SUMMARY.md')

  writeFileSync(jsonlPath, records.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8')

  rmSync(sqlitePath, { force: true })
  const db = new DatabaseSync(sqlitePath)
  db.exec(`
    CREATE TABLE trials (
      record_id TEXT PRIMARY KEY,
      merged_sources TEXT,
      source_id TEXT,
      title TEXT,
      study_type TEXT,
      sponsors TEXT,
      registry_numbers TEXT,
      dates TEXT,
      source_url TEXT,
      retrieved_at TEXT,
      status_note TEXT,
      snapshot_date TEXT,
      overall_status TEXT,
      phases TEXT,
      conditions TEXT,
      interventions TEXT,
      countries TEXT,
      eligibility TEXT
    );
    CREATE TABLE source_statuses (
      query TEXT,
      source_id TEXT,
      state TEXT,
      total_count INTEGER,
      fetched_count INTEGER,
      PRIMARY KEY (query, source_id)
    );
  `)

  const insertTrial = db.prepare(`
    INSERT INTO trials (
      record_id, merged_sources, source_id, title, study_type, sponsors,
      registry_numbers, dates, source_url, retrieved_at, status_note, snapshot_date,
      overall_status, phases, conditions, interventions, countries, eligibility
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)

  db.exec('BEGIN')
  for (const r of records) {
    insertTrial.run(
      r.recordId,
      JSON.stringify(r.mergedSources),
      r.sourceId,
      r.title,
      r.studyType,
      JSON.stringify(r.sponsor),
      JSON.stringify(r.registryNumbers),
      JSON.stringify(r.dates),
      r.sourceUrl,
      r.retrievedAt,
      r.statusNote,
      r.snapshotDate,
      r.overallStatus,
      JSON.stringify(r.phases),
      JSON.stringify(r.conditions),
      JSON.stringify(r.interventions),
      JSON.stringify(r.countries),
      JSON.stringify(r.eligibility),
    )
  }
  const insertStatus = db.prepare(
    'INSERT INTO source_statuses (query, source_id, state, total_count, fetched_count) VALUES (?, ?, ?, ?, ?)'
  )
  for (const s of sourceStatuses) {
    insertStatus.run(s.query, s.source_id, s.state, s.total_count, s.fetched_count)
  }
  db.exec('COMMIT')
  db.close()

  const jsonlSha = sha256File(jsonlPath)
  const sqliteSha = sha256File(sqlitePath)
  let chinaCount = 0
  const byStatus = {}
  const byType = {}
  const byPhase = {}

  for (const r of records) {
    byStatus[r.overallStatus] = (byStatus[r.overallStatus] || 0) + 1
    byType[r.studyType] = (byType[r.studyType] || 0) + 1
    if (!r.phases.length) byPhase['N/A'] = (byPhase['N/A'] || 0) + 1
    for (const ph of r.phases) byPhase[ph] = (byPhase[ph] || 0) + 1
    if ((r.countries || []).some((c) => /china|hong kong|taiwan/i.test(c))) chinaCount += 1
  }

  const manifest = {
    disease: 'PIK3CA-Related Overgrowth Spectrum (PROS)',
    diseaseZh: 'PIK3CA 相关过度生长综合征',
    source: 'ClinicalTrials.gov API v2',
    snapshotDate: SNAPSHOT_DATE,
    retrievedAt: RETRIEVED_AT,
    recordCount: records.length,
    dbCount: records.length,
    chinaSiteCount: chinaCount,
    sourceStatusRows: sourceStatuses.length,
    queries: sourceStatuses,
    files: {
      'trials.jsonl': { sha256: jsonlSha },
      'trials.sqlite': { sha256: sqliteSha },
    },
  }
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8')

  const summaryLines = [
    '# PIK3CA 相关过度生长综合征（PROS）及脉管畸形临床试验快照摘要（ClinicalTrials.gov API v2）',
    '',
    `- **快照日期**：${SNAPSHOT_DATE}`,
    `- **拉取时间（UTC）**：${RETRIEVED_AT}`,
    `- **原始去重命中**：${rawUniqueCount} 条（已剔除健康受试者/预防性疫苗/非 PROS 或非低流速脉管畸形研究 ${filteredOutCount} 条）`,
    `- **最终入库有效条数**：${records.length} 条`,
    `- **含中国/港澳台中心试验**：${chinaCount} 条`,
    `- **健康受试者/预防性疫苗研究入库数**：0 条（采集端已硬性剔除，前端 \`trial-match.js\` 同时保留硬性 0% 排除兜底与回归单测）`,
    `- **数据来源**：ClinicalTrials.gov API v2 (\`https://clinicaltrials.gov/api/v2/studies\`)`,
    `- **声明**：本快照仅作登记字段对照与信息整理，**所有登记状态未核实，不代表入组资格，请以官方登记页及主诊医生评估为准**。`,
    '',
    '## 检索式与原始命中统计',
    '',
    '| source_id | 检索条件 | API totalCount | 本次拉取 | 状态 |',
    '|---|---|---:|---:|---|',
    ...sourceStatuses.map((s) => `| \`${s.source_id}\` | ${s.query} | ${s.total_count} | ${s.fetched_count} | ${s.state} |`),
    '',
    '## 按招募状态分布',
    '',
    '| 状态 | 条数 |',
    '|---|---:|',
    ...Object.entries(byStatus).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`),
    '',
    '## 按研究类型分布',
    '',
    '| 类型 | 条数 |',
    '|---|---:|',
    ...Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`),
    '',
    '## 按临床分期分布',
    '',
    '| 分期 | 条数 |',
    '|---|---:|',
    ...Object.entries(byPhase).sort((a, b) => b[1] - a[1]).map(([k, v]) => `| ${k} | ${v} |`),
    '',
    '## 产物清单',
    '',
    `- \`data/trials.json\``,
    `- \`research/pros/trials.jsonl\` (sha256: \`${jsonlSha}\`)`,
    `- \`research/pros/trials.sqlite\` (sha256: \`${sqliteSha}\`)`,
    `- \`research/pros/manifest.json\``,
    `- \`research/trials-snapshot.json\``,
  ]
  writeFileSync(summaryPath, summaryLines.join('\n') + '\n', 'utf8')

  const snapshotJson = {
    disease: 'PIK3CA-Related Overgrowth Spectrum (PROS)',
    diseaseZh: 'PIK3CA 相关过度生长综合征',
    source: 'ClinicalTrials.gov API v2',
    snapshotDate: SNAPSHOT_DATE,
    retrievedAt: RETRIEVED_AT,
    totalCount: records.length,
    chinaSiteCount: chinaCount,
    queries: sourceStatuses,
    trials: records,
  }
  const serialized = JSON.stringify(snapshotJson, null, 2) + '\n'
  writeFileSync(DATA_TRIALS_JSON, serialized, 'utf8')
  writeFileSync(SNAPSHOT_JSON, serialized, 'utf8')

  console.log(`DONE: ${records.length} trials written to data/trials.json, research/pros/*, and research/trials-snapshot.json (China sites: ${chinaCount})`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
