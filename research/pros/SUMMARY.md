# PIK3CA 相关过度生长综合征（PROS）及脉管畸形临床试验快照摘要（ClinicalTrials.gov API v2）

- **快照日期**：2026-11-25
- **拉取时间（UTC）**：2026-11-25T11:17:29.826Z
- **原始去重命中**：124 条（已剔除健康受试者/预防性疫苗/非 PROS 或非低流速脉管畸形研究 56 条）
- **最终入库有效条数**：56 条
- **含中国/港澳台中心试验**：11 条
- **健康受试者/预防性疫苗研究入库数**：0 条（采集端已硬性剔除，前端 `trial-match.js` 同时保留硬性 0% 排除兜底与回归单测）
- **数据来源**：ClinicalTrials.gov API v2 (`https://clinicaltrials.gov/api/v2/studies`)
- **声明**：本快照仅作登记字段对照与信息整理，**所有登记状态未核实，不代表入组资格，请以官方登记页及主诊医生评估为准**。

## 检索式与原始命中统计

| source_id | 检索条件 | API totalCount | 本次拉取 | 状态 |
|---|---|---:|---:|---|
| `ctgov-pros` | PIK3CA-Related Overgrowth Spectrum | 17 | 17 | ok |
| `ctgov-cloves` | CLOVES Syndrome | 6 | 6 | ok |
| `ctgov-kts` | Klippel-Trenaunay Syndrome | 32 | 32 | ok |
| `ctgov-pik3ca-overgrowth` | PIK3CA Overgrowth / Vascular Malformation | 24 | 24 | ok |
| `ctgov-sirolimus-vm-lm` | Vascular Malformations + Sirolimus | 32 | 32 | ok |
| `ctgov-lm` | Lymphatic Malformations (Targeted/Sclerotherapy) | 41 | 40 | ok |
| `ctgov-vm` | Venous Malformations (Targeted/Sclerotherapy/LIC) | 21 | 21 | ok |

## 按招募状态分布

| 状态 | 条数 |
|---|---:|
| RECRUITING | 21 |
| COMPLETED | 18 |
| ACTIVE_NOT_RECRUITING | 6 |
| NOT_YET_RECRUITING | 4 |
| UNKNOWN | 3 |
| TERMINATED | 2 |
| NO_LONGER_AVAILABLE | 1 |
| AVAILABLE | 1 |

## 按研究类型分布

| 类型 | 条数 |
|---|---:|
| INTERVENTIONAL | 46 |
| OBSERVATIONAL | 8 |
| EXPANDED_ACCESS | 2 |

## 按临床分期分布

| 分期 | 条数 |
|---|---:|
| PHASE2 | 31 |
| N/A | 10 |
| PHASE3 | 10 |
| NA | 7 |
| PHASE1 | 3 |
| PHASE4 | 2 |

## 产物清单

- `data/trials.json`
- `research/pros/trials.jsonl` (sha256: `363220b88cc9a00d9ab0e8a9e20e76a415e0414205c980423da97babede09375`)
- `research/pros/trials.sqlite` (sha256: `82a2626bac167e5ea400d0960729520a6022904c6e2bfca76c9ce4ee47cecb44`)
- `research/pros/manifest.json`
- `research/trials-snapshot.json`
