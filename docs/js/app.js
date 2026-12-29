/* ==========================================================================
   应用主控：导航切换、演示模式、全屏、快捷键与板块 4（Artificial Analysis 风格基准看板）
   ========================================================================== */
window.VC = window.VC || {};

window.VC.APP = (function () {
  const { typeset } = window.VC.MATH;
  let activeTab = "flow";

  function switchTab(tabId) {
    activeTab = tabId;
    if (tabId !== "flow") window.VC.FLOW.stopPlay();

    document.querySelectorAll(".primary-tabs .tab-btn").forEach(btn => {
      const on = btn.dataset.tab === tabId;
      btn.classList.toggle("active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });

    document.querySelectorAll(".view-panel").forEach(sec => {
      sec.classList.toggle("active", sec.id === "view-" + tabId);
    });
  }

  function renderExperimentsPlaceholder() {
    const el = document.getElementById("exp-content");
    el.innerHTML = `
      <div class="wip-hero">
        <div>
          <div class="section-kicker"><span class="sq-dot" style="background:#741A67;"></span>BENCHMARK &amp; EVALUATION ROADMAP</div>
          <h2 class="section-heading">实验评估与同口径性能基准看板</h2>
          <p class="section-desc">
            本板块预留用于接入 <strong>Halo2 / Pasta 纯 Pedersen 两阶段电路</strong> 的 2021 合成年度端到端实测指标，并与既有 <strong>Plonky2 哈希树对照原型</strong> 开展同口径性能对比。
          </p>
        </div>
        <span class="wip-badge-lg">● 待实测接入 · 阶段 A/B 规划中</span>
      </div>

      <div class="exp-grid">
        <div class="card exp-card">
          <div class="section-kicker"><span class="sq-dot" style="background:#000000;"></span>2021 SYNTHETIC BENCHMARK SCALE</div>
          <h3 class="section-heading">1. 2021 合成年度固定评测规模与校准</h3>
          <table class="kv-table" style="margin-top:8px;">
            <tr><th>核算与槽位规模</th><td>$|\\mathcal R|=2\\,225$ 单元，$n=2|\\mathcal R|=4\\,450$ 槽/月（全年 $53\\,400$ 槽）</td></tr>
            <tr><th>电网与因子规模</th><td>$m_{\\rm set}=813$ 条双签结算，$31\\times 30=930$ 非对角节点流，$40$ 个四位因子</td></tr>
            <tr><th>披露与抽检规模</th><td>$\\mathbf V_t\\in\\mathbb Z^{9\\,223}$，$323$ 分组格抑制 $121$ 格（5 批 0 漏保护）；全年抽检 $168$ 家次</td></tr>
            <tr><th>官方对账校准</th><td>全国排放 $47.52$ 亿 $\\mathrm{tCO_2}\\Rightarrow \\EF_n = 0.5568\\,\\mathrm{kgCO_2/kWh}$（与公告精确一致）</td></tr>
            <tr><th>独立交叉检验</th><td>未参与校准的原煤合成值 $23.51$ 亿 $\\mathrm{t}$ vs 统计局首发值 $23.35$ 亿 $\\mathrm{t}$（偏差 $+0.7\\%$）</td></tr>
          </table>
        </div>

        <div class="card exp-card">
          <div class="section-kicker"><span class="sq-dot" style="background:#3B82F6;"></span>HALO2 / PASTA CIRCUIT PROFILING</div>
          <h3 class="section-heading">2. 四类纯 Pedersen 电路实测占位</h3>
          <p class="section-desc">棋盘格柱体表示待实测占位（完成 Halo2 / Pasta 原型联调后替换为实测证明耗时、验证耗时与证明体积）：</p>
          <div class="aa-chart-bars">
            <div class="aa-bar-col">
              <div class="aa-bar-body aa-bar-checkered" style="height:68%;background-color:#7B42FE;">待测</div>
              <div class="aa-bar-label">月度 $\\Pi_t$<div class="aa-bar-sub">M1–M6</div></div>
            </div>
            <div class="aa-bar-col">
              <div class="aa-bar-body aa-bar-checkered" style="height:86%;background-color:#18181B;">待测</div>
              <div class="aa-bar-label">年度 $\\Pi_{\\rm yr}$<div class="aa-bar-sub">A1–A7</div></div>
            </div>
            <div class="aa-bar-col">
              <div class="aa-bar-body aa-bar-checkered" style="height:74%;background-color:#0E8A5F;">待测</div>
              <div class="aa-bar-label">披露 $\\Pi^{\\rm rel}$<div class="aa-bar-sub">D1–D5</div></div>
            </div>
            <div class="aa-bar-col">
              <div class="aa-bar-body aa-bar-checkered" style="height:44%;background-color:#EA580C;">待测</div>
              <div class="aa-bar-label">抽检 $\\Pi^{\\rm sel}_t$<div class="aa-bar-sub">S1–S3</div></div>
            </div>
          </div>
        </div>

        <div class="card exp-card">
          <div class="section-kicker"><span class="sq-dot" style="background:#0E8A5F;"></span>VERIFIED CRYPTOGRAPHIC CHECK SUITE</div>
          <h3 class="section-heading">3. Pallas + Merlin 密码学复核程序（已通过）</h3>
          <p class="section-desc" style="margin-bottom:8px;">
            纯 Pedersen 聚合、Phase-1 防后挑战抵消、254 位跨月同态与双签结算批聚合已在 Rust（<code>pasta_curves</code> + <code>merlin</code>）复核程序全部通过：
          </p>
          <div class="hex-line">python3 slides/report_plan/check/run.py</div>
          <ul style="font-size:0.8rem;color:var(--ink-700);padding-left:18px;margin:10px 0 0;line-height:1.6;">
            <li>四槽源承诺聚合：诚实通过 / $+0.01\\,\\mathrm{t}$ 篡改失败 / 后挑战抵消经 Phase 1 立即拦截</li>
            <li>原生 254 位排放精确等于 $43\\,120\\,\\mathrm{tCO_2}$，两月公开群加 $H_{11}+H_{12}$ 逐位相等</li>
            <li>4 笔双签结算 3 维批聚合：诚实通过 / $+10\\,\\mathrm{MWh}$ 篡改失败</li>
          </ul>
        </div>

        <div class="card exp-card exp-card-muted">
          <div class="section-kicker"><span class="sq-dot" style="background:#787878;"></span>PLONKY2 HASH-TREE BASELINE (REFERENCE)</div>
          <h3 class="section-heading">4. 既有哈希树对照原型实测基线（备查）</h3>
          <p class="section-desc" style="margin-bottom:8px;">
            Plonky2 1.1.0 / 64 位 Goldilocks 域 / Poseidon Merkle 树 / Apple M5 Pro（18 线程）：
          </p>
          <table class="kv-table">
            <tr><th>全部证明生成</th><td><strong>约 3.4 分钟</strong>（三次运行中位数）</td></tr>
            <tr><th>年度发布包体积</th><td><strong>约 8.6 MB</strong>（公开零知识证明文件占 7.9 MB）</td></tr>
            <tr><th>全部公开核验</th><td><strong>36.7 s</strong>（含电路验证数据本地重建 34.6 s）</td></tr>
            <tr><th>单份年度证验证</th><td><strong>11.5 ms</strong>（不含前置签验与电路重建）</td></tr>
            <tr><th>核心架构对比项</th><td>月报 8,900 次哈希 → <strong>0 次哈希 + 1 次 16 基点等式</strong>；结算 1,625 次哈希 → <strong>1 次 4 基点等式</strong></td></tr>
          </table>
        </div>
      </div>
    `;
    typeset(el);
  }

  function init() {
    typeset(document.querySelector(".topbar"));
    typeset(document.querySelector("#view-plaintext .pipeline-header"));
    typeset(document.querySelector("#view-pedersen .pedersen-header"));

    const brandHome = document.getElementById("brand-home");
    if (brandHome) {
      brandHome.addEventListener("click", (ev) => {
        ev.preventDefault();
        switchTab("flow");
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    document.querySelectorAll(".primary-tabs .tab-btn").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    const presentBtn = document.getElementById("btn-present-mode");
    presentBtn.addEventListener("click", () => {
      const on = document.body.classList.toggle("present-mode");
      presentBtn.classList.toggle("active", on);
    });

    const fsBtn = document.getElementById("btn-fullscreen");
    fsBtn.addEventListener("click", () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
      } else {
        document.exitFullscreen && document.exitFullscreen();
      }
    });

    document.addEventListener("keydown", (ev) => {
      if (ev.target && ["INPUT", "TEXTAREA", "SELECT"].includes(ev.target.tagName)) return;
      if (activeTab === "flow") {
        if (ev.key === "ArrowRight") { ev.preventDefault(); window.VC.FLOW.stopPlay(); window.VC.FLOW.nextStep(); }
        else if (ev.key === "ArrowLeft") { ev.preventDefault(); window.VC.FLOW.stopPlay(); window.VC.FLOW.prevStep(); }
        else if (ev.key === " ") { ev.preventDefault(); window.VC.FLOW.togglePlay(); }
      }
    });

    window.VC.FLOW.init();
    window.VC.PLAINTEXT.init();
    window.VC.PEDERSEN.init();
    renderExperimentsPlaceholder();
  }

  document.addEventListener("DOMContentLoaded", init);
  return { switchTab };
})();
