# 小增宝 ProsPal · 临床参考数据与试验快照说明（CLINICAL-DATA）

> **诚实声明**：**0 患者访谈 / 0 临床审核**。本工作台所含医学分类参考与临床试验快照仅用于患者与家庭信息整理、纵向趋势记录与复诊准备，**所有临床试验登记状态未核实，不代表入组资格，请以官方登记页及多学科主诊医生评估为准**。

## 1. 临床参考规范清单

| 机构 | 文件名 | 版本 / 年份 | 原件获取状态 | 本台用途与边界 |
|---|---|---|---|---|
| NCBI Bookshelf / GeneReviews | *PIK3CA-Related Overgrowth Spectrum*（Mirzaa G et al.） | 2023 修订公开全文 | **已取得公开全文**（`https://www.ncbi.nlm.nih.gov/books/NBK153722/`） | 对齐 PROS 体细胞嵌合突变（H1047R/E545K/E542K 等）、组织活检高深度 NGS/ddPCR 诊断原则及 CLOVES/MCAP/FAO/FIL 分型记录字段 |
| U.S. FDA | Vijoice (alpelisib) Prescribing Information（NDA 215039 / NDA 218466，EPIK-P1 研究依据） | 2022–2024 官方入口 | **官方入口已核**（`https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&varApplNo=215039`） | 对齐 ≥2 岁儿童（50 mg QD）与成人（250 mg QD）随餐给药记录口径、24 周靶病灶体积变化率（-20% 应答参考）及空腹血糖/HbA1c/皮疹/腹泻安全监测节奏 |
| ISSVA（国际脉管异常研究学会） | ISSVA Classification for Vascular Anomalies & 慢流脉管畸形 LIC/西罗莫司共识 | 2018–2024 分类框架 | **官方入口已核**（`https://www.issva.org/classification`） | 对齐 KTS、CLOVES、LM/VM 脉管畸形成分、局部血管内凝血（D-二聚体/纤维蛋白原）与西罗莫司全血谷浓度记录字段 |
| 国家卫健委等六部门 | 《第二批罕见病目录》（第 61 号：PIK3CA 相关过度生长综合征）及国内罕见病诊疗规范 | 2023-09 公开目录 | **公开目录口径已核** | 对齐标准中文命名、本土多学科（整复外科/血管介入/儿科内分泌/凝血）随访记录维度 |
| ClinicalTrials.gov | API v2 真实检索快照（`data/trials.json` & `research/pros/`） | 快照日期 `2026-11-25` | **已取得真实 API 快照（56 条）** | 支撑本台离线临床试验检索、三要素 + `.tc-score` 评分方块对照与健康受试者/预防性疫苗硬性排除 |

## 2. 4 组 8 项核心指标参考口径（仅供记录对照，不作诊断依据）

