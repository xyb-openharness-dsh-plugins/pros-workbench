# 小增宝 ProsPal · 开发实施计划（DEV-PLAN）

> **诚实声明**：**0 患者访谈 / 0 临床审核**。按 M0–M6 阶段推进并逐关验收。

## 阶段划分与交付物

| 阶段 | 目标 | 核心产物 | 门禁验收标准 |
|---|---|---|---|
| **M0–M1** | 临床研究、规格定义与差异化建模 | `docs/CLINICAL_SPEC.md`、`docs/CLINICAL-DATA.md`、`docs/SPEC.md`、`docs/DEV-REQUIREMENTS*.md`、`docs/DIFF-MATRIX.md`、`docs/PATIENT-FLOW.md`、`docs/SCENARIOS.md`、`docs/USER-RESEARCH.md`、`docs/INTERACTION-DESIGN.md` | 显式声明 `0 患者访谈 / 0 临床审核`，0 他病种残留词 |
| **M2–M3** | 本机 SQLite 数据层、DSH 后端路由与前端 UI 实现 | `lib/db.mjs`、`lib/identity.js`、`dsh/index.js`、`dsh/workbench.js`、`src/client.js`、`public/*`（统一 `window.PROS_APP`） | 4 组 8 项 3D 翻转卡、5 刻度一图秀、顶/底 `add-treatment` `<dialog>` 落库、单 `#btn-primer` |
| **M4** | ClinicalTrials.gov API v2 实采快照与粗筛引擎 | `scripts/fetch-pros-trials-2026.mjs`、`data/trials.json`、`research/pros/*`、`research/trials-snapshot.json`、`public/trial-match.js` | 56 条真实试验（含中国及港澳台中心 11 条），`check-trial-snapshot.mjs` 全绿，健康志愿者/疫苗 `pct: 0` 单测通过 |
| **M5–M6** | 静态双门禁、三套无头探针与 10 张实渲截图视觉验收 | `test/*.test.mjs`、`scripts/probe-*.mjs`、`docs/screenshots/*.png`、`npm pack` 产物 | `npm run build`、`npm run check`（未定义 CSS 类 ≤ 2）、`npm run audit`（0 失败）及视觉肉眼审阅通过 |
