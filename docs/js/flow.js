/* ==========================================================================
   板块 1：全流程数据传递与机构交换交互沙盘
   ========================================================================== */
window.VC = window.VC || {};

window.VC.FLOW = (function () {
  const { ACTORS, PHASES, STEPS, EDGES, ROLE_FILTERS } = window.VC.DATA;

  const CHANNEL_META = {
    public:  { name: "公开数据 / 承诺与摘要", color: "#0b5cab", dash: "", tagClass: "tag-public" },
    private: { name: "授权明文 / 承诺开口",   color: "#c26a0a", dash: "7 5", tagClass: "tag-private" },
    proof:   { name: "零知识证明 / 回执与日志", color: "#117a53", dash: "", tagClass: "tag-proof" }
  };

  const GROUP_STYLE = {
    gov:      { fill: "#edf3fa", stroke: "#004182", badge: "#004182" },
    infra:    { fill: "#eef8f4", stroke: "#117a53", badge: "#117a53" },
    external: { fill: "#fdf2f2", stroke: "#af2125", badge: "#af2125" },
    source:   { fill: "#fff8ee", stroke: "#b86109", badge: "#b86109" },
    hub:      { fill: "#eef4fb", stroke: "#0b5cab", badge: "#0b5cab" },
    core:     { fill: "#e6effa", stroke: "#004182", badge: "#af2125" },
    audit:    { fill: "#f4f6f9", stroke: "#475569", badge: "#475569" },
    grid:     { fill: "#f2f5fb", stroke: "#3b5998", badge: "#3b5998" }
  };

  const state = {
    mode: "step",         // "step" | "all"
    currentStep: 1,       // 1..12
    roleFilter: "all",
    channels: { public: true, private: true, proof: true },
    selectedActorId: null,
    selectedEdgeId: null,
    playing: false,
    playTimer: null
  };

  const actorMap = {};
  ACTORS.forEach(a => { actorMap[a.id] = a; });
  const edgeMap = {};
  EDGES.forEach(e => { edgeMap[e.id] = e; });

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 计算从矩形中心沿方向 (dx, dy) 交于矩形外框的锚点
  function boxAnchor(box, targetX, targetY) {
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    const dx = targetX - cx;
    const dy = targetY - cy;
    if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) return { x: cx, y: cy };
    const hw = box.w / 2 + 2;
    const hh = box.h / 2 + 2;
    const tx = Math.abs(dx) > 0.001 ? hw / Math.abs(dx) : Infinity;
    const ty = Math.abs(dy) > 0.001 ? hh / Math.abs(dy) : Infinity;
    const t = Math.min(tx, ty);
    return { x: cx + dx * t, y: cy + dy * t };
  }

  function computeEdgeGeometry(edge) {
    const a = actorMap[edge.from];
    const b = actorMap[edge.to];
    const ax = a.x + a.w / 2, ay = a.y + a.h / 2;
    const bx = b.x + b.w / 2, by = b.y + b.h / 2;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    const vx = bx - ax, vy = by - ay;
    const len = Math.hypot(vx, vy) || 1;
    const nx = -vy / len, ny = vx / len;
    const bend = edge.bend || 0;
    const cx = mx + nx * bend;
    const cy = my + ny * bend;

    const p0 = boxAnchor(a, cx, cy);
    const p1 = boxAnchor(b, cx, cy);
    // 二次贝塞尔 t=0.5 处作为文字标签位置
    const lx = 0.25 * p0.x + 0.5 * cx + 0.25 * p1.x;
    const ly = 0.25 * p0.y + 0.5 * cy + 0.25 * p1.y;
    const d = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    return { d, lx, ly };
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
    // 公众视角隐藏所有授权明文边
    if (state.roleFilter === "public" && edge.channel === "private") return false;
    return roleSet.has(edge.from) && roleSet.has(edge.to);
  }

  function renderToolbar() {
    const stepObj = getActiveStepObj();
    const pillsEl = document.getElementById("flow-phase-pills");
    pillsEl.innerHTML = PHASES.map(p => {
      const isCur = state.mode === "step" && p.id === stepObj.phase;
      return `<button class="phase-pill ${isCur ? "active" : ""}" data-phase="${p.id}">${escapeHtml(p.name)}</button>`;
    }).join("");

    pillsEl.querySelectorAll(".phase-pill").forEach(btn => {
      btn.addEventListener("click", () => {
        stopPlay();
        const pid = Number(btn.dataset.phase);
        const phase = PHASES.find(x => x.id === pid);
        state.mode = "step";
        state.currentStep = phase.steps[0];
        state.selectedActorId = null;
        state.selectedEdgeId = null;
        renderAll();
      });
    });

    const roleEl = document.getElementById("flow-role-filters");
    roleEl.innerHTML = ROLE_FILTERS.map(r => `
      <button class="role-chip ${state.roleFilter === r.id ? "active" : ""}" data-role="${r.id}">
        ${escapeHtml(r.label)}
      </button>
    `).join("");

    roleEl.querySelectorAll(".role-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        state.roleFilter = btn.dataset.role;
        renderAll();
      });
    });

    document.querySelectorAll("#flow-channel-filters .legend-chip").forEach(btn => {
      const ch = btn.dataset.channel;
      btn.classList.toggle("active", !!state.channels[ch]);
    });

    const playBtn = document.getElementById("btn-step-play");
    playBtn.textContent = state.playing ? "⏸ 暂停演示" : "▶ 逐步演示";

    const allBtn = document.getElementById("btn-step-all");
    allBtn.classList.toggle("active", state.mode === "all");
  }

  function renderBanner() {
    const banner = document.getElementById("flow-step-banner");
    if (state.mode === "all") {
      banner.innerHTML = `
        <div>
          <span class="step-banner-badge">全景视图</span>
          <span class="step-banner-title">年度全链路数据传递与机构交换总览（11 类参与方 · 21 条数据通道）</span>
          <div class="step-banner-summary">点击任意机构节点或传输连线，在右侧查看精确数据结构、明文可见边界与对应零知识约束；或点击“逐步演示”按年度 12 步动画播放。</div>
        </div>
        <div class="step-banner-meta">
          <span class="tag-badge tag-public">公开承诺/摘要</span>
          <span class="tag-badge tag-private">授权明文</span>
          <span class="tag-badge tag-proof">证明与回执</span>
        </div>
      `;
      return;
    }

    const s = getActiveStepObj();
    const phase = PHASES.find(p => p.id === s.phase);
    const activeChannels = new Set(s.edgeIds.map(id => edgeMap[id].channel));
    const badges = Array.from(activeChannels).map(ch => {
      const m = CHANNEL_META[ch];
      return `<span class="tag-badge ${m.tagClass}">${m.name}</span>`;
    }).join("");

    banner.innerHTML = `
      <div>
        <span class="step-banner-badge">步骤 ${s.step} / 12 · ${escapeHtml(phase.name)}</span>
        <span class="step-banner-title">${escapeHtml(s.title)}</span>
        <div class="step-banner-summary">${escapeHtml(s.summary)}</div>
      </div>
      <div class="step-banner-meta">${badges}</div>
    `;
  }

  function renderSvg() {
    const container = document.getElementById("flow-svg-container");
    const roleSet = getRoleFocusSet();
    const curStep = getActiveStepObj();
    const activeEdgeSet = new Set(curStep.edgeIds);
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

    // 箭头标记定义
    const defs = `
      <defs>
        <marker id="arr-public" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#0b5cab"></path>
        </marker>
        <marker id="arr-private" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#c26a0a"></path>
        </marker>
        <marker id="arr-proof" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
          <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="#117a53"></path>
        </marker>
      </defs>
    `;

    // 柔和分区背景带（顶标签位于区块左上角留白区，绝不遮挡节点）
    const swimlanes = `
      <g class="swimlanes">
        <rect x="14" y="14" width="1052" height="122" rx="10" fill="#f2f6fb" stroke="#dde6f2" stroke-dasharray="4 4"></rect>
        <text x="26" y="34" font-size="11" fill="#637892" font-weight="600">治理、登记与公开核验层（透明日志 + 公众零明文验证）</text>

        <rect x="14" y="154" width="1052" height="244" rx="10" fill="#f9fbfd" stroke="#e4ebf3" stroke-dasharray="4 4"></rect>
        <text x="26" y="174" font-size="11" fill="#637892" font-weight="600">发电月报存证、碳市场归集与核心核算层（明文 F1–F6 与零知识证明生成）</text>

        <rect x="14" y="410" width="1052" height="156" rx="10" fill="#f8f9fb" stroke="#e4e8f0" stroke-dasharray="4 4"></rect>
        <text x="26" y="430" font-size="11" fill="#637892" font-weight="600">源头物理审计支线（F_aud）与跨省电网双签结算层</text>
      </g>
    `;

    // 排序：让当前高亮边最后渲染，并将文字胶囊独立提到 actorsSvg 之上的顶层，彻底消除节点遮挡标签
    const sortedEdges = [...EDGES].sort((a, b) => {
      const aAct = (state.mode === "step" && activeEdgeSet.has(a.id)) || state.selectedEdgeId === a.id ? 2 : (a.step < state.currentStep ? 1 : 0);
      const bAct = (state.mode === "step" && activeEdgeSet.has(b.id)) || state.selectedEdgeId === b.id ? 2 : (b.step < state.currentStep ? 1 : 0);
      return aAct - bAct;
    });

    const edgeLabelItems = [];
    const edgePathsSvg = sortedEdges.map(edge => {
      if (!state.channels[edge.channel]) return "";
      const roleOk = isEdgeVisibleInRole(edge, roleSet);
      const meta = CHANNEL_META[edge.channel];
      const geom = computeEdgeGeometry(edge);

      let cls = "flow-edge-group";
      let labelMode = "none"; // "none" | "full" | "compact"
      let showPulse = false;

      if (!roleOk) {
        cls += " is-dimmed";
      } else if (state.selectedEdgeId) {
        if (edge.id === state.selectedEdgeId) {
          cls += " is-active";
          labelMode = "full";
          showPulse = true;
        } else {
          cls += " is-dimmed";
        }
      } else if (state.selectedActorId) {
        if (edge.from === state.selectedActorId || edge.to === state.selectedActorId) {
          cls += " is-active";
          // 选中节点同时高亮多条关联边时，用紧凑步骤徽章避免重叠，完整字段在右侧抽屉一览
          labelMode = "compact";
        } else {
          cls += " is-dimmed";
        }
      } else if (state.mode === "all") {
        cls += " is-past";
        if (["e4_gen_plat_pub", "e7_plat_calc", "e8_traders_grid", "e9_grid_calc", "e11_pub_public", "e12_log_public"].includes(edge.id)) {
          labelMode = "full";
        }
      } else {
        if (activeEdgeSet.has(edge.id)) {
          cls += " is-active";
          labelMode = "full";
          showPulse = true;
        } else if (edge.step < state.currentStep) {
          cls += " is-past";
        } else {
          cls += " is-dimmed";
        }
      }

      if (labelMode !== "none") {
        const lx = geom.lx + (edge.labelDx || 0);
        const ly = geom.ly + (edge.labelDy || 0);
        const text = labelMode === "compact" ? `步${edge.step}` : edge.label;
        const approxW = labelMode === "compact" ? 38 : Math.max(82, text.length * 9.8 + 18);
        edgeLabelItems.push(`
          <g class="flow-edge-group is-active" data-edge="${edge.id}" transform="translate(${lx.toFixed(1)}, ${ly.toFixed(1)})">
            <rect class="edge-label-bg" x="${(-approxW / 2).toFixed(1)}" y="-11" width="${approxW.toFixed(1)}" height="22" rx="11"
              fill="#ffffff" stroke="${meta.color}" stroke-width="1.35"></rect>
            <text x="0" y="3.6" text-anchor="middle" font-size="${labelMode === "compact" ? 10.5 : 11}" font-weight="700" fill="${meta.color}">${escapeHtml(text)}</text>
          </g>
        `);
      }

      return `
        <g class="${cls}" data-edge="${edge.id}">
          <path d="${geom.d}" stroke="transparent" stroke-width="14" fill="none"></path>
          <path class="flow-edge-path" d="${geom.d}"
            stroke="${meta.color}" stroke-width="2"
            ${meta.dash ? `stroke-dasharray="${meta.dash}"` : ""}
            marker-end="url(#arr-${edge.channel})"></path>
          ${showPulse ? `<path class="flow-edge-pulse" d="${geom.d}" stroke="#ffffff" stroke-width="2.1" opacity="0.72"></path>` : ""}
        </g>
      `;
    }).join("");

    const actorsSvg = ACTORS.map(actor => {
      const st = GROUP_STYLE[actor.group];
      const inRole = !roleSet || roleSet.has(actor.id);
      const isAct = activeActorSet.has(actor.id);
      const isSel = state.selectedActorId === actor.id;

      let cls = "actor-node";
      if (!inRole) {
        cls += " is-dimmed";
      } else if (state.mode === "step" && !state.selectedActorId && !state.selectedEdgeId) {
        cls += isAct ? " is-active" : " is-dimmed";
      } else if (state.selectedEdgeId) {
        const e = edgeMap[state.selectedEdgeId];
        cls += (e.from === actor.id || e.to === actor.id) ? " is-active" : " is-dimmed";
      }
      if (isSel) cls += " is-selected";

      const isCore = actor.id === "calc";
      const subParts = actor.sub.includes(" · ") ? actor.sub.split(" · ") : [actor.sub];
      const subLine1 = subParts[0];
      const subLine2 = subParts.slice(1).join(" · ");
      return `
        <g class="${cls}" data-actor="${actor.id}">
          <rect class="node-box" x="${actor.x}" y="${actor.y}" width="${actor.w}" height="${actor.h}" rx="8"
            fill="${st.fill}" stroke="${st.stroke}" stroke-width="${isCore ? 2.2 : 1.5}"></rect>
          <rect x="${actor.x}" y="${actor.y}" width="5" height="${actor.h}" rx="2" fill="${st.badge}"></rect>
          <text x="${actor.x + 14}" y="${actor.y + 24}" font-size="${isCore ? 14 : 13}" font-weight="700" fill="#15202e">${escapeHtml(actor.name)}</text>
          <text x="${actor.x + 14}" y="${actor.y + 42}" font-size="10.2" fill="#4f6075">${escapeHtml(subLine1)}</text>
          ${subLine2 ? `<text x="${actor.x + 14}" y="${actor.y + 56}" font-size="10.2" fill="#4f6075">${escapeHtml(subLine2)}</text>` : ""}
          ${isCore ? `<text x="${actor.x + 14}" y="${actor.y + 74}" font-size="10" font-weight="700" fill="#af2125">▶ 点击查看 F1–F6 明文计算与证明职责</text>` : ""}
        </g>
      `;
    }).join("");

    container.innerHTML = `
      <svg viewBox="0 0 1080 578" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="系统数据传递与机构交换拓扑图">
        ${defs}
        ${swimlanes}
        ${edgePathsSvg}
        ${actorsSvg}
        <g class="edge-labels-top">${edgeLabelItems.join("")}</g>
      </svg>
    `;

    // 绑定节点点击
    container.querySelectorAll(".actor-node").forEach(el => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const id = el.dataset.actor;
        state.selectedEdgeId = null;
        state.selectedActorId = (state.selectedActorId === id) ? null : id;
        renderAll();
      });
    });

    // 绑定连线点击
    container.querySelectorAll(".flow-edge-group").forEach(el => {
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const id = el.dataset.edge;
        state.selectedActorId = null;
        state.selectedEdgeId = (state.selectedEdgeId === id) ? null : id;
        renderAll();
      });
    });

    // 点击空白处取消单项选中，回到当前步骤检视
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
    el.innerHTML = STEPS.map(s => {
      const isAct = state.mode === "step" && s.step === state.currentStep;
      const isDone = state.mode === "step" && s.step < state.currentStep;
      return `
        <button class="scrub-item ${isAct ? "active" : ""} ${isDone ? "done" : ""}" data-step="${s.step}" title="步骤 ${s.step}：${escapeHtml(s.title)}">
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

    // 1. 检视选中的连线（数据包）
    if (state.selectedEdgeId) {
      const e = edgeMap[state.selectedEdgeId];
      const meta = CHANNEL_META[e.channel];
      const fromA = actorMap[e.from];
      const toA = actorMap[e.to];
      el.innerHTML = `
        <div class="inspector-header">
          <div class="inspector-kicker">数据交换通道详情 · 步骤 ${e.step}</div>
          <h3 class="inspector-title">${escapeHtml(e.label)}</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
            <span class="tag-badge ${meta.tagClass}">${meta.name}</span>
            <button class="role-chip" id="btn-clear-inspect">返回本步总览</button>
          </div>
        </div>
        <div class="inspector-block">
          <h4>传输路径</h4>
          <table class="kv-table">
            <tr><th>发送方</th><td><strong>${escapeHtml(fromA.name)}</strong></td></tr>
            <tr><th>接收方</th><td><strong>${escapeHtml(toA.name)}</strong></td></tr>
            <tr><th>数据结构</th><td>${escapeHtml(e.payload)}</td></tr>
            <tr><th>可见范围</th><td>${escapeHtml(e.visibility)}</td></tr>
          </table>
        </div>
        <div class="inspector-block">
          <h4>关联公式与零知识约束</h4>
          <div class="formula-box" style="margin:4px 0;font-size:0.86rem;">${escapeHtml(e.formulas)}</div>
          <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap;">
            ${e.constraints.map(c => `<span class="tag-badge tag-proof">${escapeHtml(c)}</span>`).join("")}
          </div>
        </div>
      `;
      document.getElementById("btn-clear-inspect").addEventListener("click", () => {
        state.selectedEdgeId = null;
        renderAll();
      });
      return;
    }

    // 2. 检视选中的机构节点
    if (state.selectedActorId) {
      const a = actorMap[state.selectedActorId];
      const relatedEdges = EDGES.filter(e => e.from === a.id || e.to === a.id);
      el.innerHTML = `
        <div class="inspector-header">
          <div class="inspector-kicker">参与实体与隐私边界</div>
          <h3 class="inspector-title">${escapeHtml(a.name)}</h3>
          <div style="font-size:0.78rem;color:var(--ink-500);margin-bottom:6px;">${escapeHtml(a.sub)}</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="tag-badge tag-public">${escapeHtml(a.trust)}</span>
            <button class="role-chip" id="btn-clear-inspect">返回本步总览</button>
          </div>
        </div>
        <div class="inspector-block">
          <h4>现行工作 vs 本方案新增职责</h4>
          <table class="kv-table">
            <tr><th>现行工作</th><td>${escapeHtml(a.presentWork)}</td></tr>
            <tr><th>新增职责</th><td>${escapeHtml(a.addedWork)}</td></tr>
          </table>
        </div>
        <div class="inspector-block">
          <h4>数据可见边界（能看到什么 / 看不到什么）</h4>
          <table class="kv-table">
            <tr><th>可见数据</th><td>${a.seesPlaintext.map(x => `• ${escapeHtml(x)}`).join("<br/>")}</td></tr>
            <tr><th>隔离保密</th><td>${a.hiddenFrom.map(x => `• ${escapeHtml(x)}`).join("<br/>")}</td></tr>
          </table>
        </div>
        <div class="inspector-block">
          <h4>涉及的数据交换（点击查看字段）</h4>
          <div class="edge-mini-list">
            ${relatedEdges.map(e => {
              const dir = e.from === a.id ? `发出 → ${actorMap[e.to].name}` : `接收 ← ${actorMap[e.from].name}`;
              const m = CHANNEL_META[e.channel];
              return `
                <div class="edge-mini-card" data-jump-edge="${e.id}">
                  <div class="edge-mini-route">
                    <span>[步${e.step}] ${escapeHtml(dir)}</span>
                    <span class="tag-badge ${m.tagClass}" style="font-size:0.68rem;">${m.name.split(" ")[0]}</span>
                  </div>
                  <div class="edge-mini-payload">${escapeHtml(e.label)}</div>
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `;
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
      return;
    }

    // 3. 默认：展示当前步骤的所有数据交换包
    const s = getActiveStepObj();
    const stepEdges = (state.mode === "all" ? EDGES : s.edgeIds.map(id => edgeMap[id]));
    const roleInfo = state.roleFilter === "all"
      ? ""
      : `<div class="inspector-block" style="background:var(--xdu-blue-soft);border-color:var(--xdu-blue-border);">
          <h4>当前视角：${escapeHtml(ROLE_FILTERS.find(r => r.id === state.roleFilter).label)}</h4>
          <div style="font-size:0.78rem;color:var(--ink-700);">
            ${state.roleFilter === "public"
              ? "外部公众视角已自动隐藏全部橙色虚线（授权明文），仅保留公开承诺、摘要、四位因子、细表与零知识证明。"
              : "已高亮该角色直接参与或可见的机构与数据通道，其余隔离部分自动淡化。"}
          </div>
        </div>`;

    el.innerHTML = `
      <div class="inspector-header">
        <div class="inspector-kicker">${state.mode === "all" ? "全景交换清单" : `步骤 ${s.step} / 12 · 数据交换拆解`}</div>
        <h3 class="inspector-title">${state.mode === "all" ? "全流程 21 条数据通道" : escapeHtml(s.title)}</h3>
        <div style="font-size:0.79rem;color:var(--ink-700);">点击下方任意通道卡片或左侧拓扑图节点，查看精确字段与零知识约束。</div>
      </div>
      ${roleInfo}
      <div class="inspector-block">
        <h4>${state.mode === "all" ? "全部数据交换包" : "本步发生的数据传递"} <span>${stepEdges.length} 条</span></h4>
        <div class="edge-mini-list">
          ${stepEdges.map(e => {
            const m = CHANNEL_META[e.channel];
            return `
              <div class="edge-mini-card" data-jump-edge="${e.id}">
                <div class="edge-mini-route">
                  <span>${escapeHtml(actorMap[e.from].name)} → ${escapeHtml(actorMap[e.to].name)}</span>
                  <span class="tag-badge ${m.tagClass}" style="font-size:0.68rem;">${m.name.split(" ")[0]}</span>
                </div>
                <div class="edge-mini-payload"><strong>${escapeHtml(e.label)}</strong>：${escapeHtml(e.payload)}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>
      ${state.mode === "step" && (s.step === 7 || s.step === 10) ? `
        <button class="ctrl-btn ctrl-primary" id="btn-jump-plaintext" style="width:100%;">
          🔍 进入「板块 02：明文计算 F1–F6 沙盘」查看内部演算 →
        </button>
      ` : ""}
    `;

    el.querySelectorAll("[data-jump-edge]").forEach(card => {
      card.addEventListener("click", () => {
        state.selectedEdgeId = card.dataset.jumpEdge;
        renderAll();
      });
    });

    const jumpBtn = document.getElementById("btn-jump-plaintext");
    if (jumpBtn) {
      jumpBtn.addEventListener("click", () => {
        window.VC.APP.switchTab("plaintext");
      });
    }
  }

  function renderAll() {
    renderToolbar();
    renderBanner();
    renderSvg();
    renderScrubber();
    renderInspector();
  }

  function nextStep() {
    state.mode = "step";
    state.selectedActorId = null;
    state.selectedEdgeId = null;
    state.currentStep = state.currentStep >= 12 ? 1 : state.currentStep + 1;
    renderAll();
  }

  function prevStep() {
    state.mode = "step";
    state.selectedActorId = null;
    state.selectedEdgeId = null;
    state.currentStep = state.currentStep <= 1 ? 12 : state.currentStep - 1;
    renderAll();
  }

  function stopPlay() {
    state.playing = false;
    if (state.playTimer) {
      clearInterval(state.playTimer);
      state.playTimer = null;
    }
  }

  function togglePlay() {
    if (state.playing) {
      stopPlay();
      renderToolbar();
      return;
    }
    state.mode = "step";
    state.playing = true;
    state.selectedActorId = null;
    state.selectedEdgeId = null;
    renderAll();
    state.playTimer = setInterval(() => {
      if (state.currentStep >= 12) {
        stopPlay();
        renderToolbar();
      } else {
        state.currentStep += 1;
        renderAll();
      }
    }, 3200);
  }

  function init() {
    document.getElementById("btn-step-prev").addEventListener("click", () => { stopPlay(); prevStep(); });
    document.getElementById("btn-step-next").addEventListener("click", () => { stopPlay(); nextStep(); });
    document.getElementById("btn-step-play").addEventListener("click", togglePlay);
    document.getElementById("btn-step-all").addEventListener("click", () => {
      stopPlay();
      state.mode = state.mode === "all" ? "step" : "all";
      state.selectedActorId = null;
      state.selectedEdgeId = null;
      renderAll();
    });

    document.querySelectorAll("#flow-channel-filters .legend-chip").forEach(btn => {
      btn.addEventListener("click", () => {
        const ch = btn.dataset.channel;
        state.channels[ch] = !state.channels[ch];
        renderAll();
      });
    });

    renderAll();
  }

  return { init, nextStep, prevStep, togglePlay, stopPlay };
})();
