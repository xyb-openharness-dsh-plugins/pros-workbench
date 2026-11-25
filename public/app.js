/* 小增宝 ProsPal · PIK3CA 相关过度生长综合征（PROS · 罕见病 #61）交互工作台
 * 一图秀采用全期独立归一化平滑曲线、顶部独立治疗泳道与 194px 3D 翻转指标卡；
 * 疼痛与功能受限自评（PAIN_FUNC_VAS）在一图秀仅画离散节点不连线；
 * 私密记录（is_private=1）通过 filterPublicRecords 在看板摘要、导出、AI 上下文三出口代码级隔离。
 */
;(function (global) {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }

  var PAGES = [
    ['dashboard', '看板', ['overview', 'alerts']],
    ['metrics', '核心指标', ['cards', 'table', 'manage']],
    ['timeline', '病情一图秀', ['chart', 'tracks']],
    ['treatment', '基因谱系与治疗', ['genetics', 'mri_volume', 'regimen_plan']],
    ['care', '专科随访与专护', ['pain_vas', 'lic_coag', 'alpelisib_safety', 'sirolimus_tdm']],
    ['trials', '临床研究', ['match', 'search', 'saved']],
    ['records', '资料与报告', ['docs', 'mineru', 'candidates']],
    ['visits', '复诊与私密', ['prep', 'feelings', 'hospitals']],
    ['settings', '本机设置', ['workspace', 'mineru', 'snapshot']]
  ]

  var SUB_LABELS = {
    overview: '总览与状态卡',
    alerts: '近期变动与急诊安全预警',
    cards: '4 组 8 项翻转卡',
    table: '完整影像、凝血与化验明细表',
    manage: '录入与指标管理',
    chart: '多指标一图秀',
    tracks: '疼痛与功能受限自评轨',
    genetics: 'PROS 表型与组织嵌合 PIK3CA 原话',
    mri_volume: 'MRI 靶病灶体积与周径评估',
    regimen_plan: 'Alpelisib / 西罗莫司 / 硬化 / 减容历程',
    pain_vas: '病灶疼痛与蜂窝织炎预警',
    lic_coag: 'LIC 凝血与围术期抗凝防线',
    alpelisib_safety: 'Alpelisib 血糖、皮疹与二甲双胍护航',
    sirolimus_tdm: '西罗莫司谷浓度与压力衣护航',
    match: '三要素与粗筛匹配',
    search: '全库快照检索',
    saved: '已收藏试验',
    docs: '资料库与报告原文',
    mineru: 'MinerU 文档解析',
    candidates: '待核对候选队列',
    prep: '复诊问题与导出',
    feelings: '私密记录区',
    hospitals: '就诊医院与团队',
    workspace: '本机安全资料目录',
    snapshot: '临床试验快照状态'
  }

  /* 全量叶子路由清单（供 scripts/check-probe-coverage.mjs 校验） */
  var ROUTES = [
    'dashboard/overview',
    'dashboard/alerts',
    'metrics/cards',
    'metrics/table',
    'metrics/manage',
    'timeline/chart',
    'timeline/tracks',
    'treatment/genetics',
    'treatment/mri_volume',
    'treatment/regimen_plan',
    'care/pain_vas',
    'care/lic_coag',
    'care/alpelisib_safety',
    'care/sirolimus_tdm',
    'trials/match',
    'trials/search',
    'trials/saved',
    'records/docs',
    'records/mineru',
    'records/candidates',
    'visits/prep',
    'visits/feelings',
    'visits/hospitals',
    'settings/workspace',
    'settings/mineru',
    'settings/snapshot'
  ]

  var $ = function (s, root) { return (root || document).querySelector(s) }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec === 0 ? String(Math.round(n)) : n.toFixed(dec == null ? 1 : dec)
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00')
    var b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  /* 三出口私密隔离唯一过滤函数（看板摘要 / 复诊导出 / AI 上下文共用） */
  function filterPublicRecords(rows) {
    return (rows || []).filter(function (row) {
      return !row.private && !row.is_private
    })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [
      prof.feelings, prof.labs, prof.painVasLogs, prof.licCoagLogs,
      prof.alpelisibSafetyLogs, prof.sirolimusTdmLogs, prof.visitPrep, prof.reports, prof.docs
    ]
    var n = 0
    buckets.forEach(function (list) {
      (list || []).forEach(function (item) {
        if (item && (item.private || item.is_private)) n++
      })
    })
    return n
  }

  var HOME_EXACT_RE = /^(\/Users\/[^/]+|\/home\/[^/]+|\/root|[A-Za-z]:\\Users\\[^\\]+)$/i
  var FORBIDDEN_DIR_RE = /((Desktop|桌面)$|(Downloads?|下载(夹)?)$|^(\/tmp|\/private\/tmp|\/var\/folders\/|\/private\/var\/folders\/))/i
  function isForbiddenDir(dir) {
    var clean = String(dir || '').trim()
    if (!clean) return true
    return HOME_EXACT_RE.test(clean) || FORBIDDEN_DIR_RE.test(clean)
  }

  var state = {
    profileId: '',
    page: 'dashboard',
    sub: {},
    theme: 'healing-paper',
    largeFont: false,
    range: 'all',
    zoom: 100,
    sel: ['MRI_VOL_CHG', 'CIRC_DIFF', 'FPG', 'PAIN_FUNC_VAS'],
    showEpisodes: true,
    flipped: {},
    pinnedPoint: null,
    trialKw: '',
    trialType: 'all',
    trialRegion: 'all',
    trialSubtype: 'all',
    trialRecords: null,
    trialSnapshotTotal: null,
    dataRoot: '',
    mineruConfigured: false,
    mineruMasked: '',
    mineruJobs: [],
    mineruCandidates: [
      { id: 'cand-1', target: 'lab', metricKey: 'FPG', date: '2026-11-23', value: 5.0, unit: 'mmol/L', source: '空腹血糖与HbA1c复查单.pdf', note: '待人工核对后写入本机库' },
      { id: 'cand-2', target: 'lab', metricKey: 'D_DIMER', date: '2026-11-23', value: 0.92, unit: 'μg/mL', source: '凝血功能定量报告.pdf', note: '待核对同院同法' }
    ]
  }

  function data() { return global.DEMO_DATA || { TODAY: '2026-11-25', METRIC_GROUPS: [], METRIC_DEFS: [], TRIAL_SAMPLES: [], profiles: [] } }
  function profiles() { return data().profiles || [] }
  function curProfile() {
    var list = profiles()
    return list.find(function (p) { return p.id === state.profileId }) || list[0] || null
  }
  function metricDefs() { return data().METRIC_DEFS || [] }
  function metricByKey(k) { return metricDefs().find(function (m) { return m.key === k }) || null }
  function curSub(pageId) {
    var p = PAGES.find(function (x) { return x[0] === pageId }) || PAGES[0]
    var subs = p[2]
    var s = state.sub[p[0]]
    return subs.indexOf(s) >= 0 ? s : subs[0]
  }

  function apiUrl(path) {
    var base = global.PROS_API_BASE || ''
    return base + path
  }

  function toast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(toast._t)
    toast._t = setTimeout(function () { el.classList.remove('show') }, 2600)
  }

  function sendDraftToAgent(text) {
    var payload = { type: 'pros:agent-draft', text: String(text || '').trim() }
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(payload, '*')
      }
    } catch (_) {}
    var inp = $('#agent-input')
    if (inp) {
      inp.value = payload.text
      var pane = $('#agent-pane')
      if (pane && pane.classList.contains('collapsed')) pane.classList.remove('collapsed')
      inp.focus()
    }
    toast('已填入 AI 对话草稿框（只填不自动发送，已剔除私密记录）')
  }

  function labsFor(prof, key, rangeKey) {
    var list = filterPublicRecords(prof && prof.labs).filter(function (l) {
      return l.metricKey === key && l.date
    }).sort(function (a, b) {
      return String(a.date).localeCompare(String(b.date))
    })
    if (!rangeKey || rangeKey === 'all' || !list.length) return list
    var end = Date.parse((data().TODAY || '2026-11-25') + 'T00:00:00')
    var days = rangeKey === '3m' ? 92 : rangeKey === '6m' ? 185 : 366
    return list.filter(function (l) {
      var t = Date.parse(l.date + 'T00:00:00')
      return isFinite(t) && (end - t) / 86400000 <= days
    })
  }

  function smoothPath(pts) {
    if (!pts || !pts.length) return ''
    if (pts.length === 1) return ''
    if (pts.length === 2) return 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1) + ' L ' + pts[1].x.toFixed(1) + ' ' + pts[1].y.toFixed(1)
    var d = 'M ' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1)
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i - 1] || pts[i]
      var p1 = pts[i]
      var p2 = pts[i + 1]
      var p3 = pts[i + 2] || p2
      var cp1x = p1.x + (p2.x - p0.x) / 6
      var cp1y = p1.y + (p2.y - p0.y) / 6
      var cp2x = p2.x - (p3.x - p1.x) / 6
      var cp2y = p2.y - (p3.y - p1.y) / 6
      d += ' C ' + cp1x.toFixed(1) + ' ' + cp1y.toFixed(1) + ', ' + cp2x.toFixed(1) + ' ' + cp2y.toFixed(1) + ', ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1)
    }
    return d
  }

  function renderProfileSelect() {
    var sel = $('#profile-select')
    var meta = $('#profile-meta')
    if (!sel) return
    var list = profiles()
    var p = curProfile()
    if (!state.profileId && p) state.profileId = p.id
    sel.innerHTML = list.map(function (item) {
      var mark = item.isDemo === false ? '（真实）' : ''
      return '<option value="' + esc(item.id) + '"' + (item.id === state.profileId ? ' selected' : '') + '>' + esc(item.name) + mark + '</option>'
    }).join('')
    if (meta && p) {
      meta.textContent = (p.meta || '个人 PROS 随访档案') + (p.ageYears != null ? ' · ' + p.ageYears + '岁' : '')
    }
  }

  function renderNav() {
    var nav = $('#nav')
    if (!nav) return
    nav.innerHTML = PAGES.map(function (p, idx) {
      var active = p[0] === state.page
      return '<button type="button" class="nav-item' + (active ? ' active' : '') + '" data-page="' + esc(p[0]) + '" aria-current="' + (active ? 'page' : 'false') + '">' +
        '<span class="nav-num">' + (idx + 1) + '</span>' +
        '<span>' + esc(p[1]) + '</span>' +
      '</button>'
    }).join('')
  }

  function renderTopAndSubtabs() {
    var p = PAGES.find(function (x) { return x[0] === state.page }) || PAGES[0]
    var sub = curSub(p[0])
    var t = $('#page-title')
    var s = $('#page-sub')
    if (t) t.textContent = p[1]
    if (s) s.textContent = SUB_LABELS[sub] || sub
    var bar = $('#subtabs')
    if (bar) {
      bar.innerHTML = p[2].map(function (sid) {
        var active = sid === sub
        return '<button type="button" role="tab" aria-selected="' + active + '" class="subtab' + (active ? ' active' : '') + '" data-sub="' + esc(sid) + '">' + esc(SUB_LABELS[sid] || sid) + '</button>'
      }).join('')
    }
  }

  function shortTitleOf(def) {
    var map = {
      MRI_VOL_CHG: 'MRI 体积变化率',
      CIRC_DIFF: '肢体/躯干周径差',
      D_DIMER: 'D-二聚体',
      FIBRINOGEN: '纤维蛋白原',
      FPG: '空腹血糖 FPG',
      HBA1C: '糖化血红蛋白',
      HEMOGLOBIN: '血红蛋白 Hb',
      PAIN_FUNC_VAS: '疼痛功能 VAS'
    }
    return map[def.key] || def.title
  }

  function metricCardHtml(prof, def) {
    var rows = labsFor(prof, def.key, 'all')
    var latest = rows[rows.length - 1]
    var prev = rows.length > 1 ? rows[rows.length - 2] : null
    var flipped = Boolean(state.flipped[def.key])
    var valText = latest ? fmtNum(latest.value, def.decimals) : '—'
    var deltaText = '仅 1 条记录'
    if (latest && prev && isFinite(latest.value) && isFinite(prev.value)) {
      var diff = latest.value - prev.value
      if (def.changeMode === 'pct' && prev.value !== 0) {
        var pct = (diff / Math.abs(prev.value)) * 100
        deltaText = (diff >= 0 ? '+' : '') + pct.toFixed(1) + '% 较前次'
      } else {
        deltaText = (diff >= 0 ? '+' : '') + fmtNum(diff, def.decimals) + ' ' + def.unit + ' 较前次'
      }
    } else if (!latest) {
      deltaText = '暂无记录'
    }

    var badge = ''
    if (latest && def.key === 'MRI_VOL_CHG') {
      badge = latest.value <= -20 ? '<span class="tag ok">≤ -20% 缩瘤参考</span>' : (latest.value >= 20 ? '<span class="tag warn">≥ +20% 警戒</span>' : '<span class="tag">随访对比中</span>')
    } else if (latest && def.key === 'D_DIMER') {
      badge = latest.value > 5.0 ? '<span class="tag warn">&gt; 5.0 高活动 LIC</span>' : (latest.value <= 0.5 ? '<span class="tag ok">参考窗内</span>' : '<span class="tag">轻中度 LIC</span>')
    } else if (latest && def.key === 'FIBRINOGEN') {
      badge = latest.value < 1.0 ? '<span class="tag warn">&lt; 1.0 消耗红线</span>' : (latest.value >= 2.0 ? '<span class="tag ok">参考窗内</span>' : '<span class="tag warn">偏低关注</span>')
    } else if (latest && def.key === 'FPG') {
      badge = latest.value > 8.9 ? '<span class="tag warn">&gt; 8.9 血糖警戒</span>' : (latest.value <= 5.6 ? '<span class="tag ok">参考窗内</span>' : '<span class="tag">轻度偏高</span>')
    } else if (latest && def.key === 'HBA1C') {
      badge = latest.value >= 6.5 ? '<span class="tag warn">≥ 6.5% 切点</span>' : (latest.value <= 5.6 ? '<span class="tag ok">参考窗内</span>' : '<span class="tag">5.7–6.4 窗口</span>')
    } else if (latest && def.key === 'HEMOGLOBIN') {
      badge = latest.value < 80 ? '<span class="tag warn">&lt; 80 重度贫血</span>' : (latest.value >= 110 ? '<span class="tag ok">参考窗内</span>' : '<span class="tag warn">轻中度贫血</span>')
    } else if (def.chartMode === 'discrete_node') {
      badge = '<span class="tag">离散自评节点</span>'
    } else if (latest) {
      badge = '<span class="tag">已记录</span>'
    }

    var spark = ''
    if (rows.length >= 2 && def.chartMode !== 'discrete_node') {
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = Math.min.apply(null, vals)
      var maxV = Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r, i) {
        var x = 8 + (i / (rows.length - 1)) * 164
        var y = 34 - ((Number(r.value) - minV) / span) * 26
        return { x: x, y: y }
      })
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"><path d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.2" pathLength="1"/></svg>'
    } else if (rows.length >= 1) {
      var dots = rows.map(function (r, i) {
        var x = rows.length === 1 ? 90 : 12 + (i / (rows.length - 1)) * 156
        return '<circle cx="' + x.toFixed(1) + '" cy="20" r="4" fill="' + esc(def.color) + '"/>'
      }).join('')
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' + dots + '</svg>'
    }

    var historyHtml = rows.slice(-4).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + fmtNum(r.value, def.decimals) + ' ' + esc(def.unit) + '</b></li>'
    }).join('') || '<li class="muted">暂无历史测量</li>'

    return '<div class="flip-card' + (flipped ? ' flipped' : '') + '" data-flip="' + esc(def.key) + '">' +
      '<div class="flip-inner">' +
        '<div class="flip-face flip-front">' +
          '<div class="fc-head"><span class="fc-title">' + esc(shortTitleOf(def)) + '</span>' + badge + '</div>' +
          '<div class="fc-val"><strong style="color:' + esc(def.color) + '">' + esc(valText) + '</strong><span>' + esc(def.unit) + '</span></div>' +
          spark +
          '<div class="fc-foot"><span>' + esc(deltaText) + '</span><span class="fc-hint">点击翻转看明细 ↻</span></div>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<div class="fc-head"><strong>' + esc(def.title) + '</strong><span class="fc-hint">↻ 返回</span></div>' +
          '<p class="fc-ref">' + esc(def.note || '') + (def.ctcaeTerm ? ' · CTCAE: ' + esc(def.ctcaeTerm) : '') + '</p>' +
          '<ul class="fc-hist">' + historyHtml + '</ul>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function renderDashboard(prof, sub) {
    var today = data().TODAY || '2026-11-25'
    var anchorDays = dayDiff(prof.anchorDate, today)
    var privCount = countPrivateRecords(prof)
    var publicLabs = filterPublicRecords(prof.labs)
    var mriChg = labsFor(prof, 'MRI_VOL_CHG', 'all').pop()
    var circ = labsFor(prof, 'CIRC_DIFF', 'all').pop()
    var ddimer = labsFor(prof, 'D_DIMER', 'all').pop()
    var fib = labsFor(prof, 'FIBRINOGEN', 'all').pop()
    var fpg = labsFor(prof, 'FPG', 'all').pop()
    var gen = (prof.genetics && prof.genetics[0]) || {}

    if (sub === 'alerts') {
      var openPrep = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>近期变动与急诊安全预警</h2><p>仅汇总非私密客观记录，解读与方案调整归多学科主诊医生</p></div>' +
        '<button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div>' +
        '<div class="grid-3">' +
          '<div class="stat-box"><span>PROS 表型与 PIK3CA 嵌合原话</span><strong>' + esc(gen.prosPhenotype || '待补充') + '</strong><small>' + esc(gen.pik3caVariantText ? (gen.pik3caVariantText + (gen.vafPct != null ? ' · VAF ' + gen.vafPct + '%' : '')) : '病历原文照录 · 系统不推算') + '</small></div>' +
          '<div class="stat-box"><span>LIC 凝血防线（D-二聚体 / 纤维蛋白原）</span><strong>' + (ddimer ? fmtNum(ddimer.value, 2) + ' μg/mL' : '—') + '</strong><small>纤维蛋白原：' + (fib ? fmtNum(fib.value, 2) + ' g/L' : '—') + '（&lt;1.00 g/L 危急红线）</small></div>' +
          '<div class="stat-box"><span>空腹血糖 / 靶病灶体积变化</span><strong>' + (fpg ? fmtNum(fpg.value, 1) + ' mmol/L' : '—') + '</strong><small>MRI 体积变化：' + (mriChg ? fmtNum(mriChg.value, 1) + '%' : '—') + ' · 周径差：' + (circ ? fmtNum(circ.value, 1) + ' cm' : '—') + '</small></div>' +
        '</div>' +
        '<h3 class="sub-h3">待问门诊清单（' + openPrep.length + ' 条）</h3>' +
        '<ul class="list">' + (openPrep.map(function (v) {
          return '<li><div><strong>' + esc(v.content) + '</strong><small>' + esc(v.sourceRef || '') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无待问条目</li>') + '</ul>' +
      '</section>'
    }

    var cards = ['MRI_VOL_CHG', 'CIRC_DIFF', 'D_DIMER', 'FPG'].map(function (k) {
      var def = metricByKey(k)
      return def ? metricCardHtml(prof, def) : ''
    }).join('')

    return '<section class="card hero-card">' +
      '<div class="hero-top">' +
        '<div>' +
          '<span class="pill-tag">' + esc(gen.prosPhenotype || 'PROS 过度生长谱系') + (gen.vafPct != null ? ' · VAF ' + gen.vafPct + '%' : '') + '</span>' +
          '<h2>' + esc(prof.name) + ' · ' + esc(prof.meta || '个人 PROS 随访档案') + '</h2>' +
          '<p class="hero-lead">' + esc(prof.headline || '已建立本机随访档案，可录入 MRI 靶病灶体积、肢体周径差、LIC 凝血、血糖与 Alpelisib/西罗莫司/硬化治疗历程。') + '</p>' +
        '</div>' +
        '<div class="hero-actions">' +
          '<button type="button" class="btn-primary" data-action="add-lab">＋ 记录影像/化验</button>' +
          '<button type="button" class="btn-ghost" data-open="report">查看基因/MRI报告</button>' +
          '<button type="button" class="btn-ghost" data-open="labs">监测明细</button>' +
          '<button type="button" class="btn-ghost" data-open="chart">全屏一图秀</button>' +
          '<button type="button" class="btn-ghost" data-action="go-page" data-to="timeline">查看一图秀</button>' +
        '</div>' +
      '</div>' +
      '<div class="grid-4">' +
        '<div class="stat-box"><span>距离' + esc(prof.anchorLabel || '建档锚点') + '</span><strong>' + (anchorDays != null ? anchorDays + ' 天' : '—') + '</strong><small>' + esc(prof.anchorDate || '未设锚点') + '</small></div>' +
        '<div class="stat-box"><span>公开监测条数</span><strong>' + publicLabs.length + ' 条</strong><small>私密记录已隔离（' + privCount + ' 条）</small></div>' +
        '<div class="stat-box"><span>MRI 体积 / 周径差</span><strong>' + (mriChg ? fmtNum(mriChg.value, 1) + '% · ' : '— · ') + (circ ? fmtNum(circ.value, 1) + ' cm' : '—') + '</strong><small>FPG ' + (fpg ? fmtNum(fpg.value, 1) + ' mmol/L' : '—') + '</small></div>' +
        '<div class="stat-box"><span>已收藏试验</span><strong>' + (prof.savedTrials || []).length + ' 项</strong><small>登记状态未核实</small></div>' +
      '</div>' +
    '</section>' +
    '<section class="card"><div class="card-head"><div><h2>核心 4 项快速状态卡（点击可 3D 翻转）</h2><p>完整 4 组 8 项请在「核心指标」查看</p></div>' +
    '<button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 8 项 →</button></div>' +
    '<div class="cards-grid">' + cards + '</div></section>'
  }

  function renderMetrics(prof, sub) {
    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) {
        return String(b.date || '').localeCompare(String(a.date || ''))
      })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>完整影像、凝血与化验监测明细表</h2><p>仅显示公开记录；不同 carePhase / method / org 不跨组合并</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 录入新监测</button></div>' +
        '<div class="table-wrap"><table class="tbl"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>分轨阶段</th><th>方法/机构</th><th>备注</th></tr></thead><tbody>' +
        (rows.map(function (r) {
          var def = metricByKey(r.metricKey)
          return '<tr><td>' + esc(r.date || '—') + '</td><td>' + esc(def ? shortTitleOf(def) : r.metricKey) + '</td><td><b>' + fmtNum(r.value, def ? def.decimals : 1) + '</b> ' + esc(r.unit || '') + '</td><td>' + esc(r.carePhase || '—') + '</td><td>' + esc((r.method || '') + ' ' + (r.org || '')) + '</td><td>' + esc(r.note || '') + '</td></tr>'
        }).join('') || '<tr><td colspan="6" class="muted">暂无监测记录</td></tr>') +
        '</tbody></table></div></section>'
    }

    if (sub === 'manage') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>录入与指标管理</h2><p>新增 MRI 体积/周径差、LIC 凝血、Alpelisib 血糖或疼痛功能日志</p></div></div>' +
        '<div class="grid-3">' +
          '<button type="button" class="action-tile" data-action="add-lab"><strong>＋ 录入影像 / 化验指标</strong><span>MRI 体积变化率、周径差、D-二聚体、纤维蛋白原、FPG、HbA1c、Hb</span></button>' +
          '<button type="button" class="action-tile" data-action="add-pain"><strong>＋ 记录疼痛与蜂窝织炎</strong><span>VAS 0–10 评分、7 天突增 ≥2cm 或红肿热痛预警</span></button>' +
          '<button type="button" class="action-tile" data-action="add-treatment"><strong>＋ 记录治疗事件</strong><span>Alpelisib、西罗莫司、硬化栓塞、减容矫形、压力抗凝</span></button>' +
        '</div>' +
      '</section>'
    }

    var groupDescs = {
      lesion_burden: '脂肪抑制 T2WI 靶病灶 MRI 体积变化率（EPIK-P1 -20% 参考线）与固定骨性标志双侧周径差',
      lic_coag: '慢流速脉管畸形局部血管内凝血（LIC）监测：D-二聚体联合纤维蛋白原（<1.00 g/L 危急红线）',
      metabolic_safety: 'Alpelisib / PI3Kα 抑制剂核心代谢安全：空腹血糖（FPG）与糖化血红蛋白（HbA1c）',
      bleeding_pain: '慢性渗血贫血（Hb）与疼痛功能受限（VAS 0–10 离散节点不连线）'
    }

    return (data().METRIC_GROUPS || []).map(function (g) {
      var defs = metricDefs().filter(function (m) { return m.category === g.key })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>' + esc(g.desc || groupDescs[g.key] || '') + '</p></div></div>' +
        '<div class="cards-grid">' + defs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }).join('')
  }

  function swimColor(kind) {
    if (kind === 'alpelisib') return '#1d6a72'
    if (kind === 'sirolimus') return '#2c828b'
    if (kind === 'sclerotherapy') return '#b36b12'
    if (kind === 'surgery') return '#6d5aa6'
    if (kind === 'compression_anticoag') return '#2d7d6b'
    if (kind === 'metformin') return '#4f6b82'
    return '#314b4b'
  }

  function renderOneChart(prof) {
    var defs = metricDefs()
    var picked = state.sel.filter(function (k) { return metricByKey(k) })
    var series = picked.map(function (k) {
      var def = metricByKey(k)
      var rows = labsFor(prof, k, state.range)
      return { def: def, rows: rows }
    })

    var allDates = []
    series.forEach(function (s) {
      s.rows.forEach(function (r) { if (r.date && allDates.indexOf(r.date) < 0) allDates.push(r.date) })
    })
    ;(prof.treatments || []).forEach(function (t) {
      if (t.startDate && allDates.indexOf(t.startDate) < 0) allDates.push(t.startDate)
      if (t.endDate && allDates.indexOf(t.endDate) < 0) allDates.push(t.endDate)
    })
    allDates.sort()
    if (!allDates.length) allDates = [data().TODAY || '2026-11-25']

    var tMin = Date.parse(allDates[0] + 'T00:00:00')
    var tMax = Date.parse(allDates[allDates.length - 1] + 'T00:00:00')
    var tSpan = Math.max(86400000, tMax - tMin)
    var W = 820, H = 310
    var padL = 46, padR = 64, padT = 64, padB = 34
    var plotW = W - padL - padR
    var plotH = H - padT - padB

    function xOf(iso) {
      var t = Date.parse(iso + 'T00:00:00')
      if (!isFinite(t)) return padL
      return padL + ((t - tMin) / tSpan) * plotW
    }

    var swimHtml = ''
    if (state.showEpisodes) {
      var trs = prof.treatments || []
      swimHtml = '<g class="swimlanes">' + trs.map(function (t, idx) {
        var x1 = xOf(t.startDate)
        var x2 = t.endDate ? xOf(t.endDate) : (padL + plotW)
        var y = 14 + (idx % 2) * 20
        var color = swimColor(t.courseKind)
        if (Math.abs(x2 - x1) < 6) {
          return '<polygon points="' + x1.toFixed(1) + ',' + (y - 5) + ' ' + (x1 + 5).toFixed(1) + ',' + y + ' ' + x1.toFixed(1) + ',' + (y + 5) + ' ' + (x1 - 5).toFixed(1) + ',' + y + '" fill="' + color + '"/>' +
            '<line x1="' + x1.toFixed(1) + '" y1="' + padT + '" x2="' + x1.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + color + '" stroke-dasharray="3,3" opacity="0.35"/>' +
            '<text x="' + (x1 + 8).toFixed(1) + '" y="' + (y + 4) + '" font-size="11" fill="' + color + '">' + esc(t.title) + '</text>'
        }
        return '<rect x="' + x1.toFixed(1) + '" y="' + (y - 6) + '" width="' + Math.max(8, x2 - x1).toFixed(1) + '" height="12" rx="6" fill="' + color + '" opacity="0.22" stroke="' + color + '"/>' +
          '<text x="' + (x1 + 6).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
      }).join('') + '</g>'
    }

    var gridHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var y = padT + (1 - frac) * plotH
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#d0e2e4" stroke-dasharray="2,3"/>'
    }).join('')

    var endCandidates = []
    var curvesBody = series.map(function (s) {
      var def = s.def
      var rows = s.rows
      if (!rows.length) return ''
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = def.chartMode === 'discrete_node' ? 0 : Math.min.apply(null, vals)
      var maxV = def.chartMode === 'discrete_node' ? 10 : Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r) {
        var norm = (Number(r.value) - minV) / span
        return {
          x: xOf(r.date),
          y: padT + (1 - norm) * plotH,
          row: r
        }
      })
      var pathEl = ''
      if (def.chartMode !== 'discrete_node' && pts.length >= 2) {
        pathEl = '<path class="curve-path" data-metric="' + esc(def.key) + '" d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.6" pathLength="1"/>'
      }
      var dotsEl = pts.map(function (pt, idx) {
        var r = def.chartMode === 'discrete_node' ? 6 : 4.5
        return '<circle class="chart-dot" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r + '" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5" data-pin-metric="' + esc(def.key) + '" data-pin-idx="' + idx + '"><title>' + esc(shortTitleOf(def) + ' ' + pt.row.date + ': ' + pt.row.value + ' ' + def.unit) + '</title></circle>'
      }).join('')
      var lastPt = pts[pts.length - 1]
      if (lastPt) {
        endCandidates.push({
          x: lastPt.x + 8,
          y: lastPt.y,
          color: def.color,
          text: fmtNum(lastPt.row.value, def.decimals) + ' ' + def.unit
        })
      }
      return '<g data-series="' + esc(def.key) + '">' + pathEl + dotsEl + '</g>'
    }).join('')
    endCandidates.sort(function (a, b) { return a.y - b.y })
    for (var ei = 1; ei < endCandidates.length; ei++) {
      if (endCandidates[ei].y - endCandidates[ei - 1].y < 14) {
        endCandidates[ei].y = endCandidates[ei - 1].y + 14
      }
    }
    var maxEndY = H - padB - 4
    if (endCandidates.length && endCandidates[endCandidates.length - 1].y > maxEndY) {
      endCandidates[endCandidates.length - 1].y = maxEndY
      for (var ej = endCandidates.length - 2; ej >= 0; ej--) {
        if (endCandidates[ej + 1].y - endCandidates[ej].y < 14) {
          endCandidates[ej].y = endCandidates[ej + 1].y - 14
        }
      }
    }
    var endLabelsHtml = endCandidates.map(function (c) {
      var clampedY = Math.min(maxEndY, Math.max(padT + 10, c.y))
      return '<text x="' + c.x.toFixed(1) + '" y="' + clampedY.toFixed(1) + '" font-size="11" font-weight="600" fill="' + esc(c.color) + '">' + esc(c.text) + '</text>'
    }).join('')
    var curvesHtml = curvesBody + endLabelsHtml

    var tickFracs = [0, 0.25, 0.5, 0.75, 1]
    var axisHtml = tickFracs.map(function (f, i) {
      var ts = new Date(tMin + f * tSpan)
      var lbl = ts.getFullYear() + '.' + String(ts.getMonth() + 1).padStart(2, '0')
      var x = padL + f * plotW
      var anchor = i === 0 ? 'start' : (i === tickFracs.length - 1 ? 'end' : 'middle')
      return '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" font-size="10.5" fill="#526d6d" text-anchor="' + anchor + '">' + esc(lbl) + '</text>'
    }).join('')

    var legendHtml = '<div class="chart-legend">' + series.map(function (s) {
      var d = s.def, rs = s.rows
      if (!rs.length) return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + '</b><em>暂无记录</em></span>'
      var vs = rs.map(function (r) { return Number(r.value) })
      var last = rs[rs.length - 1]
      var lo = fmtNum(Math.min.apply(null, vs), d.decimals), hi = fmtNum(Math.max.apply(null, vs), d.decimals)
      return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + ' ' + esc(fmtNum(last.value, d.decimals)) + ' ' + esc(d.unit) + '</b><em>全期 ' + esc(lo) + '–' + esc(hi) + '（' + rs.length + '点' + (d.chartMode === 'discrete_node' ? ' · 离散不连线' : '') + '）</em></span>'
    }).join('') + '</div>'

    var swimLegendHtml = (state.showEpisodes && (prof.treatments || []).length)
      ? '<div class="swim-legend">' + (prof.treatments || []).map(function (t) {
          var color = swimColor(t.courseKind)
          return '<span><i style="background:' + color + '"></i>' + esc(t.title) + '（' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + '）</span>'
        }).join('') + '</div>' : ''

    var checks = defs.map(function (d) {
      var checked = state.sel.indexOf(d.key) >= 0
      return '<label class="chk-pill' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(shortTitleOf(d)) + (d.chartMode === 'discrete_node' ? '（离散）' : '') + '</span>' +
      '</label>'
    }).join('')

    var pinBox = ''
    if (state.pinnedPoint) {
      var pp = state.pinnedPoint
      pinBox = '<div class="pin-box"><strong>已固定点位：' + esc(pp.title) + '</strong> · ' + esc(pp.date) + ' · <b>' + esc(pp.value) + ' ' + esc(pp.unit) + '</b>（' + esc(pp.org || '本人/门诊') + '）<button type="button" class="btn-mini" data-action="go-page" data-to="records">查看原始报告</button></div>'
    }

    return '<section class="card">' +
      '<div class="card-head"><div><h2>多指标病情一图秀</h2><p>各指标按全期范围独立归一化（0–100% 相对走势），顶部泳道展示 Alpelisib / 西罗莫司 / 硬化 / 抗凝；疼痛功能 VAS 仅画离散节点不连线</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示治疗泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="PROS 多指标一图秀">' +
        swimHtml + gridHtml + curvesHtml + axisHtml +
      '</svg></div>' +
      '<p class="chart-note">↑ 每条数值线按该指标全期范围独立归一化（0–100%），不代表不同指标数值可比；点击圆点可固定查看来源</p>' +
      pinBox +
      swimLegendHtml +
    '</section>'
  }

  function renderTimeline(prof, sub) {
    if (sub === 'tracks') {
      var vasRows = labsFor(prof, 'PAIN_FUNC_VAS', 'all')
      return '<section class="card">' +
        '<div class="card-head"><div><h2>疼痛与功能受限自评轨（VAS 离散节点）</h2><p>VAS 0–10 分自评为离散状态记录，不在曲线上强行连续插值</p></div></div>' +
        '<ul class="list">' + (vasRows.map(function (r) {
          return '<li><div><strong>' + esc(r.date) + ' · ' + esc(r.value) + ' 分</strong><small>' + esc(r.note || r.carePhase || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无自评记录</li>') + '</ul>' +
      '</section>'
    }
    return renderOneChart(prof)
  }

  function renderTreatment(prof, sub) {
    var gen = (prof.genetics && prof.genetics[0]) || {}
    var addBtn = '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新治疗事件</button>'

    if (sub === 'genetics') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>PROS 临床表型与组织嵌合 PIK3CA 突变原话</h2><p>外周血 NGS 阴性不能排除 PROS；工作台仅照录病变组织/囊液 cfDNA 检测原话与 VAF %，绝不推算分型</p></div>' + addBtn + '</div>' +
        '<div class="kv-grid">' +
          '<div><span>PROS 临床表型谱系</span><strong>' + esc(gen.prosPhenotype || '待补充') + '</strong></div>' +
          '<div><span>检测标本来源</span><strong>' + esc(gen.sampleSource || '待补充') + '</strong></div>' +
          '<div><span>PIK3CA 突变位点</span><strong>' + esc(gen.pik3caVariantText || '待补充') + '</strong></div>' +
          '<div><span>等位基因突变频率（VAF）</span><strong>' + esc(gen.vafPct != null ? gen.vafPct + '%' : '待补充') + '</strong></div>' +
          '<div><span>受累解剖区域</span><strong>' + esc((gen.anatomicalRegions || []).join('、') || '待补充') + '</strong></div>' +
          '<div><span>ISSVA 脉管成分</span><strong>' + esc((gen.vascularComponents || []).join('、') || '待补充') + '</strong></div>' +
        '</div>' +
        '<div class="quote-box"><strong>测序方法与器官筛查原话：</strong>' + esc(gen.sequencingMethodText || '暂无测序说明') + ' · ' + esc(gen.screeningNote || '') + '</div>' +
        '<div class="card-foot-actions">' + addBtn + '</div>' +
      '</section>'
    }

    if (sub === 'mri_volume') {
      var list = prof.mriVolumeAssessments || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>MRI 靶病灶体积与双侧周径评估记录</h2><p>同一中心、相同脂肪抑制 T2WI 序列体积对比；原话照录影像科结论，不作自动判定</p></div>' + addBtn + '</div>' +
        '<ul class="list">' + (list.map(function (ma) {
          return '<li><div><strong>' + esc(ma.assessedOn) + ' · ' + esc(ma.timepointLabel) + ' · 靶病灶体积 ' + esc(ma.targetVolumeCm3 != null ? ma.targetVolumeCm3 + ' cm³' : '—') + '（较基线 ' + esc(ma.volumeChangePct != null ? (ma.volumeChangePct > 0 ? '+' : '') + ma.volumeChangePct + '%' : '—') + '）</strong>' +
            '<small>同水平周径差 ' + esc(ma.circumferenceDiffCm != null ? ma.circumferenceDiffCm + ' cm' : '—') + '（' + esc(ma.landmarkNote || '') + '） · ' + esc(ma.imagingNoteVerbatim || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无 MRI 体积评估记录</li>') + '</ul>' +
        '<div class="card-foot-actions">' + addBtn + '</div>' +
      '</section>'
    }

    var trs = prof.treatments || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>Alpelisib、西罗莫司、硬化栓塞与减容矫形历程</h2><p>记录靶向药物、微创硬化、分期减容骨骺阻滞、压力抗凝及二甲双胍护航，自动同步一图秀治疗泳道</p></div>' + addBtn + '</div>' +
      '<ul class="list">' + (trs.map(function (t) {
        return '<li><div><strong>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || t.courseKind) + '</span>' +
          '<small>' + esc(t.startDate) + (t.endDate ? ' ～ ' + esc(t.endDate) : ' 至今') + ' · ' + esc(t.regimenText || '') + ' · ' + esc(t.org || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无治疗事件，点击右上角或底部按钮新增</li>') + '</ul>' +
      '<div class="quote-box"><strong>医生行动计划（原话照录）：</strong>' + esc(prof.actionPlan || '尚未录入医生行动计划原文') + '</div>' +
      '<div class="card-foot-actions">' + addBtn + '</div>' +
    '</section>'
  }

  function renderCare(prof, sub) {
    if (sub === 'lic_coag') {
      var lics = filterPublicRecords(prof.licCoagLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>局部血管内凝血（LIC）与围术期抗凝防线</h2><p>联合监测 D-二聚体与纤维蛋白原（&lt;1.00 g/L 为危急红线），记录 LMWH/DOAC 桥接与静脉石疼痛</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lic">＋ 记录 LIC 凝血</button></div>' +
        '<ul class="list">' + (lics.map(function (c) {
          return '<li><div><strong>' + esc(c.loggedOn) + ' · D-二聚体 ' + esc(c.dDimerFeu != null ? c.dDimerFeu + ' μg/mL' : '—') + ' · 纤维蛋白原 ' + esc(c.fibrinogenGl != null ? c.fibrinogenGl + ' g/L' : '—') + '</strong>' +
            '<small>抗凝方案：' + esc(c.anticoagRegimenText || '无') + ' · 渗血/静脉石：' + esc(c.bleedingNote || '平稳') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无 LIC 凝血日志</li>') + '</ul></section>'
    }
    if (sub === 'alpelisib_safety') {
      var alps = filterPublicRecords(prof.alpelisibSafetyLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>Alpelisib（Vijoice）高血糖、皮疹与消化道专护</h2><p>前 2 周每周测 FPG、每 3 月测 HbA1c；警惕黏膜糜烂水疱（SCARs）与重度高血糖停药窗</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 记录空腹血糖</button></div>' +
        '<ul class="list">' + (alps.map(function (a) {
          return '<li><div><strong>' + esc(a.loggedOn) + ' · FPG ' + esc(a.fpgMmol != null ? a.fpgMmol + ' mmol/L' : '—') + (a.hba1cPct != null ? ' · HbA1c ' + a.hba1cPct + '%' : '') + '</strong>' +
            '<small>二甲双胍护航：' + esc(a.metforminNote || '无') + ' · 口腔/皮疹：' + esc(a.giStomatitisNote || '无') + ' · 医嘱：' + esc(a.doseHoldNote || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无 Alpelisib 安全随访日志</li>') + '</ul></section>'
    }
    if (sub === 'sirolimus_tdm') {
      var sirs = filterPublicRecords(prof.sirolimusTdmLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>西罗莫司（Sirolimus）全血谷浓度 TDM 与压力衣护航</h2><p>全血谷浓度参考窗 5–15 ng/mL；发热感染期间沟通暂停，禁种减毒活疫苗，避西柚汁</p></div></div>' +
        '<ul class="list">' + (sirs.map(function (sr) {
          return '<li><div><strong>' + esc(sr.assessedOn) + ' · 谷浓度 ' + esc(sr.troughNgMl != null ? sr.troughNgMl + ' ng/mL' : '—') + '</strong>' +
            '<small>血脂/血常规：' + esc(sr.lipidCbcNote || '—') + ' · 口腔/疫苗：' + esc(sr.stomatitisVaxNote || '—') + ' · 压力衣：' + esc(sr.compressionNote || '—') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无西罗莫司 TDM 日志</li>') + '</ul></section>'
    }
    var pains = filterPublicRecords(prof.painVasLogs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>病灶疼痛（VAS 0–10）与蜂窝织炎/急诊红线预警</h2><p>7 天内周径突增 ≥2cm、突发红肿热痛高热或呼吸急促须立即急诊排查 DVT/PE 或蜂窝织炎</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-pain">＋ 记录疼痛与体征</button></div>' +
      '<ul class="list">' + (pains.map(function (s) {
        return '<li><div><strong>' + esc(s.loggedOn) + ' · VAS ' + esc(s.vasScore != null ? s.vasScore + ' 分' : '—') + (s.cellulitisFlag ? ' · ⚠ 疑似蜂窝织炎' : '') + '</strong>' +
          '<small>' + esc(s.triggerDetailText || '') + ' · ' + esc(s.functionNote || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无疼痛与体征记录</li>') + '</ul></section>'
  }

  function renderTrials(prof, sub) {
    var gen = (prof.genetics && prof.genetics[0]) || {}
    var meta = data().TRIAL_SNAPSHOT_META || { snapshotDate: '2026-11-25', totalCount: 56 }
    var allRecords = state.trialRecords || data().TRIAL_SAMPLES || []
    var total = state.trialSnapshotTotal || meta.totalCount || allRecords.length
    var savedIds = (prof.savedTrials || []).map(function (t) { return t.nctId })
    var savedSet = new Set(savedIds)

    var kw = String(state.trialKw || '').trim().toLowerCase()
    var prefs = { type: state.trialType, region: state.trialRegion, subtype: state.trialSubtype }

    var matcher = global.ProsTrialMatch
    var list = allRecords.filter(function (r) {
      if (sub === 'saved' && !savedSet.has(r.nctId)) return false
      if (kw && JSON.stringify(r).toLowerCase().indexOf(kw) < 0) return false
      return true
    }).map(function (r) {
      var items = matcher ? matcher.items(r, prefs) : []
      var sc = matcher ? matcher.score(items) : { pct: null, ok: 0, m: 0, unknown: 1, tier: '需补充信息' }
      return { r: r, items: items, sc: sc }
    }).filter(function (entry) {
      if (sub === 'match' && entry.sc.pct === 0 && entry.sc.tier === '硬性条件不满足') return false
      return true
    }).slice(0, 30)

    var toolbar = '<div class="toolbar">' +
      '<input type="search" id="trial-kw" value="' + esc(state.trialKw) + '" placeholder="检索 NCT 号 / Alpelisib / CYH33 / RLY-2608 / Sirolimus / China">' +
      '<select id="trial-type" aria-label="研究类型">' +
        '<option value="all"' + (state.trialType === 'all' ? ' selected' : '') + '>全部研究类型</option>' +
        '<option value="interventional"' + (state.trialType === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
        '<option value="observational"' + (state.trialType === 'observational' ? ' selected' : '') + '>观察性研究</option>' +
      '</select>' +
      '<select id="trial-region" aria-label="地区偏好">' +
        '<option value="all"' + (state.trialRegion === 'all' ? ' selected' : '') + '>全球研究中心</option>' +
        '<option value="china"' + (state.trialRegion === 'china' ? ' selected' : '') + '>优先中国/港澳台中心</option>' +
      '</select>' +
      '<select id="trial-subtype" aria-label="临床情景">' +
        '<option value="all"' + (state.trialSubtype === 'all' ? ' selected' : '') + '>按档案情景（' + esc(gen.prosPhenotype || 'PROS') + '）</option>' +
        '<option value="pros_pi3ka_alpelisib"' + (state.trialSubtype === 'pros_pi3ka_alpelisib' ? ' selected' : '') + '>PIK3CA / PI3Kα 靶向（Alpelisib / RLY-2608 / CYH33）</option>' +
        '<option value="pros_vascular_lic"' + (state.trialSubtype === 'pros_vascular_lic' ? ' selected' : '') + '>慢流速脉管畸形 / KTS / 西罗莫司 / LIC 抗凝</option>' +
        '<option value="pros_pediatric"' + (state.trialSubtype === 'pros_pediatric' ? ' selected' : '') + '>儿童与青少年 PROS 队列</option>' +
      '</select>' +
    '</div>'

    var cards = list.map(function (entry) {
      var r = entry.r
      var sc = entry.sc
      var isSaved = savedSet.has(r.nctId)
      var scoreCls = sc.pct == null ? 'yellow' : (sc.pct >= 75 ? '' : (sc.pct === 0 ? 'rose' : 'yellow'))
      var pctText = sc.pct == null ? '—' : (sc.pct + '%')
      var stars = sc.pct == null ? '需补充' : (sc.pct >= 75 ? '★★★' : (sc.pct >= 40 ? '★★☆' : '☆☆☆'))
      var evHtml = entry.items.map(function (it) {
        return '<li><span class="ev-st">' + esc(it.state) + '</span><div><strong>' + esc(it.label) + '</strong><small>' + esc(it.got) + '</small></div></li>'
      }).join('')
      var purposeTxt = r.purposeSummary || r.purpose || ('评估 ' + ((r.interventions && r.interventions.length) ? r.interventions.join(' / ') : '研究干预方案') + ' 在 PROS 或相关脉管畸形中的安全性与临床结局（以官方登记页为准）')
      var routeTxt = r.routeSummary || r.route || (r.rawStudyType === 'OBSERVATIONAL' ? '非干预性随访观察与影像/凝血常规评估' : '见官方登记页给药途径说明（口服/外用凝胶/局部硬化/抗凝等）')
      var regTxt = r.regimenSummary || r.regimenAndKeyCriteria || ('干预/药物：' + ((r.interventions && r.interventions.length) ? r.interventions.join('、') : '见原登记页') + '；具体入排标准见下方三态证据链')

      return '<article class="trial-card">' +
        '<div class="tc-main">' +
          '<div class="tc-head">' +
            '<span class="pill-tag">' + esc(r.nctId) + '</span>' +
            '<span class="tag">' + esc(r.overallStatus || r.status || '未知') + ' · 未核实</span>' +
            (r.hasChinaSite ? '<span class="tag ok">含中国中心</span>' : '') +
            '<button type="button" class="btn-mini" data-toggle-trial="' + esc(r.nctId) + '">' + (isSaved ? '★ 已收藏' : '☆ 收藏') + '</button>' +
          '</div>' +
          '<h3>' + esc(r.title || r.fullTitle) + '</h3>' +
          '<div class="trial-three-elements">' +
            '<div><strong>① 研究目的</strong><p>' + esc(purposeTxt) + '</p></div>' +
            '<div><strong>② 给药方式</strong><p>' + esc(routeTxt) + '</p></div>' +
            '<div><strong>③ 用药方案与关键入排</strong><p>' + esc(regTxt) + '</p></div>' +
          '</div>' +
          '<ul class="ev-list">' + evHtml + '</ul>' +
        '</div>' +
        '<div class="tc-score ' + scoreCls + '">' +
          '<small>登记字段符合度</small>' +
          '<b>' + esc(pctText) + '</b>' +
          '<small>' + esc(stars + ' · ' + sc.tier) + '</small>' +
          '<small>' + esc(sc.ok + ' / ' + sc.m + ' 项对得上') + '</small>' +
          '<small>待确认 ' + esc(sc.unknown) + ' 项</small>' +
          '<small>不是入组资格 · 未核实</small>' +
        '</div>' +
      '</article>'
    }).join('') || '<p class="muted">当前筛选条件下暂无匹配记录（快照共 ' + total + ' 条）。</p>'

    return '<section class="card">' +
      '<div class="card-head"><div><h2>PROS 临床试验快照对账</h2><p>快照 ' + esc(meta.snapshotDate) + ' · 库内共 ' + esc(total) + ' 条（展示当前列表 ' + list.length + ' 条）· 登记状态未核实，不是入组资格，严格排除健康人群/预防性疫苗试验</p></div></div>' +
      toolbar +
      '<div class="trial-list">' + cards + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'mineru') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>MinerU 文档解析闭环</h2><p>上传受累组织 PIK3CA 测序报告、脂肪抑制 MRI 报告及凝血/血糖化验单 PDF，抽取后进入待核对候选队列，人工确认才落库</p></div></div>' +
        '<p class="muted">当前 Token 状态：' + (state.mineruConfigured ? '已配置（' + esc(state.mineruMasked) + '）' : '未配置（可在「本机设置 → MinerU 文档解析」保存）') + '</p>' +
        '<div class="toolbar">' +
          '<input type="file" id="mineru-file" accept=".pdf,.png,.jpg,.jpeg">' +
          '<button type="button" class="btn-primary" data-action="mineru-demo">模拟解析示例报告</button>' +
        '</div>' +
      '</section>'
    }
    if (sub === 'candidates') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>待核对候选队列（' + state.mineruCandidates.length + ' 条）</h2><p>事实四层分离：未点击「核对采用」前不进入正式监测表</p></div></div>' +
        '<ul class="list">' + (state.mineruCandidates.map(function (c) {
          return '<li><div><strong>' + esc(c.date) + ' · ' + esc(c.metricKey) + ' = ' + esc(c.value) + ' ' + esc(c.unit) + '</strong><small>来源：' + esc(c.source) + ' · ' + esc(c.note) + '</small></div>' +
            '<button type="button" class="btn-primary" data-adopt-cand="' + esc(c.id) + '">核对采用</button></li>'
        }).join('') || '<li class="muted">候选队列已全部核对完毕</li>') + '</ul></section>'
    }
    var reps = filterPublicRecords(prof.reports)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>资料库与报告原文</h2><p>点击可查看全页报告原文（私密报告已隔离）</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-report">＋ 登记报告</button></div>' +
      '<ul class="list">' + (reps.map(function (r) {
        return '<li><div><strong>' + esc(r.title) + '</strong> <span class="tag">' + esc(r.sourceState || r.kind) + '</span>' +
          '<small>' + esc(r.date || r.reportedOn || '') + ' · ' + esc(r.finding || r.keyFinding || '') + '</small></div>' +
          '<button type="button" class="btn-ghost" data-view-report="' + esc(r.id || r.key) + '">查看原文</button></li>'
      }).join('') || '<li class="muted">暂无公开报告</li>') + '</ul></section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      return '<section class="card priv-card">' +
        '<div class="card-head"><div><h2>私密记录区（三出口严格隔离）</h2><p>此区记录默认 is_private=1，绝不进入看板摘要、复诊导出或 AI 对话草稿</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-feeling">＋ 写私密记录</button></div>' +
        '<ul class="list">' + (feels.map(function (f) {
          return '<li><div><strong>' + esc(f.date || f.notedOn) + ' · ' + esc(f.topic || '私密随笔') + '</strong> <span class="tag priv">仅本机可见</span>' +
            '<p>' + esc(f.body) + '</p></div></li>'
        }).join('') || '<li class="muted">暂无私密记录</li>') + '</ul></section>'
    }
    if (sub === 'hospitals') {
      var hosps = prof.hospitals || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>就诊医院与多学科团队</h2><p>记录整复外科、血管介入科、小儿骨科、内分泌科与遗传科复诊信息</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hospital">＋ 添加医院</button></div>' +
        '<ul class="list">' + (hosps.map(function (h) {
          return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + ' · ' + esc(h.contact || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无医院登记</li>') + '</ul></section>'
    }
    var preps = filterPublicRecords(prof.visitPrep)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>复诊问题清单与脱敏导出</h2><p>已自动排除全部私密记录（filterPublicRecords）</p></div>' +
      '<div class="toolbar">' +
        '<button type="button" class="btn-primary" data-action="add-prep">＋ 添加问题</button>' +
        '<button type="button" class="btn-ghost" data-action="draft-visit">送到 AI 整理</button>' +
      '</div></div>' +
      '<ul class="list">' + (preps.map(function (v) {
        return '<li><div><strong>' + esc(v.content) + '</strong><small>' + esc(v.sourceRef || '') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无待问问题</li>') + '</ul></section>'
  }

  function renderSettings(prof, sub) {
    if (sub === 'mineru') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>MinerU 接口配置</h2><p>Token 仅保存在本机 0600 密钥文件，不上传第三方</p></div></div>' +
        '<div class="toolbar">' +
          '<input id="mineru-token-input" type="password" placeholder="粘贴 MinerU API Token">' +
          '<button type="button" class="btn-primary" data-action="save-mineru">保存 Token</button>' +
        '</div>' +
      '</section>'
    }
    if (sub === 'snapshot') {
      var meta = data().TRIAL_SNAPSHOT_META || {}
      return '<section class="card">' +
        '<div class="card-head"><div><h2>临床试验快照状态</h2><p>离线快照来源与条数说明</p></div></div>' +
        '<div class="kv-grid">' +
          '<div><span>快照日期</span><strong>' + esc(meta.snapshotDate || '2026-11-25') + '</strong></div>' +
          '<div><span>去重入库条数</span><strong>' + esc(state.trialSnapshotTotal || meta.totalCount || 56) + ' 条</strong></div>' +
          '<div><span>中国及港澳台中心</span><strong>' + esc(meta.chinaSiteCount || 11) + ' 条</strong></div>' +
          '<div><span>数据源</span><strong>' + esc(meta.source || 'ClinicalTrials.gov API v2') + '</strong></div>' +
        '</div>' +
      '</section>'
    }
    return '<section class="card">' +
      '<div class="card-head"><div><h2>本机安全资料目录</h2><p>严禁选择用户主目录、桌面、下载文件夹或系统临时目录</p></div></div>' +
      '<div class="toolbar">' +
        '<input id="data-root-input" type="text" value="' + esc(state.dataRoot || '') + '" placeholder="/Users/你的名字/Documents/pros-data">' +
        '<button type="button" class="btn-primary" data-action="save-root">保存目录</button>' +
      '</div>' +
    '</section>'
  }

  function render() {
    var prof = curProfile()
    renderProfileSelect()
    renderNav()
    renderTopAndSubtabs()
    var main = $('#main')
    if (!main || !prof) return
    var sub = curSub(state.page)
    var html = ''
    if (state.page === 'dashboard') html = renderDashboard(prof, sub)
    else if (state.page === 'metrics') html = renderMetrics(prof, sub)
    else if (state.page === 'timeline') html = renderTimeline(prof, sub)
    else if (state.page === 'treatment') html = renderTreatment(prof, sub)
    else if (state.page === 'care') html = renderCare(prof, sub)
    else if (state.page === 'trials') html = renderTrials(prof, sub)
    else if (state.page === 'records') html = renderRecords(prof, sub)
    else if (state.page === 'visits') html = renderVisits(prof, sub)
    else if (state.page === 'settings') html = renderSettings(prof, sub)
    main.innerHTML = html
  }

  function openDialog(title, bodyHtml, onSubmit) {
    var dlg = $('#dialog')
    var t = $('#dialog-title')
    var b = $('#dialog-body')
    if (!dlg || !t || !b) return
    t.textContent = title
    b.innerHTML = bodyHtml
    dlg._onSubmit = onSubmit
    if (typeof dlg.showModal === 'function') dlg.showModal()
    else dlg.setAttribute('open', 'open')
  }

  function closeDialog() {
    var dlg = $('#dialog')
    if (!dlg) return
    if (typeof dlg.close === 'function' && dlg.open) dlg.close()
    else dlg.removeAttribute('open')
  }

  function persistRecord(kind, payload, priv) {
    if (location.protocol === 'file:' || !global.PROS_LIVE_API) return Promise.resolve({ ok: true, local: true })
    return fetch(apiUrl('/api/records'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: kind, profileKey: curProfile().id, payload: payload, private: Boolean(priv) })
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status)
      return r.json()
    })
  }

  function openTreatmentDialog() {
    var today = data().TODAY || '2026-11-25'
    openDialog('记录新治疗事件（PROS 专科）',
      '<label>治疗类别<select name="courseKind">' +
        '<option value="alpelisib">选择性 PI3Kα 抑制剂（Alpelisib / Vijoice）</option>' +
        '<option value="sirolimus">mTOR 抑制剂（西罗莫司 Sirolimus）</option>' +
        '<option value="sclerotherapy">超声/DSA 引导硬化与栓塞</option>' +
        '<option value="surgery">外科分期减容 / 骨骺阻滞矫形</option>' +
        '<option value="compression_anticoag">梯度压力衣与 LMWH/DOAC 抗凝</option>' +
        '<option value="metformin">预防性二甲双胍控糖护航</option>' +
      '</select></label>' +
      '<label>简短标题（用于一图秀泳道）<input name="title" required placeholder="如 Alpelisib 50mg / 西罗莫司 / 泡沫硬化"></label>' +
      '<label>开始日期<input name="startDate" type="date" value="' + esc(today) + '" required></label>' +
      '<label>结束日期（进行中留空）<input name="endDate" type="date"></label>' +
      '<label>完整方案原话<textarea name="regimenText" rows="2" placeholder="如 Alpelisib 50mg PO QD 随餐 / 依诺肝素围硬化桥接 14 天"></textarea></label>' +
      '<label>累积剂量或安全备注<input name="cumulativeNote" placeholder="如 博来霉素累计剂量 / 谷浓度目标 5–15 ng/mL"></label>',
      function (fd) {
        var payload = {
          courseKind: fd.get('courseKind'),
          title: fd.get('title'),
          startDate: fd.get('startDate'),
          endDate: fd.get('endDate') || null,
          regimenText: fd.get('regimenText'),
          cumulativeNote: fd.get('cumulativeNote'),
          statusText: fd.get('endDate') ? '已完成' : '进行中'
        }
        curProfile().treatments.push(payload)
        persistRecord('treatment', payload, false).then(function () {
          closeDialog(); render(); toast('已记录新治疗事件并同步一图秀泳道')
        }).catch(function (e) { toast('保存失败：' + e.message) })
      }
    )
  }

  function openLabDialog() {
    var today = data().TODAY || '2026-11-25'
    var opts = metricDefs().map(function (m) {
      return '<option value="' + esc(m.key) + '">' + esc(m.title) + '（' + esc(m.unit) + '）</option>'
    }).join('')
    openDialog('录入核心监测指标',
      '<label>指标<select name="metricKey">' + opts + '</select></label>' +
      '<label>日期<input name="date" type="date" value="' + esc(today) + '" required></label>' +
      '<label>数值<input name="value" type="number" step="0.01" required></label>' +
      '<label>分轨阶段<input name="carePhase" value="随访期"></label>' +
      '<label>检测方法/机构<input name="org" placeholder="如 脂肪抑制T2WI / 检验科"></label>',
      function (fd) {
        var def = metricByKey(fd.get('metricKey'))
        var payload = {
          metricKey: fd.get('metricKey'),
          date: fd.get('date'),
          value: Number(fd.get('value')),
          unit: def ? def.unit : '',
          carePhase: fd.get('carePhase'),
          org: fd.get('org') || '本人自录'
        }
        curProfile().labs.push(payload)
        persistRecord('lab', payload, false).then(function () {
          closeDialog(); render(); toast('已录入指标')
        }).catch(function (e) { toast('保存失败：' + e.message) })
      }
    )
  }

  function openCreateSubjectDialog() {
    openDialog('新建患者随访档案',
      '<label>档案名称或昵称<input name="name" required placeholder="如 乐乐（CLOVES）"></label>' +
      '<label>年龄（岁）<input name="ageYears" type="number" min="0" max="120" placeholder="如 6"></label>' +
      '<label>临床表型与突变备注<input name="meta" placeholder="如 CLOVES · PIK3CA H1047R · 随访中"></label>',
      function (fd) {
        var name = String(fd.get('name') || '').trim()
        var ageYears = fd.get('ageYears') ? Number(fd.get('ageYears')) : null
        var meta = String(fd.get('meta') || '').trim() || '个人 PROS 随访档案'
        if (!name) return
        if (location.protocol !== 'file:' && global.PROS_LIVE_API) {
          fetch(apiUrl('/api/subjects'), {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ name: name, ageYears: ageYears, meta: meta })
          }).then(function (r) { return r.json() }).then(function (res) {
            var newProf = {
              id: res.profileKey || ('local-' + Date.now()),
              name: name, ageYears: ageYears, meta: meta, isDemo: false,
              headline: '个人本机 PROS 随访档案',
              genetics: [], mriVolumeAssessments: [], treatments: [], labs: [],
              painVasLogs: [], licCoagLogs: [], alpelisibSafetyLogs: [], sirolimusTdmLogs: [],
              meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
            }
            data().profiles.push(newProf)
            state.profileId = newProf.id
            closeDialog(); render(); toast('已新建档案：' + name)
          }).catch(function (e) { toast('创建失败：' + e.message) })
        } else {
          var newId = 'local-' + Date.now()
          data().profiles.push({
            id: newId, name: name, ageYears: ageYears, meta: meta, isDemo: false,
            headline: '个人本机 PROS 随访档案',
            genetics: [], mriVolumeAssessments: [], treatments: [], labs: [],
            painVasLogs: [], licCoagLogs: [], alpelisibSafetyLogs: [], sirolimusTdmLogs: [],
            meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
          })
          state.profileId = newId
          closeDialog(); render(); toast('已新建档案（演示态）：' + name)
        }
      }
    )
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('.nav-item')
      if (navBtn) {
        state.page = navBtn.getAttribute('data-page')
        render()
        return
      }
      var subBtn = ev.target.closest('.subtab')
      if (subBtn) {
        state.sub[state.page] = subBtn.getAttribute('data-sub')
        render()
        return
      }
      var flipCard = ev.target.closest('.flip-card')
      if (flipCard) {
        var fk = flipCard.getAttribute('data-flip')
        state.flipped[fk] = !state.flipped[fk]
        flipCard.classList.toggle('flipped', Boolean(state.flipped[fk]))
        return
      }
      var dot = ev.target.closest('[data-pin-metric]')
      if (dot) {
        var mk = dot.getAttribute('data-pin-metric')
        var idx = Number(dot.getAttribute('data-pin-idx'))
        var def = metricByKey(mk)
        var row = labsFor(curProfile(), mk, state.range)[idx]
        if (def && row) {
          state.pinnedPoint = { title: shortTitleOf(def), date: row.date, value: row.value, unit: def.unit, org: row.org }
          render()
        }
        return
      }
      var toggleTrial = ev.target.closest('[data-toggle-trial]')
      if (toggleTrial) {
        var nct = toggleTrial.getAttribute('data-toggle-trial')
        var prof = curProfile()
        var idxT = (prof.savedTrials || []).findIndex(function (t) { return t.nctId === nct })
        if (idxT >= 0) { prof.savedTrials.splice(idxT, 1); toast('已取消收藏 ' + nct) }
        else { prof.savedTrials.push({ nctId: nct, isSaved: true }); toast('已收藏 ' + nct) }
        render()
        return
      }
      var adoptBtn = ev.target.closest('[data-adopt-cand]')
      if (adoptBtn) {
        var cid = adoptBtn.getAttribute('data-adopt-cand')
        var idxC = state.mineruCandidates.findIndex(function (c) { return c.id === cid })
        if (idxC >= 0) {
          var cand = state.mineruCandidates.splice(idxC, 1)[0]
          curProfile().labs.push({ metricKey: cand.metricKey, date: cand.date, value: cand.value, unit: cand.unit, org: cand.source, carePhase: '解析核对入库' })
          render()
          toast('已核对采用并写入监测表')
        }
        return
      }
      var openPv = ev.target.closest('[data-open]')
      if (openPv && pv) {
        pv.open(openPv.getAttribute('data-open'))
        return
      }
      var viewRep = ev.target.closest('[data-view-report]')
      if (viewRep && pv) {
        var rid = viewRep.getAttribute('data-view-report')
        state._pvReport = (curProfile().reports || []).find(function (r) { return String(r.id || r.key) === rid }) || null
        pv.open('report')
        return
      }
      var actEl = ev.target.closest('[data-action]')
      if (!actEl) return
      var act = actEl.getAttribute('data-action')
      if (act === 'go-page') {
        state.page = actEl.getAttribute('data-to') || 'dashboard'
        render()
      } else if (act === 'create-subject') {
        openCreateSubjectDialog()
      } else if (act === 'add-treatment') {
        openTreatmentDialog()
      } else if (act === 'add-lab') {
        openLabDialog()
      } else if (act === 'add-pain') {
        var today = data().TODAY || '2026-11-25'
        openDialog('记录病灶疼痛与蜂窝织炎预警',
          '<label>日期<input name="loggedOn" type="date" value="' + esc(today) + '" required></label>' +
          '<label>疼痛与功能受限 VAS（0–10 分）<input name="vasScore" type="number" min="0" max="10" value="2" required></label>' +
          '<label>诱因与部位<input name="triggerDetailText" placeholder="如 久站/静脉石压痛/淋巴血疱渗血"></label>' +
          '<label>功能自评<input name="functionNote" placeholder="如 穿定制弹力袜正常步行"></label>',
          function (fd) {
            var p = { loggedOn: fd.get('loggedOn'), vasScore: Number(fd.get('vasScore')), triggerDetailText: fd.get('triggerDetailText'), functionNote: fd.get('functionNote') }
            curProfile().painVasLogs.push(p)
            curProfile().labs.push({ metricKey: 'PAIN_FUNC_VAS', date: p.loggedOn, value: p.vasScore, unit: '分', org: '本人自录' })
            persistRecord('pain_vas', p, false).then(function () { closeDialog(); render(); toast('已记录疼痛自评') })
          }
        )
      } else if (act === 'add-lic') {
        var todayL = data().TODAY || '2026-11-25'
        openDialog('记录 LIC 凝血与抗凝防线',
          '<label>日期<input name="loggedOn" type="date" value="' + esc(todayL) + '" required></label>' +
          '<label>D-二聚体（μg/mL FEU）<input name="dDimerFeu" type="number" step="0.01" required></label>' +
          '<label>纤维蛋白原（g/L）<input name="fibrinogenGl" type="number" step="0.01" required></label>' +
          '<label>抗凝/压力方案备注<input name="anticoagRegimenText" placeholder="如 依诺肝素桥接 / II 级弹力袜"></label>',
          function (fd) {
            var p = { loggedOn: fd.get('loggedOn'), dDimerFeu: Number(fd.get('dDimerFeu')), fibrinogenGl: Number(fd.get('fibrinogenGl')), anticoagRegimenText: fd.get('anticoagRegimenText') }
            curProfile().licCoagLogs.push(p)
            curProfile().labs.push({ metricKey: 'D_DIMER', date: p.loggedOn, value: p.dDimerFeu, unit: 'μg/mL', org: '检验科' })
            curProfile().labs.push({ metricKey: 'FIBRINOGEN', date: p.loggedOn, value: p.fibrinogenGl, unit: 'g/L', org: '检验科' })
            persistRecord('lic_coag', p, false).then(function () { closeDialog(); render(); toast('已记录 LIC 凝血数据') })
          }
        )
      } else if (act === 'add-prep') {
        openDialog('添加复诊问题',
          '<label>问题内容<textarea name="content" rows="3" required placeholder="输入下次门诊想问医生的问题"></textarea></label>' +
          '<label>关联指标或来源<input name="sourceRef" placeholder="如 FPG 波动 / MRI 体积变化"></label>',
          function (fd) {
            var p = { kind: 'question', content: fd.get('content'), sourceRef: fd.get('sourceRef'), addedOn: data().TODAY }
            curProfile().visitPrep.push(p)
            persistRecord('visit_prep', p, false).then(function () { closeDialog(); render(); toast('已加入复诊清单') })
          }
        )
      } else if (act === 'add-feeling') {
        openDialog('写私密记录（默认 is_private=1）',
          '<label>主题<input name="topic" placeholder="如 测血糖压力 / 穿衣困扰"></label>' +
          '<label>内容<textarea name="body" rows="4" required></textarea></label>',
          function (fd) {
            var p = { kind: 'feel', date: data().TODAY, topic: fd.get('topic'), body: fd.get('body'), author: '本人', private: true }
            curProfile().feelings.push(p)
            persistRecord('feelings', p, true).then(function () { closeDialog(); render(); toast('已保存私密记录（严格隔离）') })
          }
        )
      } else if (act === 'add-hospital') {
        openDialog('添加就诊医院与团队',
          '<label>医院名称<input name="name" required placeholder="如 上海九院 / 北京协和医院"></label>' +
          '<label>科室<input name="dept" placeholder="如 整复外科 / 血管外科 MDT"></label>' +
          '<label>随访频率备注<input name="contact" placeholder="如 每 12 周多学科复诊"></label>',
          function (fd) {
            var p = { name: fd.get('name'), dept: fd.get('dept'), contact: fd.get('contact') }
            curProfile().hospitals.push(p)
            if (location.protocol !== 'file:' && global.PROS_LIVE_API) {
              fetch(apiUrl('/api/hospitals'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ profileKey: curProfile().id, name: p.name, dept: p.dept, contact: p.contact }) })
            }
            closeDialog(); render(); toast('已添加就诊医院')
          }
        )
      } else if (act === 'add-report') {
        openDialog('登记报告原文',
          '<label>报告标题<input name="title" required placeholder="如 脂肪抑制 MRI 体积评估报告"></label>' +
          '<label>报告日期<input name="date" type="date" value="' + esc(data().TODAY) + '"></label>' +
          '<label>原话摘录<textarea name="finding" rows="3"></textarea></label>',
          function (fd) {
            var p = { title: fd.get('title'), date: fd.get('date'), sourceState: '原件已登记', finding: fd.get('finding') }
            curProfile().reports.push(p)
            persistRecord('report', p, false).then(function () { closeDialog(); render(); toast('已登记报告') })
          }
        )
      } else if (act === 'draft-visit') {
        var profD = curProfile()
        var genD = (profD.genetics && profD.genetics[0]) || {}
        var qs = filterPublicRecords(profD.visitPrep).map(function (q, i) { return (i + 1) + '. ' + q.content }).join('\n')
        var draft = [
          '【复诊整理请求 · 仅含公开非私密记录】',
          '档案：' + profD.name + '（' + (genD.prosPhenotype || 'PROS') + ' · ' + (genD.pik3caVariantText || '未录入位点') + '）',
          '医生原话计划：' + (profD.actionPlan || '无'),
          '待问问题：\n' + (qs || '暂无'),
          '请帮我把以上公开记录整理成便于面诊沟通的要点清单，不做诊断或用药建议。'
        ].join('\n\n')
        sendDraftToAgent(draft)
      } else if (act === 'save-root') {
        var dirVal = ($('#data-root-input') && $('#data-root-input').value || '').trim()
        if (isForbiddenDir(dirVal)) { toast('禁止选择主目录、桌面、下载或 tmp 目录'); return }
        state.dataRoot = dirVal
        if (location.protocol !== 'file:' && global.PROS_LIVE_API) {
          fetch(apiUrl('/api/root'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ dir: dirVal }) })
            .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); toast('安全资料目录已保存') })
            .catch(function (e) { toast('保存失败：' + e.message) })
        } else toast('安全资料目录已记录（演示态）')
      } else if (act === 'save-mineru') {
        var tok = ($('#mineru-token-input') && $('#mineru-token-input').value || '').trim()
        if (!tok) { toast('请输入 Token'); return }
        if (location.protocol !== 'file:' && global.PROS_LIVE_API) {
          fetch(apiUrl('/api/mineru/token'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: tok }) })
            .then(function (r) { return r.json() })
            .then(function (d) { state.mineruConfigured = true; state.mineruMasked = d.masked || '***'; render(); toast('MinerU Token 已保存') })
        } else { state.mineruConfigured = true; state.mineruMasked = 'demo***'; render(); toast('演示态已记录') }
      } else if (act === 'mineru-demo') {
        state.mineruCandidates.push({ id: 'cand-' + Date.now(), target: 'lab', metricKey: 'FPG', date: data().TODAY, value: 5.2, unit: 'mmol/L', source: '空腹血糖复查示例.pdf', note: '待人工核对' })
        state.page = 'records'; state.sub.records = 'candidates'; render(); toast('已抽取 1 条候选记录，请人工核对')
      }
    })

    document.addEventListener('change', function (ev) {
      if (ev.target.id === 'profile-select') {
        state.profileId = ev.target.value
        state.pinnedPoint = null
        render()
      } else if (ev.target.id === 'chart-range') {
        state.range = ev.target.value
        render()
      } else if (ev.target.id === 'toggle-episodes') {
        state.showEpisodes = ev.target.checked
        render()
      } else if (ev.target.hasAttribute('data-pick-metric')) {
        var k = ev.target.getAttribute('data-pick-metric')
        if (ev.target.checked) {
          if (state.sel.length >= 4) {
            ev.target.checked = false
            toast('一图秀最多同屏对比 4 项指标')
            return
          }
          if (state.sel.indexOf(k) < 0) state.sel.push(k)
        } else {
          state.sel = state.sel.filter(function (x) { return x !== k })
        }
        render()
      } else if (ev.target.id === 'trial-type') {
        state.trialType = ev.target.value
        render()
      } else if (ev.target.id === 'trial-region') {
        state.trialRegion = ev.target.value
        render()
      } else if (ev.target.id === 'trial-subtype') {
        state.trialSubtype = ev.target.value
        render()
      }
    })

    document.addEventListener('input', function (ev) {
      if (ev.target.id === 'trial-kw') {
        state.trialKw = ev.target.value
        render()
      }
    })

    var dlgForm = $('#dialog-form')
    if (dlgForm) {
      dlgForm.addEventListener('submit', function (ev) {
        ev.preventDefault()
        var dlg = $('#dialog')
        if (dlg && typeof dlg._onSubmit === 'function') dlg._onSubmit(new FormData(dlgForm))
      })
    }
    var dlgClose = $('#dialog-close')
    var dlgCancel = $('#dialog-cancel')
    if (dlgClose) dlgClose.addEventListener('click', closeDialog)
    if (dlgCancel) dlgCancel.addEventListener('click', closeDialog)

    var btnTheme = $('#btn-theme')
    if (btnTheme) btnTheme.addEventListener('click', function () {
      state.theme = state.theme === 'healing-paper' ? 'clinical-sage' : 'healing-paper'
      document.documentElement.setAttribute('data-theme', state.theme)
    })
    var btnFont = $('#btn-font')
    if (btnFont) btnFont.addEventListener('click', function () {
      state.largeFont = !state.largeFont
      document.documentElement.style.setProperty('--font', state.largeFont ? '17px' : '15px')
    })
    var btnMenu = $('#btn-menu')
    if (btnMenu) btnMenu.addEventListener('click', function () {
      var sb = $('#sidebar')
      if (sb) sb.classList.toggle('open')
    })
    var btnPrimer = $('#btn-primer')
    if (btnPrimer) btnPrimer.addEventListener('click', function () {
      if (global.DiseasePrimer && typeof global.DiseasePrimer.open === 'function') global.DiseasePrimer.open()
    })
    var agToggle = $('#agent-toggle')
    var agClose = $('#btn-agent-close')
    if (agToggle) agToggle.addEventListener('click', function () {
      var p = $('#agent-pane')
      if (p) p.classList.toggle('collapsed')
    })
    if (agClose) agClose.addEventListener('click', function () {
      var p = $('#agent-pane')
      if (p) p.classList.add('collapsed')
    })
  }

  var pv = null
  function initPageView() {
    if (typeof global.createPageView !== 'function') return
    pv = global.createPageView({ crumbRoot: '看板' })
    pv.define({
      key: 'report',
      title: '报告详情',
      render: function (el) {
        var rep = state._pvReport || filterPublicRecords(curProfile().reports)[0] || {}
        el.innerHTML = '<div class="card"><h2>' + esc(rep.title || 'PROS 基因与影像报告') + '</h2>' +
          '<p class="muted">报告日期：' + esc(rep.date || rep.reportedOn || '—') + ' · 来源状态：' + esc(rep.sourceState || '原件已登记') + '</p>' +
          '<div class="quote-box"><strong>关键摘录：</strong>' + esc(rep.finding || rep.keyFinding || '暂无摘录') + '</div>' +
          '<p style="margin-top:12px"><button type="button" class="pv-btn" data-pv-raw="1">查看报告原文 →</button></p></div>'
        var rawBtn = el.querySelector('[data-pv-raw]')
        if (rawBtn) rawBtn.addEventListener('click', function () { pv.open('report_raw') })
      }
    })
    pv.define({
      key: 'report_raw',
      title: '报告原文',
      render: function (el) {
        var rep = state._pvReport || filterPublicRecords(curProfile().reports)[0] || {}
        el.innerHTML = '<div class="card"><h2>' + esc(rep.title || '报告原文') + '</h2>' +
          '<pre style="white-space:pre-wrap;line-height:1.7">' + esc(rep.fullText || rep.finding || rep.keyFinding || '暂无原文') + '</pre></div>'
      }
    })
    pv.define({
      key: 'chart',
      title: '多指标病情一图秀',
      render: function (el) {
        el.innerHTML = renderOneChart(curProfile())
      }
    })
    pv.define({
      key: 'labs',
      title: '化验记录',
      render: function (el) {
        el.innerHTML = renderMetrics(curProfile(), 'table')
      }
    })
    pv.openFromHash()
  }

  function boot() {
    var list = profiles()
    if (list.length) state.profileId = list[0].id
    initPageView()
    bindEvents()
    render()
  }

  global.PROS_APP = {
    APP_INFO: APP_INFO,
    PAGES: PAGES,
    ROUTES: ROUTES,
    state: state,
    render: render,
    filterPublicRecords: filterPublicRecords,
    countPrivateRecords: countPrivateRecords
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()
})(typeof window !== 'undefined' ? window : globalThis)


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.PROS_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.PROS_LIVE_API = true
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    var app = window.PROS_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[prospal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.PROS_APP) {
      window.PROS_APP.state.trialRecords = t.records
      if (t.total) window.PROS_APP.state.trialSnapshotTotal = t.total
      if (window.PROS_APP.state.page === 'trials') window.PROS_APP.render()
    }
  }).catch(function () {})
})()
