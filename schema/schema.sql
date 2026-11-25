/* PIK3CA 相关过度生长综合征（PROS · 小增宝 ProsPal · 罕见病 #61）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/照护者视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * PROS 数据层红线（0 判读列）：
 *   A. 全库不设任何判读类、分级/分期推算类、危险度类或入选资格类列名；
 *   B. PROS 临床表型（CLOVES/KTS/MCAP/FAO/FIL/HHML/FAVA）与受累病灶组织/cfDNA PIK3CA 嵌合突变（H1047R/E545K/E542K 等）及 VAF % 仅在对应原文照录字段保存，工作台绝不推算；
 *   C. MRI 靶病灶体积变化率、肢体周径差、D-二聚体、纤维蛋白原、空腹血糖、HbA1c、血红蛋白与疼痛功能评分仅存客观数值与自带参考区间，不作自动判定；
 *   D. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   E. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  age_group     TEXT,            -- pediatric / adult
  meta          TEXT,            -- 侧栏第二行（如 CLOVES · PIK3CA H1047R · Alpelisib 50mg 随访）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- 靶向药启动或介入/手术锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「Alpelisib 50mg 启动与基线 MRI 起点」「西罗莫司与围硬化抗凝起点」
  action_plan   TEXT,            -- 医生行动计划【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- lesion_burden / lic_coag / metabolic_safety / bleeding_pain
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（数值平滑曲线） / discrete_node（分类自评只画节点不连线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct（相对百分比） / abs（绝对差值）
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联 CTCAE v5.0 条目（如 高血糖 / 贫血），无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心化验与监测指标（1） ---------- */

/* 影像测量、凝血、血糖与化验时序：可比组 = care_phase + method + org + unit，不做跨组合并 */
CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 基线评估期 / Alpelisib靶向期 / 西罗莫司期 / 围硬化抗凝期 / 多学科随访期
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本，与 value 可并存或二选一
  unit          TEXT,
  ref_low       REAL,            -- 本张检验/评估单自带参考下限
  ref_high      REAL,            -- 本张检验/评估单自带参考上限
  method        TEXT,            -- 脂肪抑制T2WI体积分割 / 骨性标志晨起皮尺 / 免疫比浊法FEU / Clauss法 / 己糖激酶法 / HPLC / 自评VAS
  org           TEXT,            -- 检验/影像机构或「本人自录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、PROS 专属临床实体（7） ---------- */

/* 1. PROS 临床谱系、体细胞嵌合 PIK3CA 突变与受累解剖/脉管成分原话照录 */
CREATE TABLE IF NOT EXISTS pros_genetics (
  id                      INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key             TEXT NOT NULL REFERENCES subjects(profile_key),
  specimen_date           TEXT,            -- 分子检测报告日期
  pros_phenotype          TEXT NOT NULL,   -- CLOVES / KTS / MCAP / FAO / FIL / HHML / FAVA_MACRODACTYLY
  sample_source           TEXT NOT NULL,   -- lesion_biopsy / surgical_tissue / cyst_fluid_cfdna / blood_neg_clinical / not_tested
  pik3ca_variant_text     TEXT,            -- 如 PIK3CA c.3140A>G (p.H1047R)
  vaf_pct                 REAL,            -- 等位基因突变频率 VAF %
  sequencing_method_text  TEXT,            -- 如 受累组织高深度靶向 NGS（≥1000×） / ddPCR
  anatomical_regions_json TEXT,            -- JSON 数组：受累解剖区域
  vascular_components_json TEXT,           -- JSON 数组：ISSVA 脉管成分（CM/VM/LM_macrocystic/LM_microcystic/CLVM/paraspinal_AVM）
  screening_note          TEXT,            -- 肾脏超声/颅脑 MRI 随访原话备注
  genetics_org            TEXT,
  report_ref              TEXT,
  is_private              INTEGER NOT NULL DEFAULT 0,
  ver                     INTEGER NOT NULL DEFAULT 1,
  superseded_by           INTEGER,
  created_on              TEXT
);

/* 2. MRI 靶病灶体积分割与双侧肢体/躯干周径对比记录 */
CREATE TABLE IF NOT EXISTS mri_volume_assessments (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on           TEXT NOT NULL,
  timepoint_label       TEXT NOT NULL,   -- baseline / w12 / w24 / m6 / m12 / followup
  target_volume_cm3     REAL,            -- 靶病灶 MRI 总体积（cm³）
  baseline_volume_cm3   REAL,            -- 基线参考体积（cm³）
  volume_change_pct     REAL,            -- 较基线变化率（%）
  circumference_diff_cm REAL,            -- 同水平患健侧周径差（cm）
  landmark_note         TEXT,            -- 测量骨性标志说明（如 髌骨上缘 10 cm）
  imaging_note_verbatim TEXT,            -- 影像科报告结论原话照录（不自动判定）
  scan_org              TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER,
  created_on            TEXT
);

