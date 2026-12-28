/* ==========================================================================
   板块 3：纯 Pedersen 向量承诺、两阶段单挑战聚合与攻防实演
   使用真实 254 位 Pallas 标量阶 q_G + 同步纯 JS SHA-256（完全离线可运行）
   ========================================================================== */
window.VC = window.VC || {};

window.VC.PEDERSEN = (function () {
  const { PEDERSEN_FIXTURE } = window.VC.DATA;
  const Q = BigInt("0x" + PEDERSEN_FIXTURE.qHex);

  const state = {
    scenario: "honest",      // "honest" | "tamper_fuel" | "cancel_attack" | "settlement"
    phase1Enabled: true,
    setTamper: false,
    selectedMonths: new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  };

  // ---------- 纯 JS 同步 SHA-256（无外部依赖，file:// 离线安全运行） ----------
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
    const h = BigInt("0x" + sha256Hex(tag));
    const s = modQ(h);
    return s === 0n ? 1n : s;
  }

  function shortHex(big) {
    const h = modQ(big).toString(16).padStart(64, "0");
    return "0x" + h.slice(0, 12) + "…" + h.slice(-8);
  }

  // 确定性派生 16 个独立基点在同构加法群中的代表元（模拟无陷门 G_0..G_15）
  const SLOT_G0 = hashToScalar("pallas-pedersen-15-v3.2|G0");
  const SLOT_G = Array.from({ length: 15 }, (_, d) => hashToScalar(`pallas-pedersen-15-v3.2|G${d + 1}`));
  const BLINDS = [0, 1, 2, 3].map(i => hashToScalar(`demo-slot-blind|${i}`));

  function pedCommit(fields, blind, g0, gs) {
    let acc = modQ(blind * g0);
    for (let d = 0; d < gs.length; d++) {
      acc = modQ(acc + modQ(fields[d]) * gs[d]);
    }
    return acc;
  }

  function runSourceSimulation() {
    // 原始企业签名承诺（固定在公开清单 J_t 与日志 B_t 中）
    const origRows = PEDERSEN_FIXTURE.rows.map(r => r.fields.map(v => BigInt(v)));
    const sourcePts = origRows.map((row, i) => pedCommit(row, BLINDS[i], SLOT_G0, SLOT_G));
    const manifestB = sha256Hex("manifest|" + sourcePts.map(p => p.toString(16)).join("|"));

    // 先算诚实 Phase-1 承诺与原始挑战 r_orig
    const cmOrig = sha256Hex("phase1-cm|" + origRows.map(r => r.join(",")).join(";"));
    const rNoPhase1 = hashToScalar("fs-challenge|" + manifestB);
    const rHonest = state.phase1Enabled
      ? hashToScalar("fs-challenge|" + manifestB + "|" + cmOrig)
      : rNoPhase1;

    // 构造证明方实际塞入电路的见证矩阵 Z̃_t
    let witRows = origRows.map(r => r.slice());
    let attackDesc = "";

    if (state.scenario === "tamper_fuel") {
      // 篡改槽 0 煤量 +0.01 t (FC': 2,000,000 -> 2,000,001)
      witRows[0][4] = origRows[0][4] + 1n;
      attackDesc = "恶意核算机构将 A 厂槽 0 燃料量 FC' 由 2,000,000 篡改为 2,000,001（+0.01 t），企业公开清单 P_{t,i} 未变。";
    } else if (state.scenario === "cancel_attack") {
      // 攻击者偷看初始挑战 r_base，设 Δ_{0,4} = +r^2, Δ_{2,4} = -1 使 r^0*Δ_0 + r^2*Δ_2 ≡ 0 (mod q_G)
      const rStolen = rHonest;
      const r2 = modQ(rStolen * rStolen);
      witRows[0][4] = modQ(origRows[0][4] + r2);
      witRows[2][4] = modQ(origRows[2][4] - 1n);
      attackDesc = state.phase1Enabled
        ? "攻击者先读旧挑战 r，构造 Δ₀ = +r²、Δ₂ = −1 企图线性抵消；但启用 Phase 1 后，篡改见证立刻改变 cm(Z̃_t) 并触发派生全新挑战 r' ≠ r，抵消瞬间失效！"
        : "⚠️ 未启用 Phase 1 见证先绑定！攻击者先观察公开挑战 r，精准构造 Δ₀ = +r²、Δ₂ = −1 使 Σ r^i Δ_i ≡ 0 (mod q_G)，恶意篡改竟通过了聚合等式！";
    } else {
      attackDesc = "证明方诚实使用全部 4 个槽位的真实明文开口参与 Phase 1 绑定与 Phase 2 聚合。";
    }

    const cmWit = sha256Hex("phase1-cm|" + witRows.map(r => r.join(",")).join(";"));
    const rUsed = state.phase1Enabled
      ? hashToScalar("fs-challenge|" + manifestB + "|" + cmWit)
      : rNoPhase1;

    // 单挑战幂次 λ_i = r^i (mod q_G)
    const powers = [];
    let cur = 1n;
    for (let i = 0; i < 4; i++) {
      powers.push(cur);
      cur = modQ(cur * rUsed);
    }

    // 公开侧聚合点 P_t* = Σ λ_i P_{t,i}
    let pStarPublic = 0n;
    for (let i = 0; i < 4; i++) {
      pStarPublic = modQ(pStarPublic + modQ(powers[i] * sourcePts[i]));
    }

    // 电路侧聚合原始值 z*_d = Σ λ_i z̃_{t,i,d} 与 β* = Σ λ_i β_i
    const zStar = Array.from({ length: 15 }, () => 0n);
    let betaStar = 0n;
    for (let i = 0; i < 4; i++) {
      for (let d = 0; d < 15; d++) {
        zStar[d] = modQ(zStar[d] + modQ(powers[i] * witRows[i][d]));
      }
      betaStar = modQ(betaStar + modQ(powers[i] * BLINDS[i]));
    }
    const pStarCircuit = pedCommit(zStar, betaStar, SLOT_G0, SLOT_G);
    const matches = pStarPublic === pStarCircuit;

    return {
      origRows, witRows, sourcePts, manifestB, cmOrig, cmWit,
      rHonest, rUsed, powers, pStarPublic, pStarCircuit, zStar, betaStar, matches, attackDesc
    };
  }

  function runSettlementSimulation() {
    const SET_G0 = hashToScalar("pallas-settlement-v3.2|G0");
    const SET_G = [1, 2, 3].map(d => hashToScalar(`pallas-settlement-v3.2|G${d}`));
    const raw = [
      { label: "结算 #1（甲→丙，11 月）", pair: 32 * 0 + 2, month: 11, enc10: 4000, mwh: 40000 },
      { label: "结算 #2（甲→丁，11 月）", pair: 32 * 0 + 3, month: 11, enc10: 2000, mwh: 20000 },
      { label: "结算 #3（乙→丙，11 月）", pair: 32 * 1 + 2, month: 11, enc10: 1000, mwh: 10000 },
      { label: "结算 #4（乙→丁，11 月）", pair: 32 * 1 + 3, month: 11, enc10: 3000, mwh: 30000 }
    ];
    const blinds = raw.map((_, k) => hashToScalar(`set-blind|${k}`));
    const pts = raw.map((r, k) => pedCommit([BigInt(r.pair), BigInt(r.month), BigInt(r.enc10)], blinds[k], SET_G0, SET_G));
    const wit = raw.map(r => [BigInt(r.pair), BigInt(r.month), BigInt(r.enc10)]);
    if (state.setTamper) wit[0][2] += 1n; // +10 MWh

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
    return { raw, wit, pts, rSet, pPub, pCir, matches: pPub === pCir };
  }

  function renderScenarioBar() {
    const bar = document.getElementById("ped-scenario-bar");
    bar.innerHTML = `
      <button class="ctrl-btn ${state.scenario === "honest" ? "active" : ""}" data-sc="honest">① 诚实 4 槽批次</button>
      <button class="ctrl-btn ctrl-danger ${state.scenario === "tamper_fuel" ? "active" : ""}" data-sc="tamper_fuel">② 篡改煤量 +0.01 t</button>
      <button class="ctrl-btn ctrl-danger ${state.scenario === "cancel_attack" ? "active" : ""}" data-sc="cancel_attack">③ 后挑战线性抵消攻击</button>
      <button class="ctrl-btn ${state.scenario === "settlement" ? "active" : ""}" data-sc="settlement">④ 双签结算 3 维批聚合</button>
      <button class="toggle-pill ${state.phase1Enabled ? "" : "is-off"}" id="btn-toggle-phase1" title="开关 Phase 1 见证先绑定，观察后挑战攻击效果">
        ${state.phase1Enabled ? "🛡 Phase 1 见证绑定：开" : "⚠ Phase 1 见证绑定：关"}
      </button>
    `;

    bar.querySelectorAll("[data-sc]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.scenario = btn.dataset.sc;
        renderAll();
      });
    });

    document.getElementById("btn-toggle-phase1").addEventListener("click", () => {
      state.phase1Enabled = !state.phase1Enabled;
      renderAll();
    });
  }

  function renderHomomorphicCard() {
    const AREA_G0 = hashToScalar("pallas-area-v3.2|G0");
    const AREA_G1 = hashToScalar("pallas-area-v3.2|G1");
    const months = PEDERSEN_FIXTURE.monthlyEmissionsKt;

    let pubSumPt = 0n;
    let plainSumKt = 0n;
    let blindSum = 0n;
    const selected = [];
    months.forEach((kt, idx) => {
      const m = idx + 1;
      if (state.selectedMonths.has(m)) {
        const b = hashToScalar(`month-area-blind|${m}`);
        const hPt = pedCommit([BigInt(kt)], b, AREA_G0, [AREA_G1]);
        pubSumPt = modQ(pubSumPt + hPt);
        plainSumKt += BigInt(kt);
        blindSum = modQ(blindSum + b);
        selected.push(m);
      }
    });
    const directPt = pedCommit([plainSumKt], blindSum, AREA_G0, [AREA_G1]);
    const homOk = pubSumPt === directPt;

    return `
      <div class="card ped-card">
        <h3 class="section-heading">跨月加法同态公开群加演示（H_yr = Σ H_t）</h3>
        <p class="section-desc" style="margin-bottom:8px;">点击下方月份开关，观察<strong>公开侧直接把月度承诺点群加</strong>与<strong>对累加后的全年明文重新做 Pedersen 承诺</strong>是否逐位相等：</p>

        <div class="month-chips" id="ped-month-chips">
          ${months.map((kt, idx) => {
            const m = idx + 1;
            const on = state.selectedMonths.has(m);
            return `
              <button class="month-chip ${on ? "selected" : ""}" data-month="${m}">
                <div style="font-size:0.78rem;">${m} 月</div>
                <div style="font-size:0.7rem;color:var(--ink-500);">${kt} 万t</div>
              </button>
            `;
          }).join("")}
        </div>

        <div class="formula-box" style="font-size:0.86rem;">
          <div>已选 <b>${selected.length}</b> 个月合计排放：<b>${plainSumKt.toString()} 万 tCO₂</b>（= ${(Number(plainSumKt) / 100).toFixed(2)} MtCO₂）</div>
        </div>

        <table class="kv-table" style="margin-top:6px;">
          <tr><th>公开群加 Σ H_t</th><td><div class="hex-line">${shortHex(pubSumPt)}</div></td></tr>
          <tr><th>累加明文 Com(Σ S_t; Σ β_t)</th><td><div class="hex-line">${shortHex(directPt)}</div></td></tr>
          <tr><th>同态比对结论</th><td><span class="tag-badge tag-proof">${homOk ? "✓ 逐位完全相等（年度电路免逐月重开）" : "不等"}</span></td></tr>
        </table>

        <div style="font-size:0.76rem;color:var(--ink-500);margin-top:8px;">
          同理，12 期月度披露分组承诺公开群加得 <span class="math">C<sub>grp</sub> = Σ H<sub>t</sub><sup>grp</sup></span>，年度电路无需打开 <span class="math">C<sub>grp</sub></span>，直接交披露电路 <span class="math">Π<sup>rel</sup></span> 一次性打开。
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
              <strong>${s.matches ? "4 笔双签结算 3 维 Pedersen 聚合验证通过" : "检测到结算电量篡改（+10 MWh），聚合等式失败！"}</strong>
              <div style="font-size:0.8rem;margin-top:2px;">无论全年有多少笔跨省双签结算（如 813 条），年度电路仅验证唯一 1 条 4 基点 Pedersen 等式。</div>
            </div>
          </div>

          <div style="margin-bottom:10px;">
            <button class="ctrl-btn ${state.setTamper ? "ctrl-danger active" : ""}" id="btn-set-tamper">
              ${state.setTamper ? "↺ 恢复诚实结算电量" : "⚡ 篡改结算 #1 电量 (+10 MWh)"}
            </button>
          </div>

          <table class="data-table">
            <thead>
              <tr><th>双签结算记录</th><th>节点对码</th><th>月份</th><th>电路见证 Enc₁₀(Q)</th><th>公开双签承诺点 P_k^set</th></tr>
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
            <tr><th>单挑战 r_set</th><td><div class="hex-line">${shortHex(s.rSet)}</div></td></tr>
            <tr><th>公开侧 P_S* = Σ r_set^k P_k^set</th><td><div class="hex-line">${shortHex(s.pPub)}</div></td></tr>
            <tr><th>电路侧 β_S*G₀ + Σ s*_d G_d</th><td><div class="hex-line">${shortHex(s.pCir)}</div></td></tr>
          </table>
        </div>
        ${renderHomomorphicCard()}
      `;

      document.getElementById("btn-set-tamper").addEventListener("click", () => {
        state.setTamper = !state.setTamper;
        renderAll();
      });
    } else {
      const sim = runSourceSimulation();
      let verdictClass = "verdict-pass", verdictIcon = "✅", verdictTitle = "一次性 16 基点 Pedersen 聚合等式验证通过";
      if (!sim.matches) {
        verdictClass = "verdict-fail";
        verdictIcon = "🛑";
        verdictTitle = "验证失败！聚合承诺点不匹配，恶意篡改已被拦截";
      } else if (state.scenario === "cancel_attack" && !state.phase1Enabled) {
        verdictClass = "verdict-warn";
        verdictIcon = "⚠️";
        verdictTitle = "攻击侥幸通过！（未开启 Phase 1 见证先绑定导致后挑战抵消）";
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

          <h4 style="margin:0 0 6px;font-size:0.86rem;color:var(--xdu-blue);">4 个企业月报槽位与单挑战幂次权重 λ_i = r_t^i (mod q_G)</h4>
          <table class="data-table">
            <thead>
              <tr><th>槽位</th><th>企业公开承诺点 P_{t,i}</th><th>原始 FC'</th><th>电路见证 FC̃'</th><th>幂次权重 λ_i</th></tr>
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

          <h4 style="margin:12px 0 6px;font-size:0.86rem;color:var(--xdu-blue);">两阶段转录与唯一 16 基点等式比对（真实 254 位 Pallas 阶）</h4>
          <table class="kv-table">
            <tr><th>公开清单摘要 B_t</th><td><div class="hex-line">0x${sim.manifestB.slice(0, 24)}…</div></td></tr>
            <tr><th>Phase 1 见证承诺 cm(Z̃_t)</th><td><div class="hex-line">${state.phase1Enabled ? `0x${sim.cmWit.slice(0, 24)}…` : "（已关闭 —— 未写入挑战转录！）"} ${state.phase1Enabled && sim.cmWit !== sim.cmOrig ? "<strong style='color:#af2125'>[已变化]</strong>" : ""}</div></td></tr>
            <tr><th>派生单挑战 r_t</th><td><div class="hex-line">${shortHex(sim.rUsed)} ${sim.rUsed !== sim.rHonest ? "<strong style='color:#af2125'>[挑战已重算，抵消失效]</strong>" : ""}</div></td></tr>
            <tr><th>公开侧 P_t* = Σ r_t^i P_{t,i}</th><td><div class="hex-line">${shortHex(sim.pStarPublic)}</div></td></tr>
            <tr><th>电路侧 β_t*G₀ + Σ z*_d G_d</th><td><div class="hex-line">${shortHex(sim.pStarCircuit)}</div></td></tr>
          </table>
          <div style="font-size:0.75rem;color:var(--ink-500);margin-top:6px;">
            注：浏览器使用真实 Pallas 素数阶 q_G (254-bit) 与同构 Pedersen 群算术演示；Rust 椭圆曲线点级复核可在仓库中执行 <code>python3 report_plan/check/run.py</code>。
          </div>
        </div>
        ${renderHomomorphicCard()}
      `;
    }

    // 绑定 12 个月同态按钮
    const chips = document.getElementById("ped-month-chips");
    if (chips) {
      chips.querySelectorAll(".month-chip").forEach(btn => {
        btn.addEventListener("click", () => {
          const m = Number(btn.dataset.month);
          if (state.selectedMonths.has(m)) {
            if (state.selectedMonths.size > 1) state.selectedMonths.delete(m);
          } else {
            state.selectedMonths.add(m);
          }
          renderAll();
        });
      });
    }
  }

  function renderAll() {
    renderScenarioBar();
    renderContent();
  }

  function init() {
    renderAll();
  }

  return { init };
})();
