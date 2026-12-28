/* ==========================================================================
   应用主控：导航切换、演示模式、全屏、快捷键与板块 4（实验待开发页）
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
          <h2 class="section-heading" style="color:#374151;">实验评估与性能基准看板</h2>
          <p class="section-desc" style="color:#4b5563;">
            本板块预留用于接入 <strong>Halo2 / Pasta 纯 Pedersen 两阶段电路</strong> 的 2021 合成年度实测数据，以及与既有哈希树对照原型的同口径性能对比图表。当前阶段聚焦研究方案梳理，实验模块标注为「待开发」。
          </p>
        </div>
        <span class="wip-badge-lg">🚧 待开发 · 实测数据接入规划中</span>
      </div>

      <div class="exp-grid">
        <div class="card exp-card">
          <h3 class="section-heading">1. 已固定评测规模与电路参数规格（2021 合成年度）</h3>
          <table class="kv-table" style="margin-top:8px;">
            <tr><th>核算与槽位规模</th><td>$|\\mathcal R|=2\\,225$ 单元，$n=2|\\mathcal R|=4\\,450$ 槽/月（全年 $53\\,400$ 槽）</td></tr>
            <tr><th>电网与因子规模</th><td>$m_{\\rm set}=813$ 条双签结算，$31\\times 30=930$ 非对角节点流，$40$ 个四位因子</td></tr>
            <tr><th>披露与抽检规模</th><td>$\\mathbf V_t\\in\\mathbb Z^{9\\,223}$，$323$ 分组格抑制 $121$ 格（5 批 0 漏保护）；全年抽检 $168$ 家次</td></tr>
            <tr><th>官方对账校准</th><td>全国排放 $47.52$ 亿 $\\mathrm{tCO_2}\\Rightarrow \\EF_n = 0.5568\\,\\mathrm{kgCO_2/kWh}$（与公告精确一致）</td></tr>
            <tr><th>独立交叉检验</th><td>未参与校准的原煤合成值 $23.51$ 亿 $\\mathrm{t}$ vs 统计局首发值 $23.35$ 亿 $\\mathrm{t}$（偏差 $+0.7\\%$）</td></tr>
          </table>
        </div>

        <div class="card exp-card">
          <h3 class="section-heading">2. 本方案四类电路实测性能（待接入）</h3>
          <p class="section-desc">完成 Halo2 / Pasta 两阶段原型联调后，将接入证明耗时、验证耗时、电路行数与证明体积四项指标：</p>
          <div class="placeholder-bars">
            <div class="placeholder-bar-row">
              <span>月度电路 $\\Pi_t$（M1–M6）</span>
              <div class="bar-track"><div class="bar-fill-tbd" style="width:45%;"></div></div>
              <code>待实测</code>
            </div>
            <div class="placeholder-bar-row">
              <span>年度电路 $\\Pi_{\\rm yr}$（A1–A7）</span>
              <div class="bar-track"><div class="bar-fill-tbd" style="width:62%;"></div></div>
              <code>待实测</code>
            </div>
            <div class="placeholder-bar-row">
              <span>披露电路 $\\Pi^{\\rm rel}$（D1–D5）</span>
              <div class="bar-track"><div class="bar-fill-tbd" style="width:52%;"></div></div>
              <code>待实测</code>
            </div>
            <div class="placeholder-bar-row">
              <span>抽检电路 $\\Pi^{\\rm sel}_t$（S1–S3）</span>
              <div class="bar-track"><div class="bar-fill-tbd" style="width:28%;"></div></div>
              <code>待实测</code>
            </div>
          </div>
        </div>

        <div class="card exp-card">
          <h3 class="section-heading">3. 随稿密码学复核程序（Pallas + Merlin · 已通过）</h3>
          <p class="section-desc" style="margin-bottom:8px;">
            纯 Pedersen 聚合、Phase-1 防后挑战抵消、254 位跨月同态与双签结算批聚合已在 Rust（<code>pasta_curves</code> + <code>merlin</code>）复核程序通过验证：
          </p>
          <div class="hex-line">python3 report_plan/check/run.py</div>
          <ul style="font-size:0.81rem;color:var(--ink-700);padding-left:18px;margin:8px 0 0;">
            <li>四槽源承诺聚合：诚实通过 / $+0.01\\,\\mathrm{t}$ 篡改失败 / 后挑战抵消经 Phase 1 拦截</li>
            <li>原生 254 位排放精确等于 $43\\,120\\,\\mathrm{tCO_2}$，两月公开群加 $H_{11}+H_{12}$ 逐位相等</li>
            <li>4 笔双签结算 3 维批聚合：诚实通过 / $+10\\,\\mathrm{MWh}$ 篡改失败</li>
          </ul>
        </div>

        <div class="card exp-card exp-card-gray">
          <h3 class="section-heading">4. 后续对比实验基线留档（备查 · 非本轮重点）</h3>
          <p style="font-size:0.8rem;margin:0 0 8px;">
            供后续开展同口径对比实验使用的既有哈希树对照原型（Plonky2 1.1.0 / 64 位 Goldilocks 域 / Apple M5 Pro 18 线程）：
          </p>
          <table class="kv-table">
            <tr><th>全部证明生成</th><td>约 $3.4$ 分钟（三次运行中位数）</td></tr>
            <tr><th>年度发布包体积</th><td>约 $8.6\\,\\mathrm{MB}$（公开证明占 $7.9\\,\\mathrm{MB}$）</td></tr>
            <tr><th>全部公开核验</th><td>$36.7\\,\\mathrm{s}$（含验证数据本地重建 $34.6\\,\\mathrm{s}$）</td></tr>
            <tr><th>单份年度证验证</th><td>$11.5\\,\\mathrm{ms}$</td></tr>
          </table>
        </div>
      </div>
    `;
    typeset(el);
  }

  function init() {
    // 渲染静态顶栏与标题里的 KaTeX 公式
    typeset(document.querySelector(".topbar"));
    typeset(document.querySelector("#view-plaintext .pipeline-header"));
    typeset(document.querySelector("#view-pedersen .pedersen-header"));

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
