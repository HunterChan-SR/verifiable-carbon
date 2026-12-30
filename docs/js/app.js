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
          <div class="section-kicker"><span class="sq-dot" style="background:#741A67;"></span>V4.8 BENCHMARK, PROTOCOL HARDENING &amp; EVALUATION ROADMAP</div>
          <h2 class="section-heading">v4.8 实验验证框架、三版演进对比与协议回归看板</h2>
          <p class="section-desc">
            围绕五项研究问题（<strong>RQ1–RQ5</strong>）与四项协议加固判例（<strong>TC-1–TC-4</strong>），统一在 Apple M5 Pro（18 核 / 48 GB）上开展工具链“反转”微基准（Rust Halo2 vs Go gnark Plonk）、<strong>S1 / S2 / S3</strong> 同口径对比与三项消融（A/B/C）。
          </p>
        </div>
        <span class="wip-badge-lg">● v4.8 实验框架已定稿 · S3 全电路 WIP</span>
      </div>

      <div class="exp-grid">
        <div class="card exp-card exp-card-wide">
          <div class="section-kicker"><span class="sq-dot" style="background:#DC2626;"></span>V3.5 → V4.8 PROTOCOL HARDENING (I1–I4 / TC-1–TC-4)</div>
          <h3 class="section-heading">1. 四项协议安全加固与验收判例总览（核心 Pedersen 主干零改动）</h3>
          <table class="data-table" style="margin-top:8px;">
            <thead>
              <tr>
                <th style="width:12%;">编号 / 判例</th>
                <th style="width:14%;">受影响环节</th>
                <th style="width:27%;">v3.5 原规格缺口</th>
                <th style="width:31%;">v4.8 已合入修订规格</th>
                <th style="width:16%;">电路影响量级</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>I1 · TC-1</strong></td>
                <td>跨省双签结算（$F_3$）</td>
                <td>清单 $J_S$ 由电网单方归集，容差窗内静默漏收仍可过校验；申诉依赖电网回执。</td>
                <td>双签原件独立异议权 + 封账前显式 <code>ZERO_DIFF</code> 对账 + 电力交易机构市场化子集 $J_S^{\\rm mkt}$ 联署。</td>
                <td><span class="tag-badge tag-proof">零改动（A3 不变）</span></td>
              </tr>
              <tr>
                <td><strong>I2 · TC-2</strong></td>
                <td>统计披露控制（$F_6$）</td>
                <td>按机组槽位计 $N_c^{\\rm slot}$ 与支配项，同法人多机组/跨子格存在重复计数与泄露。</td>
                <td>名录 $\\mathcal R$ 新增 20 位法人字段 $\\mathit{org}$；D1 对内部格与边际格统一静态归并，D5 输出去重 $N_c$。</td>
                <td><span class="tag-badge tag-private">局部（仅 $\\Pi^{\\rm rel}$）</span></td>
              </tr>
              <tr>
                <td><strong>I3 · TC-3</strong></td>
                <td>抽检与修订（$F_{\\rm aud}$）</td>
                <td>异步复测进度未入日志；按舍入前差值改版漏检跨四位舍入界跳变；缺版本替代链。</td>
                <td>合并当年更正重算比对 40 个四位发布值触发 <code>rev+1</code>；日志增 <code>AuditSummary_t</code> 与 <code>ReleaseStatus</code>。</td>
                <td><span class="tag-badge tag-proof">零改动（复用电路）</span></td>
              </tr>
              <tr>
                <td><strong>I4 · TC-4</strong></td>
                <td>细表停发与核验器</td>
                <td>合法停发细表（如海南 $N_{\\min}=10$）与二值核验器强制验 $\\Pi^{\\rm rel}$ 冲突；未计旧细表。</td>
                <td>清单增审计复核的 <code>table_status</code> 签章，核验器升级三态（<code>ACCEPT_FACTORS_ONLY</code>）；修订版做旧细表联合 LP。</td>
                <td><span class="tag-badge tag-proof">零改动（状态机层）</span></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="card exp-card">
          <div class="section-kicker"><span class="sq-dot" style="background:#000000;"></span>RESEARCH QUESTIONS (RQ1–RQ5) &amp; PROGRESS</div>
          <h3 class="section-heading">2. 五项研究问题与评测进展（2021 合成年度口径）</h3>
          <table class="kv-table" style="margin-top:8px;">
            <tr><th>RQ1 口径准确</th><td><span class="tag-badge tag-proof">已完成</span> $\\EF_n = 0.5568\\,\\mathrm{kgCO_2/kWh}$ 精确一致，未校准原煤偏差 $+0.7\\%$，跨界概率 $6.1\\times 10^{-5}/10^{-8}$。</td></tr>
            <tr><th>RQ2 演进收益</th><td><span class="tag-badge tag-private">WIP</span> S1 全量已测；工具链反转微基准、S2 过渡测算与 S3 四类电路待联调。</td></tr>
            <tr><th>RQ3 密码安全</th><td><span class="tag-badge tag-private">WIP</span> Pallas + Merlin 原语与 Phase-1 抵消拦截已通过；全电路负例与变异测试待补。</td></tr>
            <tr><th>RQ4 领域边界</th><td><span class="tag-badge tag-private">WIP</span> 电网（0.15 偏移）、抽检（1.6%–2.4%）与集团敏感性（121→129 格）已测；跨格/跨版 LP 待补。</td></tr>
            <tr><th>RQ5 协议闭环</th><td><span class="tag-badge tag-private">WIP</span> TC-1–TC-4 规格与三态核验器已定稿；S1/S2/S3 端到端回归真值表待补。</td></tr>
          </table>
        </div>

        <div class="card exp-card">
          <div class="section-kicker"><span class="sq-dot" style="background:#3B82F6;"></span>EXPERIMENT A/B · TOOLCHAIN REVERSAL &amp; S3 CIRCUITS</div>
          <h3 class="section-heading">3. 新实验 A（工具链反转）与新实验 B（S3 四类电路占位）</h3>
          <p class="section-desc">
            <strong>工具链“反转”选型（P0）</strong>：旧哈希树（$N=4\\,167$ 需 $8\\,333$ 次哈希）曾致 Halo2 $&gt;22.1\\,\\mathrm{GiB}$ OOM、gnark Plonk 达 509 万约束（37.5 s）；改为 <strong>Pedersen 两阶段聚合 + 254 位原生求和（0 哈希）</strong> 后，在 $N\\le 50\\,000$ 同台对比 <strong>Rust Halo2</strong>（Pasta IPA / BN254-KZG）与 <strong>Go gnark Plonk</strong> 拍板主力后端：
          </p>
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
              <div class="aa-bar-label">披露 $\\Pi^{\\rm rel}$<div class="aa-bar-sub">D1–D5 (org)</div></div>
            </div>
            <div class="aa-bar-col">
              <div class="aa-bar-body aa-bar-checkered" style="height:44%;background-color:#EA580C;">待测</div>
              <div class="aa-bar-label">抽检 $\\Pi^{\\rm sel}_t$<div class="aa-bar-sub">S1–S3</div></div>
            </div>
          </div>
          <div style="margin-top:10px;font-size:0.76rem;color:var(--ink-700);">
            <strong>P0–P3 路线：</strong>P0 跑通反转微基准定后端 → P1 实现 S3 四类电路与消融 A/B/C → P2 升级 <code>i3_sdc</code>/<code>system</code> 跑三版 TC-1–TC-4 → P3 一键复现核对。
          </div>
        </div>

        <div class="card exp-card exp-card-wide">
          <div class="section-kicker"><span class="sq-dot" style="background:#0E8A5F;"></span>EVOLUTION COMPARISON (S1 / S2 / S3) &amp; ABLATIONS A/B/C</div>
          <h3 class="section-heading">4. 三版演进方案同口径对比与 S3 三项消融拆解</h3>
          <table class="data-table" style="margin-top:8px;">
            <thead>
              <tr>
                <th style="width:15%;">对比维度</th>
                <th style="width:27%;">S1（<code>v1</code> 哈希树基线）</th>
                <th style="width:26%;">S2（<code>v2.4</code> 过渡混合）</th>
                <th style="width:32%;">S3（<code>v4</code> Pedersen 方案）</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>密码学架构</strong></td>
                <td>全 Poseidon Merkle 树 + 64 位域（Plonky2）</td>
                <td>源数据叠 Pedersen，仍留快照树与 64 位分肢</td>
                <td><strong>Pedersen 向量承诺</strong> + 两阶段聚合 + 跨月同态 + 254 位域</td>
              </tr>
              <tr>
                <td><strong>承诺与汇总</strong></td>
                <td>8,900 哈希/月；年度重开 12 期 $H_t,H_t^{\\rm grp}$</td>
                <td>兼有快照树与 Pedersen 开销；非同态重开</td>
                <td><strong>0 次哈希</strong>（16 基点等式）；群加直得 $H_{\\rm yr},C_{\\rm grp}$</td>
              </tr>
              <tr>
                <td><strong>实测状态</strong></td>
                <td><strong>已测</strong>：3.4 min / 8.6 MB / 36.7 s（6 肢）</td>
                <td>单月/年度代表性同口径消融测算（WIP）</td>
                <td>254 位原生无溢出；完整端到端与 $1\\times/2\\times/4\\times$ 实测（WIP）</td>
              </tr>
              <tr>
                <td><strong>TC-1–TC-4 行为</strong></td>
                <td>窗内可漏收 / 槽位泄露 / 无版本链 / 停发误拒</td>
                <td>同 S1（仅源承诺过渡，未含 I1–I4 加固）</td>
                <td>三层对账 + $\\mathit{org}$ 归并去重 + 四位跳变版本链 + 三态核验</td>
              </tr>
            </tbody>
          </table>
          <div style="margin-top:8px;font-size:0.78rem;color:var(--ink-700);line-height:1.55;">
            <strong>S3 内部三项消融（WIP）</strong>：（1）<strong>消融 A（承诺原语）</strong>：Pedersen 聚合 vs 逐槽 Poseidon 树；（2）<strong>消融 B（跨月同态）</strong>：公开群加 $H_{\\rm yr},C_{\\rm grp}$ vs 电路重开 12 期；（3）<strong>消融 C（算术域宽）</strong>：254 位原生两次乘法 vs 64 位 6 肢分肢进位。
          </div>
        </div>

        <div class="card exp-card">
          <div class="section-kicker"><span class="sq-dot" style="background:#0E8A5F;"></span>VERIFIED CRYPTOGRAPHIC CHECK SUITE</div>
          <h3 class="section-heading">5. Pallas + Merlin 密码学复核程序（已通过）</h3>
          <p class="section-desc" style="margin-bottom:8px;">
            Pedersen 向量聚合、Phase-1 防后挑战抵消、254 位跨月同态与双签结算批聚合已在 Rust（<code>pasta_curves</code> + <code>merlin</code>）复核程序全部通过：
          </p>
          <div class="hex-line">python3 slides/report_plan/check/run.py</div>
          <ul style="font-size:0.8rem;color:var(--ink-700);padding-left:18px;margin:10px 0 0;line-height:1.6;">
            <li>四槽源承诺聚合：诚实通过 / $+0.01\\,\\mathrm{t}$ 篡改失败 / 后挑战抵消经 Phase 1 立即拦截</li>
            <li>原生 254 位排放精确等于 $43\\,120\\,\\mathrm{tCO_2}$，两月公开群加 $H_{11}+H_{12}$ 逐位相等</li>
            <li>4 笔双签结算 3 维批聚合：诚实通过 / $+10\\,\\mathrm{MWh}$ 篡改失败</li>
          </ul>
        </div>

        <div class="card exp-card exp-card-muted">
          <div class="section-kicker"><span class="sq-dot" style="background:#787878;"></span>S1 PLONKY2 HASH-TREE BASELINE (REFERENCE)</div>
          <h3 class="section-heading">6. S1 哈希树对照原型实测基线（备查）</h3>
          <p class="section-desc" style="margin-bottom:8px;">
            Plonky2 1.1.0 + HK24 零知识补丁 / 64 位 Goldilocks 域 / Apple M5 Pro（18 线程）：
          </p>
          <table class="kv-table">
            <tr><th>全部证明生成</th><td><strong>约 3.4 分钟</strong>（三次运行中位数，53,400 槽 + 813 结算 + 323 格）</td></tr>
            <tr><th>年度发布包体积</th><td><strong>约 8.6 MB</strong>（公开零知识证明文件占 7.9 MB）</td></tr>
            <tr><th>全部公开核验</th><td><strong>36.7 s</strong>（含电路验证数据本地重建 34.6 s）</td></tr>
            <tr><th>单份年度证验证</th><td><strong>11.5 ms</strong>（不含前置签验与电路重建）</td></tr>
            <tr><th>S1 → S3 核心降维</th><td>月报 8,900 哈希 → <strong>0 哈希 + 16 基点等式</strong>；结算 1,625 哈希 → <strong>4 基点等式</strong></td></tr>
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
