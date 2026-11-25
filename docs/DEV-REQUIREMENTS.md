# 小增宝 ProsPal · 开发需求基线（DEV-REQUIREMENTS）

> **诚实声明**：本需求基线由桌面研究与公开权威指南推演形成（**0 患者访谈 / 0 临床审核**）。强约束验收项同步冻结于 [DEV-REQUIREMENTS-2026-11-25.md](file:///Users/qinxiaoqiang/Downloads/pros-workbench/docs/DEV-REQUIREMENTS-2026-11-25.md)，详细医学参数见 [CLINICAL_SPEC.md](file:///Users/qinxiaoqiang/Downloads/pros-workbench/docs/CLINICAL_SPEC.md)。

## 1. 产品范围与功能需求（FR）

### FR-01 患者与家庭档案、PIK3CA 嵌合基因与多部位受累原话
- 支持记录儿童青少年（`<18 岁`，标注 ≥2 岁）与成人（`≥18 岁`）分群、PROS 临床亚型（`CLOVES` / `KTS` / `MCAP` / `FAO` / `FIL` / `HHML` / `FAVA_MACRODACTYLY`）、标本来源（受累病灶组织活检 / 减容手术标本 / 病灶囊液 cfDNA / 外周血阴性临床诊断）、`PIK3CA` 突变位点（如 `H1047R`、`E545K`、`E542K`）与等位基因突变频率 `VAF %`、受累解剖部位、ISSVA 脉管成分及 LIC/血栓/蜂窝织炎病史。
- 内置典型演示档案（儿童重度 CLOVES 服用 Alpelisib 50 mg QD 随访、成人 KTS 伴慢性 LIC 服用西罗莫司及围介入 LMWH 桥接等），并支持「＋ 新建档案」。
- 病理与影像原话区明确提示“外周血测序阴性不能排除体细胞嵌合 PROS；本台仅照录医生与分子病理原话，不做自动诊断或疗效判定”。

### FR-02 4 组 8 项核心指标（3D 翻转卡）与归一化一图秀
- 完整支持以下 4 组 8 项核心指标的录入、3D 翻转卡与 5 刻度归一化一图秀展示：
  1. **病灶负荷与不对称体征组**：`MRI_VOL_CHG`（MRI 靶病灶体积较基线变化率 `%`，应答参考 `≤ -20.0%`）、`CIRC_DIFF`（患侧与健侧同水平肢体/躯干周径差 `cm`，单周突增 `≥ 2.0 cm` 警惕血栓/出血/感染）。
  2. **LIC 凝血与血栓防线组**：`D_DIMER`（D-二聚体 `μg/mL FEU`，正常 `0.00–0.50`，`> 5.00` 重度活跃 LIC）、`FIBRINOGEN`（纤维蛋白原 `g/L`，正常 `2.00–4.00`，`< 1.00 g/L` 为重度消耗性 LIC 危急出血红线）。
  3. **PI3Kα/mTOR 靶向代谢安全组**：`FPG`（空腹血糖 `mmol/L`，正常 `3.9–5.6`，`> 8.9–13.9` 为 2 级高血糖，`> 13.9` 为 3 级危急高血糖）、`HBA1C`（糖化血红蛋白 `%`，正常 `4.0–5.6%`，`5.7–6.4%` 前期预警，`≥ 6.5%` 糖尿病切点）。
  4. **慢性失血与疼痛功能组**：`HEMOGLOBIN`（血红蛋白 `g/L`，`< 80` 重度贫血红线）、`PAIN_FUNC_VAS`（疼痛与功能受限 VAS `0–10 分`，`≥ 7` 重度剧痛）。
- 一图秀具备横向指标复选胶囊、系列图例（Legend）、5 档日期刻度、曲线末点右侧数值标签及底部治疗事件泳道。

### FR-03 治疗历程与专科 `<dialog>` 落库
- 治疗历程页顶部与底部均配置 `data-action="add-treatment"` 按钮，打开 PROS 专科 `<dialog>` 并持久化写入 SQLite。
- 覆盖 6 类干预：Alpelisib（Vijoice，50 mg / 250 mg 随餐 QD）、西罗莫司（Sirolimus 口服/外用凝胶与谷浓度记录）、超声/DSA 硬化栓塞（含博来霉素累计剂量备注）、外科分期减容与骨科矫形、医用梯度压力衣与 LMWH/DOAC 抗凝、预防性二甲双胍控糖护航。

### FR-04 靶向代谢安全与慢流脉管 LIC 专护
- 提供 Alpelisib 空腹血糖监测节奏（前 2 周每周、此后每 4 周 FPG；每 3 个月 HbA1c）与皮疹/腹泻/口腔炎居家核对表。
- 提供西罗莫司全血谷浓度（`5–15 ng/mL`）、空腹血脂、发热感染沟通与禁种减毒活疫苗核对卡。
- 提供慢流脉管畸形围手术/围硬化期 LIC 凝血核对红线卡（术前必核 D-二聚体与纤维蛋白原，`< 1.0 g/L` 危急警示）。

### FR-05 临床试验四段链路（56 条实采快照）
- 对接 `data/trials.json`、`research/pros/trials.sqlite` 与 `research/trials-snapshot.json`（56 条真实试验，含中国及港澳台中心 11 条）。
- 卡片完整呈现三要素 + `.tc-score` 符合度方块；`public/trial-match.js` 对健康受试者（`healthyVolunteers: true`）与预防性疫苗研究硬性判定 `{ pct: 0, tier: '硬性条件不满足' }` 并配齐回归单测。

### FR-06 疾病概要与复诊导出
- 顶栏单一 `#btn-primer`（`data-primer-open`）打开整页四段疾病概要（`definition` → `evidence` → `landscape` → `trend`），使用非肿瘤罕见慢性病标准出口句，趋势段零违禁词，链接全部 HTTP 200 可达。
- 复诊导出自动排除私密感受隔离区记录。

## 2. 非功能与门禁需求（NFR）
- 命名空间统一：`scripts/migrate-public.mjs` 与 `public/app.js` 一致使用 `window.PROS_APP`；路由前缀 `/pros`；`cordis.patch.yml` 使用 `dshHomePath('pros')`。
- `package.json` `check` 以 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .` 开头（未定义 CSS 类 ≤ 2），零模板底本或他病种残留。
