/* ==========================================================================
   板块 1：与 PDF 完整结构示意图 1:1 空间对齐的系统架构图与 12 步协议流
   支持三模式原地无缝切换：现行核算体系 | 本方案可验证体系（增量对照）| 12 步动态演示
   ========================================================================== */
window.VC = window.VC || {};

window.VC.FLOW = (function () {
  const { PRIMITIVES, ACTORS, EXISTING_EDGES, PHASES, STEPS, EDGES, ROLE_FILTERS } = window.VC.DATA;
  const { typeset, svgLabel } = window.VC.MATH;

  const CHANNEL_META = {
    existing: { name: "现行业务与物理流",   color: "#52525B", dash: "",    tagClass: "tag-existing" },
    public:   { name: "新增：公开承诺与清单", color: "#2563EB", dash: "",    tagClass: "tag-public" },
    private:  { name: "新增：授权明文开口",   color: "#EA580C", dash: "6 4", tagClass: "tag-private" },
    proof:    { name: "新增：ZK 证明与日志", color: "#0E8A5F", dash: "",    tagClass: "tag-proof" }
  };

  // Artificial Analysis 极简白底 + 迷你色标体系（对齐 PDF 区域色系，但克制通透）
  const GROUP_STYLE = {
    market:     { fill: "#FFFFFF", stroke: "#D4D4D8", swatch: "#0D9488", titleColor: "#000000" },
    verifiable: { fill: "#FFFBFB", stroke: "#FCA5A5", swatch: "#DC2626", titleColor: "#991B1B" },
    generation: { fill: "#FFFFFF", stroke: "#E5C8B2", swatch: "#EA580C", titleColor: "#000000" },
    grid:       { fill: "#FFFFFF", stroke: "#D4D4D8", swatch: "#B56E52", titleColor: "#000000" },
    user:       { fill: "#FFFFFF", stroke: "#D4D4D8", swatch: "#0F766E", titleColor: "#000000" },
    external:   { fill: "#FAFAFA", stroke: "#000000", swatch: "#000000", titleColor: "#000000" },
    stat:       { fill: "#FFFFFF", stroke: "#D4D4D8", swatch: "#2563EB", titleColor: "#000000" },
    carbon:     { fill: "#FFFFFF", stroke: "#D4D4D8", swatch: "#0E8A5F", titleColor: "#000000" },
    industry:   { fill: "#FFFFFF", stroke: "#D4D4D8", swatch: "#64748B", titleColor: "#000000" },
    gov:        { fill: "#FFFFFF", stroke: "#D4D4D8", swatch: "#741A67", titleColor: "#000000" },
    core:       { fill: "#18181B", stroke: "#000000", swatch: "#7B42FE", titleColor: "#FFFFFF", isDark: true },
    log:        { fill: "#FAF8FF", stroke: "#7B42FE", swatch: "#7B42FE", titleColor: "#000000" }
  };

  const state = {
    mode: "proposed",        // "present" | "proposed" | "step"
    diffOnly: false,         // proposed 模式下淡化现行通道、突出红色/彩色增量
    currentStep: 1,
    roleFilter: "all",
    channels: { existing: true, public: true, private: true, proof: true },
    selectedActorId: null,
    selectedEdgeId: null,
    playing: false,
    playTimer: null
  };

  const actorMap = {};
  ACTORS.forEach(a => { actorMap[a.id] = a; });
  const allEdges = [...EXISTING_EDGES, ...EDGES];
  const edgeMap = {};
  allEdges.forEach(e => { edgeMap[e.id] = e; });

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // 将正交折点数组转为带平滑小圆角的 SVG path
  function buildOrthogonalPath(pts, radius) {
    if (!pts || pts.length < 2) return "";
    if (pts.length === 2) {
      return `M ${pts[0][0]} ${pts[0][1]} L ${pts[1][0]} ${pts[1][1]}`;
    }
    const r = radius || 7;
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
      const v1x = p0[0] - p1[0], v1y = p0[1] - p1[1];
      const v2x = p2[0] - p1[0], v2y = p2[1] - p1[1];
      const l1 = Math.hypot(v1x, v1y) || 1;
      const l2 = Math.hypot(v2x, v2y) || 1;
      const cr = Math.min(r, l1 / 2.2, l2 / 2.2);
      const ax = p1[0] + (v1x / l1) * cr;
      const ay = p1[1] + (v1y / l1) * cr;
      const bx = p1[0] + (v2x / l2) * cr;
      const by = p1[1] + (v2y / l2) * cr;
      d += ` L ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${p1[0]} ${p1[1]} ${bx.toFixed(1)} ${by.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += ` L ${last[0]} ${last[1]}`;
    return d;
  }

  function getActiveStepObj() {
    return STEPS[state.currentStep - 1];
  }

  function getRoleFocusSet() {
    if (state.roleFilter === "all") return null;
    const rf = ROLE_FILTERS.find(r => r.id === state.roleFilter);
    return rf && rf.focusActors ? new Set(rf.focusActors) : null;
  }

  function isEdgeVisibleInRole(edge, roleSet) {
    if (!roleSet) return true;
    if (state.roleFilter === "public" && edge.channel === "private") return false;
    return roleSet.has(edge.from) && roleSet.has(edge.to);
  }

  function renderPrimitivesStrip() {
    const el = document.getElementById("flow-primitives-strip");
    el.innerHTML = PRIMITIVES.map(p => `
      <div class="prim-item">
        <div class="prim-title">${p.title}</div>
        <div class="prim-body">${p.body}</div>
      </div>
    `).join("");
    typeset(el);
  }

  function renderToolbar() {
    // 1. 三模式分段胶囊开关
    document.querySelectorAll("#flow-mode-switcher .aa-seg-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.mode === state.mode);
    });

    // 2. “仅突出本方案新增”开关仅在 proposed 模式显示
    const diffBtn = document.getElementById("btn-diff-only");
    diffBtn.classList.toggle("is-hidden", state.mode !== "proposed");
    diffBtn.classList.toggle("active", state.diffOnly);

    // 3. 12 步播放区仅在 step 模式显示
    const pbGroup = document.getElementById("flow-playback-group");
    pbGroup.classList.toggle("is-hidden", state.mode !== "step");

    const stepObj = getActiveStepObj();
    const pillsEl = document.getElementById("flow-phase-pills");
    pillsEl.innerHTML = PHASES.map(p => {
      const isCur = state.mode === "step" && p.id === stepObj.phase;
      return `<button class="phase-pill ${isCur ? "active" : ""}" data-phase="${p.id}">${escapeHtml(p.name)}</button>`;
    }).join("");

    pillsEl.querySelectorAll(".phase-pill").forEach(btn => {
      btn.addEventListener("click", () => {
        stopPlay();
        const phase = PHASES.find(x => x.id === Number(btn.dataset.phase));
        state.mode = "step";
        state.currentStep = phase.steps[0];
        state.selectedActorId = null;
        state.selectedEdgeId = null;
        renderAll();
      });
    });

    const roleEl = document.getElementById("flow-role-filters");
    roleEl.innerHTML = ROLE_FILTERS.map(r => `
      <button class="role-chip ${state.roleFilter === r.id ? "active" : ""}" data-role="${r.id}">${escapeHtml(r.label)}</button>
    `).join("");

    roleEl.querySelectorAll(".role-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        state.roleFilter = btn.dataset.role;
        renderAll();
      });
    });

    document.querySelectorAll("#flow-channel-filters .legend-chip").forEach(btn => {
      const ch = btn.dataset.channel;
      const disabledInPresent = state.mode === "present" && ch !== "existing";
      btn.style.display = disabledInPresent ? "none" : "inline-flex";
      btn.classList.toggle("active", !!state.channels[ch]);
    });

    document.getElementById("btn-step-play").textContent = state.playing ? "⏸ 暂停" : "▶ 演示";
  }

  function renderBanner() {
    const banner = document.getElementById("flow-step-banner");
    if (state.mode === "present") {
      banner.innerHTML = `
        <div>
          <span class="step-banner-badge">图 1 · 现行核算体系</span>
          <span class="step-banner-title">现行电力排放因子数据流与物理结构（无密码学存证与公开核验层）</span>
          <div class="step-banner-summary">与汇报《现行电网数据系统结构示意图》空间一致：上层为市场交易，中轴为「发电 → 电网 → 用户」物理流，下层为统计/碳市场/年鉴三渠道汇入核算机构。点击上方 <strong>「本方案可验证体系」</strong> 原地叠加本方案新增密码学改造。</div>
        </div>
        <div class="step-banner-meta">
          <span class="tag-badge tag-existing">14 个现行机构</span>
          <span class="tag-badge tag-red">3 类可信缺口</span>
        </div>
      `;
      return;
    }

    if (state.mode === "proposed") {
      banner.innerHTML = `
        <div>
          <span class="step-banner-badge badge-diff">图 2 · 本方案增量对照</span>
          <span class="step-banner-title">年度电力排放因子可验证核算体系（同名机构位置不动，高亮新增密码学职责与信道）</span>
          <div class="step-banner-summary">与汇报《论文方案系统结构示意图》1:1 对齐：机构卡片内<span style="color:#DC2626;font-weight:600;">红字标签</span>标示本方案新增密码学职责，底部新增 RFC 9162 透明日志与四方见证底座；点击任意机构或连线查看形式化定义。</div>
        </div>
        <div class="step-banner-meta">
          <span class="tag-badge tag-public">公开承诺</span>
          <span class="tag-badge tag-private">授权开口</span>
          <span class="tag-badge tag-proof">ZK 证明/回执</span>
        </div>
      `;
      return;
    }

    const s = getActiveStepObj();
    const phase = PHASES.find(p => p.id === s.phase);
    const activeChannels = new Set(s.edgeIds.map(id => edgeMap[id].channel));
    const badges = Array.from(activeChannels).map(ch => {
      const m = CHANNEL_META[ch];
      return `<span class="tag-badge ${m.tagClass}">${m.name.replace("新增：", "")}</span>`;
    }).join("");

    banner.innerHTML = `
      <div>
        <span class="step-banner-badge badge-step">步骤 ${s.step} / 12 · ${escapeHtml(phase.name)}</span>
        <span class="step-banner-title">${s.title}</span>
        <div class="step-banner-summary">${s.summary}</div>
      </div>
      <div class="step-banner-meta">${badges}</div>
    `;
    typeset(banner);
  }

  // 绘制特定机构的精细内部示意（保持 PDF 的可读性与生命力）
  function renderActorInterior(actor, showAdded) {
    const x = actor.x, y = actor.y, w = actor.w, h = actor.h;

    // 1. 各发电企业：内置甲 A / 甲 B / 乙 C 三条简明微卡
    if (actor.id === "gen") {
      return `
        <rect x="${x + 12}" y="${y + 38}" width="${w - 24}" height="21" rx="4" fill="#FFF7ED" stroke="#FDBA74" stroke-width="0.9"></rect>
        <text x="${x + 19}" y="${y + 52}" font-size="9.6" font-weight="600" fill="#9A3412">甲省燃煤电厂 A · 11月实测煤 20,000 t</text>
        <rect x="${x + 12}" y="${y + 63}" width="${w - 24}" height="19" rx="4" fill="#FAFAFA" stroke="#E5E7EB" stroke-width="0.8"></rect>
        <text x="${x + 19}" y="${y + 76}" font-size="9.3" fill="#52525B">甲省燃煤电厂 B · 乙省水电企业 C</text>
        ${showAdded
          ? `<text x="${x + 13}" y="${y + 106}" font-size="9.5" font-weight="600" fill="#DC2626">${svgLabel("+ 15 维 Pedersen 承诺 P_{t,i} · 签清单 J_{u,t}")}</text>`
          : `<text x="${x + 13}" y="${y + 106}" font-size="9.3" fill="#787878">表 205-2 分列发电/供热用煤，双渠道报送</text>`}
      `;
    }

    // 2. 各省级电网：内置与 PDF 同构的 4 省送受端 + 境外送电国 k 微拓扑
    if (actor.id === "grid") {
      return `
        <!-- 4 省送受端微拓扑（与 PDF 图中心完全对应） -->
        <g pointer-events="none">
          <!-- 送端 -->
          <rect x="${x + 18}" y="${y + 46}" width="128" height="44" rx="6" fill="#FAFAFA" stroke="#D4D4D8" stroke-width="1"></rect>
          <text x="${x + 28}" y="${y + 64}" font-size="10.2" font-weight="700" fill="#18181B">甲省电网 · 送端</text>
          <text x="${x + 28}" y="${y + 80}" font-size="9.2" fill="#787878">净送出 40 + 20 = 60</text>

          <rect x="${x + 18}" y="${y + 114}" width="128" height="44" rx="6" fill="#FAFAFA" stroke="#D4D4D8" stroke-width="1"></rect>
          <text x="${x + 28}" y="${y + 132}" font-size="10.2" font-weight="700" fill="#18181B">乙省电网 · 送端</text>
          <text x="${x + 28}" y="${y + 148}" font-size="9.2" fill="#787878">净送出 10 + 30 = 40</text>

          <!-- 受端 -->
          <rect x="${x + 312}" y="${y + 46}" width="174" height="44" rx="6" fill="#FAFAFA" stroke="#D4D4D8" stroke-width="1"></rect>
          <text x="${x + 322}" y="${y + 64}" font-size="10.2" font-weight="700" fill="#18181B">丙省电网 · 受端</text>
          <text x="${x + 322}" y="${y + 80}" font-size="9.2" fill="#787878">省际净送入 40 + 10 = 50</text>

          <rect x="${x + 312}" y="${y + 114}" width="174" height="44" rx="6" fill="#FAFAFA" stroke="#D4D4D8" stroke-width="1"></rect>
          <text x="${x + 322}" y="${y + 132}" font-size="10.2" font-weight="700" fill="#18181B">丁省电网 · 受端</text>
          <text x="${x + 322}" y="${y + 148}" font-size="9.2" fill="#787878">省际净送入 20 + 30 = 50</text>

          <!-- 境外送电国 k -->
          <rect x="${x + 312}" y="${y + 168}" width="174" height="22" rx="5" fill="#F4F4F5" stroke="#D4D4D8" stroke-width="0.9"></rect>
          <text x="${x + 399}" y="${y + 182.5}" text-anchor="middle" font-size="9.2" font-weight="600" fill="#3F3F46">${svgLabel("境外送电国 k · 跨境净进口 E^{imp}_{k,丁}")}</text>

          <!-- 省际四条送电连线 -->
          <line x1="${x + 146}" y1="${y + 62}" x2="${x + 308}" y2="${y + 62}" stroke="#B56E52" stroke-width="1.4" marker-end="url(#arr-mini)"></line>
          <rect x="${x + 195}" y="${y + 47}" width="64" height="14" rx="4" fill="#FFFFFF" opacity="0.92"></rect>
          <text x="${x + 227}" y="${y + 57}" text-anchor="middle" font-size="8.8" fill="#9A3412" font-weight="600">${svgLabel("F_{甲→丙} = 40")}</text>

          <line x1="${x + 146}" y1="${y + 76}" x2="${x + 308}" y2="${y + 126}" stroke="#B56E52" stroke-width="1.2" opacity="0.82" marker-end="url(#arr-mini)"></line>
          <rect x="${x + 156}" y="${y + 79}" width="56" height="14" rx="4" fill="#FFFFFF" opacity="0.94"></rect>
          <text x="${x + 184}" y="${y + 89}" text-anchor="middle" font-size="8.4" font-weight="600" fill="#9A3412">${svgLabel("F_{甲→丁}=20")}</text>

          <line x1="${x + 146}" y1="${y + 126}" x2="${x + 308}" y2="${y + 76}" stroke="#B56E52" stroke-width="1.2" opacity="0.82" marker-end="url(#arr-mini)"></line>
          <rect x="${x + 242}" y="${y + 79}" width="56" height="14" rx="4" fill="#FFFFFF" opacity="0.94"></rect>
          <text x="${x + 270}" y="${y + 89}" text-anchor="middle" font-size="8.4" font-weight="600" fill="#9A3412">${svgLabel("F_{乙→丙}=10")}</text>

          <line x1="${x + 146}" y1="${y + 142}" x2="${x + 308}" y2="${y + 142}" stroke="#B56E52" stroke-width="1.4" marker-end="url(#arr-mini)"></line>
          <rect x="${x + 195}" y="${y + 145}" width="64" height="14" rx="4" fill="#FFFFFF" opacity="0.92"></rect>
          <text x="${x + 227}" y="${y + 155}" text-anchor="middle" font-size="8.8" fill="#9A3412" font-weight="600">${svgLabel("F_{乙→丁} = 30")}</text>
        </g>
        ${showAdded
          ? `<text x="${x + 18}" y="${y + 183}" font-size="9.5" font-weight="600" fill="#DC2626">${svgLabel("+ C_{M}, B_{S} · 市场化联署 & 显式对账 ZERO_DIFF")}</text>`
          : `<text x="${x + 18}" y="${y + 183}" font-size="9.3" fill="#787878">${svgLabel("统计跨省送电 F_{q→p} 与分类非化石电量 E_{g}")}</text>`}
      `;
    }

    // 3. 工商业电力用户
    if (actor.id === "users") {
      return `
        <text x="${x + 14}" y="${y + 46}" font-size="9.6" fill="#3F3F46">• 丙省用户甲 · 直接交易（购电台账）</text>
        <text x="${x + 14}" y="${y + 64}" font-size="9.6" fill="#3F3F46">• 丙省用户乙 · 向售电公司零售购电</text>
        <text x="${x + 14}" y="${y + 82}" font-size="9.6" fill="#3F3F46">• 丁省用户丙 · 电网企业代理购电</text>
        ${showAdded
          ? `<text x="${x + 14}" y="${y + 101}" font-size="9.2" font-weight="600" fill="#DC2626">${svgLabel("+ 跨省直购买方协同签署 P_{k}^{set}")}</text>`
          : `<text x="${x + 14}" y="${y + 101}" font-size="9.1" fill="#787878">同一企业既接收电能，也使用发布的因子</text>`}
      `;
    }

    // 4. 外部使用方 / 公众
    if (actor.id === "public") {
      return `
        <text x="${x + 14}" y="${y + 44}" font-size="9.6" fill="#3F3F46">${svgLabel("用户侧购电核算：Em_{购电} = E_{购电} × EF_{用电}")}</text>
        ${showAdded
          ? `<text x="${x + 14}" y="${y + 64}" font-size="9.2" font-weight="600" fill="#DC2626">${svgLabel("+ 查版本链并三态 VerifyZK（FULL / FACTORS_ONLY）")}</text>`
          : `<text x="${x + 14}" y="${y + 64}" font-size="9.2" fill="#787878">仅采用公告四位因子 f，无法公开复核计算</text>`}
      `;
    }

    // 5. 国家气候战略中心等核算机构（右下核心深色卡片，对比感极强）
    if (actor.id === "calc") {
      if (!showAdded) {
        return `
          <rect x="${x + 14}" y="${y + 44}" width="${w - 28}" height="42" rx="6" fill="#27272A" stroke="#3F3F46" stroke-width="0.9"></rect>
          <text x="${x + 24}" y="${y + 61}" font-size="9.8" font-weight="600" fill="#F4F4F5">${svgLabel("宏观核算：省内火电排放 Em_{p} 与全国 3 类因子")}</text>
          <text x="${x + 24}" y="${y + 77}" font-size="9.2" fill="#A1A1AA">${svgLabel("EF_{n}（全国平均） · EF_{residual}（扣除交易） · EF_{fossil}（化石能源）")}</text>

          <rect x="${x + 14}" y="${y + 94}" width="${w - 28}" height="42" rx="6" fill="#27272A" stroke="#3F3F46" stroke-width="0.9"></rect>
          <text x="${x + 24}" y="${y + 111}" font-size="9.8" font-weight="600" fill="#F4F4F5">${svgLabel("省区耦合：7 区域平均 EF_{r} + 30 省级平均 EF_{p}")}</text>
          <text x="${x + 24}" y="${y + 127}" font-size="9.2" fill="#A1A1AA">基于年鉴汇总与电网交换测算 40 个四位因子（过程不公开）</text>
        `;
      }
      return `
        <rect x="${x + 14}" y="${y + 42}" width="194" height="58" rx="6" fill="#27272A" stroke="#52525B" stroke-width="0.9"></rect>
        <text x="${x + 22}" y="${y + 59}" font-size="9.6" font-weight="700" fill="#C4B5FD">${svgLabel("月度计算 Π_{t}（M1–M6）")}</text>
        <text x="${x + 22}" y="${y + 74}" font-size="8.9" fill="#E4E4E7">${svgLabel("Phase 1 绑定 cm(Z_{t}) → 单挑战 r_{t}")}</text>
        <text x="${x + 22}" y="${y + 89}" font-size="8.9" fill="#A1A1AA">${svgLabel("1 条 16 基点等式 · 产出 H_{t}, H_{t}^{grp}")}</text>

        <rect x="${x + 218}" y="${y + 42}" width="194" height="58" rx="6" fill="#27272A" stroke="#52525B" stroke-width="0.9"></rect>
        <text x="${x + 226}" y="${y + 59}" font-size="9.6" font-weight="700" fill="#6EE7B7">${svgLabel("年度与披露 Π_{yr}, Π^{rel}")}</text>
        <text x="${x + 226}" y="${y + 74}" font-size="8.9" fill="#E4E4E7">${svgLabel("同态群加 H_{yr}, C_{grp} · 聚合 813 结算")}</text>
        <text x="${x + 226}" y="${y + 89}" font-size="8.9" fill="#A1A1AA">${svgLabel("M-矩阵残差 · org 静态归并 · 替代表 Y^{±}")}</text>

        <rect x="${x + 14}" y="${y + 108}" width="${w - 28}" height="28" rx="6" fill="#312E81" stroke="#7B42FE" stroke-width="1"></rect>
        <text x="${x + w / 2}" y="${y + 126}" text-anchor="middle" font-size="9.6" font-weight="600" fill="#FFFFFF">${svgLabel("40 因子 f + 可选细表 T_{pub}（三态核验） · 点击检视 F_{1}–F_{6}")}</text>
      `;
    }

    // 6. 底部 RFC 9162 透明日志通栏
    if (actor.id === "log") {
      return `
        <g pointer-events="none">
          <rect x="${x + 300}" y="${y + 12}" width="84" height="20" rx="10" fill="#FFFFFF" stroke="#D8C8FF"></rect>
          <text x="${x + 342}" y="${y + 25.5}" text-anchor="middle" font-size="9.2" font-weight="600" fill="#5B21B6">生态环境部</text>
          <rect x="${x + 390}" y="${y + 12}" width="66" height="20" rx="10" fill="#FFFFFF" stroke="#D8C8FF"></rect>
          <text x="${x + 423}" y="${y + 25.5}" text-anchor="middle" font-size="9.2" font-weight="600" fill="#5B21B6">电网方</text>
          <rect x="${x + 462}" y="${y + 12}" width="76" height="20" rx="10" fill="#FFFFFF" stroke="#D8C8FF"></rect>
          <text x="${x + 500}" y="${y + 25.5}" text-anchor="middle" font-size="9.2" font-weight="600" fill="#5B21B6">国家统计</text>
          <rect x="${x + 544}" y="${y + 12}" width="92" height="20" rx="10" fill="#FFFFFF" stroke="#D8C8FF"></rect>
          <text x="${x + 590}" y="${y + 25.5}" text-anchor="middle" font-size="9.2" font-weight="600" fill="#5B21B6">第三方见证</text>
          <text x="${x + 650}" y="${y + 25.5}" font-size="9.5" font-weight="600" fill="#0E8A5F">${svgLabel("≥ 3/4 独立验只追加一致性 VerifyCons 后联署 STH_{h}")}</text>
          <text x="${x + 14}" y="${y + 52}" font-size="9.3" fill="#52525B">${svgLabel("公开锚定：v, σ, C_{Θ} · h_{R}(含 org) · B_{t}, r^{rcp}_{t} · B_{S}(对账/联署), C_{M}, C_{trade} · AuditSummary_{t}, ReleaseStatus, table_status · h_{pkg}, seed_{t}")}</text>
        </g>
      `;
    }

    // 7. 其余标准机构卡（支持 1 行现行说明 + 1 行本方案红色增量标签）
    const line1Y = h <= 58 ? y + 40 : y + 42;
    const line2Y = y + 58;
    if (h <= 58) {
      return `
        <text x="${x + 13}" y="${line1Y}" font-size="9.2" fill="${showAdded && !actor.proposedOnly ? "#DC2626" : (actor.proposedOnly ? "#991B1B" : "#787878")}" font-weight="${showAdded ? "600" : "400"}">
          ${svgLabel(showAdded ? actor.addedTag : actor.shortSub)}
        </text>
      `;
    }
    return `
      <text x="${x + 13}" y="${line1Y}" font-size="9.2" fill="#787878">${svgLabel(actor.shortSub)}</text>
      ${showAdded
        ? `<text x="${x + 13}" y="${line2Y}" font-size="9.2" font-weight="600" fill="#DC2626">${svgLabel(actor.addedTag)}</text>`
        : ""}
    `;
  }

  function renderSvg() {
    const container = document.getElementById("flow-svg-container");
    const roleSet = getRoleFocusSet();
    const curStep = getActiveStepObj();
    const showAdded = state.mode !== "present";
    const activeEdgeSet = new Set(state.mode === "step" ? curStep.edgeIds : []);
    const activeActorSet = new Set();

    if (state.mode === "step") {
      curStep.edgeIds.forEach(eid => {
        const e = edgeMap[eid];
        activeActorSet.add(e.from);
        activeActorSet.add(e.to);
      });
    } else {
      ACTORS.forEach(a => activeActorSet.add(a.id));
    }

    const defs = `
      <defs>
        <marker id="arr-existing" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5.8" markerHeight="5.8" orient="auto-start-reverse">
          <path d="M 0 1.4 L 9 5 L 0 8.6 z" fill="#52525B"></path>
        </marker>
        <marker id="arr-public" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto-start-reverse">
          <path d="M 0 1.4 L 9 5 L 0 8.6 z" fill="#2563EB"></path>
        </marker>
        <marker id="arr-private" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto-start-reverse">
          <path d="M 0 1.4 L 9 5 L 0 8.6 z" fill="#EA580C"></path>
        </marker>
        <marker id="arr-proof" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto-start-reverse">
          <path d="M 0 1.4 L 9 5 L 0 8.6 z" fill="#0E8A5F"></path>
        </marker>
        <marker id="arr-mini" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#B56E52"></path>
        </marker>
      </defs>
    `;

    // 极简虚线外框（对应 PDF 中「发电侧」外框及物理电力流浅背景带）
    const groupFrames = `
      <g class="bg-zones" pointer-events="none">
        <!-- 发电侧外框（包含电厂与检测机构） -->
        <rect x="18" y="104" width="270" height="200" rx="10" fill="#FFFBF7" stroke="#E5C8B2" stroke-width="1" stroke-dasharray="4 3"></rect>
        <!-- 顶部交易层微标签 -->
        <text x="18" y="28" font-size="10" font-weight="600" fill="#9CA3AF" letter-spacing="0.04em">电力市场交易与结算</text>
        <text x="18" y="42" font-size="9" fill="#9CA3AF">同名机构位置与 PDF 两图完全一致</text>
      </g>
    `;

    // 确定当前模式渲染哪些边
    const edgesToRender = state.mode === "present"
      ? EXISTING_EDGES
      : (state.mode === "proposed" ? [...EXISTING_EDGES, ...EDGES] : [...EXISTING_EDGES, ...EDGES]);

    // 排序使高亮边处于最上层
    const sortedEdges = [...edgesToRender].sort((a, b) => {
      const rank = e => {
        if (state.selectedEdgeId === e.id) return 4;
        if (state.mode === "step" && activeEdgeSet.has(e.id)) return 3;
        if (e.channel !== "existing") return 2;
        return 1;
      };
      return rank(a) - rank(b);
    });

    const edgeLabelItems = [];
    const edgePathsSvg = sortedEdges.map(edge => {
      if (!state.channels[edge.channel]) return "";
      const roleOk = isEdgeVisibleInRole(edge, roleSet);
      const meta = CHANNEL_META[edge.channel];
      const d = buildOrthogonalPath(edge.pts, 8);

      let cls = "flow-edge-group";
      let labelMode = "none";
      let showPulse = false;

      if (!roleOk) {
        cls += " is-dimmed";
      } else if (state.selectedEdgeId) {
        if (edge.id === state.selectedEdgeId) { cls += " is-active"; labelMode = "full"; showPulse = true; }
        else cls += " is-dimmed";
      } else if (state.selectedActorId) {
        if (edge.from === state.selectedActorId || edge.to === state.selectedActorId) {
          cls += " is-active";
          labelMode = edge.svgText ? "full" : "none";
        } else {
          cls += " is-dimmed";
        }
      } else if (state.mode === "present") {
        cls += " is-active";
        if (edge.svgText) labelMode = "subtle";
      } else if (state.mode === "proposed") {
        if (edge.channel === "existing") {
          cls += state.diffOnly ? " is-dimmed" : " is-muted";
          if (!state.diffOnly && ["x_gen_grid", "x_grid_users", "x_gen_stat"].includes(edge.id)) labelMode = "subtle";
        } else {
          cls += " is-active";
          if (["e4_gen_plat_pub", "e5_plat_log", "e7_plat_calc", "e8_traders_grid", "e9_grid_log", "e11_pub_public", "e12_log_public"].includes(edge.id)) {
            labelMode = "full";
          }
        }
      } else {
        // step mode
        if (edge.channel === "existing") {
          cls += " is-dimmed";
        } else if (activeEdgeSet.has(edge.id)) {
          cls += " is-active";
          labelMode = "full";
          showPulse = true;
        } else if (edge.step < state.currentStep) {
          cls += " is-past";
        } else {
          cls += " is-dimmed";
        }
      }

      if (labelMode !== "none" && edge.svgText && edge.labelPos) {
        let [lx, ly] = edge.labelPos;
        const plainText = edge.svgText.replace(/[_^{}]/g, "");
        // 按中英文字符精确估算宽度，避免胶囊过宽溢出边界
        let units = 0;
        for (const ch of plainText) units += /[\u4e00-\u9fff]/.test(ch) ? 9.4 : 5.4;
        const approxW = Math.max(46, units + 16);
        // 安全夹逼在画布 [16, 1164] 内部，杜绝右边缘截断
        lx = Math.max(16 + approxW / 2, Math.min(1164 - approxW / 2, lx));
        const strokeCol = labelMode === "subtle" ? "#D4D4D8" : meta.color;
        const textCol = labelMode === "subtle" ? "#52525B" : meta.color;
        edgeLabelItems.push(`
          <g class="flow-edge-group is-active" data-edge="${edge.id}" transform="translate(${lx.toFixed(1)}, ${ly})">
            <rect x="${(-approxW / 2).toFixed(1)}" y="-9.5" width="${approxW.toFixed(1)}" height="19" rx="9.5"
              fill="#FFFFFF" stroke="${strokeCol}" stroke-width="${labelMode === "subtle" ? 0.9 : 1.15}"></rect>
            <text x="0" y="3.2" text-anchor="middle" font-size="9.1" font-weight="600" fill="${textCol}">${svgLabel(edge.svgText)}</text>
          </g>
        `);
      }

      const strokeW = edge.channel === "existing" ? 1.45 : 1.95;
      return `
        <g class="${cls}" data-edge="${edge.id}">
          <path d="${d}" stroke="transparent" stroke-width="13" fill="none"></path>
          <path class="flow-edge-path" d="${d}"
            stroke="${meta.color}" stroke-width="${strokeW}"
            ${meta.dash ? `stroke-dasharray="${meta.dash}"` : ""}
            marker-end="url(#arr-${edge.channel})"></path>
          ${showPulse ? `<path class="flow-edge-pulse" d="${d}" stroke="#FFFFFF" stroke-width="2" opacity="0.82"></path>` : ""}
        </g>
      `;
    }).join("");

    // 渲染所有机构卡片（现行模式下隐藏 proposedOnly 并在底部放一个可点击切换提示条）
    const actorsSvg = ACTORS.map(actor => {
      if (actor.proposedOnly && state.mode === "present") {
        if (actor.id === "log") {
          return `
            <g class="actor-node" id="present-log-cta" style="cursor:pointer;">
              <rect x="18" y="616" width="1144" height="68" rx="10" fill="#FAFAFA" stroke="#D4D4D8" stroke-width="1.1" stroke-dasharray="6 4"></rect>
              <text x="590" y="646" text-anchor="middle" font-size="11.5" font-weight="600" fill="#52525B">现行体系无透明日志与公开密码学核验底座</text>
              <text x="590" y="666" text-anchor="middle" font-size="10" fill="#7B42FE" font-weight="600">点击此处或上方「本方案可验证体系（增量对照）」原地叠加 Pedersen 向量承诺、双签结算对账与三态 ZK 核验 →</text>
            </g>
          `;
        }
        return "";
      }

      const st = GROUP_STYLE[actor.group];
      const inRole = !roleSet || roleSet.has(actor.id);
      const isAct = activeActorSet.has(actor.id);
      const isSel = state.selectedActorId === actor.id;

      let cls = "actor-node";
      if (!inRole) cls += " is-dimmed";
      else if (state.mode === "step" && !state.selectedActorId && !state.selectedEdgeId) cls += isAct ? " is-active" : " is-dimmed";
      else if (state.selectedEdgeId) {
        const e = edgeMap[state.selectedEdgeId];
        cls += (e.from === actor.id || e.to === actor.id) ? " is-active" : " is-dimmed";
      }
      if (isSel) cls += " is-selected";

      const isAddedGlow = showAdded && (actor.proposedOnly || ["gen", "grid", "platform", "prov_mee", "calc", "publisher", "public", "exchange"].includes(actor.id));
      const strokeCol = isSel ? "#7B42FE" : (actor.proposedOnly ? st.stroke : st.stroke);

      return `
        <g class="${cls}" data-actor="${actor.id}">
          <rect class="node-box" x="${actor.x}" y="${actor.y}" width="${actor.w}" height="${actor.h}" rx="9"
            fill="${st.fill}" stroke="${strokeCol}" stroke-width="${st.isDark ? 1.8 : 1.2}"></rect>
          <!-- Artificial Analysis 标志性左上迷你语义色块 -->
          <rect x="${actor.x + 12}" y="${actor.y + 13}" width="8" height="8" rx="2" fill="${st.swatch}"></rect>
          <text x="${actor.x + 26}" y="${actor.y + 21}" font-size="${actor.id === "calc" || actor.id === "grid" ? 13 : 11.8}" font-weight="700" fill="${st.titleColor}">${escapeHtml(actor.name)}</text>
          ${showAdded && actor.proposedOnly ? `
            <rect x="${actor.x + actor.w - 46}" y="${actor.y + 10}" width="36" height="16" rx="8" fill="#FEF2F2" stroke="#FECACA" stroke-width="0.8"></rect>
            <text x="${actor.x + actor.w - 28}" y="${actor.y + 21}" text-anchor="middle" font-size="8.6" font-weight="700" fill="#DC2626">新增</text>
          ` : (isAddedGlow && !st.isDark ? `
            <circle cx="${actor.x + actor.w - 14}" cy="${actor.y + 17}" r="3.2" fill="#DC2626"></circle>
          ` : "")}
          ${renderActorInterior(actor, showAdded)}
        </g>
      `;
    }).join("");

    container.innerHTML = `
      <svg viewBox="0 0 1180 700" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="年度电力排放因子可验证核算系统结构图">
        ${defs}
        ${groupFrames}
        ${edgePathsSvg}
        ${actorsSvg}
        <g class="edge-labels-top">${edgeLabelItems.join("")}</g>
      </svg>
    `;

    const logCta = container.querySelector("#present-log-cta");
    if (logCta) {
      logCta.addEventListener("click", (ev) => {
        ev.stopPropagation();
        state.mode = "proposed";
        renderAll();
      });
    }

    container.querySelectorAll(".actor-node[data-actor]").forEach(el => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        state.selectedEdgeId = null;
        state.selectedActorId = (state.selectedActorId === el.dataset.actor) ? null : el.dataset.actor;
        renderAll();
      });
    });

    container.querySelectorAll(".flow-edge-group[data-edge]").forEach(el => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        state.selectedActorId = null;
        state.selectedEdgeId = (state.selectedEdgeId === el.dataset.edge) ? null : el.dataset.edge;
        renderAll();
      });
    });

    container.querySelector("svg").addEventListener("click", () => {
      if (state.selectedActorId || state.selectedEdgeId) {
        state.selectedActorId = null;
        state.selectedEdgeId = null;
        renderAll();
      }
    });
  }

  function renderScrubber() {
    const el = document.getElementById("flow-step-scrubber");
    el.classList.toggle("is-hidden", state.mode !== "step");
    if (state.mode !== "step") return;

    el.innerHTML = STEPS.map(s => {
      const isAct = s.step === state.currentStep;
      const isDone = s.step < state.currentStep;
      return `
        <button class="scrub-item ${isAct ? "active" : ""} ${isDone ? "done" : ""}" data-step="${s.step}">
          <span class="scrub-num">${String(s.step).padStart(2, "0")}</span>
          <span class="scrub-short">${escapeHtml(s.short)}</span>
        </button>
      `;
    }).join("");

    el.querySelectorAll(".scrub-item").forEach(btn => {
      btn.addEventListener("click", () => {
        stopPlay();
        state.mode = "step";
        state.currentStep = Number(btn.dataset.step);
        state.selectedActorId = null;
        state.selectedEdgeId = null;
        renderAll();
      });
    });
  }

  function renderInspector() {
    const el = document.getElementById("flow-inspector");

    // 选中某条数据通道
    if (state.selectedEdgeId) {
      const e = edgeMap[state.selectedEdgeId];
      const meta = CHANNEL_META[e.channel];
      const fromA = actorMap[e.from];
      const toA = actorMap[e.to];
      el.innerHTML = `
        <div class="inspector-header">
          <div class="inspector-kicker">${e.step ? `形式化密码学通道 · 步骤 ${e.step}` : "现行业务与物理通道"}</div>
          <h3 class="inspector-title">${e.labelTex}</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
            <span class="tag-badge ${meta.tagClass}">${meta.name}</span>
            <button class="role-chip" id="btn-clear-inspect">← 返回总览</button>
          </div>
        </div>
        <div class="inspector-block">
          <h4>传输消息与数学定义</h4>
          <div class="formula-box" style="margin:4px 0;">${e.messageTex}</div>
          <table class="kv-table">
            <tr><th>发送方</th><td><strong>${escapeHtml(fromA.name)}</strong></td></tr>
            <tr><th>接收方</th><td><strong>${escapeHtml(toA.name)}</strong></td></tr>
            <tr><th>可见范围</th><td>${e.visibility}</td></tr>
          </table>
        </div>
        <div class="inspector-block">
          <h4>检验谓词与安全目标</h4>
          <table class="kv-table">
            <tr><th>核验方式</th><td>${e.verifyTex}</td></tr>
            <tr><th>抵御威胁</th><td>${e.threat}</td></tr>
          </table>
          <div style="margin-top:8px;display:flex;gap:5px;flex-wrap:wrap;">
            ${e.constraints.map(c => `<span class="tag-badge tag-purple">${escapeHtml(c)}</span>`).join("")}
          </div>
        </div>
      `;
      typeset(el);
      document.getElementById("btn-clear-inspect").addEventListener("click", () => {
        state.selectedEdgeId = null;
        renderAll();
      });
      return;
    }

    // 选中某个机构节点
    if (state.selectedActorId) {
      const a = actorMap[state.selectedActorId];
      const pool = state.mode === "present" ? EXISTING_EDGES : allEdges;
      const relatedEdges = pool.filter(e => e.from === a.id || e.to === a.id);
      el.innerHTML = `
        <div class="inspector-header">
          <div class="inspector-kicker">系统实体档案 · 职责增量与隐私边界</div>
          <h3 class="inspector-title">${escapeHtml(a.name)}</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
            <span class="tag-badge tag-existing">${a.trust}</span>
            <button class="role-chip" id="btn-clear-inspect">← 返回总览</button>
          </div>
        </div>
        <div class="inspector-block">
          <h4>现行工作（图 1 基准）</h4>
          <div style="font-size:0.8rem;color:var(--ink-700);line-height:1.55;">${a.presentWork}</div>
        </div>
        <div class="inspector-block block-diff">
          <h4>本方案新增密码学职责（图 2 红字增量）</h4>
          <div style="font-size:0.8rem;color:var(--ink-800);line-height:1.55;">${a.addedWork}</div>
        </div>
        ${a.sampleTable ? `
          <div class="inspector-block">
            <h4>机组月度台账示例（同 PDF 左栏）</h4>
            <table class="kv-table">
              ${a.sampleTable.map(row => `<tr><th>${row.k}</th><td>${row.v}</td></tr>`).join("")}
            </table>
          </div>
        ` : ""}
        <div class="inspector-block">
          <h4>数据可见与隔离边界</h4>
          <table class="kv-table">
            <tr><th>授权可见</th><td>${a.seesPlaintext.map(x => `• ${x}`).join("<br/>")}</td></tr>
            <tr><th>严格隔离</th><td>${a.hiddenFrom.map(x => `• ${x}`).join("<br/>")}</td></tr>
          </table>
        </div>
        <div class="inspector-block">
          <h4>关联通道（${relatedEdges.length} 条）</h4>
          <div class="edge-mini-list">
            ${relatedEdges.map(e => {
              const dir = e.from === a.id ? `发出 → ${actorMap[e.to].name}` : `接收 ← ${actorMap[e.from].name}`;
              const m = CHANNEL_META[e.channel];
              const prefix = e.step ? `[步${e.step}] ` : "[现行] ";
              return `
                <div class="edge-mini-card" data-jump-edge="${e.id}">
                  <div class="edge-mini-route">
                    <span>${prefix}${escapeHtml(dir)}</span>
                    <span class="tag-badge ${m.tagClass}" style="font-size:0.67rem;">${m.name.replace("新增：", "")}</span>
                  </div>
                  <div class="edge-mini-payload">${e.labelTex}</div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
        ${a.id === "calc" ? `
          <button class="ctrl-btn ctrl-primary" id="btn-jump-plaintext" style="width:100%;">
            进入「明文演算 $F_1\\text{–}F_6$ 与 21 组约束」→
          </button>
        ` : ""}
      `;
      typeset(el);
      document.getElementById("btn-clear-inspect").addEventListener("click", () => {
        state.selectedActorId = null;
        renderAll();
      });
      el.querySelectorAll("[data-jump-edge]").forEach(card => {
        card.addEventListener("click", () => {
          state.selectedActorId = null;
          state.selectedEdgeId = card.dataset.jumpEdge;
          renderAll();
        });
      });
      const jb = document.getElementById("btn-jump-plaintext");
      if (jb) jb.addEventListener("click", () => window.VC.APP.switchTab("plaintext"));
      return;
    }

    // 默认检视视图：按三种模式分别给出最有信息量的面板
    if (state.mode === "present") {
      el.innerHTML = `
        <div class="inspector-header">
          <div class="inspector-kicker">现行架构诊断 · PDF 图 1 对照</div>
          <h3 class="inspector-title">现行流程的三类可信缺口</h3>
          <div style="font-size:0.78rem;color:var(--ink-500);">点击左侧任意机构或连线可查看详情；或切至「本方案可验证体系」原地查看改造增量。</div>
        </div>
        <div class="inspector-block block-diff">
          <h4>1. 采集端难以溯源</h4>
          <div style="font-size:0.79rem;color:var(--ink-700);line-height:1.55;">省级年度统计汇总掩盖了单厂月度的发电/供热用煤分摊偏差与煤样检测真实性，缺少逐槽数字承诺与防漏收回执。</div>
        </div>
        <div class="inspector-block block-diff">
          <h4>2. 计算端不可公开复核（含省际矩阵风险）</h4>
          <div style="font-size:0.79rem;color:var(--ink-700);line-height:1.55;">仅公告 40 个因子结果而不公开逐机明细与省际矩阵 $F_{q\\to p}$；实测表明仅靠年鉴与直流线路窗口，北京因子仍可被单方压低约 $0.15\\,\\mathrm{kgCO_2/kWh}$。</div>
        </div>
        <div class="inspector-block block-diff">
          <h4>3. 披露端存在联合反推风险</h4>
          <div style="font-size:0.79rem;color:var(--ink-700);line-height:1.55;">若额外公布按地区/容量/燃料细分的统计表，结合已发布省级因子联立约束会缩小单个企业燃料用量的取值区间（忽略因子约束时每批出现 30–33 项保护不足）。</div>
        </div>
        <button class="ctrl-btn ctrl-primary" id="btn-switch-proposed" style="width:100%;">
          原地叠加「本方案可验证体系（增量对照）」→
        </button>
      `;
      typeset(el);
      document.getElementById("btn-switch-proposed").addEventListener("click", () => {
        state.mode = "proposed";
        renderAll();
      });
      return;
    }

    if (state.mode === "proposed") {
      const roleNote = state.roleFilter === "all"
        ? ""
        : `<div class="inspector-block">
            <h4>当前隐私视角：${escapeHtml(ROLE_FILTERS.find(r => r.id === state.roleFilter).label)}</h4>
            <div style="font-size:0.78rem;color:var(--ink-700);">
              ${state.roleFilter === "public"
                ? "已屏蔽全部橙色虚线（授权明文开口），公众仅见公开承诺、40 个因子、公开细表与 14 份零知识证明。"
                : "已高亮该角色直接参与的机构与通道，其余隔离部分淡化显示。"}
            </div>
          </div>`;

      el.innerHTML = `
        <div class="inspector-header">
          <div class="inspector-kicker">增量改造对照 · PDF 图 2 对齐</div>
          <h3 class="inspector-title">本方案在哪些位置切入密码学机制？</h3>
          <div style="font-size:0.78rem;color:var(--ink-500);">点击画布中任意机构或连线查看精确公式与隐私边界，或切换「12 步协议动态演示」按时间序播放。</div>
        </div>
        ${roleNote}
        <div class="inspector-block block-diff">
          <h4>四处核心增量与 v4.8 协议加固（I1–I4）</h4>
          <table class="kv-table">
            <tr><th>发电 & 平台</th><td>逐槽 15 维 Pedersen 承诺 $P_{t,i}$ + 双回执树；名录 $\\mathcal R$ 增 20 位法人字段 $\\mathit{org}$（TC-2）。</td></tr>
            <tr><th>电网 & 交易</th><td>813 笔双签承诺 $P_k^{\\rm set}$ + 原件独立异议 + 显式 <code>ZERO_DIFF</code> 对账 + 市场化子集联署（TC-1）。</td></tr>
            <tr><th>核算 & 披露</th><td>Phase-1 绑定 + 跨月同态 $H_{\\rm yr},C_{\\rm grp}$；D1 静态 $\\mathit{org}$ 归并去重；极端场景独立停发细表（TC-2/TC-4）。</td></tr>
            <tr><th>日志 & 核验</th><td>RFC 9162 $\\ge 3/4$ 联署；增 <code>AuditSummary_t</code>、跨四位舍入界 <code>ReleaseStatus</code> 替代链与三态核验器（TC-3/TC-4）。</td></tr>
          </table>
        </div>
        <div class="inspector-block">
          <h4>关键密码学通道速览（点击定位高亮）</h4>
          <div class="edge-mini-list">
            ${["e4_gen_plat_pub", "e5_plat_log", "e7_plat_calc", "e8_traders_grid", "e10_calc_log", "e12_log_public"].map(eid => {
              const e = edgeMap[eid];
              const m = CHANNEL_META[e.channel];
              return `
                <div class="edge-mini-card" data-jump-edge="${e.id}">
                  <div class="edge-mini-route">
                    <span>[步${e.step}] ${escapeHtml(actorMap[e.from].name)} → ${escapeHtml(actorMap[e.to].name)}</span>
                    <span class="tag-badge ${m.tagClass}" style="font-size:0.66rem;">${m.name.replace("新增：", "")}</span>
                  </div>
                  <div class="edge-mini-payload">${e.labelTex}</div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
        <button class="ctrl-btn ctrl-primary" id="btn-switch-step" style="width:100%;">
          ▶ 启动「12 步协议动态演示」→
        </button>
      `;
      typeset(el);
      el.querySelectorAll("[data-jump-edge]").forEach(card => {
        card.addEventListener("click", () => {
          state.selectedEdgeId = card.dataset.jumpEdge;
          renderAll();
        });
      });
      document.getElementById("btn-switch-step").addEventListener("click", () => {
        state.mode = "step";
        state.currentStep = 1;
        renderAll();
      });
      return;
    }

    // step 模式
    const s = getActiveStepObj();
    const stepEdges = s.edgeIds.map(id => edgeMap[id]);
    el.innerHTML = `
      <div class="inspector-header">
        <div class="inspector-kicker">步骤 ${s.step} / 12 · 形式化消息拆解</div>
        <h3 class="inspector-title">${s.title}</h3>
        <div style="font-size:0.78rem;color:var(--ink-500);">点击下方通道或左侧机构节点查看完整 LaTeX 消息元组与验证谓词。</div>
      </div>
      <div class="inspector-block">
        <h4>本步发生的数据传递 <span>${stepEdges.length} 条</span></h4>
        <div class="edge-mini-list">
          ${stepEdges.map(e => {
            const m = CHANNEL_META[e.channel];
            return `
              <div class="edge-mini-card" data-jump-edge="${e.id}">
                <div class="edge-mini-route">
                  <span>${escapeHtml(actorMap[e.from].name)} → ${escapeHtml(actorMap[e.to].name)}</span>
                  <span class="tag-badge ${m.tagClass}" style="font-size:0.67rem;">${m.name.replace("新增：", "")}</span>
                </div>
                <div class="edge-mini-payload"><strong>${e.labelTex}</strong> — ${e.verifyTex}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
      ${(s.step === 7 || s.step === 10) ? `
        <button class="ctrl-btn ctrl-primary" id="btn-jump-plaintext" style="width:100%;">
          进入「明文演算 $F_1\\text{–}F_6$ 沙盘」查看电路内部计算 →
        </button>
      ` : ""}
    `;
    typeset(el);
    el.querySelectorAll("[data-jump-edge]").forEach(card => {
      card.addEventListener("click", () => {
        state.selectedEdgeId = card.dataset.jumpEdge;
        renderAll();
      });
    });
    const jumpBtn = document.getElementById("btn-jump-plaintext");
    if (jumpBtn) jumpBtn.addEventListener("click", () => window.VC.APP.switchTab("plaintext"));
  }

  function renderAll() {
    renderToolbar();
    renderBanner();
    renderSvg();
    renderScrubber();
    renderInspector();
  }

  function nextStep() {
    state.mode = "step"; state.selectedActorId = null; state.selectedEdgeId = null;
    state.currentStep = state.currentStep >= 12 ? 1 : state.currentStep + 1;
    renderAll();
  }

  function prevStep() {
    state.mode = "step"; state.selectedActorId = null; state.selectedEdgeId = null;
    state.currentStep = state.currentStep <= 1 ? 12 : state.currentStep - 1;
    renderAll();
  }

  function stopPlay() {
    state.playing = false;
    if (state.playTimer) { clearInterval(state.playTimer); state.playTimer = null; }
  }

  function togglePlay() {
    if (state.playing) { stopPlay(); renderToolbar(); return; }
    state.mode = "step"; state.playing = true; state.selectedActorId = null; state.selectedEdgeId = null;
    renderAll();
    state.playTimer = setInterval(() => {
      if (state.currentStep >= 12) { stopPlay(); renderToolbar(); }
      else { state.currentStep += 1; renderAll(); }
    }, 3400);
  }

  function init() {
    renderPrimitivesStrip();

    const primToggle = document.getElementById("btn-toggle-primitives");
    const primDrawer = document.getElementById("flow-primitives-drawer");
    if (primToggle && primDrawer) {
      primToggle.addEventListener("click", () => {
        const expanded = primToggle.getAttribute("aria-expanded") === "true";
        primToggle.setAttribute("aria-expanded", expanded ? "false" : "true");
        primDrawer.classList.toggle("is-hidden", expanded);
      });
    }

    document.querySelectorAll("#flow-mode-switcher .aa-seg-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        stopPlay();
        state.mode = btn.dataset.mode;
        state.selectedActorId = null;
        state.selectedEdgeId = null;
        renderAll();
      });
    });

    document.getElementById("btn-diff-only").addEventListener("click", () => {
      state.diffOnly = !state.diffOnly;
      renderAll();
    });

    document.getElementById("btn-step-prev").addEventListener("click", () => { stopPlay(); prevStep(); });
    document.getElementById("btn-step-next").addEventListener("click", () => { stopPlay(); nextStep(); });
    document.getElementById("btn-step-play").addEventListener("click", togglePlay);

    document.querySelectorAll("#flow-channel-filters .legend-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        state.channels[btn.dataset.channel] = !state.channels[btn.dataset.channel];
        renderAll();
      });
    });

    renderAll();
  }

  return { init, nextStep, prevStep, togglePlay, stopPlay };
})();