/* 3. Alpelisib、西罗莫司、硬化栓塞、减容矫形、压力抗凝与二甲双胍治疗历程 */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key      TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind      TEXT NOT NULL,     -- alpelisib / sirolimus / sclerotherapy / surgery / compression_anticoag / metformin / other
  title            TEXT NOT NULL,     -- 简短标签（用于一图秀泳道，如 Alpelisib 50mg / 西罗莫司 / 泡沫硬化 / LMWH抗凝）
  regimen_text     TEXT,              -- 完整方案原话
  start_date       TEXT NOT NULL,
  end_date         TEXT,              -- NULL 表示进行中
  session_count    INTEGER,           -- 硬化/手术次数（非介入手术则为 NULL）
  cycle_count      INTEGER,           -- 随访周期数
  cumulative_note  TEXT,              -- 累计剂量或给药要点备注（如 博来霉素终身累计剂量 / 随餐服药与漏服窗口）
  status_text      TEXT,              -- 已完成 / 进行中 / 计划中 / 维持随访中
  org              TEXT,
  note             TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  ver              INTEGER NOT NULL DEFAULT 1,
  superseded_by    INTEGER,
  created_on       TEXT
);

/* 4. 病灶疼痛、功能受限（VAS 0–10）与蜂窝织炎/渗血预警日志 */
CREATE TABLE IF NOT EXISTS pain_vas_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on            TEXT NOT NULL,
  vas_score            INTEGER,         -- 疼痛与功能受限 VAS 评分（0–10 离散节点）
  cellulitis_flag      INTEGER DEFAULT 0, -- 是否出现病灶红肿热痛/寒战高热疑似蜂窝织炎（0 否 / 1 是）
  acute_swelling_flag  INTEGER DEFAULT 0, -- 是否出现 7 天内周径骤增 ≥2cm 或突发胀痛（0 否 / 1 是）
  trigger_detail_text  TEXT,            -- 诱因与部位（如 久站/静脉石疼痛/淋巴血疱渗血）
  function_note        TEXT,            -- 行走、穿鞋、上学/工作受限自评
  emergency_flag       INTEGER DEFAULT 0, -- 是否触发急诊提示（0 否 / 1 是）
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* 5. LIC 凝血消耗、静脉石血栓与围术期抗凝防线日志 */
CREATE TABLE IF NOT EXISTS lic_coag_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on            TEXT NOT NULL,
  d_dimer_feu          REAL,            -- D-二聚体（μg/mL FEU）
  fibrinogen_gl        REAL,            -- 血浆纤维蛋白原（g/L）
  hemoglobin_gl        REAL,            -- 血红蛋白（g/L）
  anticoag_regimen_text TEXT,           -- LMWH / DOAC 抗凝方案原话（如 依诺肝素围介入桥接 14 天）
  phlebolith_flare_flag INTEGER DEFAULT 0, -- 是否伴疼痛性静脉石/浅静脉炎（0 否 / 1 是）
  bleeding_note        TEXT,            -- 皮肤渗血/便血/尿血观察备注
  org                  TEXT,
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* 6. Alpelisib（Vijoice）代谢高血糖、皮疹与消化道安全日志 */
CREATE TABLE IF NOT EXISTS alpelisib_safety_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on            TEXT NOT NULL,
  fpg_mmol             REAL,            -- 空腹血浆葡萄糖（mmol/L）
  hba1c_pct            REAL,            -- 糖化血红蛋白（%）
  rash_scars_flag      INTEGER DEFAULT 0, -- 是否出现皮疹或黏膜糜烂水疱（0 否 / 1 是）
  gi_stomatitis_note   TEXT,            -- 腹泻、口腔炎或脱发护理记录
  metformin_note       TEXT,            -- 二甲双胍预防/控糖及低碳水饮食执行备注
  dose_hold_note       TEXT,            -- 主诊医生关于减量/暂停的原话照录
  org                  TEXT,
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* 7. 西罗莫司（Sirolimus）全血谷浓度 TDM 与压力衣护航日志 */
CREATE TABLE IF NOT EXISTS sirolimus_tdm_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on          TEXT NOT NULL,
  trough_ng_ml         REAL,            -- 全血谷浓度（ng/mL，参考窗 5–15）
  lipid_cbc_note       TEXT,            -- 空腹甘油三酯/胆固醇、肝酶与血常规原话
  stomatitis_vax_note  TEXT,            -- 口腔溃疡护理、发热停药沟通与禁活疫苗核对
  compression_note     TEXT,            -- II–III 级医用弹力袜/压力套穿戴记录
  org                  TEXT,
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

/* 私密与心理感受日志（缺省 is_private=1，强隔离） */
CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / scan_anxiety / appearance_stress / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 肢体不对称与穿衣困扰 / 测血糖压力 / 复查 MRI 前焦虑 / 照护沟通
  body          TEXT NOT NULL,
  author        TEXT,            -- 本人 / 家长
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* 复诊准备条目与问题清单 */
CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 MRI 体积变化 / D-二聚体与纤维蛋白原 / FPG 波动）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

/* 临床试验匹配线索与本地收藏（pct 只在展示层计算） */
CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,          -- JSON 数组：逐条判据三态证据链
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

/* 患者/照护者看法（恒不为结论） */
CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（9） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 组织/cfDNA PIK3CA分子检测 / 脂肪抑制MRI体积评估 / LIC凝血与血糖 / 多学科随访小结
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱原文照录
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0, -- 核对采用才置 1；未采用不进事实层
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_pros_genetics_profile ON pros_genetics(profile_key, specimen_date);
CREATE INDEX IF NOT EXISTS idx_mri_vol_profile ON mri_volume_assessments(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_pain_vas_profile ON pain_vas_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_lic_coag_profile ON lic_coag_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_alpelisib_safety_profile ON alpelisib_safety_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_sirolimus_tdm_profile ON sirolimus_tdm_logs(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
