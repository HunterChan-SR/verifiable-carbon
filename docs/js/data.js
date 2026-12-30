/* ==========================================================================
   统一形式化数据模型（与 report_plan v4.8 及两张完整系统结构示意图严格对齐）
   ========================================================================== */
window.VC = window.VC || {};

window.VC.DATA = (function () {
  // 1. 密码学原语记号参考（默认折叠于工作台页头，供按需查阅）
  const PRIMITIVES = [
    {
      title: "Pedersen 向量承诺",
      body: "$\\pedcommit(\\mathbf m;\\beta)=\\beta G_0+\\sum_{d=1}^{L} m_d G_d\\in\\mathbb G$（$q_{\\mathbb G}\\approx 2^{254}$），DL 假设下完美隐藏、计算绑定且线性同态。"
    },
    {
      title: "两阶段单挑战幂次聚合",
      body: "Phase 1 先绑定见证多项式承诺 $\\witnesscm{\\tilde{\\mathbf Z}_t}$，Phase 2 派生单挑战 $r_t$ 并以 $\\lambda_i=r_t^i$ 折叠为唯一 1 条固定基点等式。"
    },
    {
      title: "四类电路与 21 组约束",
      body: "254 位曲线友好标量域：月度 $\\Pi_t$（M1–M6）、年度 $\\Pi_{\\rm yr}$（A1–A7）、披露 $\\Pi^{\\rm rel}$（D1–D5）、抽检 $\\Pi^{\\rm sel}_t$（S1–S3）。"
    },
    {
      title: "电路外日志、修订链与三态核验",
      body: "SHA-256 + Ed25519 + RFC 9162 透明日志（$\\ge 3/4$ 联署），登记 <code>AuditSummary_t</code>、<code>ReleaseStatus</code> 与 <code>table_status</code>；核验器按 <code>ACCEPT_FULL / ACCEPT_FACTORS_ONLY / REJECT</code> 三态输出。"
    }
  ];

  // 2. 参与机构节点（1180 × 700 网格坐标，与两张 PDF 完整结构示意图 1:1 空间对齐）
  //    presentOnly / proposedOnly 用于区分“现行即存在”与“本方案新增显现”节点；同名机构坐标零位移
  const ACTORS = [
    // ---------- Row 0：市场交易层（顶中） ----------
    {
      id: "retailer",
      name: "售电公司",
      shortSub: "批发/零售合同 · 电量对账",
      addedTag: "核对双边结算量 Q_结算",
      group: "market",
      x: 340, y: 16, w: 196, h: 56,
      trust: "市场交易中介（受合同与交易机构双边核对约束）",
      presentWork: "依批发、零售合同向电力用户售电，核对合同电量 $Q_{\\text{合同}}$ 与结算电量 $Q_{\\text{结算}}$。",
      addedWork: "沿用现有市场对账职能，其跨省批发结算台账作为买卖双方生成双签 Pedersen 承诺 $P_k^{\\rm set}$ 的核对依据。",
      seesPlaintext: ["本机构代理的批发/零售合同与结算电量 $Q_{\\text{结算}}$"],
      hiddenFrom: ["发电企业煤耗/煤质明细、其他省际电网矩阵与保密披露规则 $\\Theta$"]
    },
    {
      id: "exchange",
      name: "电力交易机构",
      shortSub: "市场申报 · 成交与结算依据",
      addedTag: "+ C_{trade} & 联署市场化子集 B_{S}",
      group: "market",
      x: 584, y: 16, w: 260, h: 56,
      trust: "信任锚点（经授权核对非化石交易与市场化跨省结算）",
      presentWork: "持交易申报、合同电量与关口计量，向经营主体和电网出具结算依据。",
      addedWork: "汇总全国非化石交易总量 $E_{\\rm trade}=\\sum_g E_g$ 并签发 1 维承诺 $C_{\\rm trade}$；同时对其组织的市场化跨省结算子集 $J_S^{\\rm mkt}\\subseteq J_S$ 联署 $B_S$（非市场化计划潮流另列对账主体，TC-1）。",
      seesPlaintext: ["各电网分类交易电量 $E_g$ 与总量 $E_{\\rm trade}$", "市场化跨省交易成交与结算子集 $J_S^{\\rm mkt}$"],
      hiddenFrom: ["发电企业煤质/煤耗明细与保密披露规则 $\\Theta$"]
    },
    {
      id: "traders",
      name: "跨省结算买卖双方",
      shortSub: "813 条双边台账 (a_k,b_k,t_k,Q_k)",
      addedTag: "+ 双签 P_{k}^{set} & 原件独立异议",
      group: "verifiable",
      proposedOnly: true,
      x: 896, y: 16, w: 266, h: 56,
      trust: "各自持账，不与电网同时三方合谋",
      presentWork: "现行模式下各自持有同一笔跨省交易结算台账，不向核算端提供密码学双签凭证。",
      addedWork: "核对 $(a_k,b_k,t_k,Q_k)$ 后以共享致盲 $\\beta_k^{\\rm set}$ 共同生成并双签 3 维 Pedersen 承诺 $P_k^{\\rm set}$ 交电网归集清单 $J_S$；公示期若发现漏收，任一方仅凭双签原件即可独立向日志发起异议（不依赖电网受理回执，TC-1）。",
      seesPlaintext: ["己方参与的双边结算电量 $(a_k,b_k,t_k,Q_k)$、共享盲因子 $\\beta_k^{\\rm set}$ 与双签原件"],
      hiddenFrom: ["他方交易明细、电厂燃料明细与全国汇总矩阵"]
    },

    // ---------- Row 1：物理电力流主轴（左发电 → 中电网 → 右用户/公众） ----------
    {
      id: "gen",
      name: "各发电企业",
      shortSub: "甲省燃煤 A/B · 乙省水电 C（2,225 单元）",
      addedTag: "+ 15 维 Pedersen 承诺 P_{t,i} & 清单 J_{u,t}",
      group: "generation",
      x: 26, y: 112, w: 254, h: 122,
      trust: "可能少报燃料或虚报煤质（受热耗检测与现场留样复测约束）",
      presentWork: "计量发电量 $E_{\\text{发}}$、关口上网 $E_{\\text{上网}}$ 与分燃料用煤；按表 205-2 分列发电/供热用煤，向统计与碳市场双渠道报送。",
      addedWork: "按年度名录每月为本机组 $K=2$ 个燃料槽生成 15 维整数向量 $\\slotfields_{t,i}$ 与 Pedersen 承诺 $P_{t,i}$，签发清单 $J_{u,t}$；核验平台受理回执 $U_{u,t}$ 与包含回执 $I_{u,t}$。",
      seesPlaintext: ["本企业各槽 15 维明文 $\\slotfields_{t,i}$ 与致盲标量 $\\beta_{t,i}$", "检测报告 $\\signedobj{\\text{检测}}{D}$ 与平台双回执 $(U_{u,t}, I_{u,t}, \\receiptpath_{u,t})$"],
      hiddenFrom: ["其他发电企业明文、省际送电矩阵、抽检保密概率 $q_{u,t}$"],
      sampleTable: [
        { k: "示例机组", v: "甲省 A 厂 · 1 号机组（11 月实测煤）" },
        { k: "发电量 $E_{\\text{发}}$", v: "50,000 MWh（关口上网 94,000 MWh）" },
        { k: "发电用煤 $\\FC$", v: "20,000 t（总煤 24,000 t − 供热 4,000 t）" },
        { k: "热值 / 实测碳", v: "$\\NCV=20.00$ GJ/t · $C_{\\rm ar}=0.6000$ tC/t" },
        { k: "单槽精确排放", v: "$S_{11,0}=5.1744\\times 10^{20}\\Rightarrow 43\\,120\\,\\mathrm{tCO_2}$" }
      ]
    },
    {
      id: "lab",
      name: "检测机构",
      shortSub: "煤样热值 NCV 与元素碳 C_{ar} 测定",
      addedTag: "+ 签名报告 ⟨D⟩_{检测} & 留样复测",
      group: "generation",
      x: 26, y: 242, w: 254, h: 54,
      trust: "可能与电厂合谋（受留样复测与抽检支线约束）",
      presentWork: "测定入炉煤样低位热值 $\\NCV$ 与收到基元素碳含量 $C_{\\rm ar}$ 并出具检测报告。",
      addedWork: "签发绑定样品号、机组 $u$、月份 $t$ 与实测值的数字签名报告 $\\signedobj{\\text{检测}}{D}$，其摘要 $h_D$ 写入槽向量第 12–15 维；受核查方委托复测留样。",
      seesPlaintext: ["受检煤样的热值 $\\NCV$、元素碳 $C_{\\rm ar}$ 与签名报告 $D$"],
      hiddenFrom: ["其他企业月报、全网送电矩阵与全局汇总排放"]
    },
    {
      id: "grid",
      name: "各省级电网",
      shortSub: "省际净送电矩阵 F_{q→p} · 境外净进口 E^{imp}_{k,p}",
      addedTag: "+ C_{M}, B_{S} & 封账显式对账公示",
      group: "grid",
      x: 340, y: 104, w: 504, h: 200,
      trust: "电网可能单方虚报或漏记送电，受三层对账闭环与年鉴窗口约束",
      presentWork: "计量上网关口与省际送电量（甲/乙送端 → 丙/丁受端及境外净进口），统计各电网公司市场化非化石电量 $E_g$。",
      addedWork: "归集双签清单 $J_S$ 并公示对账，由应对账主体向日志登记显式对账确认 $\\mathsf{recon}\\in\\{\\mathtt{ZERO\\_DIFF},\\mathtt{OPEN\\_DIFF}\\}$；签署 31 节点矩阵承诺 $C_M$ 与摘要 $B_S$ 并向核算机构授权交付开口（TC-1）。",
      seesPlaintext: ["31 节点净送电矩阵 $\\nodeflows\\in\\mathbb Z_{\\ge 0}^{930}$ 与 $(E_{\\text{蒙东}},E_{\\text{蒙西}})$", "归集的双签结算开口 $(\\mathsf s_k,\\beta_k^{\\rm set})$ 与分类非化石交易量 $E_g$"],
      hiddenFrom: ["发电企业燃料/热值/含碳量明细与保密披露规则 $\\Theta$"]
    },
    {
      id: "users",
      name: "工商业电力用户",
      shortSub: "丙省直购甲 · 丙省零售乙 · 丁省代购丙",
      addedTag: "持购电台账 E_{购电}（跨省买方参与双签）",
      group: "user",
      x: 896, y: 104, w: 266, h: 112,
      trust: "物理购电与市场结算参与方",
      presentWork: "通过直接交易、零售购电或电网代理购电接收电能，持有用户侧表计购电量 $E_{\\text{购电}}$。",
      addedWork: "沿用既有物理购电与计量渠道；参与跨省直接交易的用户以买方身份协同对账双签结算承诺 $P_k^{\\rm set}$。",
      seesPlaintext: ["本单位购电合同、表计购电量 $E_{\\text{购电}}$ 与结算台账"],
      hiddenFrom: ["发电企业燃料明细与全网调度矩阵"]
    },
    {
      id: "public",
      name: "外部使用方 / 公众",
      shortSub: "用户侧购电排放 Em_{购电} = E_{购电} × EF_{用电}",
      addedTag: "+ 版本链 & 三态核验（FULL / FACTORS_ONLY / REJECT）",
      group: "external",
      x: 896, y: 224, w: 266, h: 80,
      trust: "诚实核验但好奇（试图联合因子与旧细表反推单企明细）",
      presentWork: "获取公告因子表 $\\mathbf f$，按年度、地区与交易口径选用 $\\EF_{\\text{用电}}$ 计算企业购电间接排放，无法复核计算过程。",
      addedWork: "校验 $\\ge 3$ 方见证日志头 $\\mathrm{STH}_h$、最新 <code>ReleaseStatus(yr,rev)</code> 版本链、各期 <code>AuditSummary_t</code> 与清单签章；本地重建 $\\widehat{\\mathsf{vd}}_{\\mathcal C}$ 并按 <code>table_status</code> 输出三态结论（<code>ACCEPT_FULL</code> / <code>ACCEPT_FACTORS_ONLY</code> / <code>REJECT</code>，TC-3/TC-4）。",
      seesPlaintext: ["40 个四位因子 $\\mathbf f$ 与可选细表 $\\pubtable$", "公开承诺清单 $J_t, J_S$、公开名录 $\\mathcal R$（含 $\\mathit{org}$）、日志状态与证明"],
      hiddenFrom: ["逐机组燃料/热值/含碳量、单笔结算电量、精确矩阵 $\\nodeflows$ 与保密规则 $\\Theta$"]
    },

    // ---------- Row 2-3 Col 1：统计渠道 ----------
    {
      id: "stat_net",
      name: "统计联网直报平台",
      shortSub: "表 205-2 发电与供热用煤分列直报",
      addedTag: "沿用原统计渠道（供宏观校验）",
      group: "stat",
      x: 18, y: 338, w: 188, h: 66,
      trust: "官方统计报送通道",
      presentWork: "接收规模以上电厂填报的能源加工转换月报，分列发电投入与供热投入。",
      addedWork: "保持既有统计直报流程不变，与碳市场逐槽承诺数据形成独立交叉对账（2021 合成原煤与统计局首发值偏差仅 $+0.7\\%$）。",
      seesPlaintext: ["规模以上电厂能源统计表 205-2 上报数据"],
      hiddenFrom: ["碳市场承诺致盲因子与省际双签结算明细"]
    },
    {
      id: "prov_stat",
      name: "省统计机构",
      shortSub: "辖区能源报表审核与逐级汇总",
      addedTag: "沿用原统计审核渠道",
      group: "stat",
      x: 18, y: 432, w: 188, h: 66,
      trust: "官方统计审核机构",
      presentWork: "审核、验收辖区多家发电企业的能源统计报表并按制度汇总上报。",
      addedWork: "保持既有统计审核职能，保障省发电量 $E_p$ 与用电量 $E_p^{\\rm use}$ 等公开常量权威可信。",
      seesPlaintext: ["经审核的辖区能源统计汇总资料"],
      hiddenFrom: ["碳市场密码学开口与保密披露规则"]
    },
    {
      id: "nbs",
      name: "国家统计局",
      shortSub: "能源统计年鉴 · 省发电/火电量",
      addedTag: "提供公开电路常量 E_p, E_{thermal}",
      group: "stat",
      x: 18, y: 526, w: 188, h: 66,
      trust: "信任锚点（权威公开统计常量与联合发布方）",
      presentWork: "汇总全国各省能源数据，编制《中国能源统计年鉴》，并参与年度排放因子联合发布。",
      addedWork: "输出的各省发电量 $E_p$、用电量 $E_p^{\\rm use}$ 与全国火电量 $E_{\\rm thermal}$ 直接固化为年度电路公开常量；同时参与协作见证联署。",
      seesPlaintext: ["全国与分省公开能源统计年鉴数据"],
      hiddenFrom: ["单槽承诺盲因子与单笔跨省双签明细"]
    },

    // ---------- Row 2-3 Col 2：碳市场与核查渠道 ----------
    {
      id: "platform",
      name: "全国碳市场管理平台",
      shortSub: "重点排放单位月度存证与年度报告",
      addedTag: "+ 验开口 · 登记 B_t & 双回执树",
      group: "carbon",
      x: 236, y: 338, w: 220, h: 72,
      trust: "获准读明文，但可能漏收、替换或越权泄露",
      presentWork: "接收重点排放单位月度存证资料（燃料、检测、计量凭据）及年度排放报告。",
      addedWork: "逐槽验签与 $\\pedopen(P_{t,i},\\slotfields_{t,i},\\beta_{t,i})=1$；归集公开清单 $J_t$，登记摘要 $B_t$ 与回执树根 $\\receiptroot_t$，向企业签发受理回执 $U_{u,t}$ 与包含回执 $I_{u,t}$ 及路径。",
      seesPlaintext: ["授权接收的全年月报明文 $\\slotfields_{t,i}$ 与致盲标量 $\\beta_{t,i}$", "检测报告与企业签名清单 $J_t$"],
      hiddenFrom: ["保密披露规则 $\\Theta$ 与电网内部调度明细"]
    },
    {
      id: "prov_mee",
      name: "省级生态环境部门",
      shortSub: "辖区机组名录管理与核查组织",
      addedTag: "+ 名录(含 org) · Π^{sel}_{t} & AuditSummary_{t}",
      group: "carbon",
      x: 236, y: 434, w: 220, h: 66,
      trust: "辖区名录核验与抽检概率保密管理方（概率规则与报警由授权审计方复核）",
      presentWork: "管理辖区重点排放单位名录，组织核查技术服务机构开展核查并经平台反馈结果。",
      addedWork: "核送辖区机组登记项 $\\regentry$（含 20 位法人归属 $\\mathit{org}$）形成名录摘要 $\\rosterdigest$；每月登记概率承诺 $P^\\pi_{t,u}$、产出 $\\Pi^{\\rm sel}_t$ 与名单 $L_t$，并按期向日志登记办案进度 <code>AuditSummary_t</code>（TC-2/TC-3）。",
      seesPlaintext: ["辖区机组名录（含 $\\mathit{org}$）、热耗报警、抽检概率 $q_{u,t}$ 与复测办案台账"],
      hiddenFrom: ["非辖区企业明文与全国送电矩阵明文"]
    },
    {
      id: "verifier",
      name: "核查技术服务机构",
      shortSub: "现场台账 · 关口计量 · 煤样复测",
      addedTag: "+ 单条 VerifyOpen 复测 · 审计方复核规则",
      group: "carbon",
      x: 236, y: 526, w: 220, h: 66,
      trust: "受托独立现场取证与留样复测机构（审计方另行保密复核概率规则与停发理由）",
      presentWork: "受省级生态环境部门委托核对电厂燃料台账、关口计量与检测凭据并出具核查报告。",
      addedWork: "仅针对公开抽中名单 $L_t$ 到厂核验单槽承诺开口 $\\pedopen(P_{t,i},\\slotfields_{t,i},\\beta_{t,i})=1$ 后复测留样；抽检概率生成规则、统计报警复算与细表停发理由真实性由授权审计方保密复核登记（TC-3/TC-4）。",
      seesPlaintext: ["入选名单 $L_t$ 机组的单槽开口、现场台账与留样复测数据（授权审计方另可保密复算规则）"],
      hiddenFrom: ["未抽中企业的保密月报与非辖区汇总"]
    },

    // ---------- Row 2-3 Col 3：行业、境外与燃料参数资料 ----------
    {
      id: "cec",
      name: "中国电力企业联合会",
      shortSub: "《电力年鉴》跨区/省际与生物质电量",
      addedTag: "提供年鉴参考窗口 Y 与 E_{biomass}",
      group: "industry",
      x: 486, y: 338, w: 202, h: 72,
      trust: "权威行业公开统计资料方",
      presentWork: "通过《中国电力统计年鉴》提供省际/跨区交换电量、跨境净进口 $E^{\\imp}_{k,p}$ 与生物质发电量 $E_{\\rm biomass}$。",
      addedWork: "作为公开常量固化进年度电路配置 $\\chi_{\\mathcal C}$，构成区域间 $\\pm 2\\%$ 与跨区直流 $\\pm 8\\%$ 的公开参考窗口。",
      seesPlaintext: ["公开电力行业统计年鉴数据"],
      hiddenFrom: ["企业逐月燃料开口与单笔双签结算"]
    },
    {
      id: "iea",
      name: "国际能源署 (IEA)",
      shortSub: "净送电国 k 平均排放因子 EF_k",
      addedTag: "固化为跨境折算公开常量",
      group: "industry",
      x: 486, y: 434, w: 202, h: 66,
      trust: "国际公开参考因子来源",
      presentWork: "提供向我国净送电国家 $k$ 的发电平均二氧化碳排放因子 $\\EF_k$，用于跨境进口电量隐含排放折算。",
      addedWork: "作为公开常量写入年度电路配置 $\\chi_{\\mathcal C}$，外部核验方重建验证键时一致校验。",
      seesPlaintext: ["公开国际电力排放因子统计值 $\\EF_k$"],
      hiddenFrom: ["国内企业及电网全部私密明文"]
    },
    {
      id: "fuel_params",
      name: "燃料参数资料来源",
      shortSub: "年鉴 / 碳市场实测 / 国家清单",
      addedTag: "规范缺省表 DefaultCarbon_v(m)",
      group: "industry",
      x: 486, y: 526, w: 202, h: 66,
      trust: "公开缺省参数基准来源",
      presentWork: "联合提供各燃料平均低位热值 $\\NCV_m$、单位热值含碳量 $\\CC_m$ 与碳氧化率 $\\OF_m$。",
      addedWork: "形成年度规范 $v$ 中的缺省含碳查找表 $\\mathsf{DefaultCarbon}_v(m)$（煤 33.56、气 15.32、油 21.1、其他煤气 12.2 $\\mathrm{tC/TJ}$），支撑双模式含碳约束 M3。",
      seesPlaintext: ["公开燃料缺省热值与含碳参数基准"],
      hiddenFrom: ["企业个体实测煤样明细"]
    },

    // ---------- Row 2-3 Col 4：联合发布与核算核心 ----------
    {
      id: "publisher",
      name: "生态环境部、国家统计局·联合发布",
      shortSub: "组织年度测算并联合发布 40 个四位因子",
      addedTag: "+ v, σ, C_{Θ} · table_status & ReleaseStatus",
      group: "gov",
      x: 824, y: 338, w: 338, h: 76,
      trust: "信任锚点（授权范围内诚实签署与发布）",
      presentWork: "组织开展年度电力排放因子测算，联合发布全国、区域、省级、扣除交易与化石能源共 40 个四位因子及计算说明。",
      addedWork: "年初签发 $v,\\sigma,C_\\Theta$；年底签发细表状态位 <code>table_status</code> $\\in\\{\\mathtt{PUBLISHED},\\mathtt{WITHHELD}\\}$（保护不可行时经审计复核可独立停发细表，不阻断因子发布）及 <code>ReleaseStatus(yr,rev)</code>；合并当年查实更正若任一四位发布值跳变即发 <code>rev+1</code>（TC-3/TC-4）。",
      seesPlaintext: ["规范 $v$、配置 $\\sigma$、公开界限与保密规则 $\\Theta=\\policytuple$（及盲因子 $\\beta_\\Theta$）", "最终 40 因子 $\\mathbf f$、可选细表 $\\pubtable$、<code>table_status</code> 与版本链"],
      hiddenFrom: ["无需逐笔持有全部发电企业的原始月报明文"]
    },
    {
      id: "calc",
      name: "国家气候战略中心等核算机构",
      shortSub: "宏观公式测算 → F_1–F_6 明文主干与零知识证明生成",
      addedTag: "+ Phase-1/2 聚合 · 跨月同态 · 企业级 org 披露",
      group: "core",
      x: 736, y: 442, w: 426, h: 150,
      trust: "获准读明文，但可能篡改参数或构造假见证（受 21 组 ZK 约束强制校验）",
      presentWork: "基于年鉴汇总量与电网交换数据，按官方宏观公式测算省内火电排放及全国、7 区域、30 省级共 40 个年度电力排放因子。",
      addedWork: "获授权读取全年月报开口、双签结算开口、31 节点矩阵 $\\nodeflows$ 与 $\\Theta$；执行 $F_1\\text{–}F_6$ 明文主干，Phase 1 先绑定见证、Phase 2 单挑战聚合验源/结算承诺，经跨月群加同态与企业级 $\\mathit{org}$ 静态归并生成 $\\Pi_t, \\Pi_{\\rm yr}, \\Pi^{\\rm rel}$（修订版另做联合旧细表 $\\pubtable^{(0)}$ LP 评估）。",
      seesPlaintext: ["授权全年月报开口 $(\\slotfields_{t,i},\\beta_{t,i})$", "双签结算开口 $(\\mathsf s_k,\\beta_k^{\\rm set})$、矩阵 $\\nodeflows$、$E_{\\rm trade}$ 与规则 $\\Theta$"],
      hiddenFrom: ["无法篡改已登记的签名承诺，亦无法绕过 21 组 ZK 约束伪造因子或泄露敏感细表"]
    },

    // ---------- Row 4：底部透明日志与四方协作见证底座（呼应 PDF 底栏） ----------
    {
      id: "log",
      name: "RFC 9162 透明日志与四方协作见证",
      shortSub: "生态 · 电网 · 统计 · 第三方（≥3/4 联署日志头 STH_h）",
      addedTag: "登记 v, σ, C_{Θ} · h_{R}(含 org) · B_{t}, r^{rcp} · B_{S}(对账/联署), C_{M}, C_{trade} · AuditSummary_{t}, ReleaseStatus, table_status · seed_{t}",
      group: "log",
      proposedOnly: true,
      x: 18, y: 616, w: 1144, h: 68,
      trust: "至多 1 方作恶或离线（$|\\mathcal S_h|\\ge 3/4$ 联署有效）",
      presentWork: "现行流程无公开只追加透明日志与多方协作见证层。",
      addedWork: "登记规范、含 $\\mathit{org}$ 名录摘要、月度清单与回执根、双签清单及显式对账/异议状态、矩阵承诺、<code>AuditSummary_t</code>、<code>table_status</code> 与 <code>ReleaseStatus</code> 替代链；四方独立验 $\\verifycons$ 联署 $\\mathrm{STH}_h$ 并联合释放随机种子 $\\mathit{seed}_t$。",
      seesPlaintext: ["全部公开摘要、承诺点、对账状态、<code>AuditSummary_t</code>、<code>table_status</code> 与 <code>ReleaseStatus</code>", "协作随机贡献 $a_{\\nu,t}$ 与公开种子 $\\mathit{seed}_t$"],
      hiddenFrom: ["全部电厂原始月报明文、单笔结算电量、精确送电矩阵 $\\nodeflows$ 与保密披露参数 $\\Theta$"]
    }
  ];

  // 3. 现行业务与物理流连线（对应 PDF 图 1，正交圆角路径，与新增信道共处同一坐标系）
  const EXISTING_EDGES = [
    {
      id: "x_gen_grid", from: "gen", to: "grid", channel: "existing",
      pts: [[280, 174], [340, 174]], labelPos: [310, 162], svgText: "E_{上网}",
      labelTex: "发电上网关口计量 $E_{\\text{上网}}$",
      messageTex: "$$E_{\\text{上网}} = \\sum_u E_{{\\text{发}},u} + E_{\\text{下网}} - E_{\\text{厂用}} - E_{\\text{损耗}}$$",
      verifyTex: "电网关口表计独立计量，用于电厂同厂同月关口电量平衡校核。",
      visibility: "发电企业与电网企业共同持有计量结算单。",
      threat: "物理侧电量锚点，制约电厂虚增发电量以掩盖热耗异常。",
      constraints: ["现行物理与计量流"]
    },
    {
      id: "x_grid_users", from: "grid", to: "users", channel: "existing",
      pts: [[844, 160], [896, 160]], labelPos: [870, 148], svgText: "E_{购电}",
      labelTex: "电网向工商业用户交付电能 $E_{\\text{购电}}$",
      messageTex: "$$\\text{用户侧表计购电量 } E_{\\text{购电}} \\;(\\mathrm{kWh})$$",
      verifyTex: "用户侧计量表计记录，作为企业核算外购电力间接排放的活动数据。",
      visibility: "电网企业与对应电力用户可见。",
      threat: "现行业务中用户仅持购电量与公告因子，无法核验因子来源计算。",
      constraints: ["现行物理与计量流"]
    },
    {
      id: "x_ret_exch", from: "retailer", to: "exchange", channel: "existing",
      pts: [[536, 44], [584, 44]], labelPos: [560, 32], svgText: "合同/结算",
      labelTex: "售电公司与交易机构申报及结算依据交互",
      messageTex: "$$(\\text{申报信息},\\; Q_{\\text{合同}},\\; Q_{\\text{结算}})$$",
      verifyTex: "电力交易机构按规则出清并向售电公司与电网出具结算依据。",
      visibility: "电力市场参与主体与交易机构可见。",
      threat: "现行交易结算未形成面向碳因子核算的密码学双签凭证。",
      constraints: ["现行电力市场流"]
    },
    {
      id: "x_gen_ret", from: "gen", to: "retailer", channel: "existing",
      pts: [[153, 112], [153, 44], [340, 44]], labelPos: [236, 33], svgText: "批发合同",
      labelTex: "发电企业与售电公司批发合同与市场申报",
      messageTex: "$$(\\text{批发合同约定电量 } Q_{\\text{合同}},\\; \\text{交易申报与成交结果})$$",
      verifyTex: "按《电力中长期市场基本规则》开展批发交易与结算对账。",
      visibility: "交易双方与电力交易机构可见。",
      threat: "—（现行电力市场业务通道）",
      constraints: ["现行电力市场流"]
    },
    {
      id: "x_exch_grid", from: "exchange", to: "grid", channel: "existing",
      pts: [[714, 72], [714, 104]], labelPos: [754, 88], svgText: "结算依据",
      labelTex: "电力交易机构向电网出具结算依据",
      messageTex: "$$(\\text{市场化交易结算依据 } Q_{\\text{结算}},\\; \\text{关口计量校核})$$",
      verifyTex: "电网企业依据交易结算结果执行电费结算与跨省送电统计。",
      visibility: "电力交易机构与电网企业可见。",
      threat: "—（现行电力市场业务通道）",
      constraints: ["现行电力市场流"]
    },
    {
      id: "x_gen_stat", from: "gen", to: "stat_net", channel: "existing",
      pts: [[112, 234], [112, 338]], labelPos: [68, 316], svgText: "表 205-2",
      labelTex: "发电企业经统计联网直报平台填报表 205-2",
      messageTex: "$$\\text{能源加工转换月报（表 205-2）：发电用煤与供热用煤分列}$$",
      verifyTex: "按国家统计局《能源统计报表制度》月度直报。",
      visibility: "发电企业与各级统计机构可见。",
      threat: "省级年度汇总掩盖了单厂月度分摊偏差，难以向下溯源。",
      constraints: ["现行统计报送流"]
    },
    {
      id: "x_stat_prov", from: "stat_net", to: "prov_stat", channel: "existing",
      pts: [[112, 404], [112, 432]], labelPos: [112, 418], svgText: "",
      labelTex: "统计联网直报平台 → 省统计机构审核",
      messageTex: "$$\\text{辖区规模以上电厂月度能源统计原始报表}$$",
      verifyTex: "省统计机构对辖区能源报表进行审核与验收。",
      visibility: "统计系统内部流转。",
      threat: "—（现行统计报送流）",
      constraints: ["现行统计报送流"]
    },
    {
      id: "x_prov_nbs", from: "prov_stat", to: "nbs", channel: "existing",
      pts: [[112, 498], [112, 526]], labelPos: [112, 512], svgText: "",
      labelTex: "省统计机构 → 国家统计局汇总编撰年鉴",
      messageTex: "$$\\text{经审核的地区能源统计汇总资料} \\to (\\FC_{m,p}, E_p, E_{\\rm thermal})$$",
      verifyTex: "国家统计局汇总各省数据编制《中国能源统计年鉴》。",
      visibility: "汇总年鉴数据对社会公开。",
      threat: "—（现行统计报送流）",
      constraints: ["现行统计报送流"]
    },
    {
      id: "x_nbs_calc", from: "nbs", to: "calc", channel: "existing",
      pts: [[112, 592], [112, 604], [790, 604], [790, 592]], labelPos: [450, 603], svgText: "能源统计年鉴",
      labelTex: "国家统计局向核算机构提供年度能源统计汇总",
      messageTex: "$$(\\text{分省燃料 } \\FC_{m,p},\\; \\text{省发电量 } E_p,\\; \\text{全国火电量 } E_{\\rm thermal})$$",
      verifyTex: "来源于《中国能源统计年鉴》权威统计数据。",
      visibility: "公开统计资料。",
      threat: "—（现行宏观核算输入）",
      constraints: ["现行宏观核算流"]
    },
    {
      id: "x_gen_plat", from: "gen", to: "platform", channel: "existing",
      pts: [[280, 206], [308, 206], [308, 338]], labelPos: [308, 318], svgText: "月度存证",
      labelTex: "发电企业向全国碳市场管理平台提交月度存证与年度报告",
      messageTex: "$$(\\text{月度存证资料：燃料、检测、计量凭据},\\; \\text{年度温室气体排放报告})$$",
      verifyTex: "碳市场平台接收重点排放单位报送的月度存证与年度报告。",
      visibility: "发电企业、平台及生态环境主管部门可见。",
      threat: "现行报送缺乏密码学承诺锚定与防漏收/防替换回执机制。",
      constraints: ["现行碳市场流"]
    },
    {
      id: "x_plat_pmee", from: "platform", to: "prov_mee", channel: "existing",
      pts: [[346, 410], [346, 434]], labelPos: [346, 422], svgText: "",
      labelTex: "碳市场平台与省级生态环境部门年度报告及核查结果交互",
      messageTex: "$$(\\text{重点排放单位年度报告},\\; \\text{核查结论反馈})$$",
      verifyTex: "省级生态环境部门接收报告、组织核查并经平台反馈。",
      visibility: "碳市场平台与省级生态部门可见。",
      threat: "—（现行碳市场管理流）",
      constraints: ["现行碳市场流"]
    },
    {
      id: "x_pmee_ver", from: "prov_mee", to: "verifier", channel: "existing",
      pts: [[346, 500], [346, 526]], labelPos: [346, 513], svgText: "",
      labelTex: "省级生态环境部门委托核查技术服务机构开展核查",
      messageTex: "$$(\\text{核查委托},\\; \\text{核查报告})$$",
      verifyTex: "核查机构对照现场台账、关口计量与检测凭据出具核查报告。",
      visibility: "主管部门、核查机构与被核查企业可见。",
      threat: "现行模式下未结合联合随机种子与公开可验抽检名单证明。",
      constraints: ["现行核查流"]
    },
    {
      id: "x_grid_cec", from: "grid", to: "cec", channel: "existing",
      pts: [[587, 304], [587, 338]], labelPos: [587, 320], svgText: "电量交换",
      labelTex: "各省级电网向中电联报送跨区/省际交换电量",
      messageTex: "$$(\\text{跨区/省际交换电量 } F_{q\\to p}, F_{s\\to r},\\; \\text{市场化非化石电量 } E_g)$$",
      verifyTex: "中电联汇总编制《中国电力统计年鉴》。",
      visibility: "电网汇总统计向行业年鉴公开部分聚合口径。",
      threat: "仅公开年鉴汇总与直流线路仍无法唯一锁定省际净送电矩阵（北京可压低约 0.15）。",
      constraints: ["现行电网统计流"]
    },
    {
      id: "x_cec_calc", from: "cec", to: "calc", channel: "existing",
      pts: [[688, 374], [712, 374], [712, 466], [736, 466]], labelPos: [712, 418], svgText: "电力年鉴",
      labelTex: "中电联提供《电力年鉴》跨区与生物质数据",
      messageTex: "$$(F_{q\\to p},\\; E^{\\imp}_{k,p},\\; E_{\\rm biomass})$$",
      verifyTex: "作为年度核算公开输入与参考窗口。",
      visibility: "公开年鉴数据。",
      threat: "—（现行宏观核算流）",
      constraints: ["现行宏观核算流"]
    },
    {
      id: "x_iea_calc", from: "iea", to: "calc", channel: "existing",
      pts: [[688, 467], [736, 467]], labelPos: [712, 488], svgText: "EF_k",
      labelTex: "国际能源署 (IEA) 提供净送电国平均排放因子",
      messageTex: "$$\\EF_k\\;(\\mathrm{kgCO_2/kWh})$$",
      verifyTex: "用于跨境净进口电量的隐含排放折算。",
      visibility: "公开统计资料。",
      threat: "—（现行宏观核算流）",
      constraints: ["现行宏观核算流"]
    },
    {
      id: "x_fuel_calc", from: "fuel_params", to: "calc", channel: "existing",
      pts: [[688, 559], [736, 559]], labelPos: [712, 548], svgText: "参数",
      labelTex: "燃料参数资料来源向核算机构提供热值/含碳/氧化率",
      messageTex: "$$(\\NCV_m,\\; \\CC_m,\\; \\OF_m)$$",
      verifyTex: "取自能源年鉴、碳市场实测加权平均及国家温室气体清单。",
      visibility: "公开基准参数。",
      threat: "—（现行宏观核算流）",
      constraints: ["现行宏观核算流"]
    },
    {
      id: "x_calc_pub", from: "calc", to: "publisher", channel: "existing",
      pts: [[992, 442], [992, 414]], labelPos: [942, 428], svgText: "测算结果 f",
      labelTex: "核算机构向两部门报送年度因子测算结果",
      messageTex: "$$\\mathbf f \\in \\mathbb Q^{40}\\;(\\text{全国 / 7 区域 / 30 省 / 扣除交易 / 化石能源})$$",
      verifyTex: "现行仅报送测算结果与方法说明，不附带公开可验证的零知识证明。",
      visibility: "核算机构报送联合发布部门审核。",
      threat: "外部使用方无法独立确认逐机汇总、耦合方程求解与四位舍入无误。",
      constraints: ["现行发布流"]
    },
    {
      id: "x_pub_public", from: "publisher", to: "public", channel: "existing",
      pts: [[1029, 338], [1029, 304]], labelPos: [1086, 320], svgText: "公告因子 f",
      labelTex: "两部门向社会公开发布年度电力排放因子表",
      messageTex: "$$\\text{公告发布 40 个保留四位小数的电力排放因子 } \\mathbf f$$",
      verifyTex: "外部使用方直接按公告数值计算购电间接排放 $\\Em_{\\text{购电}} = E_{\\text{购电}} \\times \\EF_{\\text{用电}}$。",
      visibility: "完全公开。",
      threat: "现行公告不附公开核验包，计算端处于黑盒状态。",
      constraints: ["现行发布流"]
    }
  ];

  // 4. 12 步可验证核算协议阶段定义
  const PHASES = [
    { id: 1, name: "阶段一 · 年初登记", steps: [1, 2] },
    { id: 2, name: "阶段二 · 月度存证与审计", steps: [3, 4, 5, 6] },
    { id: 3, name: "阶段三 · 年度核算与证明", steps: [7, 8, 9, 10] },
    { id: 4, name: "阶段四 · 发布与公众核验", steps: [11, 12] }
  ];

  const STEPS = [
    {
      step: 1, phase: 1, short: "签发规范",
      title: "发布部门签发年度规范、承诺配置与披露规则承诺",
      summary: "生态环境部与国家统计局固定可执行计算规范 $v$、群配置 $\\sigma$，并对保密披露规则 $\\Theta=\\policytuple$ 生成 3 维 Pedersen 承诺 $C_\\Theta$ 写入透明日志，同时向核算机构授权交付开口。",
      edgeIds: ["e1_pub_log", "e1_pub_calc"]
    },
    {
      step: 2, phase: 1, short: "登记名录",
      title: "登记年度应报机组名录（含法人 $\\mathit{org}$）与公开统计常量",
      summary: "省级生态部门核送含 20 位法人归属标识 $\\mathit{org}$ 的排序名录 $\\mathcal R$（2,225 单元、4,450 槽/月）并锚定摘要 $\\rosterdigest,\\capdigest$，支持披露电路企业级静态归并去重；统计局、中电联与 IEA 提供公开常量固化入电路。",
      edgeIds: ["e2_pmee_log", "e2_nbs_calc"]
    },
    {
      step: 3, phase: 2, short: "煤样检测",
      title: "检测机构签发绑定样品号与实测值的数字签名报告",
      summary: "采用实测含碳模式（$b^{\\rm C}=1$）的燃煤机组，由检测机构测定低位热值 $\\NCV$ 与元素碳 $C_{\\rm ar}$，签发 $\\signedobj{\\text{检测}}{D}$ 并将摘要 $h_D$ 写入 15 维槽向量第 12–15 维。",
      edgeIds: ["e3_lab_gen"]
    },
    {
      step: 4, phase: 2, short: "企业承诺",
      title: "发电企业逐槽签发 15 维 Pedersen 承诺并交付开口",
      summary: "发电企业对各槽 15 维整数向量 $\\slotfields_{t,i}$ 采样盲因子 $\\beta_{t,i}$ 计算 $P_{t,i}$，签署公开清单 $J_{u,t}$，并向碳市场平台授权交付明文开口 $(\\slotfields_{t,i}, \\beta_{t,i})$。",
      edgeIds: ["e4_gen_plat_pub", "e4_gen_plat_priv"]
    },
    {
      step: 5, phase: 2, short: "平台回执",
      title: "平台核验开口、登记月度清单摘要并签发双回执",
      summary: "平台逐槽检验签名与 $\\pedopen=1$ 后签回受理回执 $U_{u,t}$；月度截止归集公开清单 $J_t$，向透明日志登记摘要 $B_t$ 与回执树根 $\\receiptroot_t$，向各机组返包含回执 $I_{u,t}$ 及路径。",
      edgeIds: ["e5_plat_log", "e5_plat_gen"]
    },
    {
      step: 6, phase: 2, short: "源头抽检",
      title: "审计支线 $F_{\\rm aud}$：抽检证明、办案进度与跨舍入界修订链",
      summary: "省级生态部门事前登记概率承诺 $P^\\pi_{t,u}$；$\\ge 3$ 方释放随机数生成 $\\mathit{seed}_t$ 并产出 $\\Pi^{\\rm sel}_t$；核查机构凭单条 $\\pedopen$ 复测留样并由省级登记 <code>AuditSummary_t</code>（查实错报致任一四位发布值跳变即发 <code>rev+1</code> 替代链，TC-3）。",
      edgeIds: ["e6_log_pmee", "e6_pmee_log", "e6_ver_gen"]
    },
    {
      step: 7, phase: 3, short: "明文入算",
      title: "平台交付授权月报开口，执行月度 $F_1\\text{–}F_2$ 与月证 $\\Pi_t$",
      summary: "核算机构读取授权月报开口，Phase 1 先固定见证矩阵 $\\witnesscm{\\tilde{\\mathbf Z}_t}$，Phase 2 派生单挑战 $r_t$ 验证唯一 1 条 16 基点 Pedersen 等式，向日志输出月证 $\\Pi_t$ 及同态承诺 $H_t, H_t^{\\rm grp}$。",
      edgeIds: ["e7_plat_calc", "e7_calc_log_m"]
    },
    {
      step: 8, phase: 3, short: "双签结算",
      title: "跨省买卖双签 3 维结算承诺 $P_k^{\\rm set}$ 与原件独立异议权",
      summary: "买卖双方核对 $(a_k,b_k,t_k,Q_k)$ 后共享致盲双签 $P_k^{\\rm set}$ 交电网归集清单 $J_S$；封账公示期发现漏收时，任一方仅凭双签原件即可独立向透明日志发起异议，无需依赖电网受理回执（TC-1）。",
      edgeIds: ["e8_traders_grid"]
    },
    {
      step: 9, phase: 3, short: "对账矩阵",
      title: "市场化子集联署、显式对账确认与矩阵/交易承诺登记",
      summary: "电网登记 $B_S$ 与 $C_M$，电力交易机构登记 $C_{\\rm trade}$ 并联署市场化子集 $J_S^{\\rm mkt}$，应对账主体向日志登记显式确认 <code>ZERO_DIFF</code> 闭环防删；同步向核算机构授权交付矩阵、结算与交易开口（TC-1）。",
      edgeIds: ["e9_grid_log", "e9_exch_log", "e9_grid_calc"]
    },
    {
      step: 10, phase: 3, short: "年度证明",
      title: "跨月同态群加，执行 $F_3\\text{–}F_6$（含 $\\mathit{org}$ 静态归并）生成证明",
      summary: "12 期承诺公开群加得 $H_{\\rm yr},C_{\\rm grp}$；年度电路递归验 12 月证、聚合 813 结算、验 M-矩阵残差与舍入；披露电路单次打开 $C_{\\rm grp}$ 按 $\\mathit{org}$ 静态归并去重验保护宽度（不可行时触发独立停发，TC-2/TC-4）。",
      edgeIds: ["e10_calc_pub", "e10_calc_log"]
    },
    {
      step: 11, phase: 4, short: "联合发布",
      title: "两部门发布因子表、<code>table_status</code> 签章与版本链声明",
      summary: "两部门确认 $\\pkgdigest$、<code>table_status</code> $\\in\\{\\mathtt{PUBLISHED},\\mathtt{WITHHELD}\\}$ 与 <code>ReleaseStatus(yr,rev)</code> 已入见证日志，公开发布 40 个四位因子 $\\mathbf f$、可选细表 $\\pubtable$、公开清单与核验包（TC-3/TC-4）。",
      edgeIds: ["e11_pub_public"]
    },
    {
      step: 12, phase: 4, short: "三态核验",
      title: "外部使用方校版本链并执行三态零明文核验后采用有效因子",
      summary: "公众验 $\\ge 3$ 方日志头 $\\mathrm{STH}_h$、最新 <code>ReleaseStatus</code> 与各期 <code>AuditSummary_t</code>，重建验证键并依 <code>table_status</code> 输出 <code>ACCEPT_FULL</code>、<code>ACCEPT_FACTORS_ONLY</code>（停发跳过 $\\Pi^{\\rm rel}$）或 <code>REJECT</code>。",
      edgeIds: ["e12_log_public"]
    }
  ];

  // 5. 本方案新增密码学数据通道（正交圆角路径，与 PDF 图 2 红色虚线/新增信道空间一致）
  const EDGES = [
    {
      id: "e1_pub_log", step: 1, from: "publisher", to: "log", channel: "public",
      pts: [[1162, 376], [1172, 376], [1172, 650], [1162, 650]], labelPos: [1096, 604],
      svgText: "登记 v, σ, C_{Θ}",
      labelTex: "登记规范 $v, \\sigma$ 与披露规则承诺 $C_\\Theta$",
      messageTex: "$$(v,\\; \\sigma,\\; C_\\Theta = \\beta_\\Theta G_0 + \\kappa G_1 + \\eta_{\\rm prot} G_2 + \\eta_{\\rm rel} G_3,\\; \\kappa_{\\max},\\; \\eta_{\\rm prot}^{\\min},\\; \\eta_{\\rm rel}^{\\min},\\; \\eta_{\\max})$$",
      verifyTex: "$\\sigverify(\\orgpk{\\text{发}}, m_e, s) = 1$；日志运营方追加叶 $\\bytehash(\\mathtt{0x00}\\mathbin\\| m_e)$ 并由 $\\ge 3$ 方联署 $\\mathrm{STH}_h$。",
      visibility: "公开写入透明日志；因 Pedersen 完美隐藏性，公众仅见政策界限而不知精确百分比 $\\Theta$。",
      threat: "防事后修改计算规范或临时放宽披露保护门槛。",
      constraints: ["D2"]
    },
    {
      id: "e1_pub_calc", step: 1, from: "publisher", to: "calc", channel: "private",
      pts: [[896, 414], [896, 442]], labelPos: [842, 428],
      svgText: "授权 Θ 开口",
      labelTex: "授权披露规则 $\\Theta$ 明文与盲因子开口",
      messageTex: "$$(\\Theta = (\\kappa,\\eta_{\\rm prot},\\eta_{\\rm rel}),\\; \\beta_\\Theta \\in \\mathbb Z_{q_{\\mathbb G}})$$",
      verifyTex: "$\\pedopen(C_\\Theta, \\Theta, \\beta_\\Theta) = 1 \\land \\kappa\\le\\kappa_{\\max} \\land \\eta_{\\rm prot}\\ge\\eta_{\\rm prot}^{\\min} \\land \\eta_{\\rm rel}\\ge\\eta_{\\rm rel}^{\\min}$。",
      visibility: "仅发布部门与获授权核算机构持有，作为披露电路 $\\Pi^{\\rm rel}$ 的私密见证。",
      threat: "隐藏敏感格精确判定参数，防止外部按边界参数定向构造推断攻击。",
      constraints: ["D2", "D3"]
    },
    {
      id: "e2_pmee_log", step: 2, from: "prov_mee", to: "log", channel: "public",
      pts: [[456, 467], [472, 467], [472, 616]], labelPos: [472, 604],
      svgText: "名录 h_{R}(含 org)",
      labelTex: "核送含法人 $\\mathit{org}$ 机组名录并登记摘要 $\\rosterdigest, \\capdigest$",
      messageTex: "$$\\mathcal R = (e_j)_{j=0}^{|\\mathcal R|-1},\\; e_j = (\\mathit{id}_j, \\mathit{org}_j, a_j, \\mathit{mask}_j, \\mathit{cap}_j, m_{j,0}, m_{j,1}),\\; \\rosterdigest = \\bytehash(\\operatorname{Enc}(\\mathcal R))$$",
      verifyTex: "$\\operatorname{key}(e_j) = (a_j,\\mathit{cap}_j,m_{j,0},m_{j,1},\\mathit{id}_j)$ 严格递增；新增 20 位法人字段 $\\mathit{org}_j\\in[0,2^{20})$ 固化进电路常量列供 D1/D5 企业级归并去重（TC-2）。",
      visibility: "完全公开；核验者本地以 $\\mathcal R$ 重建电路验证数据 $\\widehat{\\mathsf{vd}}_{\\mathcal C}$ 与 $\\mathit{org}$ 归属映射。",
      threat: "锁定全年应报范围并堵住单企多机组/跨子格绕过 $N_{\\min}$ 与支配规则的槽位粒度漏洞。",
      constraints: ["M1", "D1", "D4", "TC-2"]
    },
    {
      id: "e2_nbs_calc", step: 2, from: "nbs", to: "calc", channel: "public",
      pts: [[206, 578], [220, 578], [220, 604], [768, 604], [768, 592]], labelPos: [586, 604],
      svgText: "固化公开统计常量",
      labelTex: "固化统计局 / 中电联 / IEA 公开电量与境外因子常量",
      messageTex: "$$(E_p,\\; E_p^{\\rm use},\\; E_{\\rm thermal},\\; E_{\\rm biomass},\\; E^{\\imp}_{k,p},\\; \\EF_k,\\; \\text{年鉴窗口 } Y)$$",
      verifyTex: "作为公开常量固化进年度电路配置 $\\chi_{\\mathcal C}$，外部核验者重建 $\\widehat{\\mathsf{vd}}_{\\rm yr}$ 时逐项比对摘要。",
      visibility: "来自统计局、中电联与 IEA 公开统计，全社会可见。",
      threat: "固定分母总量与跨区/直流年鉴参考窗，制约电网送电矩阵自由度。",
      constraints: ["A4", "A5", "A7"]
    },
    {
      id: "e3_lab_gen", step: 3, from: "lab", to: "gen", channel: "private",
      pts: [[153, 242], [153, 234]], labelPos: [204, 238],
      svgText: "⟨D⟩_{检测}",
      labelTex: "签发煤样检测报告 $\\signedobj{\\text{检测}}{D}$",
      messageTex: "$$\\signedobj{\\text{检测}}{D} = (D,\\; \\orgsig{\\text{检测}}{D}),\\quad h_D = \\reporthash(\\orgsig{\\text{检测}}{D}) \\in \\{0,1\\}^{256}$$",
      verifyTex: "$\\sigverify(\\orgpk{\\text{检测}}, D, s) = 1$；$h_D$ 按小端拆为 4 个 64 位整数填入槽向量第 12–15 维，实测模式约束 $h_D \\ne 0$。",
      visibility: "发电企业、授权平台与现场核查方可见；公众仅见经完美隐藏的承诺点 $P_{t,i}$。",
      threat: "绑定留样编号与检测机构数字签名，支持后续现场留样复测追责。",
      constraints: ["M2", "M3"]
    },
    {
      id: "e4_gen_plat_pub", step: 4, from: "gen", to: "platform", channel: "public",
      pts: [[280, 190], [322, 190], [322, 338]], labelPos: [314, 272],
      svgText: "清单 J_{u,t}",
      labelTex: "签发 15 维 Pedersen 承诺清单 $J_{u,t}$",
      messageTex: "$$P_{t,i} = \\beta_{t,i} G_0 + \\sum_{d=1}^{15} z_{t,i,d} G_d,\\quad J_{u,t} = \\signedobj{\\text{企}}{(\\mathit{yr},t,v,\\sigma,\\rosterdigest,u,((i,P_{t,i}))_{i=jK}^{jK+1})}$$",
      verifyTex: "平台与公众均验 $\\sigverify(\\orgpk{\\text{企}}, M_{u,t}, s) = 1$ 及名录槽序归属。",
      visibility: "归集进公开清单 $J_t$；由于 $\\beta_{t,i}\\overset{\\$}{\\leftarrow}\\mathbb Z_{q_{\\mathbb G}}$，每个 $P_{t,i}$ 在群 $\\mathbb G$ 上信息论均匀随机。",
      threat: "绑定企业原始上报承诺，防止企业事后抵赖或平台/核算机构擅自篡改源数据。",
      constraints: ["M4"]
    },
    {
      id: "e4_gen_plat_priv", step: 4, from: "gen", to: "platform", channel: "private",
      pts: [[280, 218], [296, 218], [296, 338]], labelPos: [252, 320],
      svgText: "开口 (z,β)",
      labelTex: "授权交付月报明文开口 $(\\slotfields_{t,i}, \\beta_{t,i})$",
      messageTex: "$$\\slotfields_{t,i} = (u, t, s, m, \\FC', \\NCV', b^{\\rm C}, c', \\OF', E'_{\\text{发}}, o, h_D[0..3]) \\in \\mathbb Z_{\\ge 0}^{15},\\; \\beta_{t,i} \\in \\mathbb Z_{q_{\\mathbb G}}$$",
      verifyTex: "平台即时验 $\\pedopen(P_{t,i}, \\slotfields_{t,i}, \\beta_{t,i}) = 1$ 及检测报告签名、业务范围与在运位图。",
      visibility: "严格保密，仅授权碳市场平台（及后续核算机构）持有。",
      threat: "防止企业提交无法打开的垃圾承诺点阻塞后续核算。",
      constraints: ["M1", "M2", "M3", "M4"]
    },
    {
      id: "e5_plat_log", step: 5, from: "platform", to: "log", channel: "proof",
      pts: [[236, 386], [220, 386], [220, 616]], labelPos: [220, 512],
      svgText: "B_{t}, r^{rcp}_{t}",
      labelTex: "登记月度清单摘要 $B_t$ 与回执树根 $\\receiptroot_t$",
      messageTex: "$$J_t = (J_{u_j,t})_{j=0}^{|\\mathcal R|-1},\\quad B_t = \\bytehash(\\operatorname{Enc}(J_t)),\\quad (\\receiptroot_t, |\\mathcal R|)$$",
      verifyTex: "四方见证机构校验只追加一致性 $\\verifycons(n_{h_0},n_h,r_{h_0},r_h,\\mathcal P^{\\rm con})=1$ 后联署 $\\mathrm{STH}_h$。",
      visibility: "公开锚定于透明日志，作为月度截止时间点与抽检种子的前序依赖。",
      threat: "阻止平台在月度截止后回溯修改全月清单或向不同核验方呈现分叉视图。",
      constraints: ["M4", "A1"]
    },
    {
      id: "e5_plat_gen", step: 5, from: "platform", to: "gen", channel: "proof",
      pts: [[268, 338], [268, 306], [192, 306], [192, 234]], labelPos: [192, 320],
      svgText: "双回执 U, I",
      labelTex: "签发受理回执 $U_{u,t}$、包含回执 $I_{u,t}$ 与路径 $\\receiptpath_{u,t}$",
      messageTex: "$$U_{u,t} = (\\mathit{yr},t,u,\\bytehash(\\operatorname{Enc}(J_{u,t}))),\\quad I_{u,t} = (\\mathit{yr},t,u,B_t,(i,P_{t,i}),n,\\mathrm{period}_t)$$",
      verifyTex: "$\\verifyinc(\\bytehash(\\mathtt{0x00}\\mathbin\\| a^{\\rm rcp}_{u,t}), j, |\\mathcal R|, \\receiptpath_{u,t}, \\receiptroot_t) = 1$。",
      visibility: "交付对应发电企业独立自查入账完整性。",
      threat: "防平台漏收或偷换企业承诺点：若未入账，企业凭签名受理回执 $U_{u,t}$ 即可向监管举证。",
      constraints: ["电路外不可否认与完整性机制"]
    },
    {
      id: "e6_log_pmee", step: 6, from: "log", to: "prov_mee", channel: "proof",
      pts: [[464, 616], [464, 484], [456, 484]], labelPos: [472, 558],
      svgText: "联合种子 seed_{t}",
      labelTex: "协作方联合释放随机种子 $\\omega_t, \\mathit{seed}_t$",
      messageTex: "$$\\omega_t = \\bytehash(\\Vert_{\\nu\\in\\mathcal W_t} a_{\\nu,t}),\\quad \\mathit{seed}_t = \\bytehash(B_t \\mathbin\\| \\omega_t)\\quad (|\\mathcal W_t|\\ge 3)$$",
      verifyTex: "核验每个协作方前期承诺揭示与 $B_t$ 先后顺序：月报先定，随机数后揭示。",
      visibility: "完全公开，任何第三方均可独立重算当期 $\\mathit{seed}_t$。",
      threat: "防止企业提前获知抽检名单，亦防止监管方在看到月报后事后操纵抽检名单。",
      constraints: ["S1", "S2", "S3"]
    },
    {
      id: "e6_pmee_log", step: 6, from: "prov_mee", to: "log", channel: "public",
      pts: [[456, 450], [478, 450], [478, 616]], labelPos: [478, 514],
      svgText: "Π^{sel}_{t} & 进度",
      labelTex: "登记概率承诺 $B_{\\pi,t}$、名单证明 $\\Pi^{\\rm sel}_t$ 与办案进度 <code>AuditSummary_t</code>",
      messageTex: "$$P^\\pi_{t,u} = \\beta^\\pi_{t,u} G_0 + u G_1 + q_{u,t} G_2 + \\probsalt_{u,t} G_3,\\quad \\mathsf x_t^{\\rm sel} = (\\mathit{seed}_t, C_\\pi, B_{\\pi,t}, r_{\\pi,t}, P^{\\pi\\star}_t, \\mathbf b_t^{\\rm sel}, |L_t|, \\mathrm{period}_t)$$",
      verifyTex: "公开电路验证“名单与已承诺概率一致”；概率生成规则与报警复算由授权审计方复核；日志按期公开 <code>AuditSummary_t</code>（抽中/结案/逾期/查实/处置计数，TC-3）。",
      visibility: "抽检概率 $q_{u,t}$ 保密，名单 $L_t$、零知识证明与异步办案进度公开。",
      threat: "防监管偏袒跳过中签企业，并公开异步复测结案状态避免抽检石沉大海。",
      constraints: ["S1", "S2", "S3", "TC-3"]
    },
    {
      id: "e6_ver_gen", step: 6, from: "verifier", to: "gen", channel: "private",
      pts: [[236, 559], [212, 559], [212, 234]], labelPos: [212, 418],
      svgText: "验真复测",
      labelTex: "核查机构凭单条开口验真复测并反馈错报修订",
      messageTex: "$$\\text{对抽中机组 } u\\in L_t:\\; \\pedopen(P_{t,i}, \\slotfields_{t,i}, \\beta_{t,i}) = 1,\\quad \\exists j:\\ \\round_4(\\EF'_j)\\ne\\round_4(\\EF_j)\\Rightarrow \\mathit{rev}+1$$",
      verifyTex: "现场核对原始台账、关口电量平衡与留样复测；查实错报保留原承诺，合并当年全部更正重算 40 项四位发布值，任一跳变即触发 <code>rev+1</code> 版本链（TC-3）。",
      visibility: "仅对入选名单 $L_t$ 机组实施，不触碰其余未抽中企业隐私。",
      threat: "补齐密码学边界之外的实物真实性约束，杜绝跨四位半步舍入界跳变漏修订。",
      constraints: ["物理审计支线 F_aud", "TC-3"]
    },
    {
      id: "e7_plat_calc", step: 7, from: "platform", to: "calc", channel: "private",
      pts: [[456, 374], [472, 374], [472, 422], [756, 422], [756, 442]], labelPos: [604, 422],
      svgText: "月报开口 (z,β)",
      labelTex: "平台向核算机构交付授权月报明文开口",
      messageTex: "$$\\tilde{\\mathbf Z}_t = (\\tilde{\\slotfields}_{t,i})_{i=0}^{n-1} \\in \\mathbb Z_{\\ge 0}^{n\\times 15},\\quad (\\beta_{t,i})_{i=0}^{n-1} \\in \\mathbb Z_{q_{\\mathbb G}}^n$$",
      verifyTex: "Phase 1 先将 $\\tilde{\\mathbf Z}_t$ 固定为 $\\witnesscm{\\tilde{\\mathbf Z}_t}$，再经 $r_t$ 验证唯一 16 基点聚合等式并同步计算 $S_{t,i}, S_{t,a}, \\mathbf V_t$。",
      visibility: "严格在授权计算域内流转，不向公众暴露任何企业槽明文。",
      threat: "防止核算机构在明文侧偷换数据（任何单槽 $\\Delta\\ne 0$ 以概率 $\\ge 1 - (n-1)/q_{\\mathbb G}$ 导致聚合失败）。",
      constraints: ["M1", "M2", "M3", "M4", "M5", "M6"]
    },
    {
      id: "e7_calc_log_m", step: 7, from: "calc", to: "log", channel: "proof",
      pts: [[868, 592], [868, 616]], labelPos: [818, 604],
      svgText: "月证 Π_{t}, H_{t}, H_{t}^{grp}",
      labelTex: "登记月度证明 $\\Pi_t$ 与同态承诺 $H_t, H_t^{\\rm grp}$",
      messageTex: "$$H_t = \\beta_t^{\\rm area} G_0 + \\sum_{a=1}^{31} S_{t,a} G_a^{\\rm area},\\quad H_t^{\\rm grp} = \\pedcommit(\\mathbf V_t; \\beta_t^{\\rm mgrp})$$",
      verifyTex: "月度电路验证 16 基点等式 $P_t^\\star = \\beta_t^\\star G_0 + \\sum_{d=1}^{15} z_{t,d}^\\star G_d$（$P_t^\\star=\\sum r_t^i P_{t,i}$）。",
      visibility: "承诺与月证公开；12 个月度承诺后续在公开侧直接群加汇总。",
      threat: "以单条群等式替代 $2n-1$ 次电路内哈希，零泄密输出月度中间汇总。",
      constraints: ["M4", "M5", "M6"]
    },
    {
      id: "e8_traders_grid", step: 8, from: "traders", to: "grid", channel: "public",
      pts: [[896, 44], [868, 44], [868, 126], [844, 126]], labelPos: [870, 88],
      svgText: "双签 P_{k}^{set} / 异议",
      labelTex: "买卖双方双签 3 维结算承诺 $P_k^{\\rm set}$（含原件独立异议权）",
      messageTex: "$$P_k^{\\rm set} = \\beta_k^{\\rm set} G_0 + (32\\,\\mathsf{idx}(a_k)+\\mathsf{idx}(b_k)) G_1 + t_k G_2 + \\operatorname{Enc}_{10}(Q_k) G_3$$",
      verifyTex: "买卖双方分别对 $(\\text{买/卖方}, P_k^{\\rm set})$ 签名交电网归集 $J_S$；公示期漏收时任一方凭双签原件独立向日志提异议（不依赖电网回执），电路 A3 单挑战聚为 1 条 4 基点等式（TC-1）。",
      visibility: "双签承诺清单 $J_S$ 公开；单笔结算电量 $Q_k$ 保密。",
      threat: "既防篡改又防电网在年鉴容差窗（区域间 $\\pm 2\\%$、跨区直流 $\\pm 8\\%$）内静默漏记。",
      constraints: ["A3", "TC-1"]
    },
    {
      id: "e9_grid_log", step: 9, from: "grid", to: "log", channel: "public",
      pts: [[722, 304], [722, 616]], labelPos: [722, 320],
      svgText: "B_{S}, C_{M} & 对账",
      labelTex: "电网登记 $B_S, C_M$ 并协同完成封账前显式对账确认",
      messageTex: "$$B_S = \\bytehash(\\operatorname{Enc}(J_S)),\\quad C_M = \\pedcommit(\\operatorname{vec}(\\nodeflows), E_{\\text{蒙东}}, E_{\\text{蒙西}}; \\beta_M),\\quad \\mathsf{recon}\\in\\{\\mathtt{ZERO\\_DIFF},\\mathtt{OPEN\\_DIFF}\\}$$",
      verifyTex: "有限个应对账主体（各省级交易/调度节点）签发 <code>ZERO_DIFF</code> 确认且无未决原件异议方认定对账完备；$C_M$ 绑定 932 维矩阵向量（TC-1）。",
      visibility: "承诺、清单摘要与对账状态公开；省际精确送电拓扑 $\\nodeflows$ 保密。",
      threat: "严格区分“全员核对无差”与“公示期静默未发声”，封堵电网单方删漏与事后调参。",
      constraints: ["A3", "A4", "TC-1"]
    },
    {
      id: "e9_exch_log", step: 9, from: "exchange", to: "log", channel: "public",
      pts: [[844, 52], [860, 52], [860, 324], [704, 324], [704, 616]], labelPos: [786, 324],
      svgText: "C_{trade} & 联署 B_{S}",
      labelTex: "电力交易机构签发 $C_{\\rm trade}$ 并联署市场化子集 $J_S^{\\rm mkt}$",
      messageTex: "$$C_{\\rm trade} = \\pedcommit(\\operatorname{Enc}_{10}(E_{\\rm trade});\\,\\beta_{\\rm tr}),\\quad \\signedobj{\\text{交易}}{(B_S,\\, J_S^{\\rm mkt}\\subseteq J_S)}$$",
      verifyTex: "交易机构联署显式标定市场化跨省交易子集 $J_S^{\\rm mkt}$，非市场化计划潮流 $J_S^{\\rm plan}=J_S\\setminus J_S^{\\rm mkt}$ 另列省级电网/调度对账责任主体（TC-1）。",
      visibility: "承诺点与子集联署公开登记；精确交易量按授权交付核算机构。",
      threat: "厘清市场化与非市场化跨省交易的对账权责，防非化石总量与跨省结算口径偏移。",
      constraints: ["A4", "A7", "TC-1"]
    },
    {
      id: "e9_grid_calc", step: 9, from: "grid", to: "calc", channel: "private",
      pts: [[786, 304], [786, 442]], labelPos: [786, 372],
      svgText: "授权矩阵与结算开口",
      labelTex: "电网向核算机构授权交付矩阵 $\\nodeflows$、结算与交易开口",
      messageTex: "$$((\\mathsf s_k, \\beta_k^{\\rm set})_{k=0}^{812},\\; (\\nodeflows, E_{\\text{蒙东}}, E_{\\text{蒙西}}, \\beta_M),\\; (E_{\\rm trade}, \\beta_{\\rm tr}))$$",
      verifyTex: "核对 $F_{ab} F_{ba}=0$、$F_{ab}-F_{ba}=Q_{ab}-Q_{ba}$、$E_{\\text{蒙东}}+E_{\\text{蒙西}}=E_{\\text{内蒙古}}$ 及年鉴公开窗口。",
      visibility: "仅授权核算机构用于 $F_3\\text{–}F_5$ 计算与生成 $\\Pi_{\\rm yr}$。",
      threat: "确保联立方程系数矩阵 $\\mathbf A = \\operatorname{diag}(\\mathbf D) - \\mathbf N$ 与双签结算净额严格一致。",
      constraints: ["A3", "A4", "A5", "A6", "A7"]
    },
    {
      id: "e10_calc_pub", step: 10, from: "calc", to: "publisher", channel: "proof",
      pts: [[1064, 442], [1064, 414]], labelPos: [1106, 428],
      svgText: "f, T_{pub}, Π_{yr}, Π^{rel}",
      labelTex: "交付 40 因子 $\\mathbf f$、可选细表 $\\pubtable$ 与年度/披露证明",
      messageTex: "$$(\\mathbf f \\in \\mathbb Q^{40},\\; \\Pi_{\\rm yr},\\; \\text{可选 } (\\pubtable,\\Pi^{\\rm rel}),\\; \\mathtt{table\\_status})$$",
      verifyTex: "满足残差界 $|\\psi_j|+\\gamma_j\\le T s_j$、四位舍入格及按 $\\mathit{org}$ 归并后的上下替代表可行性；若保护不可行或跨版叠加 $\\pubtable^{(0)}$ 违宽，由审计方复核后置 <code>table_status=WITHHELD</code> 独立停发细表（TC-2/TC-4）。",
      visibility: "两部门核准签章后组装年度发布包清单 $\\pkgmanifest$。",
      threat: "任一因子跨舍入界则升档重证；极端场景独立停发细表而不阻断年度因子发布。",
      constraints: ["A1–A7", "D1–D5", "TC-2", "TC-4"]
    },
    {
      id: "e10_calc_log", step: 10, from: "calc", to: "log", channel: "proof",
      pts: [[992, 592], [992, 616]], labelPos: [988, 604],
      svgText: "H_{yr}, C_{grp}, 状态链",
      labelTex: "登记同态和 $H_{\\rm yr}, C_{\\rm grp}$、发布包摘要 $\\pkgdigest$ 与版本/细表状态",
      messageTex: "$$H_{\\rm yr} = \\sum_{t=1}^{12} H_t,\\; C_{\\rm grp} = \\sum_{t=1}^{12} H_t^{\\rm grp},\\; \\pkgdigest = \\bytehash(\\operatorname{Enc}(\\pkgmanifest)),\\; \\mathtt{ReleaseStatus}(yr,rev),\\; \\mathtt{table\\_status}$$",
      verifyTex: "跨月群加公开可重算；$\\pkgdigest$、细表停发签章与版本替代指针（<code>ACTIVE</code> / <code>SUPERSEDED_BY</code>）经四方见证锚定日志（TC-3/TC-4）。",
      visibility: "完全公开，确保披露细表、年度因子与跨版修订状态在日志中可追溯。",
      threat: "防止外部误用已被修订版替代的旧发布包，并固定细表停发决定防随意篡改。",
      constraints: ["A2", "D1", "TC-3", "TC-4"]
    },
    {
      id: "e11_pub_public", step: 11, from: "publisher", to: "public", channel: "public",
      pts: [[972, 338], [972, 304]], labelPos: [946, 321],
      svgText: "f, 状态位, 证明包",
      labelTex: "随因子表公开清单状态位 <code>table_status</code>、可选细表与核验包",
      messageTex: "$$\\text{ReleasePkg} = (\\pkgmanifest(\\mathtt{table\\_status}),\\; \\mathbf f,\\; (J_t)_{t=1}^{12},\\; J_S,\\; \\Pi_{\\rm yr},\\; (L_t,\\Pi^{\\rm sel}_t)_{t=1}^{12},\\; \\text{可选 } \\pubtable,\\Pi^{\\rm rel})$$",
      verifyTex: "核对逐文件摘要与 $\\pkgdigest$ 一致；<code>PUBLISHED</code> 时附 $\\pubtable,\\Pi^{\\rm rel}$，<code>WITHHELD</code> 时仅发年度因子与必选证明（TC-4）。",
      visibility: "完全对社会公开，不含任何单厂燃料量、单笔结算或精确送电矩阵。",
      threat: "解决合法停发细表与公开核验器强制验 $\\Pi^{\\rm rel}$ 的口径冲突。",
      constraints: ["三态公开核验包", "TC-4"]
    },
    {
      id: "e12_log_public", step: 12, from: "log", to: "public", channel: "proof",
      pts: [[1136, 616], [1136, 606], [1172, 606], [1172, 264], [1162, 264]], labelPos: [1096, 321],
      svgText: "版本链 · 三态核验",
      labelTex: "公众核验日志版本链并执行三态离线验收",
      messageTex: "$$\\mathsf{Verify}(\\cdot) \\in \\{\\mathtt{ACCEPT\\_FULL},\\; \\mathtt{ACCEPT\\_FACTORS\\_ONLY},\\; \\mathtt{REJECT}\\}$$",
      verifyTex: "验 $|\\mathcal S_h|\\ge 3$ 联署 $\\to$ 查 <code>ReleaseStatus</code> 与 <code>AuditSummary_t</code> $\\to$ 验结算对账 <code>ZERO_DIFF</code> $\\to$ 验 $\\Pi_{\\rm yr}$ 与 12 份 $\\Pi^{\\rm sel}_t$ $\\to$ 按 <code>table_status</code> 验 $\\Pi^{\\rm rel}$ 或返回 <code>ACCEPT_FACTORS_ONLY</code>。",
      visibility: "公众离线即可完成全量密码学与版本链验收，选用当前生效版 $\\EF_{\\text{用电}}$。",
      threat: "端到端闭合计算可信、结算防删、企业级披露与修订追溯全部协议边界（TC-1–TC-4）。",
      constraints: ["A1–A7", "D1–D5", "S1–S3", "TC-1–TC-4"]
    }
  ];

  const ROLE_FILTERS = [
    { id: "all", label: "全局视角", focusActors: null },
    { id: "gen", label: "发电企业", focusActors: ["gen", "lab", "platform", "stat_net", "verifier", "retailer", "grid"] },
    { id: "platform", label: "碳市场与核查", focusActors: ["platform", "prov_mee", "verifier", "gen", "log", "calc"] },
    { id: "grid", label: "电网与交易", focusActors: ["grid", "exchange", "retailer", "traders", "users", "cec", "log", "calc"] },
    { id: "calc", label: "核算与发布", focusActors: ["calc", "publisher", "platform", "grid", "nbs", "cec", "iea", "fuel_params", "log"] },
    { id: "public", label: "外部公众", focusActors: ["public", "users", "publisher", "log", "prov_mee"] }
  ];

  // 6. 21 组零知识约束（与 report_plan v4.8 严格对齐）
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
      pub: "$\\mathsf x_t^{\\rm sel} = (\\mathit{seed}_t, C_\\pi, B_{\\pi,t}, r_{\\pi,t}, P^{\\pi\\star}_t, \\mathbf b_t^{\\rm sel}, |L_t|, \\mathrm{period}_t)$",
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
        desc: "年度电路仅一次性打开 31 维 $H_{\\rm yr}$（$0\\le S_a^{\\rm yr}<2^{113}$ 无模回绕）并校验半进位取整，免打开 $C_{\\rm grp}$。"
      }
    ],
    F3: [
      {
        id: "A3", circuit: "年度 $\\Pi_{\\rm yr}$",
        title: "双签结算 3 维 Pedersen 聚合与净送电互补",
        math: "P_S^\\star=\\beta_S^\\star G_0+\\sum_{d=1}^3 s_d^\\star G_d;\\quad F_{ab},F_{ba}\\ge 0,\\; F_{ab}F_{ba}=0,\\; F_{ab}-F_{ba}=Q_{ab}-Q_{ba}",
        desc: "单挑战 $r_{\\rm set}$ 将 813 条双签结算聚为唯一 1 条 4 基点等式；TC-1 防删完备性（原件独立异议、显式 <code>ZERO_DIFF</code> 对账与交易联署）在日志与协议层闭环，电路 A3 零改动。"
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
        desc: "区域预算 $\\gamma_r=n_r u_{\\rm Em}/2$，省级预算 $\\gamma_p=u_{\\rm Em}+T_r R_p$（涵括蒙东/蒙西合省，电路保守统一取 $\\varepsilon_p=u_{\\rm Em}$）；一次矩阵乘法界定无穷范数误差。"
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
        title: "打开同态 $C_{\\rm grp}$、静态 $\\mathit{org}$ 归并与边际去重（TC-2）",
        math: "(Q^{\\rm yr}_{c,e},\\FC^{\\rm yr}_{c,e})=\\sum_{i\\in c,\\,\\mathit{org}(i)=e}(Q^{\\rm yr}_i,\\FC^{\\rm yr}_i),\\quad N_c=\\sum_e\\mathbf 1\\{\\FC^{\\rm yr}_{c,e}>0\\}",
        desc: "直接打开 $C_{\\rm grp}$ 后，依公开名录 $\\mathcal R$ 固化映射对内部格与边际格均按重点排放法人 $\\mathit{org}$ 静态累加并去重计数，消除单企多机组/跨子格重复计数漏洞。"
      },
      {
        id: "D2", circuit: "披露 $\\Pi^{\\rm rel}$",
        title: "打开保密规则 $C_\\Theta$、企业级三项判敏与强制抑制",
        math: "s_c = \\mathbf 1\\!\\left\\{N_c<N_{\\min}\\lor\\bigvee_d(100y_{1,d}>\\kappa Y_d\\lor 100Y_{{\\rm rest},d}<\\eta_{\\rm prot}y_{1,d})\\right\\},\\quad s_c\\le b_c^{\\rm sup}",
        desc: "校验保密参数 $\\Theta$ 符合公开界限；基于归并后的企业级 $(y_1,y_2,Y_{\\rm rest})$ 判敏并强制抑制，允许补选互补抑制格。"
      },
      {
        id: "D3", circuit: "披露 $\\Pi^{\\rm rel}$",
        title: "每侧整数保护宽度整除取整约束",
        math: "0\\le 100 d_{\\rm unit}W_1 - a < 100 d_{\\rm unit},\\quad 0\\le W_E H - W_H E < H\\ (H>0)",
        desc: "以线性余数不等式精确约束企业级热量、燃料与排放的最小保护半宽 $W = \\max(W_1, W_2)$。"
      },
      {
        id: "D4", circuit: "披露 $\\Pi^{\\rm rel}$",
        title: "联合省级已发布因子的上下替代表可行性",
        math: "0\\le Y_j^\\pm\\le\\overline Y_j,\\quad Y^-_{c,d}\\le y_{{\\rm pub},c,d}-W_{c,d},\\quad Y^+_{c,d}\\ge y_{{\\rm pub},c,d}+W_{c,d}",
        desc: "电路外求解替代表 $Y^-,Y^+$，电路内验非抑制格不变、边际一致、容量上界与省级因子相容；修订版 $\\mathit{rev}\\ge 1$ 另在联合集 $\\mathcal T(\\pubtable^{(0)},\\mathbf f^{(1)})$ 上做外部 LP 评估（TC-4）。"
      },
      {
        id: "D5", circuit: "披露 $\\Pi^{\\rm rel}$",
        title: "绑定去重 $N_c$ 公开细表与抑制上限（支持独立停发）",
        math: "100\\sum_{c\\in I} b_c^{\\rm sup} E_c \\le \\eta_{\\max}\\sum_{c\\in I} E_c",
        desc: "内部格与边际格统一输出去重非零法人数 $N_c$；边际抑制上限 $K$ 由公开方计数核验；极端场景签发 <code>table_status=WITHHELD</code> 跳过 $\\Pi^{\\rm rel}$（返回 <code>ACCEPT_FACTORS_ONLY</code>，TC-4）。"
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
        title: "254 位域原生 Poseidon2 抽签门槛判定",
        math: "r_u = \\mathsf{PRF}_{32}(\\mathit{seed}_t, u, \\probsalt_{u,t}),\\quad T_u = \\lfloor 2^{32} q_{u,t}/10^6\\rfloor,\\quad b_u = \\mathbf 1\\{r_u < T_u\\}",
        desc: "采用 254 位域原生 Poseidon2 实例化 $\\mathsf{PRF}_{32}$（仅作抽签、非数据承诺），由联合种子 $\\mathit{seed}_t$ 确定性地判定入选位 $b_u$。"
      },
      {
        id: "S3", circuit: "抽检 $\\Pi^{\\rm sel}_t$",
        title: "253 位打包公开位向量直连名单与人数",
        math: "\\mathbf b_t^{\\rm sel} = \\mathsf{Pack}_{253}\\bigl((b_u)_{u\\uparrow}\\bigr)\\in\\mathbb F^9,\\quad L_t = [u : b_u = 1]_{u\\uparrow},\\quad |L_t| = \\sum_{u\\in\\mathcal R} b_u",
        desc: "将全部入选位按 253 位打包为 9 个域元素的公开位向量 $\\mathbf b_t^{\\rm sel}$ 直连公开输入，免电路内名单哈希，绑定公开名单与总人数。"
      }
    ]
  };

  // 7. F1-F6 基准算例参数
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
    sdcNOrgs: 4,
    sdcGranularity: "org",
    sdcNMin: 3,
    sdcKappa: 70,
    sdcEtaProt: 15,
    sdcEtaRel: 10,
    sdcIncludeFactor: true
  };

  // 8. Pedersen 4 槽算例（同 check/run.py）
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
    EXISTING_EDGES,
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
