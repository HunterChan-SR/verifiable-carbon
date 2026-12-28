/* ==========================================================================
   统一数据模型与规范口径（与 report_plan v3.2 严格一一对应）
   ========================================================================== */
window.VC = window.VC || {};

window.VC.DATA = (function () {
  // ------------------------------------------------------------------------
  // 1. 系统模型：参与机构节点（用于全景交互拓扑 SVG，画布 1000 × 580）
  // ------------------------------------------------------------------------
  const ACTORS = [
    {
      id: "publisher",
      name: "发布部门",
      sub: "生态环境部 / 国家统计局",
      group: "gov",
      x: 28, y: 58, w: 184, h: 64,
      trust: "信任锚点（授权范围内诚实签署）",
      presentWork: "组织年度因子测算，联合发布 40 个四位因子表与计算说明。",
      addedWork: "签发年度规范版本 v、承诺配置 σ 与披露规则承诺 C_Θ；核准年度发布包并联合发布。",
      seesPlaintext: ["规范 v 与协议配置 σ", "保密披露规则 Θ = (κ, η_prot, η_rel)", "最终 40 因子 f 与公开细表 T_pub"],
      hiddenFrom: ["无需逐笔持有全部电厂原始月报明文"]
    },
    {
      id: "roster",
      name: "名录与统计资料方",
      sub: "名录单位 / 统计局 / 中电联 / IEA",
      group: "gov",
      x: 294, y: 58, w: 202, h: 64,
      trust: "信任锚点（公开名录与年鉴常量）",
      presentWork: "归集已核机组名录、装机容量，提供各省发电/用电量、火电/生物质及境外因子。",
      addedWork: "签署公开年度机组名录摘要 h_R 与容量表摘要 h_cap，固定全年应报范围与电路常量列。",
      seesPlaintext: ["公开名录 R 与装机容量表", "公开年鉴统计量与境外因子 EF_k"],
      hiddenFrom: ["电厂保密月报明文与单笔双签结算明文"]
    },
    {
      id: "log",
      name: "透明日志与四方见证",
      sub: "RFC 9162 日志 · 4 方协作（≥3/4 诚实）",
      group: "infra",
      x: 578, y: 58, w: 216, h: 64,
      trust: "至多 1 方作恶或离线（≥ 3/4 联署有效）",
      presentWork: "协作方拟由生态、电网、统计及第三方组成，保障时间先后与防分叉。",
      addedWork: "登记全部公开摘要/承诺并签发日志头 STH_h；≥3 方联合揭示抽检随机值生成 ω_t 与 seed_t。",
      seesPlaintext: ["全部公开承诺与摘要（h_R, B_t, r^rcp, B_S, C_M, C_trade, C_Θ, h_pkg）", "抽检随机种子贡献"],
      hiddenFrom: ["所有企业原始月报明文、单笔结算电量、精确送电矩阵与 Θ 明文"]
    },
    {
      id: "public",
      name: "外部使用方 / 公众",
      sub: "控排企业 / 认证机构 / 社会公众",
      group: "external",
      x: 874, y: 58, w: 178, h: 64,
      trust: "诚实核验但好奇（试图反推单企明细）",
      presentWork: "选用已发布的四位因子计算外购电力间接排放 Em_购电 = E_购电 × EF_用电。",
      addedWork: "独立验签与见证日志、本地重建验证数据 vd、重算聚合点 P_t* / H_yr / C_grp / P_S* 并调用 VerifyZK 验收 14 份证明。",
      seesPlaintext: ["40 个四位因子 f 与经保护的公开细表 T_pub", "公开签名承诺清单 J_t, J_S、公开名录 R 与 14 份零知识证明"],
      hiddenFrom: ["逐机组燃料量/热值/含碳量、单笔结算电量、精确省际矩阵 F^node、保密规则 Θ"]
    },

    // 中层：发电侧、碳市场平台与核心核算机构（拉宽横向间距 ≥ 96px）
    {
      id: "lab",
      name: "检测机构",
      sub: "煤样热值与元素碳测定",
      group: "source",
      x: 28, y: 194, w: 164, h: 64,
      trust: "可能与电厂合谋（需抽检留样复测约束）",
      presentWork: "测定煤样低位热值 NCV 与元素碳含量 C_ar，出具检测报告。",
      addedWork: "签发绑定样品号、机组、月份与实测值的检测报告 ⟨D⟩_检测；受核查方委托复测留样。",
      seesPlaintext: ["受检煤样的热值 NCV、元素碳 C_ar 与检测报告 D"],
      hiddenFrom: ["其他企业月报、全网送电矩阵与全局汇总数据"]
    },
    {
      id: "gen",
      name: "发电企业",
      sub: "2,225 核算单元 · 53,400 槽/年",
      group: "source",
      x: 28, y: 318, w: 184, h: 68,
      trust: "可能少报燃料或虚报煤质（需计量与抽检）",
      presentWork: "计量发电量与燃料消费量，提交月度存证与年度排放报告。",
      addedWork: "按名录逐槽生成 15 维 Pedersen 向量承诺 P_{t,i} 并签发清单 J_{u,t}；核验受理回执 U_{u,t} 与包含回执 I_{u,t}。",
      seesPlaintext: ["本企业各槽 15 维明文 z_{t,i} 与致盲标量 β_{t,i}", "本企业检测报告与平台签发的双回执"],
      hiddenFrom: ["其他发电企业明文月报、省际送电矩阵、抽检保密概率 q_{u,t}"]
    },
    {
      id: "platform",
      name: "全国碳市场管理平台",
      sub: "月度存证归集与入账回执签发",
      group: "hub",
      x: 306, y: 248, w: 196, h: 74,
      trust: "获准读明文，但可能漏收、替换或越权泄露",
      presentWork: "接收重点排放单位月度存证与年度排放报告。",
      addedWork: "逐槽核验企业/检测签名与 VerifyOpen_σ(P_{t,i}, z_{t,i}, β_{t,i})=1；归集公开清单 J_t、登记 B_t 与回执树根 r^rcp_t 并签发两类回执。",
      seesPlaintext: ["已授权接收的全年月报明文 z_{t,i} 与承诺开口 β_{t,i}", "检测报告与企业签名清单 J_t"],
      hiddenFrom: ["保密披露规则 Θ 与电网私密矩阵内部调度明细"]
    },

    // 中右核心：核算机构（执行 F1-F6 与证明生成）
    {
      id: "calc",
      name: "核算机构",
      sub: "国家气候战略中心 · F1–F6 与 ZK 证明",
      group: "core",
      x: 616, y: 242, w: 224, h: 86,
      trust: "获准读明文，但可能篡改参数或构造假见证",
      presentWork: "按生态环境部与统计局公布方法测算年度电力排放因子。",
      addedWork: "执行 F1–F6 明文核算；Phase 1 先绑定见证矩阵、Phase 2 单挑战聚合验证全部源承诺与结算承诺，生成月度/年度/披露证明 Π_t, Π_yr, Π^rel。",
      seesPlaintext: ["授权获取的全部月报开口 (z_{t,i}, β_{t,i})", "双签结算开口 (s_k, β_k^set)、送电矩阵 F^node、E_trade 与规则 Θ"],
      hiddenFrom: ["无法篡改已登记的签名承诺，也无法绕过 ZK 约束伪造因子或细表"]
    },

    // 底部：抽检审计支线 + 电网与交易侧
    {
      id: "audit",
      name: "省级生态部门与核查/审计方",
      sub: "支线 F_aud · 热耗报警 / 抽检复测",
      group: "audit",
      x: 306, y: 478, w: 212, h: 72,
      trust: "受托复测留样与保密复算抽检概率",
      presentWork: "管理辖区企业名录，组织现场核查与留样复测。",
      addedWork: "先登记各机组抽检概率 Pedersen 承诺 P^π_{t,u}，联合种子生成名单证明 Π^sel_t；现场直接凭单条 VerifyOpen_σ 验真并复测留样。",
      seesPlaintext: ["辖区热耗异常报警、各机组抽检概率 q_{u,t} 与盐 s^π", "被抽中机组的单槽开口与留样复测数据"],
      hiddenFrom: ["非抽中机组的现场隐私与非辖区全局明细"]
    },
    {
      id: "traders",
      name: "跨省结算买方 / 卖方",
      sub: "813 条双边结算台账",
      group: "grid",
      x: 590, y: 484, w: 186, h: 66,
      trust: "各自持账，不与电网同时三方合谋",
      presentWork: "各自持有同一笔跨省交易结算电量台账 (a_k, b_k, t_k, Q_k)。",
      addedWork: "核对一致后以共享致盲 β_k^set 共同生成 3 维 Pedersen 承诺 P_k^set，分别以买/卖方身份签名交电网归集。",
      seesPlaintext: ["己方参与的双边结算记录 (a_k, b_k, t_k, Q_k) 与 β_k^set"],
      hiddenFrom: ["其他交易方结算明细与发电企业燃料明细"]
    },
    {
      id: "grid",
      name: "电网企业与电力交易机构",
      sub: "31 节点矩阵 F^node · 交易量 E_trade",
      group: "grid",
      x: 856, y: 404, w: 196, h: 80,
      trust: "电网可能单方虚报省际送电，受双签结算与年鉴窗口双约束",
      presentWork: "计量上网关口与省际送电量，统计市场化交易非化石电量 E_trade。",
      addedWork: "电网归集双签结算清单 J_S、登记 B_S 与 31 节点送电矩阵承诺 C_M；交易机构核对后签署 E_trade 承诺 C_trade。",
      seesPlaintext: ["31 节点净送电矩阵 F^node 与蒙东/蒙西电量", "归集的双签结算开口与分类非化石交易量 E_g"],
      hiddenFrom: ["发电企业煤耗/热值/含碳量明细与披露规则 Θ"]
    }
  ];

  // ------------------------------------------------------------------------
  // 2. 四阶段 12 步数据交换主线（每条边精确记录发送方、接收方、信道类型、字段与约束）
  // ------------------------------------------------------------------------
  const PHASES = [
    { id: 1, name: "阶段一：年初登记", steps: [1, 2] },
    { id: 2, name: "阶段二：月度上报与审计", steps: [3, 4, 5, 6] },
    { id: 3, name: "阶段三：年度核算与证明", steps: [7, 8, 9, 10] },
    { id: 4, name: "阶段四：发布与公众核验", steps: [11, 12] }
  ];

  const STEPS = [
    {
      step: 1, phase: 1, short: "签发规范",
      title: "发布部门签发年度规范、配置与披露规则承诺",
      summary: "生态环境部与统计局固定本年度计算规范版本 v、Pedersen 承诺配置 σ，并对保密披露规则 Θ 生成 3 维 Pedersen 承诺 C_Θ 写入透明日志。",
      edgeIds: ["e1_pub_log", "e1_pub_calc"]
    },
    {
      step: 2, phase: 1, short: "登记名录",
      title: "登记年度机组名录与公开统计常量",
      summary: "名录签发单位公布排序后的年度应报机组名录 R（2,225 单元，每机固定 2 槽）及摘要 h_R、装机容量摘要 h_cap；统计局/中电联/IEA 提供公开电量与境外因子。",
      edgeIds: ["e2_roster_log", "e2_roster_calc"]
    },
    {
      step: 3, phase: 2, short: "煤样检测",
      title: "检测机构签发煤样检测报告",
      summary: "采用实测含碳模式（b^C=1）的机组，由检测机构测定煤样热值 NCV 与元素碳 C_ar，签发绑定样品号、机组与月份的检测报告 ⟨D⟩_检测。",
      edgeIds: ["e3_lab_gen"]
    },
    {
      step: 4, phase: 2, short: "企业承诺",
      title: "发电企业逐槽签发 15 维 Pedersen 承诺并交开口",
      summary: "发电企业将本机组 15 维槽向量 z_{t,i} 计算为完美隐藏的 Pedersen 向量承诺 P_{t,i}，签署公开清单 J_{u,t}，并向碳市场平台授权交付开口 (z_{t,i}, β_{t,i}) 与检测报告。",
      edgeIds: ["e4_gen_plat_pub", "e4_gen_plat_priv"]
    },
    {
      step: 5, phase: 2, short: "平台回执",
      title: "平台核验开口、登记月度清单并签发双回执",
      summary: "平台逐槽核验签名与 VerifyOpen_σ=1，立刻签回受理回执 U_{u,t}；月度截止时汇总全月清单 J_t、登记摘要 B_t 与回执树根 r^rcp_t，向每台机组签发包含回执 I_{u,t} 与路径。",
      edgeIds: ["e5_plat_log", "e5_plat_gen"]
    },
    {
      step: 6, phase: 2, short: "源头抽检",
      title: "审计支线 F_aud：先定概率承诺、联合取种与现场复测",
      summary: "省级主管部门预先登记各机组抽检概率 Pedersen 承诺 P^π_{t,u}；待月报 B_t 见证后，≥3 家协作方释放随机数算出 seed_t，生成名单证明 Π^sel_t 并按单条开口现场复测留样。",
      edgeIds: ["e6_log_audit", "e6_audit_gen", "e6_audit_log"]
    },
    {
      step: 7, phase: 3, short: "明文入算",
      title: "平台向核算机构交付授权月报开口，执行月度 F1–F2 与证明 Π_t",
      summary: "核算机构读取授权月报开口 (z_{t,i}, β_{t,i})，在 Phase 1 固定见证矩阵 cm(Z̃_t) 后派生单挑战 r_t，一次性验证 16 基点 Pedersen 聚合等式，执行 F1–F2 输出月证 Π_t 与同态承诺 H_t, H_t^grp。",
      edgeIds: ["e7_plat_calc", "e7_calc_log_m"]
    },
    {
      step: 8, phase: 3, short: "双签结算",
      title: "跨省买卖双方双签 3 维结算承诺 P_k^set，交电网归集",
      summary: "跨省电力交易买卖双方核对 (a_k, b_k, t_k, Q_k) 后以共享致盲 β_k^set 生成 3 维 Pedersen 承诺 P_k^set 并分别签名，由电网归集清单 J_S 防止电网单方虚报送电量。",
      edgeIds: ["e8_traders_grid"]
    },
    {
      step: 9, phase: 3, short: "电网矩阵",
      title: "电网与交易机构登记矩阵/交易承诺并交付授权开口",
      summary: "电网登记双签清单摘要 B_S 与 31 节点送电矩阵承诺 C_M，交易机构登记 E_trade 承诺 C_trade；同时向核算机构授权交付矩阵、结算与交易明文开口。",
      edgeIds: ["e9_grid_log", "e9_grid_calc"]
    },
    {
      step: 10, phase: 3, short: "年度证明",
      title: "核算机构跨月同态汇总，执行 F3–F6 生成 Π_yr 与 Π^rel",
      summary: "12 期承诺直接公开群加得 H_yr 与 C_grp；核算机构在 Π_yr 中递归验 12 份月证、单挑战聚合验 813 条双签结算、验 7 区 30 省方程残差与四位舍入，并在 Π^rel 中验保护宽度与替代表。",
      edgeIds: ["e10_calc_pub", "e10_calc_log"]
    },
    {
      step: 11, phase: 4, short: "联合发布",
      title: "两部门发布 40 个四位因子、公开细表与完整核验包",
      summary: "发布部门确认发布包摘要 h_pkg 已写入见证日志，正式向社会公开 40 个四位因子 f、经披露保护的分组细表 T_pub、公开承诺清单 J_t, J_S 及 14 份零知识证明。",
      edgeIds: ["e11_pub_public"]
    },
    {
      step: 12, phase: 4, short: "公众核验",
      title: "外部使用方零明文端到端验收后采用排放因子",
      summary: "公众从见证日志校验 ≥3 方联署 STH_h，本地重建验证数据 vd，独立重算 P_t*、H_yr、C_grp 与 P_S* 并调用 VerifyZK 验收全部 14 份证明，无需接触任何企业明文即可确信结果无误。",
      edgeIds: ["e12_log_public"]
    }
  ];

  // 连线定义（贝塞尔路径由端点坐标 + 弧度偏移自动生成，避免遮挡）
  const EDGES = [
    {
      id: "e1_pub_log", step: 1, from: "publisher", to: "log", channel: "public",
      label: "登记 v, σ, C_Θ", bend: -72, labelDy: -6,
      payload: "年度规范版本 v、承诺配置 σ（群与无陷门基点族）、保密披露规则承诺 C_Θ = β_ΘG_0 + κG_1 + η_protG_2 + η_relG_3",
      visibility: "公开写入透明日志；C_Θ 具备完美隐藏性，公众不知具体百分比参数 Θ。",
      formulas: "Pedersen 3 维承诺；政策界限 (κ_max, η_prot^min, η_rel^min, η_max) 公开",
      constraints: ["D2"]
    },
    {
      id: "e1_pub_calc", step: 1, from: "publisher", to: "calc", channel: "private",
      label: "授权 Θ 明文与开口", bend: 24,
      payload: "保密披露规则明文 Θ = (κ, η_prot, η_rel) 及致盲标量 β_Θ",
      visibility: "仅发布部门与获授权的核算机构可见，供 F6 敏格判定与 Π^rel 打开 C_Θ。",
      formulas: "VerifyOpen_σ(C_Θ, Θ, β_Θ) = 1",
      constraints: ["D2", "D3"]
    },
    {
      id: "e2_roster_log", step: 2, from: "roster", to: "log", channel: "public",
      label: "登记 h_R, h_cap", bend: 0,
      payload: "排序年度机组名录 R（id, a, mask, cap, m_0, m_1）、摘要 h_R = H_B(Enc(R))、装机容量摘要 h_cap",
      visibility: "完全公开；全体核验者据此固定应报槽数 n = 2|R| 与电路常量列。",
      formulas: "key(e_j) = (a_j, cap_j, m_{j,0}, m_{j,1}, id_j) 严格递增",
      constraints: ["M1", "D4"]
    },
    {
      id: "e2_roster_calc", step: 2, from: "roster", to: "calc", channel: "public",
      label: "公开电量与境外因子", bend: -16,
      payload: "各省发电量 E_p、用电量 E_p^use、全国火电 E_thermal、生物质 E_biomass、跨境来电 E^imp_{k,p} 与国别因子 EF_k、年鉴窗口",
      visibility: "公开统计常量，直接固化进年度电路配置 χ_C。",
      formulas: "D_r, R_p, D_p 与年鉴参考窗口 Y",
      constraints: ["A4", "A5", "A7"]
    },
    {
      id: "e3_lab_gen", step: 3, from: "lab", to: "gen", channel: "private",
      label: "签发检测报告 ⟨D⟩_检测", bend: 0,
      payload: "绑定样品号、机组 u、月份 t、低位热值 NCV 与实测元素碳 C_ar 的签名报告 ⟨D⟩_检测",
      visibility: "企业与授权平台/核查方可见；报告签名摘要 h_D（4×64 位）写入槽向量第 12–15 维。",
      formulas: "h_D = H_rep(sig_检测(D))；b^C = 1 时约束 h_D ≠ 0",
      constraints: ["M2", "M3"]
    },
    {
      id: "e4_gen_plat_pub", step: 4, from: "gen", to: "platform", channel: "public",
      label: "承诺清单 J_{u,t}", bend: -46, labelDy: -8,
      payload: "M_{u,t} = (yr, t, v, σ, h_R, u, ((i, P_{t,i}))) 及其企业签名 J_{u,t} = ⟨M_{u,t}⟩_企",
      visibility: "承诺点 P_{t,i} 随后进入全月公开清单 J_t，因 Pedersen 完美隐藏不泄露任何明文。",
      formulas: "P_{t,i} = β_{t,i}G_0 + Σ_{d=1..15} z_{t,i,d}G_d",
      constraints: ["M4"]
    },
    {
      id: "e4_gen_plat_priv", step: 4, from: "gen", to: "platform", channel: "private",
      label: "授权月报开口 (z, β)", bend: 46, labelDy: 10,
      payload: "每槽 15 维非负整数向量 z_{t,i} = (u, t, s, m, FC', NCV', b^C, c', OF', E'_发, o, h_D[0..3]) 与致盲 β_{t,i}、检测报告",
      visibility: "严格保密，仅授权碳市场平台（及后续核算机构）用于受理核验与明文计算。",
      formulas: "平台核验 VerifyOpen_σ(P_{t,i}, z_{t,i}, β_{t,i}) = 1",
      constraints: ["M1", "M2", "M3", "M4"]
    },
    {
      id: "e5_plat_log", step: 5, from: "platform", to: "log", channel: "proof",
      label: "登记 B_t 与回执树根 r^rcp_t", bend: -18,
      payload: "全月公开承诺清单摘要 B_t = H_B(Enc(J_t))、包含回执树根 r^rcp_t 与应报机组数 |R|",
      visibility: "公开写入四方见证透明日志，锁定月度截止状态与时间顺序。",
      formulas: "STH_h 需运营方签名 + ≥3 方协作见证联署",
      constraints: ["M4", "A1"]
    },
    {
      id: "e5_plat_gen", step: 5, from: "platform", to: "gen", channel: "proof",
      label: "双回执 U_{u,t}, I_{u,t} 与路径", bend: 62,
      payload: "即时受理回执 U_{u,t}、月结包含回执 I_{u,t}（绑 B_t 与各槽 P_{t,i}）及 Merkle 包含路径 P^rcp_{u,t}",
      visibility: "发电企业独立核验入账完整性；若平台漏收或替换任一槽，企业可凭 U_{u,t} 举证问责。",
      formulas: "VerifyIncl(H_B(0x00 || a^rcp), j, |R|, P^rcp_{u,t}, r^rcp_t) = 1",
      constraints: ["电路外抗抵赖保障"]
    },
    {
      id: "e6_log_audit", step: 6, from: "log", to: "audit", channel: "proof",
      label: "联合释放种子 ω_t, seed_t", bend: 24,
      payload: "≥3 家协作方在 B_t 见证后揭示前期随机承诺 a_{ν,t}，公开算出 ω_t 与 seed_t = H_B(B_t || ω_t)",
      visibility: "公开可重算，防止企业提前预测抽检名单或监管方事后操纵名单。",
      formulas: "r_u = PRF_32(seed_t, u, s^π_{u,t}) < ⌊2^32 q_{u,t}/10^6⌋",
      constraints: ["S1", "S2", "S3"]
    },
    {
      id: "e6_audit_gen", step: 6, from: "audit", to: "gen", channel: "private",
      label: "单条开口验真与留样复测", bend: 14,
      payload: "依据入选名单 L_t 到厂现场核对单槽开口 (z_{t,i}, β_{t,i}) 与检测留样复测",
      visibility: "仅对被抽中机组执行物理取证；直接用单条 Pedersen 开口验真，不牵连其他电厂。",
      formulas: "VerifyOpen_σ(P_{t,i}, z_{t,i}, β_{t,i}) = 1；热耗 h = FC·NCV/E_发",
      constraints: ["物理真实性边界 F_aud"]
    },
    {
      id: "e6_audit_log", step: 6, from: "audit", to: "log", channel: "public",
      label: "概率承诺 B_{π,t} 与名单证明 Π^sel_t", bend: -26,
      payload: "各机组抽检概率 3 维 Pedersen 承诺清单 B_{π,t}、当期入选名单 L_t 与抽检名单零知识证明 Π^sel_t",
      visibility: "概率数值 q_{u,t} 保密，名单 L_t 与证明 Π^sel_t 公开供公众验收。",
      formulas: "P^π_{t,u} = β^π G_0 + uG_1 + q_{u,t}G_2 + s^π G_3",
      constraints: ["S1", "S2", "S3"]
    },
    {
      id: "e7_plat_calc", step: 7, from: "platform", to: "calc", channel: "private",
      label: "交付月报开口", bend: 0, labelDy: -18,
      payload: "12 期全部已受理槽位的 15 维明文矩阵 Z̃_t 及对应致盲标量 β_{t,i}",
      visibility: "仅授权核算机构读取用于执行 F1–F2 计算与生成月度证明 Π_t。",
      formulas: "S_{t,i} = 44·FC'·OF'·z^C；S_{t,a} = Σ_{i∈I_a} S_{t,i}",
      constraints: ["M1", "M2", "M3", "M4", "M5", "M6"]
    },
    {
      id: "e7_calc_log_m", step: 7, from: "calc", to: "log", channel: "proof",
      label: "月证 Π_t 与同态承诺 H_t, H_t^grp", bend: 16,
      payload: "月度证明 Π_t（含 Phase-1 见证承诺与单挑战 r_t）、31 维地区排放承诺 H_t、月度披露分组承诺 H_t^grp",
      visibility: "全部公开；12 个月度承诺后续直接通过椭圆曲线群加得到年度承诺 H_yr 与 C_grp。",
      formulas: "P_t* = Σ r_t^i P_{t,i} = β_t* G_0 + Σ z_{t,d}* G_d",
      constraints: ["M4", "M5", "M6"]
    },
    {
      id: "e8_traders_grid", step: 8, from: "traders", to: "grid", channel: "public",
      label: "双签 3 维结算承诺 P_k^set", bend: 18,
      payload: "买卖双方共同生成 P_k^set = β_k^set G_0 + (32·idx(a_k)+idx(b_k))G_1 + t_k G_2 + Enc_10(Q_k)G_3 并分别双签",
      visibility: "承诺与双签归集进公开清单 J_S；单笔结算电量 Q_k 与开口仅向授权核算方提供。",
      formulas: "Q_{ab} = Σ_{a_k=a,b_k=b} Q_k；F_{ab} - F_{ba} = Q_{ab} - Q_{ba}",
      constraints: ["A3"]
    },
    {
      id: "e9_grid_log", step: 9, from: "grid", to: "log", channel: "public",
      label: "登记 B_S, C_M, C_trade", bend: 58,
      payload: "双签结算清单摘要 B_S、31 节点送电矩阵 Pedersen 承诺 C_M、全国市场化非化石交易电量承诺 C_trade",
      visibility: "承诺与摘要公开登记；省际精确送电矩阵 F^node 保持不公开，避免电网敏感拓扑外泄。",
      formulas: "F_{ab}·F_{ba} = 0；E_蒙东 + E_蒙西 = E_内蒙古",
      constraints: ["A3", "A4"]
    },
    {
      id: "e9_grid_calc", step: 9, from: "grid", to: "calc", channel: "private",
      label: "授权矩阵 F^node、结算与 E_trade 开口", bend: -16,
      payload: "813 条双签结算开口 (s_k, β_k^set)、930 维非对角矩阵 F^node + (E_蒙东, E_蒙西) 开口、E_trade 开口",
      visibility: "仅授权核算机构用于 F3 对账、F4 联立求解与生成年度证明 Π_yr。",
      formulas: "A x = c（7 区域 + 30 省级联立线性方程组）",
      constraints: ["A3", "A4", "A5", "A6", "A7"]
    },
    {
      id: "e10_calc_pub", step: 10, from: "calc", to: "publisher", channel: "proof",
      label: "交付 40 因子 f、细表 T_pub 与证明", bend: -32,
      payload: "40 个锁定四位因子 f、通过替代表保护检查的公开细表 T_pub、年度证明 Π_yr 与披露证明 Π^rel",
      visibility: "经两部门审核并打包生成年度发布清单 M_pkg。",
      formulas: "|ψ_j| + γ_j ≤ T s_j；[x̂_j - b_j, x̂_j + b_j] ⊂ [f_j - δ, f_j + δ)；Y^- ≤ y - W, Y^+ ≥ y + W",
      constraints: ["A1–A7", "D1–D5"]
    },
    {
      id: "e10_calc_log", step: 10, from: "calc", to: "log", channel: "proof",
      label: "同态汇总 H_yr, C_grp 与发布包摘要 h_pkg", bend: -22,
      payload: "跨月公开群加结果 H_yr = Σ H_t、C_grp = Σ H_t^grp 与发布包摘要 h_pkg = H_B(Enc(M_pkg))",
      visibility: "写入四方见证透明日志，供外部使用方锚定完整发布包。",
      formulas: "H_yr = Σ_{t=1..12} H_t；C_grp = Σ_{t=1..12} H_t^grp",
      constraints: ["A2", "D1"]
    },
    {
      id: "e11_pub_public", step: 11, from: "publisher", to: "public", channel: "public",
      label: "公开发布 f, T_pub, J_t, J_S 与 14 份证明", bend: -82, labelDy: -4,
      payload: "年度发布包：40 个四位因子 f、分组细表 T_pub、公开承诺清单 J_t (12 期) 与 J_S、14 份零知识证明（Π_yr + Π^rel + 12 份 Π^sel_t）",
      visibility: "完全对社会公开，不含任何企业原始月报明文、单笔结算电量或精确省际矩阵。",
      formulas: "接受后使用方按口径算 Em_购电 = E_购电 × EF_用电",
      constraints: ["端到端公开核验包"]
    },
    {
      id: "e12_log_public", step: 12, from: "log", to: "public", channel: "proof",
      label: "见证日志头 STH_h 与一致性/包含路径", bend: 0,
      payload: "运营方签名日志头 STH_h、≥3 方协作见证联署、各条目包含路径与只追加一致性证明",
      visibility: "外部使用方独立核验日志与签名，本地重建 vd 并重算聚合点 P_t*, H_yr, C_grp, P_S* 后执行 VerifyZK。",
      formulas: "VerifyZK(vd_yr, x_yr, Π_yr)=1 ∧ VerifyZK(vd_rel, x_rel, Π^rel)=1 ∧ ∀t VerifyZK(Π^sel_t)=1",
      constraints: ["A1–A7", "D1–D5", "S1–S3"]
    }
  ];

  // ------------------------------------------------------------------------
  // 3. 角色视角滤镜（按角色突出“可见实体与数据”）
  // ------------------------------------------------------------------------
  const ROLE_FILTERS = [
    { id: "all", label: "全局视角", focusActors: null },
    { id: "gen", label: "发电企业视角", focusActors: ["gen", "lab", "platform", "audit", "roster"] },
    { id: "platform", label: "碳市场平台视角", focusActors: ["platform", "gen", "lab", "log", "calc"] },
    { id: "calc", label: "核算机构视角", focusActors: ["calc", "platform", "grid", "publisher", "roster", "log"] },
    { id: "public", label: "外部公众视角", focusActors: ["public", "publisher", "log", "roster"] }
  ];

  // ------------------------------------------------------------------------
  // 4. 21 组零知识约束全量清单（挂接到 F1-F6 与 F_aud）
  // ------------------------------------------------------------------------
  const CONSTRAINTS = {
    F1: [
      {
        id: "M1", circuit: "月度电路 Π_t",
        title: "名录定位与固定槽序（固化公开列）",
        math: "(u_i, t_i, s_i) = (u_j, t, s),  m_i = m_{j,s} + 15·1{m_{j,s}=0}",
        desc: "年度名录 R 固化为电路常量列，固定 n=2|R| 个槽位，真实燃料码 1–4 严格递增，占位码 15 排末尾，防止漏报与错槽。"
      },
      {
        id: "M2", circuit: "月度电路 Π_t",
        title: "15 坐标位宽与在运/停运/占位规则",
        math: "A_{j,t}=0 ⇒ FC'_i=E'_发=0;  o_{j,0} = 1{A_{j,t}=1 ∧ Σ_s FC'_{j,s}=0}",
        desc: "约束全部 15 个非负整数坐标位宽；非首槽发电量与停运位为 0；占位槽第 5–11 坐标全为 0。"
      },
      {
        id: "M3", circuit: "月度电路 Π_t",
        title: "双模式含碳量统一整数化",
        math: "z_i^C = (1 - b_i)·NCV'_i·c'_i + b_i·10^5·c'_i",
        desc: "缺省模式强制 c'_i = DefaultCarbon_v(m_i)；实测模式强制检测报告摘要 h_{D,i} ≠ 0。"
      },
      {
        id: "M4", circuit: "月度电路 Π_t",
        title: "两阶段 Pedersen 聚合一次性验证源承诺",
        math: "z_{t,d}* = Σ_i r_t^i z̃_{t,i,d} (mod q_G),  P_t* = β_t* G_0 + Σ_{d=1..15} z_{t,d}* G_d",
        desc: "Phase 1 先固定见证矩阵 Z̃_t，Phase 2 用单挑战幂次跨企业聚合原始值，全月仅验证唯一 1 条 16 基点等式，电路内 0 哈希。"
      }
    ],
    F2: [
      {
        id: "M5", circuit: "月度电路 Π_t",
        title: "254 位原生域排放计算与 31 地区承诺",
        math: "S_{t,i} = 44·FC'_i·OF'_i·z_i^C < 2^93,  H_t = β_t^area G_0 + Σ_{a=1..31} S_{t,a} G_a^area",
        desc: "在约 254 位标量域原生完成三项连乘（免多肢拆分），累加 31 个地区排放分子并输出同态承诺 H_t。"
      },
      {
        id: "M6", circuit: "月度电路 Π_t",
        title: "月度披露分组向量承诺",
        math: "H_t^grp = Com_σ(V_t; β_t^mgrp),  V_t = ((Q'_{t,i}, FC'_{t,i})_i, (Σ_{g(i)=g} S_{t,i})_g)",
        desc: "同步产出供统计披露使用的逐槽热量/燃料与分组排放向量承诺，便于跨月直接群加。"
      },
      {
        id: "A1", circuit: "年度电路 Π_yr",
        title: "递归验证 12 份月度证明",
        math: "∀t∈{1..12}: VerifyZK(vd_t, x_t, Π_t)=1 ∧ x_t[period]=100·yr+t",
        desc: "核对全年 12 个月各一次且规范 v、配置 σ、名录 h_R 与登记承诺完全一致。"
      },
      {
        id: "A2", circuit: "年度电路 Π_yr",
        title: "跨月加法同态汇总与年度半进位取整",
        math: "H_yr = Σ H_t,  C_grp = Σ H_t^grp;  D_Em(2e-1) ≤ 2 S^yr < D_Em(2e+1)",
        desc: "12 个月度承诺公开群加直达年度；年度电路仅一次性打开 H_yr 核对半进位整数排放，且无需打开 C_grp。"
      }
    ],
    F3: [
      {
        id: "A3", circuit: "年度电路 Π_yr",
        title: "双签结算 3 维 Pedersen 聚合与净额互补",
        math: "P_S* = β_S* G_0 + Σ_{d=1..3} s_d* G_d;  F_{ab}, F_{ba}≥0,  F_{ab}·F_{ba}=0,  F_{ab}-F_{ba}=Q_{ab}-Q_{ba}",
        desc: "单挑战 r_set 将 813 条买卖双签结算记录聚为唯一 1 条 4 基点等式，绑定 31 节点净送电矩阵不可单方篡改。"
      },
      {
        id: "A4", circuit: "年度电路 Π_yr",
        title: "矩阵与交易承诺打开及公开年鉴窗口校验",
        math: "E_蒙东 + E_蒙西 = E_内蒙古;  (1-τ)Y ≤ G ≤ (1+τ)Y",
        desc: "打开送电矩阵承诺 C_M 与非化石交易承诺 C_trade，核验区域间 ±2%、跨区直流 ±8% 等公开年鉴约束窗口。"
      }
    ],
    F4: [
      {
        id: "A5 (构造)", circuit: "年度电路 Π_yr",
        title: "空间投影与省区联立方程矩阵构造",
        math: "F_{s→r}, F_{q→p} ← F^node;  R_p = max(E_p^use - E_p - Σ F_{q→p} - Σ E^imp, 0);  A = diag(D) - N",
        desc: "按确定映射 ρ, μ 投影出 7 区域与 30 省级送电矩阵，电路外求解高精度候选向量 x̂，电路内通过矩阵乘法直接核验 A x̂ - ĉ = ψ。"
      }
    ],
    F5: [
      {
        id: "A5 (残差)", circuit: "年度电路 Π_yr",
        title: "M-矩阵严格对角占优残差误差界",
        math: "s_j = D_j - Σ_{l≠j} N_{jl} > 0,  |ψ_j| + γ_j ≤ T·s_j  ⇒  ||x̂ - x||_∞ ≤ T",
        desc: "避免在电路内做高成本矩阵求逆或浮点运算，仅用一次矩阵向量乘即可严格证明所有 37 个省区因子的最大误差上界。"
      },
      {
        id: "A6", circuit: "年度电路 Π_yr",
        title: "37 个省区因子四位舍入格锁定",
        math: "f_j - 0.00005 ≤ x̂_j - b_j ≤ x̂_j + b_j < f_j + 0.00005",
        desc: "确保误差区间完全落入唯一四位小数舍入格；若跨界则触发升档高精度重证，杜绝舍入歧义。"
      },
      {
        id: "A7", circuit: "年度电路 Π_yr",
        title: "三类全国因子精确整数交叉相乘",
        math: "e = 10^4 f,  D > 0,  (2e - 1)D ≤ 20000·N < (2e + 1)D",
        desc: "以纯整数不等式精确锁死全国平均 EF_n、扣除交易非化石 EF_residual 与化石能源因子 EF_fossil 的四位发布值。"
      }
    ],
    F6: [
      {
        id: "D1", circuit: "披露电路 Π^rel",
        title: "单次打开同态 C_grp 并重建分组表",
        math: "C_grp = Com_σ(V_yr; β_yr^grp);  N_c = Σ_{i∈c} 1{FC_i^yr > 0}",
        desc: "直接复用跨月群加得到的 C_grp，按 (a, cap, m) 汇总热量、燃料、排放与非零贡献槽数，核验边际等于成员之和。"
      },
      {
        id: "D2", circuit: "披露电路 Π^rel",
        title: "打开保密规则 C_Θ、敏感判定与强制抑制",
        math: "s_c = 1{N_c < N_min ∨ 100 y_1 > κY ∨ 100 Y_rest < η_prot y_1},  s_c ≤ b_c^sup",
        desc: "核验保密参数 Θ 满足公开政策界限，并确保每个触发门槛或支配规则的敏感格必须抑制（允许补选互补抑制格）。"
      },
      {
        id: "D3", circuit: "披露电路 Π^rel",
        title: "每侧整数保护宽度计算",
        math: "W = ⌈max(0, (η_prot y_1 - 100 Y_rest)/(100 d_unit), η_rel y_pub/100)⌉,  W_E = ⌈W_H E/H⌉",
        desc: "通过整除余数不等式在电路内精确约束热量、燃料与排放的最小保护半宽。"
      },
      {
        id: "D4", circuit: "披露电路 Π^rel",
        title: "联合已发布省级因子的上下替代表可行性",
        math: "0 ≤ Y_j^± ≤ Ȳ_j,  Y^-_{c,d} ≤ y_{pub,c,d} - W_{c,d},  Y^+_{c,d} ≥ y_{pub,c,d} + W_{c,d}",
        desc: "电路外求解替代表 Y^-, Y^+，电路内仅验非负、容量上界、未抑制格不变、边际一致与省级因子排放约束，证明无法被外部逆推。"
      },
      {
        id: "D5", circuit: "披露电路 Π^rel",
        title: "绑定公开细表与抑制排放占比上限",
        math: "100 Σ_{c∈I} b_c^sup E_c ≤ η_max Σ_{c∈I} E_c",
        desc: "确保公开细表 T_pub 中抑制格归零且内部格被抑制排放占比不超上限（示例 10%）；不满足时协议拒绝发布细表。"
      }
    ],
    Faud: [
      {
        id: "S1", circuit: "抽检电路 Π^sel_t",
        title: "Pedersen 聚合验各机组抽检概率开口",
        math: "P^{π*}_t = β^{π*}_t G_0 + Σ_{d=1..3} p_d* G_d,  0 ≤ q_{u,t} ≤ 10^6",
        desc: "以两阶段单挑战聚合一次性验证全部机组的事前概率承诺 P^π_{t,u}，保密抽检概率同时防事后篡改。"
      },
      {
        id: "S2", circuit: "抽检电路 Π^sel_t",
        title: "逐机组伪随机门槛判定",
        math: "r_u = PRF_32(seed_t, u, s^π_{u,t}),  T_u = ⌊2^32 q_{u,t}/10^6⌋,  b_u = 1{r_u < T_u}",
        desc: "由月报摘要 B_t 与协作方随机数派生的公开 seed_t 不可预测地抽取现场复测名单。"
      },
      {
        id: "S3", circuit: "抽检电路 Π^sel_t",
        title: "绑定入选名单 L_t 与抽检人数",
        math: "L_t = [u : b_u = 1]_{u↑},  |L_t| = Σ_u b_u",
        desc: "证明公布的现场抽检名单严格由门槛判定结果生成，无人为删改或漏抽。"
      }
    ]
  };

  // ------------------------------------------------------------------------
  // 5. F1-F6 活算例默认参数（与汇报 ch3 算例精确一致）
  // ------------------------------------------------------------------------
  const DEFAULT_PT = {
    // A 厂 1 号机组（11 月，甲省）
    fuelQty: 20000,       // t（发电用煤，总用煤 24000 - 供热 4000）
    ncv: 20.00,           // GJ/t
    carbonMode: 1,        // 1=实测 C_ar，0=缺省 CC
    cAr: 0.6000,          // tC/t（实测模式）
    ccDefault: 33.56,     // tC/TJ（燃煤缺省值）
    ofVal: 0.9800,        // 碳氧化率
    genMWh: 50000,        // MWh
    heatBaseline: 8.80,   // GJ/MWh 历史热耗中位数（用于演示 F_aud 报警门槛）
    alarmTau: 12,         // 报警门槛百分比 %（低于 (1-12%)*8.80 = 7.744 报警）

    // 三省环路算例基础量（甲省其他机组/月份排放固定为 80 - 0.04312 = 79.95688 MtCO2）
    emJiaOther: 79.95688, // MtCO2
    emYi: 15.0,           // MtCO2
    emBing: 24.0,         // MtCO2
    genJia: 100,          // TWh
    genYi: 50,            // TWh
    genBing: 40,          // TWh
    // 双签单向结算毛额（TWh），净送电 F_ab = max(Q_ab - Q_ba, 0)
    qJiaToYi: 24,
    qYiToJia: 4,          // 净 20 TWh (甲 -> 乙)
    qYiToBing: 12,
    qBingToYi: 2,         // 净 10 TWh (乙 -> 丙)
    qBingToJia: 7,
    qJiaToBing: 2,        // 净 5 TWh (丙 -> 甲)

    // F5 精度档位
    tier: "default",      // "baseline8" | "default" | "high15"

    // F6 统计披露（某地区-容量-燃料分组格示例）
    sdcTop1Share: 62,     // 最大单厂占本格热量/排放比例 %
    sdcNUnits: 4,         // 本格贡献机组数 N_c
    sdcNMin: 3,           // 公开最低贡献数 N_min
    sdcKappa: 70,         // 支配上限 κ %
    sdcEtaProt: 15,       // p%-规则保护比例 η_prot %
    sdcEtaRel: 10,        // 相对保护宽度 η_rel %
    sdcIncludeFactor: true // 是否联合已发布省级因子约束
  };

  // ------------------------------------------------------------------------
  // 6. Pedersen 4 槽算例（与 check/run.py 完全一致）
  // ------------------------------------------------------------------------
  const PEDERSEN_FIXTURE = {
    // 真实 Pallas 曲线标量域素数阶 q_G (254-bit)
    qHex: "40000000000000000000000000000000224698fc0994a8dd8c46eb2100000001",
    rows: [
      {
        slot: 0, label: "A 厂 1 号 · 槽 0（实测煤）", isPlaceholder: false,
        fields: [1, 11, 0, 1, 2000000, 20000, 1, 6000, 9800, 50000000, 0, 0x7a319c12, 0x41b02f88, 0x99d401e3, 0x10cf84a5],
        summary: "FC=20,000 t, NCV=20.00, C_ar=0.6000, Em=43,120 tCO2"
      },
      {
        slot: 1, label: "A 厂 1 号 · 槽 1（占位）", isPlaceholder: true,
        fields: [1, 11, 1, 15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        summary: "未申报第二燃料，燃料码=15，第 5–11 维全零"
      },
      {
        slot: 2, label: "B 厂 2 号 · 槽 0（缺省煤）", isPlaceholder: false,
        fields: [2, 11, 0, 1, 2400, 21000, 0, 33560, 9800, 80000, 0, 0, 0, 0, 0],
        summary: "FC=24 t, NCV=21.00, CC=33.56, 缺省模式"
      },
      {
        slot: 3, label: "B 厂 2 号 · 槽 1（占位）", isPlaceholder: true,
        fields: [2, 11, 1, 15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        summary: "未申报第二燃料，燃料码=15，第 5–11 维全零"
      }
    ],
    // 12 个月模拟地区排放分子（甲省，单位 万 tCO2，供同态群加演示）
    monthlyEmissionsKt: [680, 620, 650, 610, 640, 700, 760, 780, 660, 620, 635, 645]
  };

  return {
    ACTORS,
    PHASES,
    STEPS,
    EDGES,
    ROLE_FILTERS,
    CONSTRAINTS,
    DEFAULT_PT,
    PEDERSEN_FIXTURE
  };
})();
