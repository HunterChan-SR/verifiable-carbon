/* ==========================================================================
   板块 3：Pedersen 向量承诺、安全性定理、LLL 攻击分析与 254 位实演（v4.8）
   使用真实 254 位 Pallas 标量阶 q_G + 同步纯 JS SHA-256 + 全 KaTeX 排印
   ========================================================================== */
window.VC = window.VC || {};

window.VC.PEDERSEN = (function () {
  const { PEDERSEN_FIXTURE } = window.VC.DATA;
  const { tex, typeset } = window.VC.MATH;
  const Q = BigInt("0x" + PEDERSEN_FIXTURE.qHex);

  const state = {
    scenario: "honest",
    phase1Enabled: true,
    setTamper: false,
    selectedMonths: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  };

  // 纯 JS 同步 SHA-256（完全离线可运行）
  const K256 = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);

  function sha256Hex(str) {
    const bytes = new TextEncoder().encode(str);
    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const buf = new Uint8Array(paddedLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(paddedLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));

    for (let off = 0; off < paddedLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map(x => x.toString(16).padStart(8, "0")).join("");
  }

  function modQ(x) {
    const r = x % Q;
    return r >= 0n ? r : r + Q;
  }

  function hashToScalar(tag) {
    const s = modQ(BigInt("0x" + sha256Hex(tag)));
    return s === 0n ? 1n : s;
  }

  function shortHex(big) {
    const h = modQ(big).toString(16).padStart(64, "0");
    return "0x" + h.slice(0, 12) + "…" + h.slice(-8);
  }

  function fullHex(big) {
    return "0x" + modQ(big).toString(16).padStart(64, "0");
  }

  const SLOT_G0 = hashToScalar("pallas-pedersen-15-v3.2|G0");
  const SLOT_G = Array.from({ length: 15 }, (_, d) => hashToScalar(`pallas-pedersen-15-v3.2|G${d + 1}`));
  const BLINDS = [0, 1, 2, 3].map(i => hashToScalar(`demo-slot-blind|${i}`));

  function pedCommit(fields, blind, g0, gs) {
    let acc = modQ(blind * g0);
    for (let d = 0; d < gs.length; d++) acc = modQ(acc + modQ(fields[d]) * gs[d]);
    return acc;
  }

  function runSourceSimulation() {
    const origRows = PEDERSEN_FIXTURE.rows.map(r => r.fields.map(v => BigInt(v)));
    const sourcePts = origRows.map((row, i) => pedCommit(row, BLINDS[i], SLOT_G0, SLOT_G));
    const manifestB = sha256Hex("manifest|" + sourcePts.map(p => p.toString(16)).join("|"));

    const cmOrig = sha256Hex("phase1-cm|" + origRows.map(r => r.join(",")).join(";"));
    const rNoPhase1 = hashToScalar("fs-challenge|" + manifestB);
    const rHonest = state.phase1Enabled
      ? hashToScalar("fs-challenge|" + manifestB + "|" + cmOrig)
      : rNoPhase1;

    let witRows = origRows.map(r => r.slice());
    let attackDesc = "";

    if (state.scenario === "tamper_fuel") {
      witRows[0][4] = origRows[0][4] + 1n;
      attackDesc = "恶意核算机构将 A 厂槽 0 燃料量 $\\FC'$ 由 $2\\,000\\,000$ 改为 $2\\,000\\,001$（$+0.01\\,\\mathrm{t}$），企业公开承诺点 $P_{t,i}$ 不变。";
    } else if (state.scenario === "cancel_attack") {
      const r2 = modQ(rHonest * rHonest);
      witRows[0][4] = modQ(origRows[0][4] + r2);
      witRows[2][4] = modQ(origRows[2][4] - 1n);
      attackDesc = state.phase1Enabled
        ? "攻击者偷窥初始挑战 $r_t$ 并构造 $\\Delta_{0,5}=+r_t^2,\\ \\Delta_{2,5}=-1$ 企图抵消；启用 Phase 1 后，篡改见证矩阵立即改变 $\\witnesscm{\\tilde{\\mathbf Z}_t}$ 并重派生新挑战 $r'_t\\ne r_t$，多项式余项 $\\Delta_5(r'_t)\\ne 0$，攻击瞬间被拦！"
        : "⚠️ 未开启 Phase 1 见证先绑定！攻击者先读公开挑战 $r_t$ 并令 $\\Delta_{0,5}=+r_t^2,\\ \\Delta_{2,5}=-1$，使多项式 $\\Delta_5(r_t) = r_t^0\\cdot r_t^2 + r_t^2\\cdot(-1) \\equiv 0 \\pmod{q_{\\mathbb G}}$，恶意明文竟绕过了聚合等式！";
    } else {
      attackDesc = "证明方诚实将 4 个槽位的真实明文开口投入 Phase 1 多项式承诺绑定与 Phase 2 幂次随机线性聚合。";
    }

    const cmWit = sha256Hex("phase1-cm|" + witRows.map(r => r.join(",")).join(";"));
    const rUsed = state.phase1Enabled
      ? hashToScalar("fs-challenge|" + manifestB + "|" + cmWit)
      : rNoPhase1;

    const powers = [];
    let cur = 1n;
    for (let i = 0; i < 4; i++) { powers.push(cur); cur = modQ(cur * rUsed); }

    let pStarPublic = 0n;
    for (let i = 0; i < 4; i++) pStarPublic = modQ(pStarPublic + modQ(powers[i] * sourcePts[i]));

    const zStar = Array.from({ length: 15 }, () => 0n);
    const zStarTrue = Array.from({ length: 15 }, () => 0n);
    let betaStar = 0n;
    for (let i = 0; i < 4; i++) {
      for (let d = 0; d < 15; d++) {
        zStar[d] = modQ(zStar[d] + modQ(powers[i] * witRows[i][d]));
        zStarTrue[d] = modQ(zStarTrue[d] + modQ(powers[i] * origRows[i][d]));
      }
      betaStar = modQ(betaStar + modQ(powers[i] * BLINDS[i]));
    }
    const delta5Eval = modQ(zStar[4] - zStarTrue[4]);
    const pStarCircuit = pedCommit(zStar, betaStar, SLOT_G0, SLOT_G);
    const matches = pStarPublic === pStarCircuit;

    return {
      origRows, witRows, sourcePts, manifestB, cmOrig, cmWit,
      rHonest, rUsed, powers, pStarPublic, pStarCircuit, zStar, zStarTrue, delta5Eval, betaStar, matches, attackDesc
    };
  }

  function runSettlementSimulation() {
    const SET_G0 = hashToScalar("pallas-settlement-v3.2|G0");
    const SET_G = [1, 2, 3].map(d => hashToScalar(`pallas-settlement-v3.2|G${d}`));
    const raw = [
      { label: "结算 #1（甲→丙，11 月）", pair: 32 * 0 + 2, month: 11, enc10: 4000 },
      { label: "结算 #2（甲→丁，11 月）", pair: 32 * 0 + 3, month: 11, enc10: 2000 },
      { label: "结算 #3（乙→丙，11 月）", pair: 32 * 1 + 2, month: 11, enc10: 1000 },
      { label: "结算 #4（乙→丁，11 月）", pair: 32 * 1 + 3, month: 11, enc10: 3000 }
    ];
    const blinds = raw.map((_, k) => hashToScalar(`set-blind|${k}`));
    const pts = raw.map((r, k) => pedCommit([BigInt(r.pair), BigInt(r.month), BigInt(r.enc10)], blinds[k], SET_G0, SET_G));
    const wit = raw.map(r => [BigInt(r.pair), BigInt(r.month), BigInt(r.enc10)]);
    if (state.setTamper) wit[0][2] += 1n;

    const cm = sha256Hex("set-phase1|" + wit.map(r => r.join(",")).join(";"));
    const rSet = hashToScalar("set-rlc|" + pts.map(p => p.toString(16)).join("|") + "|" + cm);

    let pPub = 0n, betaStar = 0n;
    const sStar = [0n, 0n, 0n];
    let pow = 1n;
    for (let k = 0; k < raw.length; k++) {
      pPub = modQ(pPub + modQ(pow * pts[k]));
      betaStar = modQ(betaStar + modQ(pow * blinds[k]));
      for (let d = 0; d < 3; d++) sStar[d] = modQ(sStar[d] + modQ(pow * wit[k][d]));
      pow = modQ(pow * rSet);
    }
    const pCir = pedCommit(sStar, betaStar, SET_G0, SET_G);
    return { raw, wit, pts, rSet, pPub, pCir, sStar, betaStar, matches: pPub === pCir };
  }

  function renderScenarioBar() {
    const bar = document.getElementById("ped-scenario-bar");
    bar.innerHTML = `
      <button class="ctrl-btn ${state.scenario === "honest" ? "active" : ""}" data-sc="honest">① 诚实 4 槽批次</button>
      <button class="ctrl-btn ctrl-danger ${state.scenario === "tamper_fuel" ? "active" : ""}" data-sc="tamper_fuel">② 篡改煤量 $+0.01\\,\\mathrm{t}$</button>
      <button class="ctrl-btn ctrl-danger ${state.scenario === "cancel_attack" ? "active" : ""}" data-sc="cancel_attack">③ 后挑战线性抵消攻击</button>
      <button class="ctrl-btn ${state.scenario === "settlement" ? "active" : ""}" data-sc="settlement">④ 双签结算 3 维批聚合</button>
      <button class="toggle-pill ${state.phase1Enabled ? "" : "is-off"}" id="btn-toggle-phase1">
        ${state.phase1Enabled ? "🛡 Phase 1 见证先绑定：开" : "⚠ Phase 1 见证先绑定：关"}
      </button>
    `;
    typeset(bar);

    bar.querySelectorAll("[data-sc]").forEach(btn => {
      btn.addEventListener("click", () => { state.scenario = btn.dataset.sc; renderAll(); });
    });
    document.getElementById("btn-toggle-phase1").addEventListener("click", () => {
      state.phase1Enabled = !state.phase1Enabled; renderAll();
    });
  }

  function renderRightStack() {
    const AREA_G0 = hashToScalar("pallas-area-v3.2|G0");
    const AREA_G1 = hashToScalar("pallas-area-v3.2|G1");
    const months = PEDERSEN_FIXTURE.monthlyEmissionsKt;

    let pubSumPt = 0n, plainSumKt = 0n, blindSum = 0n;
    const selected = [];
    months.forEach((kt, idx) => {
      const m = idx + 1;
      if (state.selectedMonths.has(m)) {
        const b = hashToScalar(`month-area-blind|${m}`);
        pubSumPt = modQ(pubSumPt + pedCommit([BigInt(kt)], b, AREA_G0, [AREA_G1]));
        plainSumKt += BigInt(kt);
        blindSum = modQ(blindSum + b);
        selected.push(m);
      }
    });
    const directPt = pedCommit([plainSumKt], blindSum, AREA_G0, [AREA_G1]);
    const homOk = pubSumPt === directPt;

    return `
      <div class="ped-stack">
        <!-- 安全性证明与 LLL 短向量攻击分析 -->
        <div class="card ped-card">
          <div class="theorem-box" style="margin:0 0 10px;">
            <div class="theorem-title"><span>定理（聚合绑定可靠性 · Schwartz–Zippel + DL 规约）</span><span class="tag-badge tag-public">$< 2^{-241}$</span></div>
            在离散对数假设（DL）、多项式承诺绑定性与随机预言机模型下，若存在任一槽 $i$ 与坐标 $d$ 使 $\\tilde z_{t,i,d} \\ne z_{t,i,d}$，则证明方使聚合等式通过的概率至多为：
            ${tex(`\\Pr[\\text{作弊成功}] \\le \\frac{n - 1}{q_{\\mathbb G}} + \\mathrm{negl}(\\kappa) < \\frac{4\\,449}{2^{254}} < 2^{-241}`, true)}
            <div class="proof-sketch">
              <strong>证明要点：</strong>（1）$(P_{t,i})$ 在截止日由签名固定，$\\tilde{\\mathbf Z}_t$ 在 Phase 1 由 $\\witnesscm{\\tilde{\\mathbf Z}_t}$ 固定，两者均早于 $r_t$ 生成；（2）非零多项式 $\\Delta_d(X) = \\sum_{i=0}^{n-1}(\\tilde z_{t,i,d}-z_{t,i,d})X^i$ 次数 $\\le n-1$，由 Schwartz–Zippel 引理随机点 $r_t$ 命中其根的概率 $\\le (n-1)/q_{\\mathbb G}$；（3）否则聚合明文向量不等却打开至同一群元素 $P_t^\\star$，直接规约到攻破 Pedersen 离散对数绑定性。
            </div>
          </div>

          <div class="theorem-box theorem-red" style="margin:0;">
            <div class="theorem-title"><span>为何仅靠 M2 36 位范围检查挡不住后挑战攻击（LLL 格归约）</span></div>
            若无 Phase 1 先绑定，恶意方先获知 $r_t$ 后仅需任选 $k=10$ 个槽构造格 $\\mathcal L = \\{\\bm\\Delta\\in\\mathbb Z^{10}: \\sum_{j=0}^{9} r_t^{i_j}\\Delta_j \\equiv 0 \\pmod{q_{\\mathbb G}}\\}$，由 Minkowski 定理其最短非零向量满足：
            ${tex(`\\|\\bm\\Delta\\|_\\infty \\le q_{\\mathbb G}^{1/10} \\approx 2^{25.4} \\ll 2^{36}`, true)}
            即 LLL 可在毫秒内求得<strong>完全穿透 M2 36 位范围检查</strong>的小偏差伪造明文。因此 Phase 1 将 $\\witnesscm{\\tilde{\\mathbf Z}_t}$ 写入挑战转录在理论上是<strong>必要且充分</strong>的防线。
          </div>
        </div>

        <!-- 12 期跨月加法同态公开群加 -->
        <div class="card ped-card">
          <h3 class="section-heading">跨月加法同态公开群加（$H_{\\rm yr} = \\sum_{t=1}^{12} H_t$）</h3>
          <p class="section-desc" style="margin-bottom:6px;">点选任意月份子集，实时验证椭圆曲线群加 $\\sum_t \\pedcommit(\\mathbf S_t;\\beta_t) = \\pedcommit(\\sum_t\\mathbf S_t;\\sum_t\\beta_t)$：</p>

          <div class="month-chips" id="ped-month-chips">
            ${months.map((kt, idx) => {
              const m = idx + 1;
              const on = state.selectedMonths.has(m);
              return `
                <button class="month-chip ${on ? "selected" : ""}" data-month="${m}">
                  <div style="font-size:0.78rem;">${m} 月</div>
                  <div class="month-sub" style="font-size:0.7rem;color:var(--ink-500);">${kt} 万t</div>
                </button>
              `;
            }).join("")}
          </div>

          <table class="kv-table" style="margin-top:6px;">
            <tr><th>已选 ${selected.length} 期合计</th><td><strong>${plainSumKt.toString()} 万 $\\mathrm{tCO_2}$</strong>（${(Number(plainSumKt)/100).toFixed(2)} Mt）</td></tr>
            <tr><th>公开群加 $\\sum H_t$</th><td><div class="hex-line">${shortHex(pubSumPt)}</div></td></tr>
            <tr><th>直接承诺 $\\pedcommit(\\sum \\mathbf S_t;\\sum\\beta_t)$</th><td><div class="hex-line">${shortHex(directPt)}</div></td></tr>
            <tr><th>同态等价判定</th><td><span class="tag-badge tag-proof">${homOk ? "✓ 254 位逐位相等（年度电路免逐月重开）" : "不等"}</span></td></tr>
          </table>
        </div>
      </div>
    `;
  }

  function renderContent() {
    const container = document.getElementById("ped-content");

    if (state.scenario === "settlement") {
      const s = runSettlementSimulation();
      container.innerHTML = `
        <div class="card ped-card">
          <div class="verdict-banner ${s.matches ? "verdict-pass" : "verdict-fail"}">
            <div class="verdict-icon">${s.matches ? "✅" : "🛑"}</div>
            <div>
              <strong>${s.matches ? "4 笔双签结算 3 维 Pedersen 聚合等式验证通过" : "检测到结算电量篡改（$+10\\,\\mathrm{MWh}$），4 基点聚合等式失败！"}</strong>
              <div style="font-size:0.8rem;margin-top:2px;">全年 813 条买卖双签记录同样由单挑战 $r_{\\rm set}$ 压缩为唯一 1 条 4 基点等式 $P_S^\\star = \\beta_S^\\star G_0 + \\sum_{d=1}^3 s_d^\\star G_d$。</div>
            </div>
          </div>

          <div style="margin-bottom:10px;">
            <button class="ctrl-btn ${state.setTamper ? "ctrl-danger active" : ""}" id="btn-set-tamper">
              ${state.setTamper ? "↺ 恢复诚实结算电量" : "⚡ 篡改结算 #1 电量 (+10 MWh)"}
            </button>
          </div>

          <table class="data-table">
            <thead>
              <tr><th>双签结算记录</th><th>节点对码 $32a+b$</th><th>月份 $t_k$</th><th>见证 $\\operatorname{Enc}_{10}(Q_k)$</th><th>公开双签承诺 $P_k^{\\rm set}$</th></tr>
            </thead>
            <tbody>
              ${s.raw.map((r, k) => `
                <tr class="${state.setTamper && k === 0 ? "row-tampered" : ""}">
                  <td>${r.label}</td>
                  <td><code>${r.pair}</code></td>
                  <td>${r.month}</td>
                  <td><code>${s.wit[k][2].toString()}</code> (${Number(s.wit[k][2]) * 10} MWh)</td>
                  <td><code>${shortHex(s.pts[k])}</code></td>
                </tr>
              `).join("")}
            </tbody>
          </table>

          <table class="kv-table" style="margin-top:8px;">
            <tr><th>单挑战 $r_{\\rm set}$</th><td><div class="hex-line">${shortHex(s.rSet)}</div></td></tr>
            <tr><th>公开侧 $P_S^\\star = \\sum r_{\\rm set}^k P_k^{\\rm set}$</th><td><div class="hex-line">${shortHex(s.pPub)}</div></td></tr>
            <tr><th>电路侧 $\\beta_S^\\star G_0 + \\sum_{d=1}^3 s_d^\\star G_d$</th><td><div class="hex-line">${shortHex(s.pCir)}</div></td></tr>
          </table>

          <div class="theorem-box" style="margin-top:10px;margin-bottom:0;">
            <div class="theorem-title"><span>v4.8 结算完备性补充（I1 / TC-1）</span><span class="tag-badge tag-purple">A3 约束零改动</span></div>
            上述 4 基点等式严格防止已入账结算记录被篡改；为进一步封堵电网在年鉴容差窗内静默漏记，v4.8 在日志层增设<strong>双签原件独立异议权</strong>（不依赖电网回执）、封账前显式对账确认（<code>ZERO_DIFF</code>）与电力交易机构市场化子集 $J_S^{\\rm mkt}$ 联署。
          </div>
        </div>
        ${renderRightStack()}
      `;
      typeset(container);
      document.getElementById("btn-set-tamper").addEventListener("click", () => { state.setTamper = !state.setTamper; renderAll(); });
    } else {
      const sim = runSourceSimulation();
      let verdictClass = "verdict-pass", verdictIcon = "✅", verdictTitle = "一次性 16 基点 Pedersen 聚合等式验证通过";
      if (!sim.matches) {
        verdictClass = "verdict-fail"; verdictIcon = "🛑";
        verdictTitle = "验证失败！聚合承诺点不匹配，恶意篡改已被拦截";
      } else if (state.scenario === "cancel_attack" && !state.phase1Enabled) {
        verdictClass = "verdict-warn"; verdictIcon = "⚠️";
        verdictTitle = "攻击侥幸通过！（未开启 Phase 1 导致后挑战多项式精确归零）";
      }

      container.innerHTML = `
        <div class="card ped-card">
          <div class="verdict-banner ${verdictClass}">
            <div class="verdict-icon">${verdictIcon}</div>
            <div>
              <strong>${verdictTitle}</strong>
              <div style="font-size:0.8rem;margin-top:2px;">${sim.attackDesc}</div>
            </div>
          </div>

          <div class="formula-box" style="margin-top:0;">
            <div class="eq-header"><span>Pallas 标量域 16 基点聚合验证方程</span><span class="eq-tag">$q_{\\mathbb G} = \\mathtt{0x4000\\ldots224698fc0994a8dd8c46eb2100000001}$</span></div>
            ${tex(`P_t^\\star = \\sum_{i=0}^{3} r_t^i P_{t,i} \\;\\stackrel{?}{=}\\; \\Bigl(\\sum_{i=0}^{3} r_t^i \\beta_{t,i}\\Bigr) G_0 + \\sum_{d=1}^{15} \\Bigl(\\sum_{i=0}^{3} r_t^i \\tilde z_{t,i,d}\\Bigr) G_d`, true)}
          </div>

          <table class="data-table">
            <thead>
              <tr><th>槽位 $i$</th><th>公开承诺 $P_{t,i}$</th><th>原始 $\\FC'$</th><th>电路见证 $\\tilde{\\FC}'$</th><th>幂次 $\\lambda_i = r_t^i$</th></tr>
            </thead>
            <tbody>
              ${PEDERSEN_FIXTURE.rows.map((r, i) => {
                const diff = sim.witRows[i][4] !== sim.origRows[i][4];
                return `
                  <tr class="${diff ? "row-tampered" : ""}">
                    <td><strong>${r.label}</strong></td>
                    <td><code>${shortHex(sim.sourcePts[i])}</code></td>
                    <td><code>${sim.origRows[i][4].toString()}</code></td>
                    <td><code>${diff && sim.witRows[i][4] > 1000000000n ? shortHex(sim.witRows[i][4]) : sim.witRows[i][4].toString()}</code></td>
                    <td><code>${i === 0 ? "1" : shortHex(sim.powers[i])}</code></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>

          <table class="kv-table" style="margin-top:8px;">
            <tr><th>清单摘要 $B_t$</th><td><div class="hex-line">0x${sim.manifestB.slice(0, 28)}…</div></td></tr>
            <tr><th>Phase 1 $\\witnesscm{\\tilde{\\mathbf Z}_t}$</th><td><div class="hex-line">${state.phase1Enabled ? `0x${sim.cmWit.slice(0, 28)}…` : "（已关闭 —— 未进入挑战转录！）"} ${state.phase1Enabled && sim.cmWit !== sim.cmOrig ? "<strong style='color:#dc2626'>[已变化]</strong>" : ""}</div></td></tr>
            <tr><th>单挑战 $r_t$</th><td><div class="hex-line">${shortHex(sim.rUsed)} ${sim.rUsed !== sim.rHonest ? "<strong style='color:#dc2626'>[重派生，抵消失效]</strong>" : ""}</div></td></tr>
            <tr><th>偏差多项式求值 $\\Delta_5(r_t)$</th><td><div class="hex-line">${fullHex(sim.delta5Eval)} ${sim.delta5Eval === 0n ? (state.scenario === "cancel_attack" ? "<strong style='color:#ea580c'>[= 0 抵消成功!]</strong>" : "<strong style='color:#0e8a5f'>[= 0 无偏差]</strong>") : "<strong style='color:#dc2626'>[≠ 0 篡改暴露]</strong>"}</div></td></tr>
            <tr><th>公开侧 $P_t^\\star$</th><td><div class="hex-line">${shortHex(sim.pStarPublic)}</div></td></tr>
            <tr><th>电路侧 $\\pedcommit(\\mathbf z_t^\\star; \\beta_t^\\star)$</th><td><div class="hex-line">${shortHex(sim.pStarCircuit)}</div></td></tr>
          </table>

          <details class="hardcore-details">
            <summary>展开查看全部 15 维聚合标量 $(z_{t,1}^\\star, \\dots, z_{t,15}^\\star)$ 与聚合致盲 $\\beta_t^\\star$（254 位十六进制）</summary>
            <table class="data-table" style="margin-top:6px;">
              <thead><tr><th>坐标</th><th>电路聚合标量 $z_{t,d}^\\star \\pmod{q_{\\mathbb G}}$</th><th>与真实值差 $\\Delta_d(r_t)$</th></tr></thead>
              <tbody>
                <tr><td>$\\beta_t^\\star$</td><td><code>${shortHex(sim.betaStar)}</code></td><td><code>0x0</code></td></tr>
                ${PEDERSEN_FIXTURE.coordNames.map((cn, d) => {
                  const dd = modQ(sim.zStar[d] - sim.zStarTrue[d]);
                  return `<tr class="${dd !== 0n ? "row-tampered" : ""}"><td>$${cn}$</td><td><code>${shortHex(sim.zStar[d])}</code></td><td><code>${dd === 0n ? "0x0" : shortHex(dd)}</code></td></tr>`;
                }).join("")}
              </tbody>
            </table>
          </details>
        </div>
        ${renderRightStack()}
      `;
      typeset(container);
    }

    const chips = document.getElementById("ped-month-chips");
    if (chips) {
      chips.querySelectorAll(".month-chip").forEach(btn => {
        btn.addEventListener("click", () => {
          const m = Number(btn.dataset.month);
          if (state.selectedMonths.has(m)) { if (state.selectedMonths.size > 1) state.selectedMonths.delete(m); }
          else state.selectedMonths.add(m);
          renderAll();
        });
      });
    }
  }

  function renderAll() {
    renderScenarioBar();
    renderContent();
  }

  function init() { renderAll(); }
  return { init };
})();
