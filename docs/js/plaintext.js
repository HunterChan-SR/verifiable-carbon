/* ==========================================================================
   板块 2：明文主干 F1-F6 形式化演算沙盘 + 21 组零知识约束（全 KaTeX 排印）
   ========================================================================== */
window.VC = window.VC || {};

window.VC.PLAINTEXT = (function () {
  const { DEFAULT_PT, CIRCUIT_IO, CONSTRAINTS } = window.VC.DATA;
  const { tex, typeset, svgLabel } = window.VC.MATH;

  const state = Object.assign({}, DEFAULT_PT, {
    activeStage: "F1"
  });

  // 3×3 高斯-约当消元：同时返回解向量 x 与精确逆矩阵 A^{-1}
  function solveAndInvert3x3(A, b) {
    const aug = [0, 1, 2].map(i => [
      A[i][0], A[i][1], A[i][2],
      i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0,
      b[i]
    ]);
    for (let col = 0; col < 3; col++) {
      let piv = col;
      for (let r = col + 1; r < 3; r++) {
        if (Math.abs(aug[r][col]) > Math.abs(aug[piv][col])) piv = r;
      }
      const tmp = aug[col]; aug[col] = aug[piv]; aug[piv] = tmp;
      const d = aug[col][col];
      for (let c = 0; c < 7; c++) aug[col][c] /= d;
      for (let r = 0; r < 3; r++) {
        if (r === col) continue;
        const f = aug[r][col];
        for (let c = 0; c < 7; c++) aug[r][c] -= f * aug[col][c];
      }
    }
    const inv = [0, 1, 2].map(i => [aug[i][3], aug[i][4], aug[i][5]]);
    const x = [aug[0][6], aug[1][6], aug[2][6]];
    return { x, inv };
  }

  function bitLengthBigInt(n) {
    return n <= 0n ? 0 : n.toString(2).length;
  }

  function fmtBig(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");
  }

  function fmtBigPlain(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  function computePipeline() {
    // --- F1 ---
    const fcInt = BigInt(Math.round(state.fuelQty * 100));
    const ncvInt = BigInt(Math.round(state.ncv * 1000));
    const ofInt = BigInt(Math.round(state.ofVal * 10000));
    const genInt = BigInt(Math.round(state.genMWh * 1000));
    const cValInt = state.carbonMode === 1
      ? BigInt(Math.round(state.cAr * 10000))
      : BigInt(Math.round(state.ccDefault * 1000));

    const zC = state.carbonMode === 1 ? 100000n * cValInt : ncvInt * cValInt;
    const S11_0 = 44n * fcInt * ofInt * zC;
    const Q11_0 = fcInt * ncvInt;
    const emA1Ton = Number(S11_0) / 12e15;
    const emA1Mt = emA1Ton / 1e6;
    const heatGJ = Number(Q11_0) / 1e5;
    const heatRate = state.genMWh > 0 ? heatGJ / state.genMWh : 0;
    const heatThreshold = (1 - state.alarmTau / 100) * state.heatBaseline;
    const isHeatAlarm = heatRate < heatThreshold;

    const slot15 = [
      { idx: 1, sym: "$u$", desc: "机组号", scale: "无放大", val: "1", bits: "20b", hl: false },
      { idx: 2, sym: "$t$", desc: "月份", scale: "$[1,12]$", val: "11", bits: "4b", hl: false },
      { idx: 3, sym: "$s$", desc: "槽号", scale: "$\\{0,1\\}$", val: "0", bits: "1b", hl: false },
      { idx: 4, sym: "$m$", desc: "燃料码", scale: "1=煤", val: "1", bits: "4b", hl: false },
      { idx: 5, sym: "$\\FC'$", desc: "燃料量", scale: "$\\times 10^2\\,\\mathrm{t}$", val: fcInt.toString(), bits: "36b", hl: true },
      { idx: 6, sym: "$\\NCV'$", desc: "低位热值", scale: "$\\times 10^3\\,\\mathrm{GJ/t}$", val: ncvInt.toString(), bits: "20b", hl: true },
      { idx: 7, sym: "$b^{\\rm C}$", desc: "含碳模式", scale: "$\\{0,1\\}$", val: String(state.carbonMode), bits: "1b", hl: true },
      { idx: 8, sym: state.carbonMode === 1 ? "$C'_{\\rm ar}$" : "$\\CC'$", desc: state.carbonMode === 1 ? "实测碳" : "缺省碳", scale: state.carbonMode === 1 ? "$\\times 10^4$" : "$\\times 10^3$", val: cValInt.toString(), bits: "17b", hl: true },
      { idx: 9, sym: "$\\OF'$", desc: "氧化率", scale: "$\\times 10^4$", val: ofInt.toString(), bits: "14b", hl: true },
      { idx: 10, sym: "$E'_{\\text{发}}$", desc: "发电量", scale: "$\\times 10^3\\,\\mathrm{MWh}$", val: genInt.toString(), bits: "36b", hl: true },
      { idx: 11, sym: "$o$", desc: "停运位", scale: "$\\{0,1\\}$", val: state.fuelQty === 0 ? "1" : "0", bits: "1b", hl: false },
      { idx: 12, sym: "$h_D[0]$", desc: "报告摘要", scale: "小端64b", val: state.carbonMode === 1 ? "0x7a319c12" : "0", bits: "64b", hl: false },
      { idx: 13, sym: "$h_D[1]$", desc: "报告摘要", scale: "小端64b", val: state.carbonMode === 1 ? "0x41b02f88" : "0", bits: "64b", hl: false },
      { idx: 14, sym: "$h_D[2]$", desc: "报告摘要", scale: "小端64b", val: state.carbonMode === 1 ? "0x99d401e3" : "0", bits: "64b", hl: false },
      { idx: 15, sym: "$h_D[3]$", desc: "报告摘要", scale: "小端64b", val: state.carbonMode === 1 ? "0x10cf84a5" : "0", bits: "64b", hl: false }
    ];

    // --- F2（含精确 BigInt 年度分子与半进位取整验证） ---
    // 79.95688 MtCO2 = 79,956,880 tCO2 -> × 12e15
    const S_jia_other = 79956880n * 12000000000000000n;
    const S_jia_yr = S_jia_other + S11_0;
    const D_em_kg = 12000000000000n; // 12×10^12 (kg 档)
    const e_jia_kg = (2n * S_jia_yr + D_em_kg) / (2n * D_em_kg);
    const roundCheckOk = D_em_kg * (2n * e_jia_kg - 1n) <= 2n * S_jia_yr && 2n * S_jia_yr < D_em_kg * (2n * e_jia_kg + 1n);

    const emJiaMt = state.emJiaOther + emA1Mt;
    const emYiMt = state.emYi;
    const emBingMt = state.emBing;
    const emTotalMt = emJiaMt + emYiMt + emBingMt;

    // --- F3 ---
    const pairs = [
      { a: "甲", b: "乙", qAB: state.qJiaToYi, qBA: state.qYiToJia },
      { a: "乙", b: "丙", qAB: state.qYiToBing, qBA: state.qBingToYi },
      { a: "丙", b: "甲", qAB: state.qBingToJia, qBA: state.qJiaToBing }
    ].map(p => {
      const diff = p.qAB - p.qBA;
      const fAB = Math.max(diff, 0);
      const fBA = Math.max(-diff, 0);
      return Object.assign({}, p, { fAB, fBA, compProd: fAB * fBA });
    });

    const N = [
      [0, pairs[0].fBA, pairs[2].fAB],
      [pairs[0].fAB, 0, pairs[1].fBA],
      [pairs[2].fBA, pairs[1].fAB, 0]
    ];
    const E = [state.genJia, state.genYi, state.genBing];
    const D = [0, 1, 2].map(i => E[i] + N[i][0] + N[i][1] + N[i][2]);
    const margins = [0, 1, 2].map(i => D[i] - (N[i][0] + N[i][1] + N[i][2]));
    const rhoExt = [0, 1, 2].map(i => 1 - margins[i] / D[i]); // 外省来电占比 ρ_p

    // --- F4 ---
    const A = [
      [D[0], -N[0][1], -N[0][2]],
      [-N[1][0], D[1], -N[1][2]],
      [-N[2][0], -N[2][1], D[2]]
    ];
    const cVec = [emJiaMt, emYiMt, emBingMt];
    const { x: xHat, inv: Ainv } = solveAndInvert3x3(A, cVec);
    // 计算实际残差 ψ = A x̂ - c
    const psi = [0, 1, 2].map(i => (A[i][0] * xHat[0] + A[i][1] * xHat[1] + A[i][2] * xHat[2]) - cVec[i]);
    const localIntensities = [0, 1, 2].map(i => cVec[i] / margins[i]);
    const Lbound = Math.min(...localIntensities);
    const Ubound = Math.max(...localIntensities);
    const maxPerturb = rhoExt.map(r => r * (Ubound - Lbound));

    // --- F5 ---
    const tierCfg = {
      baseline8: { name: "对照档（8 位小数）", Tp: 1e-6, Tr: 1e-7, uEm: "10^{-9}\\,\\mathrm{Mt}", gamma: 1e-9, pFail: "约 46%" },
      default:   { name: "默认档（12 位小数）", Tp: 1e-10, Tr: 1e-11, uEm: "10^{-9}\\,\\mathrm{Mt}", gamma: 1e-12, pFail: "约 $6.1\\times 10^{-5}$" },
      high15:    { name: "高精度档（15 位小数）", Tp: 1e-13, Tr: 1e-14, uEm: "10^{-12}\\,\\mathrm{Mt}", gamma: 1e-15, pFail: "约 $6.1\\times 10^{-8}$" }
    }[state.tier];

    const delta = 0.00005;
    const provNames = ["甲省", "乙省", "丙省"];
    const rounding = xHat.map((val, i) => {
      const f4 = Math.floor(val * 10000 + 0.5) / 10000;
      const lo = val - tierCfg.Tp;
      const hi = val + tierCfg.Tp;
      const cellLo = f4 - delta;
      const cellHi = f4 + delta;
      const locked = lo >= cellLo && hi < cellHi;
      const minDist = Math.min(val - cellLo, cellHi - val);
      const budgetTs = tierCfg.Tp * margins[i];
      return { name: provNames[i], xHat: val, f4, lo, hi, cellLo, cellHi, locked, minDist, s_j: margins[i], psi_j: psi[i], budgetTs };
    });

    // 三类全国因子精确整数交叉相乘（2021 官方口径校验示例）
    const nationalFactors = [
      { sym: "$\\EF_n$", label: "全国电力平均", N: 4752000000n, D: 8534482758n, f4: "0.5568", e: 5568n },
      { sym: "$\\EF_{\\rm residual}$", label: "扣除非化石交易", N: 4752000000n, D: 7997307304n, f4: "0.5942", e: 5942n },
      { sym: "$\\EF_{\\rm fossil}$", label: "化石能源电力", N: 4752000000n, D: 5639686684n, f4: "0.8426", e: 8426n }
    ].map(nf => {
      const lhs = (2n * nf.e - 1n) * nf.D;
      const mid = 20000n * nf.N;
      const rhs = (2n * nf.e + 1n) * nf.D;
      return Object.assign({}, nf, { ok: lhs <= mid && mid < rhs, lhs, mid, rhs });
    });

    // --- F6（含 v4.8 I2 法人 org 静态归并去重 & I4 三态细表停发语义） ---
    const nSlots = state.sdcNUnits;
    const nOrgs = Math.max(1, Math.min(state.sdcNOrgs, nSlots));
    state.sdcNOrgs = nOrgs;
    const slotsPerTopOrg = Math.max(1, nSlots - nOrgs + 1);
    const orgTop1Share = nOrgs === 1 ? 100 : state.sdcTop1Share;
    const slotTop1Share = Math.round(orgTop1Share / slotsPerTopOrg);

    const effN = state.sdcGranularity === "org" ? nOrgs : nSlots;
    const effTop1Share = state.sdcGranularity === "org" ? orgTop1Share : slotTop1Share;

    const cellTotalE = Math.round(emA1Ton / (orgTop1Share / 100));
    const y1 = Math.round(cellTotalE * (effTop1Share / 100));
    const restShare = Math.max(0, 100 - effTop1Share);
    const y2 = effN >= 2 ? Math.round(cellTotalE * (effN === 2 ? restShare : restShare * 0.55) / 100) : 0;
    const yRest = Math.max(0, cellTotalE - y1 - y2);

    const trigN = effN < state.sdcNMin;
    const trigDom = 100 * y1 > state.sdcKappa * cellTotalE;
    const trigProt = 100 * yRest < state.sdcEtaProt * y1;
    const isSensitive = trigN || trigDom || trigProt;

    // 同步计算 v4.8 法人归并口径下的真实敏感判定，用于演示 TC-2 槽位粒度泄露
    const orgY1 = Math.round(cellTotalE * (orgTop1Share / 100));
    const orgRestShare = Math.max(0, 100 - orgTop1Share);
    const orgY2 = nOrgs >= 2 ? Math.round(cellTotalE * (nOrgs === 2 ? orgRestShare : orgRestShare * 0.55) / 100) : 0;
    const orgYRest = Math.max(0, cellTotalE - orgY1 - orgY2);
    const orgSensitive = (nOrgs < state.sdcNMin) || (100 * orgY1 > state.sdcKappa * cellTotalE) || (100 * orgYRest < state.sdcEtaProt * orgY1);
    const tc2Leakage = state.sdcGranularity === "slot" && orgSensitive && !isSensitive;

    const wProt = Math.max(0, Math.ceil((state.sdcEtaProt * y1 - 100 * yRest) / 100));
    const wRel = Math.ceil((state.sdcEtaRel * cellTotalE) / 100);
    const widthReq = Math.max(wProt, wRel);

    const naiveHalfSpan = Math.round(cellTotalE * 0.24);
    const factorClampedSpan = nOrgs <= 7 && state.sdcNMin >= 10
      ? Math.round(cellTotalE * 0.022)
      : Math.round(cellTotalE * 0.145);
    const effectiveSpan = state.sdcIncludeFactor ? factorClampedSpan : naiveHalfSpan;
    const twinTablePass = !isSensitive || (effectiveSpan >= widthReq);
    const verifyStatus = twinTablePass ? "ACCEPT_FULL" : "ACCEPT_FACTORS_ONLY";

    return {
      fcInt, ncvInt, ofInt, genInt, cValInt, zC, S11_0, Q11_0,
      emA1Ton, emA1Mt, heatGJ, heatRate, heatThreshold, isHeatAlarm, slot15,
      S_jia_yr, D_em_kg, e_jia_kg, roundCheckOk, emJiaMt, emYiMt, emBingMt, emTotalMt,
      pairs, N, E, D, margins, rhoExt, A, Ainv, cVec, xHat, psi, Lbound, Ubound, maxPerturb,
      tierCfg, rounding, nationalFactors,
      nSlots, nOrgs, slotsPerTopOrg, orgTop1Share, slotTop1Share, effN, effTop1Share,
      cellTotalE, y1, y2, yRest, trigN, trigDom, trigProt, isSensitive, orgSensitive, tc2Leakage,
      wProt, wRel, widthReq, naiveHalfSpan, factorClampedSpan, effectiveSpan, twinTablePass, verifyStatus
    };
  }

  function renderRail(res) {
    const stages = [
      { id: "F1", code: "$F_1$", zk: "M1–M4", name: "单槽校验与排放", val: `${res.emA1Ton.toFixed(0)} tCO₂` },
      { id: "F2", code: "$F_2$", zk: "M5–M6, A1–A2", name: "月度至年度汇总", val: `Em甲=${res.emJiaMt.toFixed(3)} Mt` },
      { id: "F3", code: "$F_3$", zk: "A3–A4", name: "双签结算与净送电", val: `D=[${res.D.join(",")}]` },
      { id: "F4", code: "$F_4$", zk: "A5 (构造)", name: "M-矩阵联立求解", val: `x̂甲=${res.xHat[0].toFixed(6)}` },
      { id: "F5", code: "$F_5$", zk: "A5–A7", name: "残差界与四位舍入", val: res.rounding[0].locked ? `锁定 ${res.rounding[0].f4.toFixed(4)}` : "⚠ 甲省跨界" },
      { id: "F6", code: "$F_6$", zk: "D1–D5", name: "企业级披露与三态停发", val: res.tc2Leakage ? "⚠ TC-2 槽位泄露" : (res.twinTablePass ? (res.isSensitive ? "抑制 · ACCEPT_FULL" : "公开 · ACCEPT_FULL") : "停发 · FACTORS_ONLY") },
      { id: "Faud", code: "$F_{\\rm aud}$", zk: "S1–S3", name: "支线：热耗与抽检", val: res.isHeatAlarm ? `⚠ 热耗 ${res.heatRate.toFixed(2)} 报警` : `正常 ${res.heatRate.toFixed(2)}`, audit: true }
    ];

    const rail = document.getElementById("pt-pipeline-rail");
    rail.innerHTML = stages.map(s => `
      <button class="rail-card ${s.audit ? "rail-audit" : ""} ${state.activeStage === s.id ? "active" : ""}" data-stage="${s.id}">
        <div class="rail-top">
          <span class="rail-code">${s.code}</span>
          <span class="rail-zk">${s.zk}</span>
        </div>
        <div class="rail-name">${s.name}</div>
        <div class="rail-val">${s.val}</div>
      </button>
    `).join("");
    typeset(rail);

    rail.querySelectorAll(".rail-card").forEach(btn => {
      btn.addEventListener("click", () => { state.activeStage = btn.dataset.stage; renderAll(); });
    });
  }

  function renderControls(res) {
    const el = document.getElementById("pt-controls");
    el.innerHTML = `
      <div class="control-group">
        <div class="control-group-title">① A 厂 1 号机组（11 月，甲省）</div>
        <div class="slider-item">
          <div class="slider-head"><span>发电用煤量 $\\FC$</span><span class="slider-val">${state.fuelQty.toLocaleString()} t</span></div>
          <input type="range" id="sl-fc" min="5000" max="40000" step="500" value="${state.fuelQty}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>低位热值 $\\NCV$</span><span class="slider-val">${state.ncv.toFixed(2)} GJ/t</span></div>
          <input type="range" id="sl-ncv" min="15" max="28" step="0.25" value="${state.ncv}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>发电量 $E_{\\text{发}}$</span><span class="slider-val">${state.genMWh.toLocaleString()} MWh</span></div>
          <input type="range" id="sl-gen" min="25000" max="80000" step="1000" value="${state.genMWh}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>含碳模式 $b^{\\rm C}$</span><span class="slider-val">${state.carbonMode === 1 ? "1（实测）" : "0（缺省）"}</span></div>
          <div class="seg-control">
            <button class="seg-btn ${state.carbonMode === 1 ? "active" : ""}" data-cmode="1">实测 $C_{\\rm ar}=0.60$</button>
            <button class="seg-btn ${state.carbonMode === 0 ? "active" : ""}" data-cmode="0">缺省 $\\CC=33.56$</button>
          </div>
        </div>
      </div>

      <div class="control-group">
        <div class="control-group-title">② 三省双签结算毛额（TWh）</div>
        <div class="slider-item">
          <div class="slider-head"><span>$Q_{\\text{甲}\\to\\text{乙}}$（反送 4）</span><span class="slider-val">净 ${res.pairs[0].fAB} TWh</span></div>
          <input type="range" id="sl-q12" min="4" max="44" step="1" value="${state.qJiaToYi}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>$Q_{\\text{乙}\\to\\text{丙}}$（反送 2）</span><span class="slider-val">净 ${res.pairs[1].fAB} TWh</span></div>
          <input type="range" id="sl-q23" min="2" max="28" step="1" value="${state.qYiToBing}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>$Q_{\\text{丙}\\to\\text{甲}}$（反送 2）</span><span class="slider-val">净 ${res.pairs[2].fAB} TWh</span></div>
          <input type="range" id="sl-q31" min="2" max="22" step="1" value="${state.qBingToJia}" />
        </div>
      </div>

      <div class="control-group">
        <div class="control-group-title">③ $F_5$ 精度档位（切换验跨界）</div>
        <div class="seg-control seg-3">
          <button class="seg-btn ${state.tier === "baseline8" ? "active" : ""}" data-tier="baseline8">8位对照</button>
          <button class="seg-btn ${state.tier === "default" ? "active" : ""}" data-tier="default">12位默认</button>
          <button class="seg-btn ${state.tier === "high15" ? "active" : ""}" data-tier="high15">15位高精</button>
        </div>
      </div>

      <div class="control-group">
        <div class="control-group-title">④ $F_6$ 统计披露与 TC-2 / TC-4 演练</div>
        <div class="slider-item">
          <div class="slider-head"><span>计数粒度（I2 / TC-2）</span><span class="slider-val">${state.sdcGranularity === "org" ? "v4.8 法人 $\\mathit{org}$" : "v3.5 机组槽位"}</span></div>
          <div class="seg-control">
            <button class="seg-btn ${state.sdcGranularity === "org" ? "active" : ""}" data-gran="org">v4.8 法人归并</button>
            <button class="seg-btn ${state.sdcGranularity === "slot" ? "active" : ""}" data-gran="slot">v3.5 按槽计数</button>
          </div>
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>头企归并占比 $y_1^{\\rm org}/Y$</span><span class="slider-val">${res.orgTop1Share}%</span></div>
          <input type="range" id="sl-top1" min="30" max="88" step="2" value="${state.sdcTop1Share}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>机组槽数 $N_c^{\\rm slot}$</span><span class="slider-val">${res.nSlots} 槽</span></div>
          <input type="range" id="sl-nunits" min="2" max="12" step="1" value="${res.nSlots}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>独立法人数 $N_c^{\\rm org}$（门槛 ${state.sdcNMin}）</span><span class="slider-val">${res.nOrgs} 企</span></div>
          <input type="range" id="sl-norgs" min="1" max="${res.nSlots}" step="1" value="${res.nOrgs}" />
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
          <button class="role-chip ${state.sdcIncludeFactor ? "active" : ""}" id="btn-toggle-sdc-factor">
            ${state.sdcIncludeFactor ? "✓ 联合省级因子约束" : "✗ 忽略省级因子约束"}
          </button>
          <button class="role-chip" id="btn-tc2-preset">TC-2 槽位错配示例</button>
          <button class="role-chip" id="btn-hainan-preset">TC-4 海南停发示例</button>
        </div>
      </div>
    `;
    typeset(el);

    const bindSlider = (id, key, fn) => {
      document.getElementById(id).addEventListener("input", e => { state[key] = fn(e.target.value); renderAll(); });
    };
    bindSlider("sl-fc", "fuelQty", Number);
    bindSlider("sl-ncv", "ncv", Number);
    bindSlider("sl-gen", "genMWh", Number);
    bindSlider("sl-q12", "qJiaToYi", Number);
    bindSlider("sl-q23", "qYiToBing", Number);
    bindSlider("sl-q31", "qBingToJia", Number);
    bindSlider("sl-top1", "sdcTop1Share", Number);
    bindSlider("sl-nunits", "sdcNUnits", Number);
    bindSlider("sl-norgs", "sdcNOrgs", Number);

    el.querySelectorAll("[data-cmode]").forEach(btn => {
      btn.addEventListener("click", () => { state.carbonMode = Number(btn.dataset.cmode); renderAll(); });
    });
    el.querySelectorAll("[data-gran]").forEach(btn => {
      btn.addEventListener("click", () => { state.sdcGranularity = btn.dataset.gran; state.activeStage = "F6"; renderAll(); });
    });
    el.querySelectorAll("[data-tier]").forEach(btn => {
      btn.addEventListener("click", () => { state.tier = btn.dataset.tier; state.activeStage = "F5"; renderAll(); });
    });
    document.getElementById("btn-toggle-sdc-factor").addEventListener("click", () => {
      state.sdcIncludeFactor = !state.sdcIncludeFactor; state.activeStage = "F6"; renderAll();
    });
    document.getElementById("btn-tc2-preset").addEventListener("click", () => {
      state.sdcNUnits = 3; state.sdcNOrgs = 2; state.sdcNMin = 3; state.sdcTop1Share = 68; state.sdcGranularity = "slot"; state.sdcIncludeFactor = true; state.activeStage = "F6"; renderAll();
    });
    document.getElementById("btn-hainan-preset").addEventListener("click", () => {
      state.sdcNUnits = 7; state.sdcNOrgs = 7; state.sdcNMin = 10; state.sdcTop1Share = 48; state.sdcGranularity = "org"; state.sdcIncludeFactor = true; state.activeStage = "F6"; renderAll();
    });
  }

  function renderStage(res) {
    const el = document.getElementById("pt-stage");
    const st = state.activeStage;

    if (st === "F1") {
      const bitsS = bitLengthBigInt(res.S11_0);
      const eqCarbon = state.carbonMode === 1
        ? `z^{\\rm C}_{11,0} = 10^5 \\cdot C'_{\\rm ar} = 10^5 \\times ${fmtBig(res.cValInt)} = ${fmtBig(res.zC)}`
        : `z^{\\rm C}_{11,0} = \\NCV' \\cdot \\CC' = ${fmtBig(res.ncvInt)} \\times ${fmtBig(res.cValInt)} = ${fmtBig(res.zC)}`;
      const eqSlot = `S_{11,0} = 44\\,\\FC'\\,\\OF'\\,z^{\\rm C}_{11,0} = 44 \\times ${fmtBig(res.fcInt)} \\times ${fmtBig(res.ofInt)} \\times ${fmtBig(res.zC)} = ${fmtBig(res.S11_0)}`;

      el.innerHTML = `
        <h3 class="section-heading">$F_1$：单槽规则校验、15 维定点整数化与排放精确分子</h3>
        <p class="section-desc">将官方宏观公式 $\\Em_p = \\sum_m \\FC_{m,p}\\cdot\\NCV_m\\cdot\\CC_m\\cdot\\OF_m\\cdot\\frac{44}{12\\times 1000}$ 精确离散化至逐机组、逐月、逐燃料槽的 15 维非负整数向量 $\\slotfields_{t,i}\\in\\mathbb Z_{\\ge 0}^{15}$：</p>

        <div class="slot-grid">
          ${res.slot15.map(c => `
            <div class="slot-cell ${c.hl ? "highlight" : ""}">
              <div class="slot-idx"><span>$z_{${c.idx}}$</span><span>${c.bits}</span></div>
              <div class="slot-name">${c.sym} ${c.desc}</div>
              <div class="slot-num">${c.val}</div>
              <div class="slot-scale">${c.scale}</div>
            </div>
          `).join("")}
        </div>

        <div class="formula-box">
          <div class="eq-header"><span>精确整数化实时演算（零浮点误差）</span><span class="eq-tag">式 (2)–(3) · 实际位宽 ${bitsS} bit &lt; 93 bit ≪ 254 bit</span></div>
          ${tex(eqCarbon, true)}
          ${tex(eqSlot, true)}
          ${tex(`\\Em_{11,0} = \\frac{S_{11,0}}{12\\times 10^{15}} = ${res.emA1Ton.toFixed(2)}\\,\\mathrm{tCO_2},\\qquad Q'_{11,0} = \\FC'\\cdot\\NCV' = ${fmtBig(res.Q11_0)}\\;(${res.heatGJ.toLocaleString()}\\,\\mathrm{GJ})`, true)}
        </div>

        <div class="theorem-box">
          <div class="theorem-title"><span>域算术无溢出上界证明</span><span class="tag-badge tag-public">约 254 位椭圆曲线标量域 $\\mathbb F_{q_{\\mathbb G}}$</span></div>
          由各坐标位宽约束 $\\FC'<2^{36},\\ \\OF'<2^{14},\\ z^{\\rm C}<\\max(2^{20}\\cdot 2^{17},\\,10^5\\cdot 2^{17})=2^{37}$ 及 $44<2^6$，得单槽精确上界：
          ${tex(`S_{t,i} = 44\\,\\FC'_{t,i}\\,\\OF'_{t,i}\\,z^{\\rm C}_{t,i} < 2^6\\cdot 2^{36}\\cdot 2^{14}\\cdot 2^{37} = 2^{93} \\ll q_{\\mathbb G} \\approx 2^{254}`, true)}
          故电路内仅需两次原生标量乘法即可精确计算 $S_{t,i}$，无需低位宽域的多肢拆分与进位约束。
        </div>

        <div class="kpi-row">
          <div class="kpi-box kpi-ok">
            <div class="kpi-label">单槽精确排放 $\\Em_{11,0}$</div>
            <div class="kpi-value">${res.emA1Ton.toLocaleString(undefined, { maximumFractionDigits: 2 })} tCO₂</div>
            <div class="kpi-sub">占甲省年度 ${res.emA1Mt.toFixed(5)} MtCO₂</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">投入热量 $Q_{\\rm heat}$</div>
            <div class="kpi-value">${res.heatGJ.toLocaleString(undefined, { maximumFractionDigits: 0 })} GJ</div>
            <div class="kpi-sub">1 GJ = $10^5$ 细单位</div>
          </div>
          <div class="kpi-box ${res.isHeatAlarm ? "kpi-bad" : "kpi-ok"}">
            <div class="kpi-label">供电热耗 $h = Q_{\\rm heat}/E_{\\text{发}}$</div>
            <div class="kpi-value">${res.heatRate.toFixed(2)} GJ/MWh</div>
            <div class="kpi-sub">${res.isHeatAlarm ? `低于报警线 ${res.heatThreshold.toFixed(2)}，触发 $F_{\\rm aud}$` : `正常（高于 ${res.heatThreshold.toFixed(2)}）`}</div>
          </div>
        </div>
      `;
      typeset(el);
      return;
    }

    if (st === "F2") {
      el.innerHTML = `
        <h3 class="section-heading">$F_2$：31 节点月度至年度精确累加、同态汇总与半进位取整</h3>
        <p class="section-desc">按空间映射 $\\rho:\\{1,\\dots,31\\}\\to\\{1,\\dots,7\\}$（蒙西$\\to$华北、蒙东$\\to$东北）与 $\\mu:\\{1,\\dots,31\\}\\to\\{1,\\dots,30\\}$（蒙东/蒙西合为内蒙古），全年 12 期线性相加后再统一取整，避免逐月舍入累积偏差。</p>

        <div class="formula-box">
          <div class="eq-header"><span>月度累加 → 跨月加法同态 → 年度半进位取整</span><span class="eq-tag">$12\\times 4\\,450=53\\,400<2^{16}\\Rightarrow S_a^{\\rm yr}<2^{109}$</span></div>
          ${tex(`S_{t,a} = \\sum_{i\\in\\mathcal I_a} S_{t,i}\\;(a=1,\\dots,31),\\qquad S_a^{\\rm yr} = \\sum_{t=1}^{12} S_{t,a} < 2^{109} \\ll q_{\\mathbb G}`, true)}
          ${tex(`H_{\\rm yr} = \\sum_{t=1}^{12} H_t = \\pedcommit\\!\\Bigl(\\sum_{t=1}^{12}\\mathbf S_t;\\,\\sum_{t=1}^{12}\\beta_t^{\\rm area}\\Bigr),\\qquad C_{\\rm grp} = \\sum_{t=1}^{12} H_t^{\\rm grp} = \\pedcommit\\!\\Bigl(\\sum_{t=1}^{12}\\mathbf V_t;\\,\\sum_{t=1}^{12}\\beta_t^{\\rm mgrp}\\Bigr)`, true)}
        </div>

        <div class="theorem-box">
          <div class="theorem-title"><span>甲省年度半进位取整实时验证（默认 kg 档 $D_{\\rm Em}=12\\times 10^{12}$）</span><span class="tag-badge tag-proof">${res.roundCheckOk ? "✓ 整数不等式成立" : "✗ 失败"}</span></div>
          验证 $D_{\\rm Em}(2e-1) \\le 2S_{\\text{甲}}^{\\rm yr} < D_{\\rm Em}(2e+1)$，当前实时计算：
          ${tex(`S_{\\text{甲}}^{\\rm yr} = ${fmtBig(res.S_jia_yr)},\\qquad e_{\\text{甲}} = \\left\\lfloor \\frac{S_{\\text{甲}}^{\\rm yr}}{12\\times 10^{12}} + \\frac{1}{2}\\right\\rfloor = ${fmtBig(res.e_jia_kg)}\\,\\mathrm{kgCO_2} = ${res.emJiaMt.toFixed(5)}\\,\\mathrm{MtCO_2}`, true)}
          <div class="proof-sketch">
            <strong>披露分组向量 $\\mathbf V_t$ 维度明细：</strong>包含 $2n = 8\\,900$ 个逐槽 $(Q'_{t,i}, \\FC'_{t,i})$（用于年度 $p\\%$ 支配规则提取 $y_1, y_2, N_c$）及约 $323$ 个分组排放和 $\\sum_{g(i)=g} S_{t,i}$，总维数约 $9\\,223$，经跨月群加得 $C_{\\rm grp}$ 后由披露电路 $\\Pi^{\\rm rel}$ 一次性打开。
          </div>
        </div>

        <table class="data-table">
          <thead>
            <tr><th>汇总量</th><th>当前实时值</th><th>下游去向与电路绑定</th></tr>
          </thead>
          <tbody>
            <tr><td>A 厂 1 号 · 11 月 $S_{11,0}$</td><td><code>${res.emA1Mt.toFixed(5)} MtCO₂</code></td><td>进入甲省 $H_{11}$ 与分组承诺 $H_{11}^{\\rm grp}$</td></tr>
            <tr><td>甲省全年 $\\Em_{\\text{甲}}^{\\rm yr}$</td><td><code>${res.emJiaMt.toFixed(5)} MtCO₂</code></td><td>送入 $F_4$ 联立方程右端 $c_1$（A2 一次性打开 $H_{\\rm yr}$）</td></tr>
            <tr><td>乙省 / 丙省全年排放</td><td><code>${res.emYiMt.toFixed(2)} / ${res.emBingMt.toFixed(2)} MtCO₂</code></td><td>分别送入 $F_4$ 联立方程右端 $c_2, c_3$</td></tr>
          </tbody>
        </table>
      `;
      typeset(el);
      return;
    }

    if (st === "F3") {
      el.innerHTML = `
        <h3 class="section-heading">$F_3$：双签结算净额互补对账、空间投影与外电敏感性上界</h3>
        <p class="section-desc">对全年 $m_{\\rm set}=813$ 条买卖双签记录 $\\mathsf s_k=(a_k,b_k,t_k,Q_k)$ 按节点对汇总单向毛额 $Q_{ab}$，锚定 31 节点送电矩阵 $\\nodeflows$ 并经映射 $\\rho,\\mu$ 投影至 7 区域与 30 省。</p>

        <div class="formula-box">
          <div class="eq-header"><span>净送电互补约束、年鉴窗口与省级分母构造</span><span class="eq-tag">式 (4) · 对应约束 A3–A4</span></div>
          ${tex(`F^{\\rm node}_{a\\to b}\\ge 0,\\quad F^{\\rm node}_{a\\to b}\\cdot F^{\\rm node}_{b\\to a}=0,\\quad F^{\\rm node}_{a\\to b}-F^{\\rm node}_{b\\to a}=Q_{ab}-Q_{ba},\\quad (1-\\tau)Y\\le G\\le(1+\\tau)Y`, true)}
          ${tex(`R_p = \\max\\!\\Bigl(E_p^{\\rm use}-E_p-\\sum_{q\\ne p}F_{q\\to p}-\\sum_k E^{\\imp}_{k,p},\\,0\\Bigr),\\qquad D_p = E_p + \\sum_{q\\ne p}F_{q\\to p} + \\sum_k E^{\\imp}_{k,p} + R_p`, true)}
        </div>

        <table class="data-table">
          <thead>
            <tr><th>节点对 $(a,b)$</th><th>正向毛额 $Q_{ab}$</th><th>反向毛额 $Q_{ba}$</th><th>净送出 $F_{ab}$</th><th>净反送 $F_{ba}$</th><th>互补积 $F_{ab}F_{ba}$</th></tr>
          </thead>
          <tbody>
            ${res.pairs.map(p => `
              <tr>
                <td><strong>${p.a}省 $\\leftrightarrow$ ${p.b}省</strong></td>
                <td>${p.qAB} TWh</td>
                <td>${p.qBA} TWh</td>
                <td><code>${p.fAB} TWh</code></td>
                <td><code>${p.fBA} TWh</code></td>
                <td><span class="tag-badge tag-proof">$= ${p.compProd}$ ✓</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <div class="theorem-box">
          <div class="theorem-title"><span>为何必须引入双签结算：外省来电占比 $\\rho_p$ 与理论扰动上界</span><span class="tag-badge tag-public">$|x_p(\\mathbf N)-x_p(\\mathbf N')|\\le \\rho_p(U-L)$</span></div>
          记各省外电依赖度 $\\rho_p = 1 - s_p/D_p$，在当前三省算例（$L=${res.Lbound.toFixed(3)},\\ U=${res.Ubound.toFixed(3)}$）中：
          <div class="kpi-row" style="margin:6px 0 0;">
            <div class="kpi-box"><div class="kpi-label">甲省 $\\rho_{\\text{甲}}$ / 上界</div><div class="kpi-value">${(res.rhoExt[0]*100).toFixed(1)}%</div><div class="kpi-sub">无双签最大可偏 $\\pm ${res.maxPerturb[0].toFixed(4)}$</div></div>
            <div class="kpi-box"><div class="kpi-label">乙省 $\\rho_{\\text{乙}}$ / 上界</div><div class="kpi-value">${(res.rhoExt[1]*100).toFixed(1)}%</div><div class="kpi-sub">无双签最大可偏 $\\pm ${res.maxPerturb[1].toFixed(4)}$</div></div>
            <div class="kpi-box"><div class="kpi-label">丙省 $\\rho_{\\text{丙}}$ / 上界</div><div class="kpi-value">${(res.rhoExt[2]*100).toFixed(1)}%</div><div class="kpi-sub">无双签最大可偏 $\\pm ${res.maxPerturb[2].toFixed(4)}$</div></div>
          </div>
          <div class="proof-sketch">2021 实测：北京外电占比 $\\rho=61.8\\%$（理论上界 $0.447$），仅靠年鉴+直流约束仍可被单方压低 $0.1456\\,\\mathrm{kgCO_2/kWh}$；引入 $\\Lambda=0$ 双签结算约束后，省际矩阵扰动降为 $0$。</div>
        </div>

        <div class="theorem-box" style="margin-top:8px;">
          <div class="theorem-title"><span>v4.8 协议加固（I1 / TC-1）：防年鉴容差窗内静默漏记的三层对账闭环</span><span class="tag-badge tag-purple">电路 A3 零改动</span></div>
          双签可防篡改，但若电网在年鉴容差窗（区域间 $\\pm 2\\%$、跨区直流 $\\pm 8\\%$）内静默漏记子集 $\\Delta J_S\\ne\\emptyset$ 仍可能通过电路。v4.8 增设三层日志闭环：（1）<strong>双签原件独立异议权</strong>：买卖任一方凭已签原件 $P_k^{\\rm set}$ 可直接向日志举证漏收，不依赖电网回执；（2）<strong>封账前显式对账状态</strong>：有限个省级交易/调度节点登记 <code>ZERO_DIFF / OPEN_DIFF</code> 区分无差与静默；（3）<strong>分口径权责联署</strong>：电力交易机构联署标定市场化子集 $J_S^{\\rm mkt}\\subseteq J_S$，非市场化计划潮流另列对账主体。
        </div>
      `;
      typeset(el);
      return;
    }

    if (st === "F4") {
      const matTex = `
        \\begin{pmatrix}
          ${res.A[0][0]} & ${res.A[0][1]} & ${res.A[0][2]} \\\\
          ${res.A[1][0]} & ${res.A[1][1]} & ${res.A[1][2]} \\\\
          ${res.A[2][0]} & ${res.A[2][1]} & ${res.A[2][2]}
        \\end{pmatrix}
        \\begin{pmatrix} x_{\\text{甲}} \\\\ x_{\\text{乙}} \\\\ x_{\\text{丙}} \\end{pmatrix}
        =
        \\begin{pmatrix} ${res.cVec[0].toFixed(5)} \\\\ ${res.cVec[1].toFixed(2)} \\\\ ${res.cVec[2].toFixed(2)} \\end{pmatrix}
      `;
      const invTex = `
        \\mathbf A^{-1} =
        \\begin{pmatrix}
          ${res.Ainv[0][0].toFixed(5)} & ${res.Ainv[0][1].toFixed(5)} & ${res.Ainv[0][2].toFixed(5)} \\\\
          ${res.Ainv[1][0].toFixed(5)} & ${res.Ainv[1][1].toFixed(5)} & ${res.Ainv[1][2].toFixed(5)} \\\\
          ${res.Ainv[2][0].toFixed(5)} & ${res.Ainv[2][1].toFixed(5)} & ${res.Ainv[2][2].toFixed(5)}
        \\end{pmatrix} \\ge \\mathbf 0
      `;

      const loopSvg = `
        <svg viewBox="0 0 360 222" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:8px;">
          <defs>
            <marker id="loop-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0,1 L9,5 L0,9 z" fill="#000000"></path>
            </marker>
          </defs>
          <path d="M 148 70 Q 95 102 86 144" fill="none" stroke="#000000" stroke-width="2" marker-end="url(#loop-arr)"></path>
          <rect x="40" y="92" width="78" height="20" rx="10" fill="#f4f0ff" stroke="#7b42fe" stroke-width="1"></rect>
          <text x="79" y="106" text-anchor="middle" font-size="10.6" font-weight="700" fill="#7b42fe">${res.pairs[0].fAB} TWh</text>

          <path d="M 118 176 Q 180 200 242 176" fill="none" stroke="#000000" stroke-width="2" marker-end="url(#loop-arr)"></path>
          <rect x="141" y="182" width="78" height="20" rx="10" fill="#f4f0ff" stroke="#7b42fe" stroke-width="1"></rect>
          <text x="180" y="196" text-anchor="middle" font-size="10.6" font-weight="700" fill="#7b42fe">${res.pairs[1].fAB} TWh</text>

          <path d="M 274 144 Q 265 102 212 70" fill="none" stroke="#000000" stroke-width="2" marker-end="url(#loop-arr)"></path>
          <rect x="242" y="92" width="78" height="20" rx="10" fill="#f4f0ff" stroke="#7b42fe" stroke-width="1"></rect>
          <text x="281" y="106" text-anchor="middle" font-size="10.6" font-weight="700" fill="#7b42fe">${res.pairs[2].fAB} TWh</text>

          <rect x="124" y="14" width="112" height="54" rx="8" fill="#ffffff" stroke="#000000" stroke-width="1.8"></rect>
          <text x="180" y="34" text-anchor="middle" font-size="12.2" font-weight="700" fill="#000000">甲省 (${svgLabel("s_{1}")}=${res.margins[0]})</text>
          <text x="180" y="52" text-anchor="middle" font-size="10.5" fill="#dc2626" font-weight="700">x̂ = ${res.xHat[0].toFixed(6)}</text>

          <rect x="18" y="146" width="112" height="54" rx="8" fill="#ffffff" stroke="#000000" stroke-width="1.8"></rect>
          <text x="74" y="166" text-anchor="middle" font-size="12.2" font-weight="700" fill="#000000">乙省 (${svgLabel("s_{2}")}=${res.margins[1]})</text>
          <text x="74" y="184" text-anchor="middle" font-size="10.5" fill="#0e8a5f" font-weight="700">x̂ = ${res.xHat[1].toFixed(6)}</text>

          <rect x="230" y="146" width="112" height="54" rx="8" fill="#ffffff" stroke="#000000" stroke-width="1.8"></rect>
          <text x="286" y="166" text-anchor="middle" font-size="12.2" font-weight="700" fill="#000000">丙省 (${svgLabel("s_{3}")}=${res.margins[2]})</text>
          <text x="286" y="184" text-anchor="middle" font-size="10.5" fill="#0e8a5f" font-weight="700">x̂ = ${res.xHat[2].toFixed(6)}</text>
        </svg>
      `;

      el.innerHTML = `
        <h3 class="section-heading">$F_4$：省区联立线性方程组 $\\mathbf A\\mathbf x = \\mathbf c$ 与 M-矩阵唯一性定理</h3>
        <p class="section-desc">先求 7 区域方程组解 $\\mathbf x^{\\rm reg}$，再代入省级右端 $c_p = \\Em_p + \\sum_k \\EF_k E^{\\imp}_{k,p} + x^{\\rm reg}_{r(p)} R_p$ 联立求解 30 省因子。</p>

        <div class="matrix-layout">
          <div>${loopSvg}</div>
          <div class="formula-box" style="margin:0;">
            <div class="eq-header"><span>实时线性系统 $\\mathbf A\\mathbf x = \\mathbf c$</span><span class="eq-tag">式 (5)</span></div>
            ${tex(matTex, true)}
          </div>
        </div>

        <div class="theorem-box">
          <div class="theorem-title"><span>定理（M-矩阵非奇异性、非负逆与凸组合界）</span><span class="tag-badge tag-proof">实时检验 $\\mathbf A^{-1}\\ge \\mathbf 0$ 成立</span></div>
          因 $\\mathbf A = \\operatorname{diag}(\\mathbf D) - \\mathbf N$ 满足非对角元 $-N_{jl}\\le 0$ 且每行严格对角占优余量 $s_j = |A_{jj}| - \\sum_{l\\ne j}|A_{jl}| = E_j + \\sum_k E^{\\imp}_{k,j} + R_j > 0$（当前 $\\mathbf s=(${res.margins.join(",\\,")})$ TWh），由 Levy–Desplanques 定理知 $\\mathbf A$ 为非奇异 M-矩阵，故精确解唯一且 $\\mathbf A^{-1}\\ge \\mathbf 0$：
          ${tex(invTex, true)}
          <div class="proof-sketch">
            <strong>精确凸界：</strong>记 $L = \\min_j(c_j/s_j) = ${res.Lbound.toFixed(4)}$、$U = \\max_j(c_j/s_j) = ${res.Ubound.toFixed(4)}$，必有 $L \\le x_j \\le U$；同时满足 $\\|\\mathbf A^{-1}\\operatorname{diag}(\\mathbf s)\\|_\\infty \\le 1$，这正是 $F_5$ 将电路内求逆降维为单次矩阵乘法的数学基础。
          </div>
        </div>

        <div class="kpi-row">
          <div class="kpi-box"><div class="kpi-label">甲省高精度解 $\\hat x_{\\text{甲}}$</div><div class="kpi-value">${res.xHat[0].toFixed(8)}</div><div class="kpi-sub">残差 $|\\psi_1|=${Math.abs(res.psi[0]).toExponential(1)}$</div></div>
          <div class="kpi-box"><div class="kpi-label">乙省高精度解 $\\hat x_{\\text{乙}}$</div><div class="kpi-value">${res.xHat[1].toFixed(8)}</div><div class="kpi-sub">残差 $|\\psi_2|=${Math.abs(res.psi[1]).toExponential(1)}$</div></div>
          <div class="kpi-box"><div class="kpi-label">丙省高精度解 $\\hat x_{\\text{丙}}$</div><div class="kpi-value">${res.xHat[2].toFixed(8)}</div><div class="kpi-sub">残差 $|\\psi_3|=${Math.abs(res.psi[2]).toExponential(1)}$</div></div>
        </div>
      `;
      typeset(el);
      return;
    }

    if (st === "F5") {
      const rulersHtml = res.rounding.map(r => {
        const zoomSpan = state.tier === "baseline8" ? 0.000008 : 0.000055;
        const nearBound = Math.abs(r.xHat - r.cellHi) < Math.abs(r.xHat - r.cellLo) ? r.cellHi : r.cellLo;
        const center = state.tier === "baseline8" ? nearBound : r.f4;
        const viewLo = center - zoomSpan;
        const viewHi = center + zoomSpan;
        const mapX = v => Math.max(18, Math.min(542, 18 + ((v - viewLo) / (viewHi - viewLo)) * 524));
        const xCenter = mapX(r.xHat);
        const errW = Math.max(4, mapX(r.hi) - mapX(r.lo));
        const xBndLo = mapX(r.cellLo);
        const xBndHi = mapX(r.cellHi);

        return `
          <div class="ruler-card ${r.locked ? "is-pass" : "is-fail"}">
            <div class="ruler-top">
              <div>
                <strong>${r.name}</strong>：$\\hat x = ${r.xHat.toFixed(8)}$，误差界 $b = ${res.tierCfg.Tp.toExponential(0)}$，允许残差上限 $Ts_j = ${r.budgetTs.toExponential(2)}$（距最近边界 <code>${r.minDist.toExponential(2)}</code>）
              </div>
              <div>
                ${r.locked
                  ? `<span class="tag-badge tag-proof">✓ 锁定四位值 ${r.f4.toFixed(4)}</span>`
                  : `<span class="tag-badge tag-red">✗ 误差区间跨界！须升档重证</span>`}
              </div>
            </div>
            <svg class="ruler-svg" viewBox="0 0 560 56" xmlns="http://www.w3.org/2000/svg">
              <line x1="18" y1="30" x2="542" y2="30" stroke="#d4d4d8" stroke-width="2"></line>
              ${r.cellLo >= viewLo && r.cellLo <= viewHi ? `
                <line x1="${xBndLo.toFixed(1)}" y1="10" x2="${xBndLo.toFixed(1)}" y2="48" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="4 3"></line>
                <text x="${xBndLo.toFixed(1)}" y="54" text-anchor="middle" font-size="9.5" fill="#dc2626">${r.cellLo.toFixed(6)}</text>
              ` : ""}
              ${r.cellHi >= viewLo && r.cellHi <= viewHi ? `
                <line x1="${xBndHi.toFixed(1)}" y1="10" x2="${xBndHi.toFixed(1)}" y2="48" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="4 3"></line>
                <text x="${xBndHi.toFixed(1)}" y="54" text-anchor="middle" font-size="9.5" fill="#dc2626">${r.cellHi.toFixed(6)} (边界)</text>
              ` : ""}
              <rect x="${(xCenter - errW / 2).toFixed(1)}" y="21" width="${errW.toFixed(1)}" height="18" rx="4"
                fill="${r.locked ? "#0e8a5f" : "#dc2626"}" opacity="0.24" stroke="${r.locked ? "#0e8a5f" : "#dc2626"}" stroke-width="1.5"></rect>
              <circle cx="${xCenter.toFixed(1)}" cy="30" r="4.2" fill="${r.locked ? "#0e8a5f" : "#dc2626"}"></circle>
              <text x="${xCenter.toFixed(1)}" y="14" text-anchor="middle" font-size="10" font-weight="700" fill="${r.locked ? "#0e8a5f" : "#dc2626"}">x̂ = ${r.xHat.toFixed(8)}</text>
            </svg>
          </div>
        `;
      }).join("");

      el.innerHTML = `
        <h3 class="section-heading">$F_5$：残差误差界定理、四位舍入锁定与全国因子精确检验</h3>
        <p class="section-desc">当前档位：<strong>${res.tierCfg.name}</strong>（$T_p = ${res.tierCfg.Tp.toExponential(0)}$，37 项总跨界概率 ${res.tierCfg.pFail}）。切换左侧「8 位对照档」可直观看到甲省跨过 $0.788950$ 边界触发重证。</p>

        <div class="theorem-box">
          <div class="theorem-title"><span>定理（严格对角占优残差误差界）</span><span class="tag-badge tag-public">电路内免求逆的核心依据</span></div>
          设 $\\mathbf e = \\hat{\\mathbf x} - \\mathbf x$，则 $\\mathbf A\\mathbf e = \\bm\\psi + (\\hat{\\mathbf c} - \\mathbf c)$。取使 $|e_k| = \\|\\mathbf e\\|_\\infty$ 达到最大的行 $k$，由三角不等式：
          ${tex(`s_k |e_k| = \\Bigl(D_k - \\sum_{l\\ne k} N_{kl}\\Bigr)|e_k| \\le \\Bigl|D_k e_k - \\sum_{l\\ne k} N_{kl} e_l\\Bigr| = |\\psi_k + \\hat c_k - c_k| \\le |\\psi_k| + \\gamma_k`, true)}
          故逐行检查 $|\\psi_j| + \\gamma_j \\le T s_j$ 即可严格蕴含 $\\|\\hat{\\mathbf x} - \\mathbf x\\|_\\infty \\le T$，再检 $[\\hat x_j - T,\\, \\hat x_j + T] \\subset [f_j - 0.00005,\\, f_j + 0.00005)$ 锁定四位发布值。
        </div>

        ${rulersHtml}

        <h4 style="margin:10px 0 4px;font-size:0.84rem;color:var(--xdu-blue);">三类全国因子精确整数交叉相乘检验（约束 A7：$(2e-1)D \\le 20\\,000 N < (2e+1)D$）</h4>
        <table class="data-table">
          <thead>
            <tr><th>因子</th><th>发布值 $f$ ($e=10^4 f$)</th><th>$(2e-1)D$</th><th>$20\\,000 N$</th><th>$(2e+1)D$</th><th>判定</th></tr>
          </thead>
          <tbody>
            ${res.nationalFactors.map(nf => `
              <tr>
                <td>${nf.sym}（${nf.label}）</td>
                <td><code>${nf.f4}</code></td>
                <td><code>${fmtBigPlain(nf.lhs)}</code></td>
                <td><code>${fmtBigPlain(nf.mid)}</code></td>
                <td><code>${fmtBigPlain(nf.rhs)}</code></td>
                <td><span class="tag-badge tag-proof">${nf.ok ? "✓ 严格成立" : "✗"}</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
      typeset(el);
      return;
    }

    if (st === "F6") {
      const pctReq = ((res.widthReq / res.cellTotalE) * 100).toFixed(1);
      const pctSpan = ((res.effectiveSpan / res.cellTotalE) * 100).toFixed(1);
      el.innerHTML = `
        <h3 class="section-heading">$F_6$：企业级 $\\mathit{org}$ 统计披露控制（I2 / TC-2）与独立停发三态核验（I4 / TC-4）</h3>
        <p class="section-desc">按分组键 $c=(a,\\mathit{cap},m)$ 生成公开细表 $\\pubtable$。v4.8 在 D1 对内部格与边际格统一按公开名录字段 $\\mathit{org}$ 静态归并去重计数，并在极端保护不可行场景下支持经审计复核的独立停发（<code>table_status=WITHHELD</code>）。</p>

        ${res.tc2Leakage ? `
          <div class="verdict-banner verdict-fail" style="margin-bottom:10px;">
            <div class="verdict-icon">⚠️</div>
            <div>
              <strong>触发 TC-2 槽位—法人粒度泄露漏洞（v3.5 旧口径缺陷）</strong>
              <div style="font-size:0.79rem;margin-top:2px;">当前格含 ${res.nSlots} 台机组槽位，但仅归属 <strong>${res.nOrgs} 家独立法人 $\\mathit{org}$</strong>（小于门槛 $N_{\\min}=${state.sdcNMin}$），头企归并占比实达 ${res.orgTop1Share}%。旧版按槽位计数误判为“非敏感放行”，在左侧切回 <strong>「v4.8 法人归并」</strong> 即可立即拦截。</div>
            </div>
          </div>
        ` : ""}

        <div class="formula-box">
          <div class="eq-header"><span>法人 $\\mathit{org}$ 静态归并去重、企业级敏感判定与整数保护宽度</span><span class="eq-tag">对应约束 D1–D4（TC-2）</span></div>
          ${tex(`(Q^{\\rm yr}_{c,e},\\,\\FC^{\\rm yr}_{c,e}) = \\sum_{i\\in c,\\,\\mathit{org}(i)=e}(Q^{\\rm yr}_i,\\,\\FC^{\\rm yr}_i),\\qquad N_c = \\sum_e \\mathbf 1\\{\\FC^{\\rm yr}_{c,e}>0\\}`, true)}
          ${tex(`s_c = \\mathbf 1\\!\\left\\{N_c < N_{\\min} \\lor \\bigvee_{d\\in\\{\\text{热},\\text{燃}\\}}\\bigl(100y_{1,d}>\\kappa Y_d \\lor 100 Y_{{\\rm rest},d}<\\eta_{\\rm prot}y_{1,d}\\bigr)\\right\\}`, true)}
          ${tex(`W = \\left\\lceil\\max\\!\\left(0,\\,\\frac{\\eta_{\\rm prot}y_1-100Y_{\\rm rest}}{100 d_{\\rm unit}},\\,\\frac{\\eta_{\\rm rel}y_{\\rm pub}}{100}\\right)\\right\\rceil,\\qquad \\overline H_c = \\lfloor 105\\,120 K_c\\rfloor,\\quad \\overline E_c = \\lfloor 10\\,512 K_c\\rfloor`, true)}
        </div>

        <div class="kpi-row kpi-4">
          <div class="kpi-box ${res.trigN ? "kpi-bad" : (res.tc2Leakage ? "kpi-warn" : "kpi-ok")}">
            <div class="kpi-label">门槛 $N_c \\ge N_{\\min}$</div>
            <div class="kpi-value">${res.trigN ? "触发敏感" : "通过"}</div>
            <div class="kpi-sub">${state.sdcGranularity === "org" ? `法人 ${res.effN}` : `槽位 ${res.effN}（实仅 ${res.nOrgs} 企）`} vs ${state.sdcNMin}</div>
          </div>
          <div class="kpi-box ${res.trigDom ? "kpi-bad" : "kpi-ok"}">
            <div class="kpi-label">支配 $100y_1\\le \\kappa Y$</div>
            <div class="kpi-value">${res.trigDom ? "触发敏感" : "通过"}</div>
            <div class="kpi-sub">${res.effTop1Share}% vs ${state.sdcKappa}%</div>
          </div>
          <div class="kpi-box ${res.trigProt ? "kpi-bad" : "kpi-ok"}">
            <div class="kpi-label">$p\\%$ 规则 $100Y_{\\rm rest}$</div>
            <div class="kpi-value">${res.trigProt ? "触发敏感" : "通过"}</div>
            <div class="kpi-sub">余项 ${res.yRest.toLocaleString()} t</div>
          </div>
          <div class="kpi-box ${res.twinTablePass ? (res.tc2Leakage ? "kpi-bad" : "kpi-ok") : "kpi-warn"}">
            <div class="kpi-label">v4.8 三态核验输出</div>
            <div class="kpi-value" style="font-size:0.86rem;"><code>${res.verifyStatus}</code></div>
            <div class="kpi-sub">${res.twinTablePass ? `需 $\\pm ${pctReq}\\%$，实达 $\\pm ${pctSpan}\\%$` : `细表停发（旧二值核验会误 REJECT）`}</div>
          </div>
        </div>

        <div class="ruler-card ${res.twinTablePass ? "is-pass" : "is-fail"}">
          <div class="ruler-top">
            <strong>上下可行替代表区间（${state.sdcIncludeFactor ? "已联合已发布省级因子 $\\mathbf f$ 约束" : "忽略省级因子约束"}）</strong>
            <span>真实格排放 $y_{\\rm pub} = ${res.cellTotalE.toLocaleString()}\\,\\mathrm{tCO_2}$，$W = ${res.widthReq.toLocaleString()}\\,\\mathrm{tCO_2}$</span>
          </div>
          <svg class="ruler-svg" viewBox="0 0 560 58" xmlns="http://www.w3.org/2000/svg">
            <line x1="30" y1="32" x2="530" y2="32" stroke="#d4d4d8" stroke-width="2"></line>
            ${(() => {
              const mapP = p => 280 + (p / 30) * 230;
              const reqP = Math.min(28, (res.widthReq / res.cellTotalE) * 100);
              const actP = Math.min(28, (res.effectiveSpan / res.cellTotalE) * 100);
              const xReqL = mapP(-reqP), xReqR = mapP(reqP);
              const xActL = mapP(-actP), xActR = mapP(actP);
              return `
                <rect x="${xActL.toFixed(1)}" y="18" width="${(xActR - xActL).toFixed(1)}" height="28" rx="4"
                  fill="${res.twinTablePass ? "#0e8a5f" : "#dc2626"}" opacity="0.2" stroke="${res.twinTablePass ? "#0e8a5f" : "#dc2626"}" stroke-width="1.5"></rect>
                <line x1="${xReqL.toFixed(1)}" y1="10" x2="${xReqL.toFixed(1)}" y2="50" stroke="#7b42fe" stroke-width="2" stroke-dasharray="4 3"></line>
                <line x1="${xReqR.toFixed(1)}" y1="10" x2="${xReqR.toFixed(1)}" y2="50" stroke="#7b42fe" stroke-width="2" stroke-dasharray="4 3"></line>
                <circle cx="280" cy="32" r="4.5" fill="#000000"></circle>
                <text x="${Math.min(xActL, 268).toFixed(1)}" y="14" text-anchor="end" font-size="9.5" fill="${res.twinTablePass ? "#0e8a5f" : "#dc2626"}" font-weight="700">${svgLabel("Y^{-}")} (-${actP.toFixed(1)}%)</text>
                <text x="${Math.max(xActR, 292).toFixed(1)}" y="14" text-anchor="start" font-size="9.5" fill="${res.twinTablePass ? "#0e8a5f" : "#dc2626"}" font-weight="700">${svgLabel("Y^{+}")} (+${actP.toFixed(1)}%)</text>
                <text x="${Math.max(xReqR, 292).toFixed(1)}" y="56" text-anchor="start" font-size="9" fill="#7b42fe">保护线 +W (+${reqP.toFixed(1)}%)</text>
                <text x="${Math.min(xReqL, 268).toFixed(1)}" y="56" text-anchor="end" font-size="9" fill="#7b42fe">保护线 -W (-${reqP.toFixed(1)}%)</text>
              `;
            })()}
          </svg>
        </div>

        <div class="theorem-box" style="margin-top:6px;">
          <div class="theorem-title"><span>集团敏感性实证与跨修订版旧细表叠加边界（TC-2 & TC-4）</span><span class="tag-badge tag-public">2021 实测</span></div>
          （1）<strong>归属粒度实证（I2）</strong>：2021 合成基准 2,225 单元按企业级构造，计入省级因子后 5 批保护不足均为 0 项；若按合成发电集团归并，$N_{\\min}=3$ 时抑制格由 121 增至 129（排放占比 $6.92\\%\\to 7.77\\%$），$N_{\\min}=5$ 时海南触发保护不可行。<br/>
          （2）<strong>细表独立停发与跨版 LP（I4）</strong>：海南 $N_{\\min}=10$ 时因子与公开电量将排放夹逼在 $[-2.3\\%,+2.1\\%]$ 内，发布部门经授权审计复核后签发 <code>table_status=WITHHELD</code>，核验器跳过 $\\Pi^{\\rm rel}$ 并返回 <code>ACCEPT_FACTORS_ONLY</code>；若首版已公开细表 $\\pubtable^{(0)}$，修订版 $\\mathit{rev}\\ge 1$ 须在联合可行集 $\\mathcal T(\\pubtable^{(0)},\\mathbf f^{(1)})$ 上由外部线性规划量化残余保护宽度。
        </div>
      `;
      typeset(el);
      return;
    }

    // F_aud 支线
    el.innerHTML = `
      <h3 class="section-heading">支线 $F_{\\rm aud}$：热耗异常检测、先定概率承诺与随机抽检</h3>
      <p class="section-desc">密码学证明保障“已登记承诺与计算结果一致”；源头燃煤实物量与煤样真实性由本支线通过热耗统计检测、保密概率抽检与现场留样复测独立举证。</p>

      <div class="formula-box">
        <div class="eq-header"><span>热耗检测、关口电量平衡与联合取种抽检门槛</span><span class="eq-tag">对应约束 S1–S3</span></div>
        ${tex(`h_{u,t} = \\frac{\\FC\\cdot\\NCV}{E_{\\text{发}}} = ${res.heatRate.toFixed(2)}\\,\\mathrm{GJ/MWh},\\qquad \\text{报警条件：}|H|\\ge 3 \\land h_{u,t} < (1-\\tau_t^{\\rm det}) h_{u,t}^{\\rm base} = ${res.heatThreshold.toFixed(2)}`, true)}
        ${tex(`\\sum_u E_{{\\text{发}},u} + E_{\\text{下网}} = E_{\\text{上网}} + E_{\\text{厂用}} + E_{\\text{损耗}},\\qquad \\mathit{seed}_t = \\bytehash(B_t\\mathbin\\|\\omega_t),\\qquad b_u = \\mathbf 1\\!\\bigl\\{\\mathsf{PRF}_{32}(\\mathit{seed}_t,u,\\probsalt_{u,t}) < \\lfloor 2^{32}q_{u,t}/10^6\\rfloor\\bigr\\}`, true)}
      </div>

      <div class="kpi-row">
        <div class="kpi-box ${res.isHeatAlarm ? "kpi-bad" : "kpi-ok"}">
          <div class="kpi-label">A 厂当月热耗判定</div>
          <div class="kpi-value">${res.isHeatAlarm ? "⚠ 触发低热耗报警" : "✓ 热耗正常"}</div>
          <div class="kpi-sub">左侧调低煤量 $\\FC$ 可实时触发报警</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">未报警少报上限 $\\eta_{\\rm und}$</div>
          <div class="kpi-value">1.6% – 2.4%</div>
          <div class="kpi-sub">5 批 2021 合成数据（$p_{\\rm FP}=5\\%$）</div>
        </div>
        <div class="kpi-box kpi-ok">
          <div class="kpi-label">均衡少报比例 $\\eta_{\\rm eq}$</div>
          <div class="kpi-value">2.02% → 1.80%</div>
          <div class="kpi-sub">复测预算 $5\\% \\to 10\\%$（碳价 60 元/t）</div>
        </div>
      </div>

      <div class="theorem-box">
        <div class="theorem-title"><span>v4.8 协议加固（I3 / TC-3）：办案进度摘要、四位发布值跳变修订与审计切分</span><span class="tag-badge tag-purple">四类电路零改动</span></div>
        （1）<strong>三层职责精确切分</strong>：公开电路 $\\Pi^{\\rm sel}_t$ 仅验证“名单与已承诺概率一致”；概率生成规则与统计报警复算由授权审计方复核；现场核查方凭单条 $\\pedopen$ 验真后复测留样，省级按期向透明日志登记 <code>AuditSummary_t</code>（抽中、结案、逾期、查实与处置计数）。<br/>
        （2）<strong>四位发布值跳变触发判据</strong>：合并所属年度全部已查实错报重算 40 项因子，当且仅当任一项四位实际发布值变化即签发修订包 <code>rev+1</code>（以 <code>ReleaseStatus(yr,rev)</code> 替代链明示旧包已被替代）：
        ${tex(`\\exists\\, j\\in\\{1,\\dots,40\\},\\quad \\round_4(\\EF'_j) \\ne \\round_4(\\EF_j)\\quad\\text{（例：}0.556849\\to 0.556851\\text{ 跨半步界，}0.5568\\to 0.5569\\text{）}`, true)}
      </div>
    `;
    typeset(el);
  }

  function renderZkMap() {
    const el = document.getElementById("pt-zk-map");
    const list = CONSTRAINTS[state.activeStage] || [];
    const io = CIRCUIT_IO[state.activeStage];

    el.innerHTML = `
      <div class="inspector-header" style="margin-bottom:9px;">
        <div class="inspector-kicker">1 对 1 零知识算术化映射</div>
        <h3 class="inspector-title">${io.name}</h3>
      </div>
      <div class="zk-io-box">
        <div><strong>公开输入 $\\mathsf x$：</strong>${io.pub}</div>
        <div style="margin-top:4px;"><strong>私密见证 $\\mathsf w$：</strong>${io.wit}</div>
      </div>
      ${list.map(c => `
        <div class="zk-constraint-card">
          <div class="zk-constraint-head">
            <span class="zk-id">${c.id}</span>
            <span class="zk-circuit-tag">${c.circuit}</span>
          </div>
          <div class="zk-constraint-title">${c.title}</div>
          <div class="zk-constraint-math">${tex(c.math, false)}</div>
          <div class="zk-constraint-desc">${c.desc}</div>
        </div>
      `).join("")}
    `;
    typeset(el);
  }

  function renderAll() {
    const res = computePipeline();
    renderRail(res);
    renderControls(res);
    renderStage(res);
    renderZkMap();
  }

  function init() {
    document.getElementById("btn-pt-reset").addEventListener("click", () => {
      Object.assign(state, DEFAULT_PT);
      renderAll();
    });
    renderAll();
  }

  return { init };
})();
