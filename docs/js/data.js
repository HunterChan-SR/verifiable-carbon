/* ==========================================================================
   统一形式化数据模型（全量 LaTeX 数学记号，与 report_plan v3.3 严格对齐）
   ========================================================================== */
window.VC = window.VC || {};

window.VC.DATA = (function () {
  // 1. 密码学原语规格（展示于 Tab 01 顶部）
  const PRIMITIVES = [
    {
      cls: "",
      title: "1. Pedersen 向量承诺（进电路私密输入）",
      body: "$\\pedcommit(\\mathbf m;\\beta)=\\beta G_0+\\sum_{d=1}^{L} m_d G_d\\in\\mathbb G$（$q_{\\mathbb G}\\approx 2^{254}$），DL 假设下完美隐藏、计算绑定且线性同态。"
    },
    {
      cls: "prim-green",
      title: "2. 两阶段随机聚合（电路内 0 哈希承诺）",
      body: "Phase 1 先输出见证多项式承诺 $\\witnesscm{\\tilde{\\mathbf Z}_t}$，再派生单挑战 $r_t\\in\\mathbb Z_{q_{\\mathbb G}}^*$，以幂次 $\\lambda_i=r_t^i$ 聚为唯一 1 条群等式。"
    },
    {
      cls: "prim-amber",
      title: "3. 抗碰撞摘要与透明日志（仅电路外）",
      body: "$\\bytehash$（SHA-256）锚定 $v,\\rosterdigest,B_t,B_S,\\pkgdigest$；Ed25519（EUF-CMA）签发回执；RFC 9162 日志由四方协作机构 $\\ge 3/4$ 联署。"
    },
    {
      cls: "prim-red",
      title: "4. 零知识证明体系与 21 组约束",
      body: "曲线友好型两阶段证明（Halo2 / Pasta，254 位原生标量域）：月度 $\\Pi_t$（M1–M6）、年度 $\\Pi_{\\rm yr}$（A1–A7）、披露 $\\Pi^{\\rm rel}$（D1–D5）、抽检 $\\Pi^{\\rm sel}_t$（S1–S3）。"
    }
  ];

  // 2. 参与机构节点（画布 1080 × 578；sub 用 _{} / ^{} 由 svgLabel 正确渲染为下标/上标）
  const ACTORS = [
    {
      id: "publisher",
      name: "发布部门",
      sub: "生态环境部 / 国家统计局",
      group: "gov",
      x: 28, y: 58, w: 184, h: 64,
      trust: "信任锚点（授权范围内诚实签署）",
      presentWork: "组织年度因子测算，联合发布 40 个四位因子表与计算说明。",
      addedWork: "签发年度规范版本 $v$、承诺配置 $\\sigma$ 与保密披露规则承诺 $C_\\Theta$；核准年度发布包 $\\pkgmanifest$ 并联合发布。",
      seesPlaintext: ["规范 $v$、配置 $\\sigma$ 与公开界限 $(\\kappa_{\\max},\\eta_{\\rm prot}^{\\min},\\eta_{\\rm rel}^{\\min},\\eta_{\\max})$", "保密披露规则 $\\Theta=\\policytuple$ 与盲因子 $\\beta_\\Theta$", "最终 40 因子 $\\mathbf f$ 与公开细表 $\\pubtable$"],
      hiddenFrom: ["无需逐笔持有全部发电企业的原始月报明文"]
    },
    {
      id: "roster",
      name: "名录与统计资料方",
      sub: "名录单位 / 统计局 / 中电联 / IEA",
      group: "gov",
      x: 294, y: 58, w: 202, h: 64,
      trust: "信任锚点（公开名录与年鉴常量）",
      presentWork: "归集已核机组名录与装机容量，提供各省发电/用电量、火电/生物质及境外因子。",
      addedWork: "签署排序年度名录摘要 $\\rosterdigest=\\bytehash(\\operatorname{Enc}(\\mathcal R))$ 与装机容量摘要 $\\capdigest$，固定全年应报范围与电路常量列。",
      seesPlaintext: ["公开年度名录 $\\mathcal R$（2,225 单元）与装机容量表 $K_c$", "公开统计量 $E_p, E^{\\rm use}_p, E_{\\rm thermal}, E_{\\rm biomass}, E^{\\imp}_{k,p}, \\EF_k$"],
      hiddenFrom: ["电厂保密月报明文、单笔双签结算明文与送电矩阵"]
    },
    {
      id: "log",
      name: "透明日志与四方见证",
      sub: "RFC 9162 日志 · 4 方协作（≥3/4 诚实）",
      group: "infra",
      x: 578, y: 58, w: 216, h: 64,
      trust: "至多 1 方作恶或离线（$|\\mathcal S_h|\\ge 3/4$ 有效）",
      presentWork: "协作方拟由生态、电网、统计及第三方组成，防回滚与防分叉。",
      addedWork: "登记全部公开承诺/摘要并签发日志头 $\\mathrm{STH}_h$，检查 $|\\tau_h-\\tau_\\nu^{\\rm loc}|\\le\\Delta_{\\rm clk}$ 与只追加一致性；$\\ge 3$ 方联合揭示随机数生成 $\\omega_t,\\mathit{seed}_t$。",
      seesPlaintext: ["公开承诺与摘要 $(v,\\sigma,\\rosterdigest,B_t,\\receiptroot_t,B_S,C_M,C_{\\rm trade},C_\\Theta,\\pkgdigest)$", "协作随机贡献 $a_{\\nu,t}$ 与公开种子 $\\mathit{seed}_t$"],
      hiddenFrom: ["所有企业原始月报明文、单笔结算电量、精确矩阵 $\\nodeflows$ 与 $\\Theta$ 明文"]
    },
    {
      id: "public",
      name: "外部使用方 / 公众",
      sub: "控排企业 / 认证机构 / 社会公众",
      group: "external",
      x: 874, y: 58, w: 178, h: 64,
      trust: "诚实核验但好奇（试图联合因子反推单企明细）",
      presentWork: "按口径选用四位因子计算购电间接排放 $\\Em_{\\text{购电}} = E_{\\text{购电}} \\times \\EF_{\\text{用电}}$。",
      addedWork: "校验见证日志与全部签名，本地重建 $\\widehat{\\mathsf{vd}}_{\\mathcal C}$，独立算 $P_t^\\star, H_{\\rm yr}, C_{\\rm grp}, P_S^\\star$ 并调用 $\\zkverify$ 验收 14 份证明。",
      seesPlaintext: ["40 个四位因子 $\\mathbf f$ 与经保护细表 $\\pubtable$", "公开承诺清单 $J_t, J_S$、名录 $\\mathcal R$ 与 14 份证明（$\\Pi_{\\rm yr},\\Pi^{\\rm rel},\\Pi^{\\rm sel}_{1..12}$）"],
      hiddenFrom: ["逐机组燃料/热值/含碳量、单笔结算电量、精确矩阵 $\\nodeflows$、保密规则 $\\Theta$"]
    },
    {
      id: "lab",
      name: "检测机构",
      sub: "煤样热值 NCV 与元素碳 C_{ar} 测定",
      group: "source",
      x: 28, y: 194, w: 164, h: 64,
      trust: "可能与电厂合谋（受留样复测与抽检支线约束）",
      presentWork: "测定煤样低位热值 $\\NCV$ 与元素碳含量 $C_{\\rm ar}$ 并出具检测报告。",
      addedWork: "签发绑定样品号、机组 $u$、月份 $t$ 与实测值的报告 $\\signedobj{\\text{检测}}{D}$；受核查方委托复测留样。",
      seesPlaintext: ["受检煤样的热值 $\\NCV$、元素碳 $C_{\\rm ar}$ 与签名报告 $D$"],
      hiddenFrom: ["其他企业月报、全网送电矩阵与全局汇总排放"]
    },
    {
      id: "gen",
      name: "发电企业",
      sub: "2,225 核算单元 · 53,400 槽/年",
      group: "source",
      x: 28, y: 318, w: 184, h: 68,
      trust: "可能少报燃料或虚报煤质（受热耗检测与现场复测约束）",
      presentWork: "计量发电量与燃料消费量，提交月度存证与年度排放报告。",
      addedWork: "逐槽构造 15 维整数向量 $\\slotfields_{t,i}$ 与 Pedersen 承诺 $P_{t,i}$，签发清单 $J_{u,t}$；独立核验受理回执 $U_{u,t}$ 与包含回执 $I_{u,t}$。",
      seesPlaintext: ["本企业各槽 15 维明文 $\\slotfields_{t,i}$ 与致盲标量 $\\beta_{t,i}\\in\\mathbb Z_{q_{\\mathbb G}}$", "检测报告与平台双回执 $(U_{u,t}, I_{u,t}, \\receiptpath_{u,t})$"],
      hiddenFrom: ["其他发电企业明文、省际送电矩阵、抽检保密概率 $q_{u,t}$"]
    },
    {
      id: "platform",
      name: "全国碳市场管理平台",
      sub: "月度存证归集与入账回执签发",
      group: "hub",
      x: 306, y: 248, w: 196, h: 74,
      trust: "获准读明文，但可能漏收、替换或越权泄露",
      presentWork: "接收重点排放单位月度存证与排放报告。",
      addedWork: "逐槽核验企业/检测签名与 $\\pedopen(P_{t,i},\\slotfields_{t,i},\\beta_{t,i})=1$；归集清单 $J_t$、登记 $B_t$ 与回执树根 $\\receiptroot_t$，签发双回执。",
      seesPlaintext: ["授权接收的全年月报明文 $\\slotfields_{t,i}$ 与致盲标量 $\\beta_{t,i}$", "检测报告与企业签名清单 $J_t$"],
      hiddenFrom: ["保密披露规则 $\\Theta$ 与电网内部调度明细"]
    },
    {
      id: "calc",
      name: "核算机构",
      sub: "国家气候战略中心 · F_{1}–F_{6} 与 ZK 证明",
      group: "core",
      x: 616, y: 242, w: 224, h: 86,
      trust: "获准读明文，但可能篡改参数或构造假见证",
      presentWork: "按两部门公布方法测算年度电力排放因子。",
      addedWork: "执行 $F_1\\text{–}F_6$ 明文主干；Phase 1 绑定见证矩阵 $\\witnesscm{\\tilde{\\mathbf Z}_t}$，Phase 2 单挑战聚合验证全部源/结算承诺，生成 $\\Pi_t,\\Pi_{\\rm yr},\\Pi^{\\rm rel}$。",
      seesPlaintext: ["授权全年月报开口 $(\\slotfields_{t,i},\\beta_{t,i})$", "双签结算开口 $(\\mathsf s_k,\\beta_k^{\\rm set})$、矩阵 $\\nodeflows$、$E_{\\rm trade}$ 与规则 $\\Theta$"],
      hiddenFrom: ["无法篡改已登记的签名承诺，亦无法绕过 21 组 ZK 约束伪造因子或细表"]
    },
    {
      id: "audit",
      name: "省级生态部门与核查/审计方",
      sub: "支线 F_{aud} · 热耗报警 / 抽检复测",
      group: "audit",
      x: 306, y: 478, w: 212, h: 72,
      trust: "现场复测留样与保密复算抽检概率",
      presentWork: "管理辖区企业名录，组织现场核查与留样复测。",
      addedWork: "事前登记抽检概率 3 维 Pedersen 承诺 $P^{\\pi}_{t,u}$，基于联合种子 $\\mathit{seed}_t$ 生成证明 $\\Pi^{\\rm sel}_t$；现场凭单条 $\\pedopen$ 验真并复测留样。",
      seesPlaintext: ["辖区热耗报警、量化抽检概率 $q_{u,t}$ 与盐 $\\probsalt_{u,t}$", "被抽中机组的单槽开口与留样复测数据"],
      hiddenFrom: ["非抽中机组的现场隐私与非辖区全局明细"]
    },
    {
      id: "traders",
      name: "跨省结算买方 / 卖方",
      sub: "813 条双边结算台账 (a_{k},b_{k},t_{k},Q_{k})",
      group: "grid",
      x: 590, y: 484, w: 186, h: 66,
      trust: "各自持账，不与电网同时三方合谋",
      presentWork: "各自持有同一笔跨省交易结算电量台账 $(a_k,b_k,t_k,Q_k)$。",
      addedWork: "核对一致后以共享致盲 $\\beta_k^{\\rm set}$ 共同生成 3 维 Pedersen 承诺 $P_k^{\\rm set}$，分别以买/卖方身份签名交电网归集。",
      seesPlaintext: ["己方参与的双边结算记录 $(a_k,b_k,t_k,Q_k)$ 与 $\\beta_k^{\\rm set}$"],
      hiddenFrom: ["其他交易方结算明细与发电企业燃料明细"]
    },
    {
      id: "grid",
      name: "电网企业与电力交易机构",
      sub: "31 节点矩阵 F^{node} · 交易量 E_{trade}",
      group: "grid",
      x: 856, y: 404, w: 196, h: 80,
      trust: "电网可能单方虚报送电，受双签结算与年鉴窗口双约束",
      presentWork: "计量上网关口与省际送电量，统计市场化非化石交易电量 $E_{\\rm trade}$。",
      addedWork: "电网归集双签结算清单 $J_S$、登记 $B_S$ 与 31 节点矩阵承诺 $C_M$；交易机构核对各电网统计后签署 $C_{\\rm trade}$。",
      seesPlaintext: ["31 节点净送电矩阵 $\\nodeflows\\in\\mathbb Z_{\\ge 0}^{930}$ 与 $(E_{\\text{蒙东}},E_{\\text{蒙西}})$", "归集的双签结算开口与分类非化石交易量 $E_g$"],
      hiddenFrom: ["发电企业煤耗/热值/含碳量明细与保密披露规则 $\\Theta$"]
    }
  ];

  const PHASES = [
    { id: 1, name: "阶段一：年初登记", steps: [1, 2] },
    { id: 2, name: "阶段二：月度上报与审计", steps: [3, 4, 5, 6] },
    { id: 3, name: "阶段三：年度核算与证明", steps: [7, 8, 9, 10] },
    { id: 4, name: "阶段四：发布与公众核验", steps: [11, 12] }
  ];

  const STEPS = [
    {
      step: 1, phase: 1, short: "签发规范",
      title: "发布部门签发年度规范、承诺配置与披露规则承诺",
      summary: "两部门固定可执行计算规范 $v$ 与群配置 $\\sigma$，并对保密披露规则 $\\Theta=\\policytuple$ 生成 3 维 Pedersen 承诺 $C_\\Theta$ 写入透明日志。",
      edgeIds: ["e1_pub_log", "e1_pub_calc"]
    },
    {
      step: 2, phase: 1, short: "登记名录",
      title: "登记年度应报机组名录与公开统计常量",
      summary: "名录签发单位公布按 $\\operatorname{key}(e_j)$ 严格递增排序的名录 $\\mathcal R$（2,225 单元，固定 $n=4\\,450$ 槽/月）及摘要 $\\rosterdigest,\\capdigest$；统计局/中电联/IEA 提供公开电量与境外因子。",
      edgeIds: ["e2_roster_log", "e2_roster_calc"]
    },
    {
      step: 3, phase: 2, short: "煤样检测",
      title: "检测机构签发煤样实测报告",
      summary: "采用实测含碳模式（$b^{\\rm C}=1$）的机组，由检测机构测定低位热值 $\\NCV$ 与元素碳 $C_{\\rm ar}$，签发绑定样品号、机组 $u$、月份 $t$ 的报告 $\\signedobj{\\text{检测}}{D}$。",
      edgeIds: ["e3_lab_gen"]
    },
    {
      step: 4, phase: 2, short: "企业承诺",
      title: "发电企业逐槽签发 15 维 Pedersen 承诺并交开口",
      summary: "发电企业对各槽 15 维整数向量 $\\slotfields_{t,i}$ 采样 $\\beta_{t,i}\\overset{\\$}{\\leftarrow}\\mathbb Z_{q_{\\mathbb G}}$ 计算 $P_{t,i}$，签署公开清单 $J_{u,t}$，并向平台授权交付明文开口。",
      edgeIds: ["e4_gen_plat_pub", "e4_gen_plat_priv"]
    },
    {
      step: 5, phase: 2, short: "平台回执",
      title: "平台核验开口、登记月度清单并签发双回执",
      summary: "平台逐槽检验 $\\sigverify=1\\land\\pedopen=1$ 后签回受理回执 $U_{u,t}$；月度截止汇总全月清单 $J_t$，登记摘要 $B_t$ 与回执树根 $\\receiptroot_t$，向各机组返包含回执 $I_{u,t}$ 与路径 $\\receiptpath_{u,t}$。",
      edgeIds: ["e5_plat_log", "e5_plat_gen"]
    },
    {
      step: 6, phase: 2, short: "源头抽检",
      title: "审计支线 $F_{\\rm aud}$：先定概率承诺、联合取种与留样复测",
      summary: "省级部门事前登记各机组量化抽检概率承诺 $P^\\pi_{t,u}$；待 $B_t$ 见证后 $\\ge 3$ 家协作方释放 $a_{\\nu,t}$ 算出 $\\mathit{seed}_t$，输出名单证明 $\\Pi^{\\rm sel}_t$ 并现场凭单条 $\\pedopen$ 复测留样。",
      edgeIds: ["e6_log_audit", "e6_audit_gen", "e6_audit_log"]
    },
    {
      step: 7, phase: 3, short: "明文入算",
      title: "平台交付授权月报开口，执行月度 $F_1\\text{–}F_2$ 与证明 $\\Pi_t$",
      summary: "核算机构读取全年月报开口，在 Phase 1 固定见证矩阵 $\\witnesscm{\\tilde{\\mathbf Z}_t}$ 后派生单挑战 $r_t$，一次性验证唯一 16 基点 Pedersen 等式，输出 $\\Pi_t$ 与同态承诺 $H_t, H_t^{\\rm grp}$。",
      edgeIds: ["e7_plat_calc", "e7_calc_log_m"]
    },
    {
      step: 8, phase: 3, short: "双签结算",
      title: "跨省买卖双方双签 3 维结算承诺 $P_k^{\\rm set}$",
      summary: "买卖双方核对 $(a_k,b_k,t_k,Q_k)$ 后以共享盲因子 $\\beta_k^{\\rm set}$ 生成 3 维 Pedersen 承诺 $P_k^{\\rm set}$ 并分别签名，由电网归集清单 $J_S$，防止电网单方虚报送电量。",
      edgeIds: ["e8_traders_grid"]
    },
    {
      step: 9, phase: 3, short: "电网矩阵",
      title: "电网与交易机构登记矩阵/交易承诺并交付授权开口",
      summary: "电网登记双签清单摘要 $B_S$ 与 31 节点送电矩阵承诺 $C_M$，交易机构登记 $C_{\\rm trade}$；同时向核算机构授权交付矩阵、结算与交易明文开口。",
      edgeIds: ["e9_grid_log", "e9_grid_calc"]
    },
    {
      step: 10, phase: 3, short: "年度证明",
      title: "跨月同态群加，执行 $F_3\\text{–}F_6$ 生成 $\\Pi_{\\rm yr}$ 与 $\\Pi^{\\rm rel}$",
      summary: "12 期承诺公开群加得 $H_{\\rm yr}=\\sum H_t$ 与 $C_{\\rm grp}=\\sum H_t^{\\rm grp}$；年度电路递归验 12 份 $\\Pi_t$、聚合验 813 条结算、验 M-矩阵残差与四位舍入；披露电路单次打开 $C_{\\rm grp}$ 验上下替代表。",
      edgeIds: ["e10_calc_pub", "e10_calc_log"]
    },
    {
      step: 11, phase: 4, short: "联合发布",
      title: "两部门发布 40 个四位因子、公开细表与完整核验包",
      summary: "发布部门确认发布包摘要 $\\pkgdigest$ 已写入见证日志，正式公开 40 个四位因子 $\\mathbf f$、经保护的分组细表 $\\pubtable$、公开承诺清单 $J_t, J_S$ 与 14 份零知识证明。",
      edgeIds: ["e11_pub_public"]
    },
    {
      step: 12, phase: 4, short: "公众核验",
      title: "外部使用方零明文端到端验收并采用因子",
      summary: "公众核验 $\\ge 3$ 方联署日志头 $\\mathrm{STH}_h$，本地重建验证数据 $\\widehat{\\mathsf{vd}}_{\\mathcal C}$，独立算 $P_t^\\star, H_{\\rm yr}, C_{\\rm grp}, P_S^\\star$ 并调用 $\\zkverify$ 验收 14 份证明，全过程零明文接触。",
      edgeIds: ["e12_log_public"]
    }
  ];

  // 连线（svgLabel 用于 SVG 胶囊，payload/verify/threat 全用标准 LaTeX 由 KaTeX 渲染）
  const EDGES = [
    {
      id: "e1_pub_log", step: 1, from: "publisher", to: "log", channel: "public",
      svgText: "登记 v, σ, C_{Θ}", bend: -72, labelDy: -6,
      labelTex: "登记 $v, \\sigma, C_\\Theta$",
      messageTex: "$$(v,\\; \\sigma,\\; C_\\Theta = \\beta_\\Theta G_0 + \\kappa G_1 + \\eta_{\\rm prot} G_2 + \\eta_{\\rm rel} G_3,\\; \\kappa_{\\max},\\; \\eta_{\\rm prot}^{\\min},\\; \\eta_{\\rm rel}^{\\min},\\; \\eta_{\\max})$$",
      verifyTex: "$\\sigverify(\\orgpk{\\text{发}}, m_e, s) = 1$；日志运营方追加叶 $\\bytehash(\\mathtt{0x00}\\mathbin\\| m_e)$ 并由 $\\ge 3$ 方联署 $\\mathrm{STH}_h$。",
      visibility: "公开写入透明日志；因 Pedersen 完美隐藏性，公众仅见政策界限而不知精确百分比 $\\Theta$。",
      threat: "防事后修改计算规范或临时放宽披露保护门槛。",
      constraints: ["D2"]
    },
    {
      id: "e1_pub_calc", step: 1, from: "publisher", to: "calc", channel: "private",
      svgText: "授权 Θ 明文与开口", bend: 24,
      labelTex: "授权 $\\Theta$ 明文与开口",
      messageTex: "$$(\\Theta = (\\kappa,\\eta_{\\rm prot},\\eta_{\\rm rel}),\\; \\beta_\\Theta \\in \\mathbb Z_{q_{\\mathbb G}})$$",
      verifyTex: "$\\pedopen(C_\\Theta, \\Theta, \\beta_\\Theta) = 1 \\land \\kappa\\le\\kappa_{\\max} \\land \\eta_{\\rm prot}\\ge\\eta_{\\rm prot}^{\\min} \\land \\eta_{\\rm rel}\\ge\\eta_{\\rm rel}^{\\min}$。",
      visibility: "仅发布部门与获授权核算机构持有，作为披露电路 $\\Pi^{\\rm rel}$ 的私密见证。",
      threat: "隐藏敏感格精确判定参数，防止外部按边界参数定向构造推断攻击。",
      constraints: ["D2", "D3"]
    },
    {
      id: "e2_roster_log", step: 2, from: "roster", to: "log", channel: "public",
      svgText: "登记 h_{R}, h_{cap}", bend: 0,
      labelTex: "登记 $\\rosterdigest, \\capdigest$",
      messageTex: "$$\\mathcal R = (e_j)_{j=0}^{|\\mathcal R|-1},\\; e_j = (\\mathit{id}_j, a_j, \\mathit{mask}_j, \\mathit{cap}_j, m_{j,0}, m_{j,1}),\\; \\rosterdigest = \\bytehash(\\operatorname{Enc}(\\mathcal R))$$",
      verifyTex: "$\\operatorname{key}(e_j) = (a_j,\\mathit{cap}_j,m_{j,0},m_{j,1},\\mathit{id}_j)$ 严格递增；$n = K|\\mathcal R| = 4\\,450$ 槽/月固化进电路常量列。",
      visibility: "完全公开；核验者本地以 $\\mathcal R$ 重建电路验证数据 $\\widehat{\\mathsf{vd}}_{\\mathcal C}$。",
      threat: "锁定全年应报机组范围，杜绝计算端选择性遗漏高排放机组。",
      constraints: ["M1", "D4"]
    },
    {
      id: "e2_roster_calc", step: 2, from: "roster", to: "calc", channel: "public",
      svgText: "公开电量与境外因子", bend: -16,
      labelTex: "公开电量与境外因子",
      messageTex: "$$(E_p,\\; E_p^{\\rm use},\\; E_{\\rm thermal},\\; E_{\\rm biomass},\\; E^{\\imp}_{k,p},\\; \\EF_k,\\; \\text{年鉴窗口 } Y)$$",
      verifyTex: "作为公开常量固化进年度电路配置 $\\chi_{\\mathcal C}$，外部核验者重建 $\\widehat{\\mathsf{vd}}_{\\rm yr}$ 时逐项比对摘要。",
      visibility: "来自统计局、中电联与 IEA 公开统计，全社会可见。",
      threat: "固定分母总量与跨区/直流年鉴参考窗，制约电网送电矩阵自由度。",
      constraints: ["A4", "A5", "A7"]
    },
    {
      id: "e3_lab_gen", step: 3, from: "lab", to: "gen", channel: "private",
      svgText: "签发检测报告 ⟨D⟩_{检测}", bend: 0,
      labelTex: "签发检测报告 $\\signedobj{\\text{检测}}{D}$",
      messageTex: "$$\\signedobj{\\text{检测}}{D} = (D,\\; \\orgsig{\\text{检测}}{D}),\\quad h_D = \\reporthash(\\orgsig{\\text{检测}}{D}) \\in \\{0,1\\}^{256}$$",
      verifyTex: "$\\sigverify(\\orgpk{\\text{检测}}, D, s) = 1$；$h_D$ 按小端拆为 4 个 64 位整数填入槽向量第 12–15 维，实测模式约束 $h_D \\ne 0$。",
      visibility: "发电企业、授权平台与现场核查方可见；公众仅见经完美隐藏的承诺点 $P_{t,i}$。",
      threat: "绑定留样编号与检测机构数字签名，支持后续现场留样复测追责。",
      constraints: ["M2", "M3"]
    },
    {
      id: "e4_gen_plat_pub", step: 4, from: "gen", to: "platform", channel: "public",
      svgText: "承诺清单 J_{u,t}", bend: -46, labelDy: -8,
      labelTex: "签发承诺清单 $J_{u,t}$",
      messageTex: "$$P_{t,i} = \\beta_{t,i} G_0 + \\sum_{d=1}^{15} z_{t,i,d} G_d,\\quad J_{u,t} = \\signedobj{\\text{企}}{(\\mathit{yr},t,v,\\sigma,\\rosterdigest,u,((i,P_{t,i}))_{i=jK}^{jK+1})}$$",
      verifyTex: "平台与公众均验 $\\sigverify(\\orgpk{\\text{企}}, M_{u,t}, s) = 1$ 及名录槽序归属。",
      visibility: "归集进公开清单 $J_t$；由于 $\\beta_{t,i}\\overset{\\$}{\\leftarrow}\\mathbb Z_{q_{\\mathbb G}}$，每个 $P_{t,i}$ 在群 $\\mathbb G$ 上信息论均匀随机。",
      threat: "绑定企业原始上报承诺，防止企业事后抵赖或平台/核算机构擅自篡改源数据。",
      constraints: ["M4"]
    },
    {
      id: "e4_gen_plat_priv", step: 4, from: "gen", to: "platform", channel: "private",
      svgText: "授权月报开口 (z, β)", bend: 46, labelDy: 10,
      labelTex: "授权月报开口 $(\\slotfields_{t,i}, \\beta_{t,i})$",
      messageTex: "$$\\slotfields_{t,i} = (u, t, s, m, \\FC', \\NCV', b^{\\rm C}, c', \\OF', E'_{\\text{发}}, o, h_D[0..3]) \\in \\mathbb Z_{\\ge 0}^{15},\\; \\beta_{t,i} \\in \\mathbb Z_{q_{\\mathbb G}}$$",
      verifyTex: "平台即时验 $\\pedopen(P_{t,i}, \\slotfields_{t,i}, \\beta_{t,i}) = 1$ 及检测报告签名、业务范围与在运位图。",
      visibility: "严格保密，仅授权碳市场平台（及后续核算机构）持有。",
      threat: "防止企业提交无法打开的垃圾承诺点阻塞后续核算。",
      constraints: ["M1", "M2", "M3", "M4"]
    },
    {
      id: "e5_plat_log", step: 5, from: "platform", to: "log", channel: "proof",
      svgText: "登记 B_{t} 与回执根 r^{rcp}_{t}", bend: -18,
      labelTex: "登记 $B_t$ 与回执树根 $\\receiptroot_t$",
      messageTex: "$$J_t = (J_{u_j,t})_{j=0}^{|\\mathcal R|-1},\\quad B_t = \\bytehash(\\operatorname{Enc}(J_t)),\\quad (\\receiptroot_t, |\\mathcal R|)$$",
      verifyTex: "四方见证机构校验只追加一致性 $\\verifycons(n_{h_0},n_h,r_{h_0},r_h,\\mathcal P^{\\rm con})=1$ 后联署 $\\mathrm{STH}_h$。",
      visibility: "公开锚定于透明日志，作为月度截止时间点与抽检种子的前序依赖。",
      threat: "阻止平台在月度截止后回溯修改全月清单或向不同核验方呈现分叉视图。",
      constraints: ["M4", "A1"]
    },
    {
      id: "e5_plat_gen", step: 5, from: "platform", to: "gen", channel: "proof",
      svgText: "双回执 U_{u,t}, I_{u,t} 与路径", bend: 62,
      labelTex: "双回执 $U_{u,t}, I_{u,t}$ 与路径 $\\receiptpath_{u,t}$",
      messageTex: "$$U_{u,t} = (\\mathit{yr},t,u,\\bytehash(\\operatorname{Enc}(J_{u,t}))),\\quad I_{u,t} = (\\mathit{yr},t,u,B_t,(i,P_{t,i}),n,\\mathrm{period}_t)$$",
      verifyTex: "$\\verifyinc(\\bytehash(\\mathtt{0x00}\\mathbin\\| a^{\\rm rcp}_{u,t}), j, |\\mathcal R|, \\receiptpath_{u,t}, \\receiptroot_t) = 1$。",
      visibility: "交付对应发电企业独立自查入账完整性。",
      threat: "防平台漏收或偷换企业承诺点：若未入账，企业凭签名受理回执 $U_{u,t}$ 即可向监管举证。",
      constraints: ["电路外不可否认与完整性机制"]
    },
    {
      id: "e6_log_audit", step: 6, from: "log", to: "audit", channel: "proof",
      svgText: "联合取种 ω_{t}, seed_{t}", bend: 24,
      labelTex: "联合释放种子 $\\omega_t, \\mathit{seed}_t$",
      messageTex: "$$\\omega_t = \\bytehash(\\Vert_{\\nu\\in\\mathcal W_t} a_{\\nu,t}),\\quad \\mathit{seed}_t = \\bytehash(B_t \\mathbin\\| \\omega_t)\\quad (|\\mathcal W_t|\\ge 3)$$",
      verifyTex: "核验每个协作方前期承诺揭示与 $B_t$ 先后顺序：月报先定，随机数后揭示。",
      visibility: "完全公开，任何第三方均可独立重算当期 $\\mathit{seed}_t$。",
      threat: "防止企业提前获知抽检名单，亦防止监管方在看到月报后事后操纵抽检名单。",
      constraints: ["S1", "S2", "S3"]
    },
    {
      id: "e6_audit_gen", step: 6, from: "audit", to: "gen", channel: "private",
      svgText: "单条开口验真与留样复测", bend: 14,
      labelTex: "单条开口验真与留样复测",
      messageTex: "$$\\text{对抽中机组 } u\\in L_t:\\; \\pedopen(P_{t,i}, \\slotfields_{t,i}, \\beta_{t,i}) = 1,\\quad h_{u,t} = \\frac{\\FC\\cdot\\NCV}{E_{\\text{发}}}$$",
      verifyTex: "现场核对原始台账、关口电量平衡 $\\sum E_{{\\text{发}},u}+E_{\\text{下网}}=E_{\\text{上网}}+E_{\\text{厂用}}+E_{\\text{损耗}}$ 与留样复测值。",
      visibility: "仅对入选名单 $L_t$ 机组实施，不触碰其余未抽中企业隐私。",
      threat: "补齐密码学边界之外的实物煤耗与煤质真实性约束（未报警少报上限 1.6%–2.4%）。",
      constraints: ["物理审计支线 F_aud"]
    },
    {
      id: "e6_audit_log", step: 6, from: "audit", to: "log", channel: "public",
      svgText: "概率承诺 B_{π,t} 与证明 Π^{sel}_{t}", bend: -26,
      labelTex: "概率清单 $B_{\\pi,t}$ 与名单证明 $\\Pi^{\\rm sel}_t$",
      messageTex: "$$P^\\pi_{t,u} = \\beta^\\pi_{t,u} G_0 + u G_1 + q_{u,t} G_2 + \\probsalt_{u,t} G_3,\\quad \\mathsf x_t^{\\rm sel} = (\\mathit{seed}_t, B_{\\pi,t}, r_{\\pi,t}, P^{\\pi\\star}_t, \\listdigest_t, |L_t|, \\mathrm{period}_t)$$",
      verifyTex: "外部使用方逐月验收 $\\zkverify(\\mathsf{vd}^{\\rm sel}_t, \\mathsf x_t^{\\rm sel}, \\Pi^{\\rm sel}_t) = 1$（全年 12 份）。",
      visibility: "抽检概率 $q_{u,t}$ 保密，名单 $L_t$ 与零知识证明公开。",
      threat: "防监管方泄露高风险机组重点稽查概率或偏袒跳过已中签企业。",
      constraints: ["S1", "S2", "S3"]
    },
    {
      id: "e7_plat_calc", step: 7, from: "platform", to: "calc", channel: "private",
      svgText: "交付月报开口", bend: 0, labelDy: -18,
      labelTex: "授权交付全年月报开口",
      messageTex: "$$\\tilde{\\mathbf Z}_t = (\\tilde{\\slotfields}_{t,i})_{i=0}^{n-1} \\in \\mathbb Z_{\\ge 0}^{n\\times 15},\\quad (\\beta_{t,i})_{i=0}^{n-1} \\in \\mathbb Z_{q_{\\mathbb G}}^n$$",
      verifyTex: "Phase 1 先将 $\\tilde{\\mathbf Z}_t$ 固定为 $\\witnesscm{\\tilde{\\mathbf Z}_t}$，再经 $r_t$ 验证聚合等式并同步计算 $S_{t,i}, S_{t,a}, \\mathbf V_t$。",
      visibility: "严格在授权计算域内流转，不向公众暴露任何企业槽明文。",
      threat: "防止核算机构在明文侧偷换数据（任何单槽 $\\Delta\\ne 0$ 以概率 $\\ge 1 - (n-1)/q_{\\mathbb G}$ 导致聚合失败）。",
      constraints: ["M1", "M2", "M3", "M4", "M5", "M6"]
    },
    {
      id: "e7_calc_log_m", step: 7, from: "calc", to: "log", channel: "proof",
      svgText: "月证 Π_{t} 与承诺 H_{t}, H_{t}^{grp}", bend: 16,
      labelTex: "月证 $\\Pi_t$ 与同态承诺 $H_t, H_t^{\\rm grp}$",
      messageTex: "$$H_t = \\beta_t^{\\rm area} G_0 + \\sum_{a=1}^{31} S_{t,a} G_a^{\\rm area},\\quad H_t^{\\rm grp} = \\pedcommit(\\mathbf V_t; \\beta_t^{\\rm mgrp})$$",
      verifyTex: "月度电路验证 16 基点等式 $P_t^\\star = \\beta_t^\\star G_0 + \\sum_{d=1}^{15} z_{t,d}^\\star G_d$（$P_t^\\star=\\sum r_t^i P_{t,i}$）。",
      visibility: "承诺与月证公开；12 个月度承诺后续在公开侧直接群加汇总。",
      threat: "以单条群等式替代 $2n-1$ 次电路内哈希，零泄密输出月度中间汇总。",
      constraints: ["M4", "M5", "M6"]
    },
    {
      id: "e8_traders_grid", step: 8, from: "traders", to: "grid", channel: "public",
      svgText: "双签 3 维承诺 P_{k}^{set}", bend: 18,
      labelTex: "双签 3 维结算承诺 $P_k^{\\rm set}$",
      messageTex: "$$P_k^{\\rm set} = \\beta_k^{\\rm set} G_0 + (32\\,\\mathsf{idx}(a_k)+\\mathsf{idx}(b_k)) G_1 + t_k G_2 + \\operatorname{Enc}_{10}(Q_k) G_3$$",
      verifyTex: "买卖双方分别对 $(\\text{买/卖方}, P_k^{\\rm set})$ 签名，电网归集清单 $J_S$；年度电路以单挑战 $r_{\\rm set}$ 聚为 1 条 4 基点等式。",
      visibility: "双签承诺清单 $J_S$ 公开；单笔结算电量 $Q_k$ 保密。",
      threat: "消除电网单方虚报省际净送电空间（无结算约束时北京因子可被压低 $0.15\\,\\mathrm{kgCO_2/kWh}$）。",
      constraints: ["A3"]
    },
    {
      id: "e9_grid_log", step: 9, from: "grid", to: "log", channel: "public",
      svgText: "登记 B_{S}, C_{M}, C_{trade}", bend: 58,
      labelTex: "登记 $B_S, C_M, C_{\\rm trade}$",
      messageTex: "$$B_S = \\bytehash(\\operatorname{Enc}(J_S)),\\quad C_M = \\pedcommit(\\operatorname{vec}(\\nodeflows), E_{\\text{蒙东}}, E_{\\text{蒙西}}; \\beta_M),\\quad C_{\\rm trade} = \\pedcommit(\\operatorname{Enc}_{10}(E_{\\rm trade}); \\beta_{\\rm tr})$$",
      verifyTex: "公开写入透明日志；其中 $C_M$ 绑定 932 维向量（930 非对角节点流 + 蒙东/蒙西发电量），采用定宽分块/IPA 承诺。",
      visibility: "仅公开承诺与清单摘要，省际精确送电拓扑 $\\nodeflows$ 保持保密。",
      threat: "防止电网在提交后随核算结果动态调整送电矩阵。",
      constraints: ["A3", "A4"]
    },
    {
      id: "e9_grid_calc", step: 9, from: "grid", to: "calc", channel: "private",
      svgText: "授权矩阵 F^{node}、结算与 E_{trade} 开口", bend: -16,
      labelTex: "授权矩阵 $\\nodeflows$、结算与 $E_{\\rm trade}$ 开口",
      messageTex: "$$((\\mathsf s_k, \\beta_k^{\\rm set})_{k=0}^{812},\\; (\\nodeflows, E_{\\text{蒙东}}, E_{\\text{蒙西}}, \\beta_M),\\; (E_{\\rm trade}, \\beta_{\\rm tr}))$$",
      verifyTex: "核对 $F_{ab} F_{ba}=0$、$F_{ab}-F_{ba}=Q_{ab}-Q_{ba}$、$E_{\\text{蒙东}}+E_{\\text{蒙西}}=E_{\\text{内蒙古}}$ 及年鉴公开窗口。",
      visibility: "仅授权核算机构用于 $F_3\\text{–}F_5$ 计算与生成 $\\Pi_{\\rm yr}$。",
      threat: "确保联立方程系数矩阵 $\\mathbf A = \\operatorname{diag}(\\mathbf D) - \\mathbf N$ 与双签结算净额严格一致。",
      constraints: ["A3", "A4", "A5", "A6", "A7"]
    },
    {
      id: "e10_calc_pub", step: 10, from: "calc", to: "publisher", channel: "proof",
      svgText: "交付 40 因子 f、细表 T_{pub} 与证明", bend: -32,
      labelTex: "交付 40 因子 $\\mathbf f$、细表 $\\pubtable$ 与证明",
      messageTex: "$$(\\mathbf f \\in \\mathbb Q^{40},\\; \\pubtable,\\; \\Pi_{\\rm yr},\\; \\Pi^{\\rm rel})$$",
      verifyTex: "满足残差界 $|\\psi_j|+\\gamma_j\\le T s_j$、四位舍入格 $[f_j-\\delta,f_j+\\delta)$ 及全部敏感格上下替代表 $Y^-, Y^+$ 可行性。",
      visibility: "两部门核准后组装年度发布包清单 $\\pkgmanifest$。",
      threat: "若任一因子跨舍入边界则升高精度档重证；若细表保护宽度不可行则终止细表发布。",
      constraints: ["A1–A7", "D1–D5"]
    },
    {
      id: "e10_calc_log", step: 10, from: "calc", to: "log", channel: "proof",
      svgText: "同态 H_{yr}, C_{grp} 与摘要 h_{pkg}", bend: -22,
      labelTex: "同态 $H_{\\rm yr}, C_{\\rm grp}$ 与摘要 $\\pkgdigest$",
      messageTex: "$$H_{\\rm yr} = \\sum_{t=1}^{12} H_t,\\quad C_{\\rm grp} = \\sum_{t=1}^{12} H_t^{\\rm grp},\\quad \\pkgdigest = \\bytehash(\\operatorname{Enc}(\\pkgmanifest))$$",
      verifyTex: "跨月群加在椭圆曲线群 $\\mathbb G$ 上公开可重算；$\\pkgdigest$ 经四方见证锚定最终发布包。",
      visibility: "完全公开，连接年度电路 $\\Pi_{\\rm yr}$ 与披露电路 $\\Pi^{\\rm rel}$ 的同一份年度分组数据。",
      threat: "确保披露细表 $\\pubtable$ 与 40 个发布因子 $\\mathbf f$ 来自完全一致的 12 个月底层排放数据。",
      constraints: ["A2", "D1"]
    },
    {
      id: "e11_pub_public", step: 11, from: "publisher", to: "public", channel: "public",
      svgText: "公开发布 f, T_{pub}, J_{t}, J_{S} 与 14 份证明", bend: -82, labelDy: -4,
      labelTex: "公开发布 $\\mathbf f, \\pubtable, J_t, J_S$ 与 14 份证明",
      messageTex: "$$\\text{ReleasePkg} = (\\pkgmanifest,\\; \\mathbf f,\\; \\pubtable,\\; (J_t)_{t=1}^{12},\\; J_S,\\; \\Pi_{\\rm yr},\\; \\Pi^{\\rm rel},\\; (L_t,\\Pi^{\\rm sel}_t)_{t=1}^{12})$$",
      verifyTex: "核对逐文件摘要与 $\\pkgdigest$ 一致；所有企业签名与买卖双签公开可查。",
      visibility: "完全对社会公开，不含任何单厂燃料量、单笔结算或精确送电矩阵。",
      threat: "使外部使用方在不触碰商业机密前提下获得可数学验证的碳排放因子。",
      constraints: ["端到端公开核验包"]
    },
    {
      id: "e12_log_public", step: 12, from: "log", to: "public", channel: "proof",
      svgText: "日志头 STH_{h} 与一致性/包含路径", bend: 0,
      labelTex: "见证日志头 $\\mathrm{STH}_h$ 与一致性路径",
      messageTex: "$$\\zkverify(\\mathsf{vd}_{\\rm yr},\\annualpub,\\Pi_{\\rm yr}) = 1 \\;\\land\\; \\zkverify(\\mathsf{vd}_{\\rm rel},\\mathsf x_{\\rm rel},\\Pi^{\\rm rel}) = 1 \\;\\land\\; \\bigwedge_{t=1}^{12}\\zkverify(\\mathsf{vd}^{\\rm sel}_t,\\mathsf x^{\\rm sel}_t,\\Pi^{\\rm sel}_t) = 1$$",
      verifyTex: "验 $|\\mathcal S_h|\\ge 3$ 见证联署 $\\to$ 重建 $\\widehat{\\mathsf{vd}}_{\\mathcal C}$ $\\to$ 重算 $P_t^\\star, H_{\\rm yr}, C_{\\rm grp}, P_S^\\star$ $\\to$ 验收 14 份证明。",
      visibility: "公众离线即可完成全量密码学验收，验收通过后计算 $\\Em_{\\text{购电}} = E_{\\text{购电}}\\cdot\\EF_{\\text{用电}}$。",
      threat: "端到端闭合计算可信缺口，无需信任单一核算机构或平台诚实。",
      constraints: ["A1–A7", "D1–D5", "S1–S3"]
    }
  ];

  const ROLE_FILTERS = [
    { id: "all", label: "全局视角", focusActors: null },
    { id: "gen", label: "发电企业视角", focusActors: ["gen", "lab", "platform", "audit", "roster"] },
    { id: "platform", label: "碳市场平台视角", focusActors: ["platform", "gen", "lab", "log", "calc"] },
    { id: "calc", label: "核算机构视角", focusActors: ["calc", "platform", "grid", "publisher", "roster", "log"] },
    { id: "public", label: "外部公众视角", focusActors: ["public", "publisher", "log", "roster"] }
  ];

  // 3. 21 组零知识约束（全量标准 LaTeX + 电路公开输入/私密见证签名）
  const CIRCUIT_IO = {
    F1: {
      name: "月度电路 $\\Pi_t$（M1–M6）",
      pub: "$\\mathsf x_t = (\\mathrm{period}_t, v, \\sigma, \\rosterdigest, B_t, r_t, P_t^\\star, H_t, H_t^{\\rm grp})$",
      wit: "$\\mathsf w_t = (\\tilde{\\mathbf Z}_t\\in\\mathbb Z^{n\\times 15},\\; \\beta_t^\\star,\\; \\beta_t^{\\rm area},\\; \\beta_t^{\\rm mgrp})$"
    },
    F2: {
      name: "月度 $\\Pi_t$（M5–M6）→ 年度 $\\Pi_{\\rm yr}$（A1–A2）",
      pub: "$H_{\\rm yr}=\\sum_{t=1}^{12} H_t,\\; C_{\\rm grp}=\\sum_{t=1}^{12} H_t^{\\rm grp}$",
      wit: "$\\beta_{\\rm yr}^{\\rm area}=\\sum_{t=1}^{12}\\beta_t^{\\rm area},\\; (S_a^{\\rm yr})_{a=1}^{31},\\; e_a$"
    },
    F3: {
      name: "年度电路 $\\Pi_{\\rm yr}$（A3–A4）",
      pub: "$B_S,\\; r_{\\rm set},\\; P_S^\\star,\\; C_M,\\; C_{\\rm trade},\\; \\text{年鉴公开常量 } E_p, E^{\\imp}_{k,p}, Y$",
      wit: "$(\\tilde{\\mathsf s}_k)_{k=0}^{812},\\; \\beta_S^\\star,\\; \\nodeflows\\in\\mathbb Z_{\\ge 0}^{930},\\; E_{\\text{蒙东}}, E_{\\text{蒙西}},\\; E_{\\rm trade}$"
    },
    F4: {
      name: "年度电路 $\\Pi_{\\rm yr}$（A5 矩阵构造）",
      pub: "$\\mathbf f\\in\\mathbb Q^{40},\\; E_p,\\; E_p^{\\rm use},\\; E^{\\imp}_{k,p},\\; \\EF_k$",
      wit: "$\\hat{\\mathbf x}^{\\rm reg}\\in\\mathbb Q^7,\\; \\hat{\\mathbf x}^{\\rm prov}\\in\\mathbb Q^{30},\\; R_p$"
    },
    F5: {
      name: "年度电路 $\\Pi_{\\rm yr}$（A5 残差 · A6 · A7）",
      pub: "$\\mathbf f = (\\EF_n,\\EF_{\\rm residual},\\EF_{\\rm fossil},\\mathbf f^{\\rm reg},\\mathbf f^{\\rm prov}),\\; (T_r, T_p, u_{\\rm Em})$",
      wit: "$\\hat{\\mathbf x},\\; \\bm\\psi = \\mathbf A\\hat{\\mathbf x}-\\hat{\\mathbf c},\\; s_j = D_j - \\sum_{l\\ne j} N_{jl}$"
    },
    F6: {
      name: "统计披露电路 $\\Pi^{\\rm rel}$（D1–D5）",
      pub: "$\\mathsf x_{\\rm rel} = (\\mathit{yr}, v, \\sigma, C_{\\rm grp}, \\mathbf f, C_\\Theta, \\pubtable, N_{\\min}, \\kappa_{\\max}, \\eta_{\\rm prot}^{\\min}, \\eta_{\\rm rel}^{\\min}, \\eta_{\\max})$",
      wit: "$\\mathbf V_{\\rm yr},\\; \\beta_{\\rm yr}^{\\rm grp},\\; \\Theta,\\; \\beta_\\Theta,\\; (b_c^{\\rm sup}, W_{c,d}, Y^-_{c,d}, Y^+_{c,d})$"
    },
    Faud: {
      name: "月度抽检名单电路 $\\Pi^{\\rm sel}_t$（S1–S3）",
      pub: "$\\mathsf x_t^{\\rm sel} = (\\mathit{seed}_t, B_{\\pi,t}, r_{\\pi,t}, P^{\\pi\\star}_t, \\listdigest_t, |L_t|, \\mathrm{period}_t)$",
      wit: "$(u, q_{u,t}, \\probsalt_{u,t})_{u\\in\\mathcal R},\\; \\beta^{\\pi\\star}_t,\\; (b_u)_{u\\in\\mathcal R}$"
    }
  };

  const CONSTRAINTS = {
    F1: [
      {
        id: "M1", circuit: "月度 $\\Pi_t$",
        title: "名录定位与固定槽序（固化公开常量列）",
        math: "(u_i, t_i, s_i) = (u_j, t, s),\\quad m_i = m_{j,s} + 15\\cdot\\mathbf 1\\{m_{j,s}=0\\}",
        desc: "年度名录 $\\mathcal R$ 固化为电路常量列，$j=\\lfloor i/2\\rfloor,\\ s=i\\bmod 2$；真实燃料码 $1\\text{–}4$ 严格递增，占位码 $15$ 置末。"
      },
      {
        id: "M2", circuit: "月度 $\\Pi_t$",
        title: "15 维位宽范围检查与在运/停运/占位规则",
        math: "A_{j,t}=0 \\Rightarrow \\FC'_i=E'_{{\\text{发}},i}=0;\\quad o_{j,0}=\\mathbf 1\\bigl\\{A_{j,t}=1\\land\\textstyle\\sum_s\\FC'_{j,s}=0\\bigr\\}",
        desc: "逐坐标约束位宽 $(20,4,1,4,36,20,1,17,14,36,1,64^4)$；非首槽 $E'_{\\text{发}}=o=0$；占位槽第 5–11 坐标全零。"
      },
      {
        id: "M3", circuit: "月度 $\\Pi_t$",
        title: "双模式含碳量统一整数化",
        math: "b_i(b_i-1)=0,\\quad z_i^{\\rm C}=(1-b_i)\\NCV'_i c'_i + b_i\\cdot 10^5 c'_i",
        desc: "缺省模式强制 $c'_i=\\mathsf{DefaultCarbon}_v(m_i)$；实测模式强制检测报告签名摘要 $h_{D,i}\\ne 0$。"
      },
      {
        id: "M4", circuit: "月度 $\\Pi_t$",
        title: "两阶段 Pedersen 聚合一次性源承诺验证",
        math: "z_{t,d}^\\star = \\sum_{i=0}^{n-1} r_t^i \\tilde z_{t,i,d} \\pmod{q_{\\mathbb G}},\\quad P_t^\\star = \\beta_t^\\star G_0 + \\sum_{d=1}^{15} z_{t,d}^\\star G_d",
        desc: "Phase 1 绑定见证矩阵 $\\witnesscm{\\tilde{\\mathbf Z}_t}$，Phase 2 读入单挑战 $r_t$，全月仅验唯一 1 条 16 基点等式，电路内 0 哈希。"
      }
    ],
    F2: [
      {
        id: "M5", circuit: "月度 $\\Pi_t$",
        title: "254 位原生域排放计算与 31 地区承诺",
        math: "S_{t,i}=44\\,\\FC'_i\\,\\OF'_i\\,z_i^{\\rm C}<2^{93},\\quad H_t = \\beta_t^{\\rm area}G_0 + \\sum_{a=1}^{31} S_{t,a} G_a^{\\rm area}",
        desc: "在约 254 位标量域原生完成三项连乘（免多肢拆分），累加 31 节点月度排放并输出同态承诺 $H_t$。"
      },
      {
        id: "M6", circuit: "月度 $\\Pi_t$",
        title: "月度披露分组向量承诺（约 9,223 维）",
        math: "H_t^{\\rm grp} = \\pedcommit(\\mathbf V_t;\\,\\beta_t^{\\rm mgrp}),\\quad \\mathbf V_t=\\bigl((Q'_{t,i},\\FC'_{t,i})_{i=0}^{n-1},\\,(\\textstyle\\sum_{g(i)=g} S_{t,i})_g\\bigr)",
        desc: "同步承诺逐槽热量/燃料与分组排放向量（采用定宽分块或 IPA 向量承诺），支持跨月直接线性叠加。"
      },
      {
        id: "A1", circuit: "年度 $\\Pi_{\\rm yr}$",
        title: "递归验证 12 份月度证明",
        math: "\\forall t\\in\\{1,\\dots,12\\}:\\; \\zkverify(\\mathsf{vd}_t,\\mathsf x_t,\\Pi_t)=1\\land \\mathsf x_t[\\mathrm{period}]=100\\mathit{yr}+t",
        desc: "核对全年 12 个月各一次且规范 $v$、配置 $\\sigma$、名录摘要 $\\rosterdigest$ 与公开承诺点逐月绑定一致。"
      },
      {
        id: "A2", circuit: "年度 $\\Pi_{\\rm yr}$",
        title: "跨月加法同态汇总与年度半进位取整",
        math: "H_{\\rm yr}=\\sum_{t=1}^{12} H_t,\\; C_{\\rm grp}=\\sum_{t=1}^{12} H_t^{\\rm grp};\\quad D_{\\rm Em}(2e-1)\\le 2S^{\\rm yr}<D_{\\rm Em}(2e+1)",
        desc: "年度电路仅一次性打开 31 维 $H_{\\rm yr}$（$S_a^{\\rm yr}<2^{109}$ 无模回绕）并校验半进位取整，免打开 $C_{\\rm grp}$。"
      }
    ],
    F3: [
      {
        id: "A3", circuit: "年度 $\\Pi_{\\rm yr}$",
        title: "双签结算 3 维 Pedersen 聚合与净送电互补",
        math: "P_S^\\star=\\beta_S^\\star G_0+\\sum_{d=1}^3 s_d^\\star G_d;\\quad F_{ab},F_{ba}\\ge 0,\\; F_{ab}F_{ba}=0,\\; F_{ab}-F_{ba}=Q_{ab}-Q_{ba}",
        desc: "单挑战 $r_{\\rm set}$ 将 813 条双签结算聚为唯一 1 条 4 基点等式，将省际净送电严格锚定于买卖双签台账。"
      },
      {
        id: "A4", circuit: "年度 $\\Pi_{\\rm yr}$",
        title: "矩阵/交易承诺打开与年鉴公开窗口",
        math: "E_{\\text{蒙东}}+E_{\\text{蒙西}}=E_{\\text{内蒙古}},\\quad (1-\\tau)Y \\le G \\le (1+\\tau)Y",
        desc: "打开 932 维矩阵承诺 $C_M$ 与 $C_{\\rm trade}$，核对区域间 $\\pm 2\\%$、跨区直流 $\\pm 8\\%$、区内下界与省级送受上限。"
      }
    ],
    F4: [
      {
        id: "A5 (构造)", circuit: "年度 $\\Pi_{\\rm yr}$",
        title: "确定性空间投影与 M-矩阵构造",
        math: "F_{s\\to r}=\\sum_{\\rho(a)=s,\\rho(b)=r} F^{\\rm node}_{a\\to b},\\quad R_p=\\max\\Bigl(E_p^{\\rm use}-E_p-\\sum_{q\\ne p}F_{q\\to p}-\\sum_k E^{\\imp}_{k,p},\\,0\\Bigr)",
        desc: "构造 $\\mathbf A = \\operatorname{diag}(\\mathbf D) - \\mathbf N$；电路外以高精度求得候选解 $\\hat{\\mathbf x}$，避免电路内执行高成本矩阵求逆。"
      }
    ],
    F5: [
      {
        id: "A5 (残差)", circuit: "年度 $\\Pi_{\\rm yr}$",
        title: "严格对角占优逐行残差误差界",
        math: "s_j = D_j - \\sum_{l\\ne j} N_{jl} > 0,\\quad |\\psi_j| + \\gamma_j \\le T s_j \\;\\Longrightarrow\\; \\|\\hat{\\mathbf x}-\\mathbf x\\|_\\infty \\le T",
        desc: "区域预算 $\\gamma_r=n_r u_{\\rm Em}/2$，省级预算 $\\gamma_p=u_{\\rm Em}+T_r R_p$；仅用一次矩阵向量乘即可严格界定无穷范数误差。"
      },
      {
        id: "A6", circuit: "年度 $\\Pi_{\\rm yr}$",
        title: "37 个省区因子四位舍入格锁定",
        math: "f_j - 0.00005 \\le \\hat x_j - b_j \\le \\hat x_j + b_j < f_j + 0.00005,\\quad 10^4 f_j\\in\\mathbb Z",
        desc: "确认误差区间严格落入唯一四位小数舍入格；跨界时自动回退至高精度档重证。"
      },
      {
        id: "A7", circuit: "年度 $\\Pi_{\\rm yr}$",
        title: "三类全国因子精确整数交叉相乘",
        math: "e = 10^4 f,\\quad D > 0,\\quad (2e-1)D \\le 20\\,000 N < (2e+1)D",
        desc: "以纯整数不等式精确锁定 $\\EF_n$、$\\EF_{\\rm residual}$ 与 $\\EF_{\\rm fossil}$ 四位发布值，零浮点误差。"
      }
    ],
    F6: [
      {
        id: "D1", circuit: "披露 $\\Pi^{\\rm rel}$",
        title: "单次打开同态 $C_{\\rm grp}$ 并重建真实细表",
        math: "C_{\\rm grp}=\\pedcommit(\\mathbf V_{\\rm yr};\\beta_{\\rm yr}^{\\rm grp}),\\quad N_c = \\sum_{i\\in c}\\mathbf 1\\{\\FC_i^{\\rm yr}>0\\}",
        desc: "直接打开跨月群加承诺 $C_{\\rm grp}$，按 $(a,\\mathit{cap},m)$ 累加真实格值并按发布刻度半进位取整，校验边际和。"
      },
      {
        id: "D2", circuit: "披露 $\\Pi^{\\rm rel}$",
        title: "打开保密规则 $C_\\Theta$、三项判敏与强制抑制",
        math: "s_c = \\mathbf 1\\!\\left\\{N_c<N_{\\min}\\lor\\bigvee_d(100y_{1,d}>\\kappa Y_d\\lor 100Y_{{\\rm rest},d}<\\eta_{\\rm prot}y_{1,d})\\right\\},\\quad s_c\\le b_c^{\\rm sup}",
        desc: "校验保密参数 $\\Theta$ 符合公开政策界限，敏感格强制抑制并允许选定互补抑制格。"
      },
      {
        id: "D3", circuit: "披露 $\\Pi^{\\rm rel}$",
        title: "每侧整数保护宽度整除取整约束",
        math: "0\\le 100 d_{\\rm unit}W_1 - a < 100 d_{\\rm unit},\\quad 0\\le W_E H - W_H E < H\\ (H>0)",
        desc: "以线性余数不等式精确约束热量、燃料与排放的最小保护半宽 $W = \\max(W_1, W_2)$。"
      },
      {
        id: "D4", circuit: "披露 $\\Pi^{\\rm rel}$",
        title: "联合省级已发布因子的上下替代表可行性",
        math: "0\\le Y_j^\\pm\\le\\overline Y_j,\\quad Y^-_{c,d}\\le y_{{\\rm pub},c,d}-W_{c,d},\\quad Y^+_{c,d}\\ge y_{{\\rm pub},c,d}+W_{c,d}",
        desc: "电路外求解替代表 $Y^-,Y^+$，电路内验非抑制格不变、边际一致、容量上界与省级排放因子约束，杜绝逆推。"
      },
      {
        id: "D5", circuit: "披露 $\\Pi^{\\rm rel}$",
        title: "公开细表绑定与内部格抑制排放占比上限",
        math: "100\\sum_{c\\in I} b_c^{\\rm sup} E_c \\le \\eta_{\\max}\\sum_{c\\in I} E_c",
        desc: "验证公开细表 $\\pubtable$ 与抑制掩码逐格一致且内部格抑制排放占比不超 $\\eta_{\\max}\\%$（示例 $10\\%$）。"
      }
    ],
    Faud: [
      {
        id: "S1", circuit: "抽检 $\\Pi^{\\rm sel}_t$",
        title: "Pedersen 单挑战聚合验概率开口",
        math: "P^{\\pi\\star}_t = \\beta^{\\pi\\star}_t G_0 + \\sum_{d=1}^3 p_d^\\star G_d,\\quad 0\\le q_{u,t}\\le 10^6",
        desc: "两阶段单挑战 $r_{\\pi,t}$ 一次性验证全体机组的事前抽检概率承诺 $P^\\pi_{t,u}$，保密概率同时防篡改。"
      },
      {
        id: "S2", circuit: "抽检 $\\Pi^{\\rm sel}_t$",
        title: "逐机组伪随机门槛判定",
        math: "r_u = \\mathsf{PRF}_{32}(\\mathit{seed}_t, u, \\probsalt_{u,t}),\\quad T_u = \\lfloor 2^{32} q_{u,t}/10^6\\rfloor,\\quad b_u = \\mathbf 1\\{r_u < T_u\\}",
        desc: "在月报定稿后由公开联合随机种子 $\\mathit{seed}_t$ 确定性地判定每台机组的抽检入选位 $b_u$。"
      },
      {
        id: "S3", circuit: "抽检 $\\Pi^{\\rm sel}_t$",
        title: "绑定入选名单 $L_t$ 与总人数",
        math: "L_t = [u : b_u = 1]_{u\\uparrow},\\quad |L_t| = \\sum_{u\\in\\mathcal R} b_u",
        desc: "证明公开抽检名单 $L_t$ 与电路内阈值判定结果完全一致，无遗漏或偏袒删改。"
      }
    ]
  };

  // 4. F1-F6 基准算例参数
  const DEFAULT_PT = {
    fuelQty: 20000,
    ncv: 20.00,
    carbonMode: 1,
    cAr: 0.6000,
    ccDefault: 33.56,
    ofVal: 0.9800,
    genMWh: 50000,
    heatBaseline: 8.80,
    alarmTau: 12,
    emJiaOther: 79.95688,
    emYi: 15.0,
    emBing: 24.0,
    genJia: 100,
    genYi: 50,
    genBing: 40,
    qJiaToYi: 24,
    qYiToJia: 4,
    qYiToBing: 12,
    qBingToYi: 2,
    qBingToJia: 7,
    qJiaToBing: 2,
    tier: "default",
    sdcTop1Share: 62,
    sdcNUnits: 4,
    sdcNMin: 3,
    sdcKappa: 70,
    sdcEtaProt: 15,
    sdcEtaRel: 10,
    sdcIncludeFactor: true
  };

  // 5. Pedersen 4 槽算例（同 check/run.py）
  const PEDERSEN_FIXTURE = {
    qHex: "40000000000000000000000000000000224698fc0994a8dd8c46eb2100000001",
    coordNames: [
      "u", "t", "s", "m", "\\FC'", "\\NCV'", "b^{\\rm C}", "c'",
      "\\OF'", "E'_{\\text{发}}", "o", "h_D[0]", "h_D[1]", "h_D[2]", "h_D[3]"
    ],
    rows: [
      {
        slot: 0, label: "A 厂 1 号 · 槽 0（实测煤）", isPlaceholder: false,
        fields: [1, 11, 0, 1, 2000000, 20000, 1, 6000, 9800, 50000000, 0, 0x7a319c12, 0x41b02f88, 0x99d401e3, 0x10cf84a5]
      },
      {
        slot: 1, label: "A 厂 1 号 · 槽 1（占位）", isPlaceholder: true,
        fields: [1, 11, 1, 15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      },
      {
        slot: 2, label: "B 厂 2 号 · 槽 0（缺省煤）", isPlaceholder: false,
        fields: [2, 11, 0, 1, 2400, 21000, 0, 33560, 9800, 80000, 0, 0, 0, 0, 0]
      },
      {
        slot: 3, label: "B 厂 2 号 · 槽 1（占位）", isPlaceholder: true,
        fields: [2, 11, 1, 15, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      }
    ],
    monthlyEmissionsKt: [680, 620, 650, 610, 640, 700, 760, 780, 660, 620, 635, 645]
  };

  return {
    PRIMITIVES,
    ACTORS,
    PHASES,
    STEPS,
    EDGES,
    ROLE_FILTERS,
    CIRCUIT_IO,
    CONSTRAINTS,
    DEFAULT_PT,
    PEDERSEN_FIXTURE
  };
})();
