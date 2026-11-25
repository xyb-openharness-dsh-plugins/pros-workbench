# 小增宝 · PIK3CA 相关过度生长综合征工作台 (PROS)

面向 PIK3CA 相关过度生长综合征（PROS · 小增宝 ProsPal · 罕见病 #61 / 国家目录 #360）患者与照护者的本机优先工作台：CLOVES/KTS/MCAP 临床谱系与组织嵌合 PIK3CA 突变记录、MRI 靶病灶体积/肢体周径差/D-二聚体/空腹血糖/HbA1c 等 4 组 8 项指标与一图秀、Alpelisib (Vijoice)/Sirolimus/硬化栓塞治疗历程与高血糖/血栓防线专护

这是本机优先的 **PIK3CA 相关过度生长综合征（PROS · 小增宝 ProsPal · 中国《第二批罕见病目录》第 61 号 / ORPHA:530313）** 患者与照护者工作台。核心规格见 [CLINICAL_SPEC](docs/CLINICAL_SPEC.md) 与 [SPEC](docs/SPEC.md)。

## 疾病概要

### 1. 定义

PIK3CA 相关过度生长综合征（PROS）是由胚胎期体细胞发生 `PIK3CA` 嵌合激活突变驱动的先天性或幼年起病罕见谱系疾病（涵盖 CLOVES、KTS、MCAP、FAO、FIL、HHML、FAVA/巨指趾），常需对受累组织或囊液 cfDNA 行高深度 NGS/ddPCR 检出突变与 VAF %。

### 2. 医学资料规范和指南情况

对齐 [NCBI GeneReviews (NBK153722)](https://www.ncbi.nlm.nih.gov/books/NBK153722/)、[FDA Vijoice (NDA 215039)](https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&varApplNo=215039)、[ISSVA 分类](https://www.issva.org/classification)、[NCI CTCAE v5.0](https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf) 与 [Orphanet (ORPHA:530313)](https://www.orpha.net/en/disease/detail/530313)。

### 3. 目前治疗全景概要

涵盖选择性 PI3Kα 抑制剂（Alpelisib / Vijoice）、mTOR 抑制剂（西罗莫司 TDM）、超声/DSA 引导硬化栓塞、外科分期减容矫形、梯度压力治疗与 LIC 抗凝（LMWH/DOAC）及预防性二甲双胍。**以上是文献与指南里列出的手段类别，按受累器官与病情轻重排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。**

### 4. 发展趋势

2022-04 FDA 加速批准 Alpelisib（Vijoice）用于 ≥2 岁重度 PROS；2023-09 纳入中国《第二批罕见病目录》第 61 号；截至 2026-11-25，本台实采 ClinicalTrials.gov API v2 并清洗入库 56 条 PROS 及脉管畸形研究（含中国及港澳台中心 11 条）。

## 开发顺序

先共创SPEC和候选数据关系，再交付HTML交互工作台；由用户确认对应版本/模块后，复核SCHEMA/API并实现生产功能。确认记录见docs/PROTOTYPE-REVIEW.md；模型不依赖前端Tab/流程。模板骨架不是业务已确认。

## 当前能力

- 一个 DSH 工作台注册、认证的健康接口、版本展示与标准/大字切换。
- 已明确选择布局：business-first。business-first 使用 customFrame；模板不创建会话或复制聊天。需要 AI 协助时按官方合同接入原生 conversation 和会话管理。
- 无业务数据库、无演示患者、无真实密钥；所有业务页按确认 spec 逐项实现。

## 开发与本地验收

需要 Node.js 22+、Git、包管理器和可用 DSH Desktop；采用 SQLite 时另核验 node:sqlite 版本条件。宿主 peers 的范围仅是模板基线，请与目标 Desktop 实际依赖核对。

```bash
npm install
npm run check
npm run pack:check
npm pack
```

`npm run check` 只保证"能装"（语法 + 装包合同），第一天就该是绿的。`npm run audit` 管"还是不是家族里的一员"：版本三处一致、`lib/layout.js` 面板参数单一来源、检查链完整、文档与密钥卫生，**只看代码与文件，不看文档自述**。新项目刚生成时 audit 必然有 fail，那是待办清单；交付/发布前必须清零，存在 fail 不得发布（`npm run release:check` 一次跑完两者）。

跑的时间点：**每次改完**跑 `check`；**G2 原型确认后、写业务代码前**先跑一次 `audit`（这时缺的多是 `lib/layout.js`、`VERSION` 这类结构，越早补越便宜）；**交付/装机前**必须跑 `release:check`；**发布或投稿前**把 `npm run audit --json` 的 `xx/xx 通过 · N 失败 · M 待人工` 抄进 `docs/RELEASE.md` 的「家族一致性」一行。`✗` 是结构缺口（补齐，或在 `docs/DEV-REQUIREMENTS-<日期>.md` 写明偏离理由并由用户确认），`!` 是需人工判断的项（逐条给「已人工确认 / 确实没有」）。

`npm install` 可能按 npm 策略解析 peer；勿为消警告重复打包宿主 runtime。客户端本身是单文件；引入 TS/组件库后需添加构建步骤并保留单文件导出。

本地安装入口以当前 Desktop/CLI 帮助为准。安装后按 [docs/06-VALIDATION-AND-RELEASE.md](docs/06-VALIDATION-AND-RELEASE.md) 与官方自测完成真实 UI 验收，并填写 [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md)。静态检查不代表已加载。

Logo 来源与使用限制见 assets/README.md。许可证、作者、仓库/发布策略由本项目维护者确认后填写；模板默认为 private/UNLICENSED。

感谢小x宝社区、DataElement 社区，以及 sam / hhx / 繁华的 ❤️ 贡献。

初始化来源记录见 `.dsh-wb-starter.json`。更新社区脚手架不会覆盖本项目；需要升级时先用相同确认配置在临时目录生成，再审阅差异。CLI 用法见 [docs/CLI-GIT.md](docs/CLI-GIT.md)。

## HTML先行与数据演进

业务开发前先交付HTML交互工作台原型、实际预览并由用户确认版本/hash和范围。数据设计先区分领域事实、流程状态和页面读模型，走查前端/流程变化、兼容与迁移；原型对象不直接作为表。见[规范](docs/14-HTML-AND-DATA-CONTRACT.md)。