| 组别 | 指标代码 | 指标名称 | 单位 | 参考区间 | 关键预警/危急阈值与记录说明 |
|---|---|---|---|---|---|
| 病灶负荷与不对称体征 | `MRI_VOL_CHG` | MRI 靶病灶体积较基线变化率 | `%` | `≤ 0.0%`（应答参考 `≤ -20.0%`） | `≥ +20.0%` 提示显著增大或停药反弹；须固定同一影像中心与序列由放射科测量 |
| 病灶负荷与不对称体征 | `CIRC_DIFF` | 患侧与健侧肢体/躯干同水平周径差 | `cm` | `0.0 – 1.5 cm` | `> 6.0 cm` 或单周突增 `≥ 2.0 cm` 警惕急性深静脉血栓（DVT）、囊内出血或蜂窝织炎 |
| LIC 凝血与血栓防线 | `D_DIMER` | D-二聚体（定量 FEU） | `μg/mL FEU` | `0.00 – 0.50` | `> 0.50` 提示慢流脉管内微血栓纤溶活跃（慢性 LIC）；`> 5.00` 为高活动度 LIC，有创操作前须评估低分子肝素桥接 |
| LIC 凝血与血栓防线 | `FIBRINOGEN` | 血浆纤维蛋白原 | `g/L` | `2.00 – 4.00` | `< 1.80` 提示凝血因子消耗；**`< 1.00 g/L` 为重度消耗性 LIC 危急低值**（围硬化/手术大出血高危） |
| 靶向代谢安全 | `FPG` | 空腹血浆葡萄糖 | `mmol/L` | `3.9 – 5.6` | CTCAE/FDA 分级：`>8.9–13.9` 为 2 级高血糖；**`>13.9` 为 3 级危急高血糖**（需主诊医生立即评估暂停 PI3Kα 抑制剂并强化降糖） |
| 靶向代谢安全 | `HBA1C` | 糖化血红蛋白 | `%` | `4.0 – 5.6` | `5.7 – 6.4%` 提示胰岛素抵抗/前期风险（可与医生讨论二甲双胍预防）；`≥ 6.5%` 达糖尿病切点，每 3 个月复查 |
| 慢性失血与疼痛功能 | `HEMOGLOBIN` | 血红蛋白（Hb） | `g/L` | `115 – 160` | `90 – 114` 轻中度贫血（排查消化道/泌尿道脉管渗血或淋巴血疱失血）；**`< 80` 为重度贫血危急阈值** |
| 慢性失血与疼痛功能 | `PAIN_FUNC_VAS` | 病灶疼痛与功能受限评分 | `分`（0–10） | `0 – 2` | `3 – 6` 中度疼痛干扰步行；**`≥ 7` 重度剧痛**（排查静脉石急性血栓静脉炎、囊内出血或神经受压） |

## 3. 临床试验快照实测统计（2026-11-25）

通过 `node scripts/fetch-pros-trials-2026.mjs` 从 ClinicalTrials.gov API v2（`https://clinicaltrials.gov/api/v2/studies`）实测拉取，并经 `node scripts/check-trial-snapshot.mjs .` 校验通过（`CHECK .../research/pros: records=56/56 sourceStatuses=7` → `PASS snapshot consistency: 1 snapshot(s)`）：

- **快照日期**：`2026-11-25`（拉取时间 UTC：`2026-11-25T11:17:29.826Z`）
- **去重并剔除健康受试者/预防性疫苗/非过度生长实体瘤后有效条数**：**56 条**
- **研究类型分布**：干预性研究（`INTERVENTIONAL`）46 条、观察性研究（`OBSERVATIONAL`）8 条、扩展同情用药（`EXPANDED_ACCESS`）2 条
- **招募状态分布**：`RECRUITING` 21 条、`COMPLETED` 18 条、`ACTIVE_NOT_RECRUITING` 6 条、`NOT_YET_RECRUITING` 4 条、`UNKNOWN` 3 条、`TERMINATED` 2 条、`AVAILABLE` 1 条、`NO_LONGER_AVAILABLE` 1 条
- **临床分期分布**：`PHASE2` 31 条、`PHASE3` 10 条、`PHASE1` 3 条、`PHASE4` 2 条、`N/A` 或 `NA` 17 条
- **中国及港澳台中心参与**：**11 条**（含 EPIK-P2 `NCT04589650`、国产 PI3Kα 抑制剂 CYH33 `NCT06975618`、KP-001 `NCT07285005`、西罗莫司 `NCT06673290`、博来霉素硬化 `NCT06437158` 等）
- **产物完整性校验**：
  - `data/trials.json`（56 条，与 `research/trials-snapshot.json` 同源一致）
  - `research/pros/trials.jsonl`（SHA-256: `363220b88cc9a00d9ab0e8a9e20e76a415e0414205c980423da97babede09375`）
  - `research/pros/trials.sqlite`（SHA-256: `82a2626bac167e5ea400d0960729520a6022904c6e2bfca76c9ce4ee47cecb44`）
  - `research/pros/manifest.json`
  - `research/pros/SUMMARY.md`
  - `research/trials-snapshot.json`

## 4. 刷新与过期策略

- 建议每 30–90 天重新运行 `node scripts/fetch-pros-trials-2026.mjs` 与 `node scripts/check-trial-snapshot.mjs .` 刷新快照；
- 超过 90 天未刷新时，界面在「临床试验」与「设置 · 临床参考数据包」中温和提示快照日期已较久，建议点击官方 ClinicalTrials.gov 链接核对最新招募状态。
