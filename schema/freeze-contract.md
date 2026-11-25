# Schema 冻结契约（小增宝 ProsPal · v0.1.0）

- 冻结文件：`schema/0001_initial.sql`（同步镜像 `schema/schema.sql`）
- `0001_initial.sql` sha256：`46f76658e28149b7276ccb09ccedd15e98da8a98d0d89adcd23388b2d11df158`
- 表总数：25 张业务与基础设施表（含 7 张 PROS 专属实体表：`pros_genetics`、`mri_volume_assessments`、`treatment_courses`、`pain_vas_logs`、`lic_coag_logs`、`alpelisib_safety_logs`、`sirolimus_tdm_logs`）
- 判读列数：0（`node scripts/check-schema-words.mjs .` 校验通过）
- 私密隔离：`is_private` 字段在全部含隐私风险的表中落地，`feelings_logs` 缺省 `is_private = 1`。
