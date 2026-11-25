#!/usr/bin/env node
/**
 * PROS（小增宝 ProsPal · 罕见病 #61）M2/M3 真机渲染全量探针
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.PORT || 0)

const LEAF_ROUTES = [
  'dashboard/overview', 'dashboard/alerts',
  'metrics/cards', 'metrics/table', 'metrics/manage',
  'timeline/chart', 'timeline/tracks',
  'treatment/genetics', 'treatment/mri_volume', 'treatment/regimen_plan',
  'care/pain_vas', 'care/lic_coag', 'care/alpelisib_safety', 'care/sirolimus_tdm',
  'trials/match', 'trials/search', 'trials/saved',
  'records/docs', 'records/mineru', 'records/candidates',
  'visits/prep', 'visits/feelings', 'visits/hospitals',
  'settings/workspace', 'settings/mineru', 'settings/snapshot',
]

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
}

function serve() {
  return new Promise((res) => {
    const server = createServer(async (req, rsp) => {
      const path = decodeURIComponent((req.url || '/').split('?')[0])
      if (path === '/favicon.ico') { rsp.writeHead(204).end(); return }
      const file = join(ROOT, normalize(path).replace(/^([/\\])+/, ''))
      if (!file.startsWith(ROOT)) { rsp.writeHead(403).end(); return }
      try {
        const body = await readFile(file)
        rsp.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body)
      } catch { rsp.writeHead(404).end('not found') }
    })
    server.listen(PORT, '127.0.0.1', () => res(server))
  })
}

const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
].filter(Boolean).find(existsSync)

let puppeteer
try {
  puppeteer = createRequire('/Users/qinxiaoqiang/.workbuddy/binaries/node/workspace/')('puppeteer-core')
} catch {
  puppeteer = createRequire(import.meta.url)('puppeteer-core')
}

const server = await serve()
const actualPort = server.address().port
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 860, deviceScaleFactor: 2 })

const errors = []
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
page.on('console', (m) => { if (m.type() === 'error') errors.push('console.error: ' + m.text()) })

const results = []
const check = (id, name, ok, detail = '') => {
  results.push({ id, name, ok: Boolean(ok), detail })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}  ${name}${detail ? ' — ' + detail : ''}`)
}

try {
  const url = `http://127.0.0.1:${actualPort}/prototypes/v0.1/index.html`
  await page.goto(url, { waitUntil: 'networkidle0' })
  await page.waitForSelector('.brand-name')

  // P1: 26 leaf routes across profile A & B
  let routeFails = 0
  for (const pid of ['pros-a-cloves', 'pros-b-kts']) {
    for (const r of LEAF_ROUTES) {
      const [pg, sb] = r.split('/')
      const res = await page.evaluate((p, g, s) => {
        window.PROS_APP.state.profileId = p
        window.PROS_APP.state.page = g
        window.PROS_APP.state.sub[g] = s
        window.PROS_APP.render()
        const txt = document.getElementById('main')?.innerText || ''
        return { len: txt.trim().length, bad: /undefined|NaN/.test(txt) }
      }, pid, pg, sb)
      if (!res.len || res.bad) routeFails++
    }
  }
  check('P1', '26 条叶子路由 × 双档案渲染无异常/无 NaN/undefined', routeFails === 0, `fails=${routeFails}`)

  // P2: 4 groups x 8 flip cards
  const flipOk = await page.evaluate(() => {
    window.PROS_APP.state.profileId = 'pros-a-cloves'
    window.PROS_APP.state.page = 'metrics'
    window.PROS_APP.state.sub.metrics = 'cards'
    window.PROS_APP.render()
    const cards = document.querySelectorAll('.flip-card')
    cards[0]?.click()
    return { count: cards.length, flipped: cards[0]?.classList.contains('flipped') }
  })
  check('P2', '4 组 8 项 3D 翻转指标卡渲染与翻转', flipOk.count === 8 && flipOk.flipped, JSON.stringify(flipOk))

  // P3: One-chart curves, 5 ticks, legend, discrete PAIN_FUNC_VAS, max 4 check
  const chartOk = await page.evaluate(() => {
    window.PROS_APP.state.page = 'timeline'
    window.PROS_APP.state.sub.timeline = 'chart'
    window.PROS_APP.state.sel = ['MRI_VOL_CHG', 'CIRC_DIFF', 'FPG', 'PAIN_FUNC_VAS']
    window.PROS_APP.render()
    const paths = document.querySelectorAll('.curve-path').length
    const discreteLine = document.querySelector('.curve-path[data-metric="PAIN_FUNC_VAS"]')
    const ticks = document.querySelectorAll('.chart text[text-anchor]').length
    const legend = document.querySelectorAll('.chart-legend > span').length
    const extra = document.querySelector('input[data-pick-metric="D_DIMER"]')
    extra?.click()
    return { paths, noDiscreteLine: !discreteLine, ticks, legend, fifthBlocked: extra ? !extra.checked : false }
  })
  check('P3', '一图秀曲线/离散节点/5档刻度/图例/4项上限', chartOk.paths >= 2 && chartOk.noDiscreteLine && chartOk.ticks === 5 && chartOk.legend === 4 && chartOk.fifthBlocked, JSON.stringify(chartOk))

  // P4: Top + bottom add-treatment buttons + dialog
  const treatOk = await page.evaluate(() => {
    window.PROS_APP.state.page = 'treatment'
    window.PROS_APP.state.sub.treatment = 'regimen_plan'
    window.PROS_APP.render()
    const btns = document.querySelectorAll('[data-action="add-treatment"]')
    btns[0]?.click()
    const dlgOpen = document.getElementById('dialog')?.hasAttribute('open')
    document.getElementById('dialog-cancel')?.click()
    return { btnCount: btns.length, dlgOpen }
  })
  check('P4', '治疗历程顶底按钮 + 专科弹窗', treatOk.btnCount === 2 && treatOk.dlgOpen, JSON.stringify(treatOk))

  // P5: Clinical trials 3 elements + .tc-score
  const trialOk = await page.evaluate(() => {
    window.PROS_APP.state.page = 'trials'
    window.PROS_APP.state.sub.trials = 'match'
    window.PROS_APP.render()
    const cards = document.querySelectorAll('.trial-card').length
    const three = document.querySelectorAll('.trial-three-elements').length
    const scores = document.querySelectorAll('.tc-score').length
    return { cards, three, scores }
  })
  check('P5', '临床试验三要素 + .tc-score', trialOk.cards > 0 && trialOk.three === trialOk.cards && trialOk.scores === trialOk.cards, JSON.stringify(trialOk))

  // P6: Privacy isolation
  const privOk = await page.evaluate(() => {
    window.PROS_APP.state.profileId = 'pros-a-cloves'
    window.PROS_APP.state.page = 'dashboard'
    window.PROS_APP.state.sub.dashboard = 'overview'
    window.PROS_APP.render()
    const dashTxt = document.getElementById('main')?.innerText || ''
    return !dashTxt.includes('孩子很害怕打针')
  })
  check('P6', '私密记录三出口隔离（不进看板）', privOk)

  // P7: 390px no horizontal overflow
  await page.setViewport({ width: 390, height: 844 })
  await page.evaluate(() => {
    window.PROS_APP.state.page = 'dashboard'
    window.PROS_APP.render()
  })
  const overflowOk = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
  check('P7', '390px 窄屏 0 横向溢出', overflowOk)

  check('P8', '全程 0 JS 报错', errors.length === 0, errors.join('; '))
} finally {
  await browser.close()
  server.close()
}

const fails = results.filter((r) => !r.ok)
console.log(`\n${fails.length ? 'FAIL' : 'PASS'}  ${results.length - fails.length}/${results.length}`)
process.exit(fails.length ? 1 : 0)
