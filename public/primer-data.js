/* 36 号 · 疾病概要（PIK3CA 相关过度生长综合征 PROS · 小增宝 ProsPal · 罕见病 #61 / 国家目录 #360）
 * 四段固定顺序：definition → evidence → landscape → trend
 * 仅陈述公开指南与实采事实，不作诊断或个体推荐。 */
window.DISEASE_PRIMER = {
  disease: 'PIK3CA 相关过度生长综合征（PROS · 中国《第二批罕见病目录》第 61 号 · ORPHA:530313）',
  brand: '小增宝 ProsPal',
  updated: '2026-11-25',
  disclaimer: '本概要基于公开医学指南与本地整理资料撰写（当前 0 患者访谈 · 0 临床审核），仅供背景认知与复诊沟通准备，不构成诊断或个体化治疗选择。',
  sections: [
    {
      id: 'definition',
      title: '1. 定义',
      intro: 'PIK3CA 相关过度生长综合征（PIK3CA-Related Overgrowth Spectrum，PROS）是一组由胚胎发育期（受精卵后）体细胞发生 PIK3CA 基因嵌合激活突变驱动的先天性或幼年起病罕见谱系疾病。突变导致 PI3K–AKT–mTOR 生长信号通路持续活化，引发受累解剖节段的脂肪、纤维结缔组织、骨骼、中枢神经或脉管（毛细血管/静脉/淋巴管）呈不对称性、进行性过度生长。',
      points: [
        '核心临床表型谱系：涵盖 CLOVES 综合征（先天性脂肪瘤样过度生长+复合脉管畸形+表皮痣+脊柱/骨骼异常）、Klippel-Trenaunay 综合征（KTS：葡萄酒色斑+慢流速静脉/淋巴管畸形+患肢肥大）、巨脑-毛细血管畸形综合征（MCAP）、纤维脂肪过度生长（FAO）、面部浸润性脂肪瘤病（FIL）、偏侧增生-多发脂肪瘤病（HHML）及 FAVA/神经伴行巨指（趾）症。',
        '体细胞嵌合突变与防漏诊要点：突变仅存在于受累病变组织中，外周血常规基因测序常呈假阴性；临床通常需取受累皮肤/脂肪/脉管活检、减容手术标本或病灶囊液 cfDNA 行高深度靶向 NGS（≥500×–2000×）或 ddPCR 检出 PIK3CA 热点突变（如 H1047R、E545K、E542K）与等位基因突变频率（VAF %）。',
        '全程多学科随访维度：包括脂肪抑制 MRI 靶病灶体积与双侧肢体周径差定量追踪、慢流速脉管畸形局部血管内凝血（LIC：D-二聚体与纤维蛋白原）及血栓/蜂窝织炎防线、以及 PI3Kα/mTOR 靶向治疗期间空腹血糖（FPG）、HbA1c、西罗莫司谷浓度与疼痛功能评估。'
      ],
      sources: [
        {
          org: 'NCBI Bookshelf / GeneReviews',
          doc: 'PIK3CA-Related Overgrowth Spectrum (NBK153722)',
          version: '公开医学综述全文',
          original: true,
          kind: 'fulltext',
          url: 'https://www.ncbi.nlm.nih.gov/books/NBK153722/',
          note: '公开全文已取得'
        },
        {
          org: 'Orphanet 欧洲罕见病数据库',
          doc: 'PIK3CA-related overgrowth spectrum (ORPHA:530313)',
          version: '官方疾病编码与亚型入口',
          original: false,
          secondaryUrl: 'https://www.orpha.net/en/disease/detail/530313',
          note: 'Orphanet 官方入口'
        }
      ]
    },
    {
      id: 'evidence',
      title: '2. 医学资料规范和指南情况',
      intro: '本工作台仅对照公开权威指南、药品监管批件与临床研究注册库整理客观字段结构，明确标注来源与原件取得状态，所有基因报告判读、影像评估与治疗决策均归多学科主诊医生。',
      table: {
        head: ['机构', '文件', '版本 / 年份', '原件状态', '本台的用途'],
        rows: [
          ['NCBI GeneReviews', 'PIK3CA-Related Overgrowth Spectrum (NBK153722)', '公开综述', { url: 'https://www.ncbi.nlm.nih.gov/books/NBK153722/', kind: 'fulltext', text: '公开全文已取得 ↗', note: 'NCBI Bookshelf 公开全文' }, '对齐 PROS 临床谱系（CLOVES/KTS/MCAP/FAO/FIL）、体细胞嵌合活检路径及器官筛查要点'],
          ['U.S. FDA Drugs@FDA', 'Vijoice (alpelisib) NDA 215039 监管批件与说明书', '2022 加速获批', { url: 'https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&varApplNo=215039', kind: 'hub', text: 'FDA 官方入口 ↗', note: 'FDA 官方批件与最新说明书检索入口' }, '对齐 ≥2 岁重度 PROS 起始剂量档位（50 mg vs 250 mg QD）、空腹血糖/HbA1c 监测频率及皮疹/腹泻减停规则'],
          ['ISSVA', 'ISSVA Classification for Vascular Anomalies', '国际脉管异常分类', { url: 'https://www.issva.org/classification', kind: 'hub', text: '官方分类入口 ↗', note: '国际脉管异常研究学会官方分类入口' }, '区分慢流速 CM/VM/LM/CLVM 与椎旁高流速 AVM 脉管成分，匹配 LIC 凝血与硬化栓塞随访字段'],
          ['NCI CTCAE', 'Common Terminology Criteria for Adverse Events v5.0', 'v5.0（2017）', { url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf', kind: 'pdf', text: '公开 PDF 原件已取得 ↗', note: 'NCI 公开 PDF 原件' }, '对齐靶向药相关高血糖（FPG >8.9–13.9 / >13.9 mmol/L）、贫血及黏膜炎客观参考区间'],
          ['CLOVES / KTS / NORD', 'CLOVES Syndrome Community / K-T Support Group / NORD', '患者组织与疾病库', { url: 'https://clovessyndrome.org/about-cloves/', kind: 'hub', text: 'CLOVES 社区入口 ↗', note: '国际 CLOVES 与 PROS 患者组织入口（另含 k-t.org/about-kt/ 与 NORD）' }, '对齐家庭居家周径测量、压力衣穿戴、入学体育适应及复诊提问清单结构'],
          ['ClinicalTrials.gov', 'PROS 临床试验注册库（本台实采 56 条快照）', '2026-11-25 快照', { url: 'https://clinicaltrials.gov/search?cond=PIK3CA-Related+Overgrowth+Spectrum', kind: 'registry', text: '官方检索入口 ↗', note: '本台已存档 56 条实采清洗快照；第三方完整注册档案需在官网核验' }, '用于工作台「试验匹配」与多中心入排条件逐条三态核对（含 11 条中国及港澳台中心）']
        ]
      },
      sources: [
        {
          org: 'U.S. FDA Drugs@FDA',
          doc: 'Vijoice (alpelisib) NDA 215039 Official Regulatory Overview & Label',
          version: '2022 加速获批',
          entry: true,
          kind: 'hub',
          url: 'https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&varApplNo=215039',
          note: 'FDA 官方批件与最新说明书检索入口'
        },
        {
          org: 'ISSVA',
          doc: 'ISSVA Classification for Vascular Anomalies',
          version: '国际脉管异常分类',
          entry: true,
          kind: 'hub',
          url: 'https://www.issva.org/classification',
          note: '国际脉管异常研究学会官方分类入口'
        }
      ]
    },
    {
      id: 'landscape',
      title: '3. 治疗和研究现状',
      intro: 'PROS 治疗强调多学科协作（MDT），涵盖分子靶向药物、微创介入、外科矫形及物理抗凝支持：',
      points: [
        '选择性 PI3Kα 抑制剂（Alpelisib / Vijoice）：FDA 批准用于 ≥2 岁需系统性治疗的重度 PROS 患者（儿童青少年起始 50 mg PO QD、成人 250 mg PO QD 随餐服用）；EPIK-P1 研究第 24 周独立影像评估显示 37.5%（12/32）患者靶病灶体积总和缩小 ≥20%。用药期间需重点监测空腹血糖、HbA1c、皮疹与口腔炎。',
        'mTOR 抑制剂（西罗莫司 Sirolimus）：广泛用于复杂低流速静脉/淋巴管畸形、KTS 及 CLOVES 伴疼痛、淋巴漏或慢性 LIC 患者（另有外用西罗莫司凝胶）；治疗窗较窄，需常规监测全血谷浓度（常见参考窗 5–15 ng/mL）、血脂与口腔黏膜炎，发热感染期间需与医生沟通暂停并禁种减毒活疫苗。',
        '超声/DSA 引导介入硬化与栓塞治疗：大囊型淋巴管畸形与局灶静脉畸形常行微创硬化治疗（常用博来霉素/平阳霉素须记录终身累计剂量、聚多卡醇泡沫、无水乙醇等）；椎旁高流速动静脉畸形需经导管栓塞保护脊髓。',
        '外科分期减容与骨科矫形手术：包括躯干或颌面浸润性脂肪增生减容、巨指（趾）功能塑形、下肢不等长骨骺阻滞术及脊柱侧弯矫形；围手术期须严密排查 LIC 凝血与备血准备。',
        '医用梯度压力治疗、LIC 抗凝与预防性二甲双胍：定制 II–III 级弹力袜减轻直立位静脉高压与淋巴淤滞；活动性/重度 LIC（D-二聚体显著升高伴纤维蛋白原下降）或围硬化/围术期常采用低分子肝素（LMWH）桥接抗凝；Alpelisib 联合低升糖饮食与二甲双胍预防性控糖可辅助降低高血糖停药风险。',
        '以上是文献与指南里列出的手段类别，按受累器官与病情轻重排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。'
      ],
      sources: [
        {
          org: 'CLOVES Syndrome Community',
          doc: 'About CLOVES Syndrome & PROS Patient Advocacy',
          version: '患者社区科普入口',
          original: false,
          secondaryUrl: 'https://clovessyndrome.org/about-cloves/',
          note: '国际 CLOVES 与 PROS 患者支持组织'
        },
        {
          org: 'K-T Support Group & NORD',
          doc: 'About Klippel-Trenaunay Syndrome',
          version: 'KTS 患者组织与罕见病资料',
          original: false,
          secondaryUrl: 'https://k-t.org/about-kt/',
          note: '另见 NORD KTS 条目（rarediseases.org/rare-diseases/klippel-trenaunay-syndrome/）'
        }
      ]
    },
    {
      id: 'trend',
      title: '4. 研发与监管动态（客观时间线）',
      intro: '以下仅列举截至 2026-11-25 可查证的监管批准节点、罕见病目录收录与 ClinicalTrials.gov 实采注册数据：',
      points: [
        '2022-04：U.S. FDA 基于 EPIK-P1（NCT04285723）回顾性真实世界研究加速批准 Alpelisib（Vijoice，NDA 215039）用于 2 岁及以上需系统性治疗的重度 PROS 患者；随后 EPIK-P2（NCT04589650，含中国中心）、EPIK-P3（NCT04980833）及 EPIK-P4（NCT06997588）陆续开展前瞻性长期验证。',
        '2023-09：中国国家卫健委等六部门联合发布《第二批罕见病目录》，将「PIK3CA 相关过度生长综合征（PIK3CA-related overgrowth spectrum）」正式纳入第 61 号罕见病条目。',
        '2024–2026：截至 2026-11-25，本台从 ClinicalTrials.gov API v2 实采并清洗（已剔除健康受试者与预防性疫苗研究）PROS 及相关脉管畸形临床研究共 56 条，其中 II 期 31 条、III 期 10 条、含中国及港澳台研究中心 11 条，覆盖突变选择性变构 PI3Kα 抑制剂 RLY-2608（NCT06789913）、国产 PI3Kα 抑制剂 CYH33（NCT06975618）、外用西罗莫司凝胶及慢流速脉管畸形 LIC 直接口服抗凝药研究（NCT06729034）。'
      ],
      sources: [
        {
          org: 'ClinicalTrials.gov',
          doc: 'PIK3CA-Related Overgrowth Spectrum Official Study Search（本台实采 56 条）',
          version: '2026-11-25',
          original: true,
          kind: 'registry',
          url: 'https://clinicaltrials.gov/search?cond=PIK3CA-Related+Overgrowth+Spectrum',
          note: '本台已存入 56 条清洗后试验记录（含 11 条中国及港澳台中心）'
        }
      ]
    }
  ]
}
