/* ==========================================================================
   板块 2：F1-F6 明文计算全链路实时联动沙盘 + 对应零知识约束映射
   ========================================================================== */
window.VC = window.VC || {};

window.VC.PLAINTEXT = (function () {
  const { DEFAULT_PT, CONSTRAINTS } = window.VC.DATA;

  const state = Object.assign({}, DEFAULT_PT, {
    activeStage: "F1" // "F1"|"F2"|"F3"|"F4"|"F5"|"F6"|"Faud"
  });

  // 3×3 精确高斯消元（列主元）
  function solve3x3(A, b) {
    const M = A.map((row, i) => [row[0], row[1], row[2], b[i]]);
    for (let col = 0; col < 3; col++) {
      let piv = col;
      for (let r = col + 1; r < 3; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      }
      const tmp = M[col]; M[col] = M[piv]; M[piv] = tmp;
      const diag = M[col][col];
      for (let r = col + 1; r < 3; r++) {
        const factor = M[r][col] / diag;
        for (let c = col; c < 4; c++) M[r][c] -= factor * M[col][c];
      }
    }
    const x = [0, 0, 0];
    for (let i = 2; i >= 0; i--) {
      let sum = M[i][3];
      for (let j = i + 1; j < 3; j++) sum -= M[i][j] * x[j];
      x[i] = sum / M[i][i];
    }
    return x;
  }

  function bitLengthBigInt(n) {
    if (n <= 0n) return 0;
    return n.toString(2).length;
  }

  function fmtBigIntGrouped(n) {
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }

  // 全链路一次性联动计算
  function computePipeline() {
    // --- F1：单槽 15 维整数化与精确排放 ---
    const fcInt = BigInt(Math.round(state.fuelQty * 100));          // ×10^2
    const ncvInt = BigInt(Math.round(state.ncv * 1000));            // ×10^3
    const ofInt = BigInt(Math.round(state.ofVal * 10000));          // ×10^4
    const genInt = BigInt(Math.round(state.genMWh * 1000));         // ×10^3
    const cValInt = state.carbonMode === 1
      ? BigInt(Math.round(state.cAr * 10000))                       // ×10^4 (实测 tC/t)
      : BigInt(Math.round(state.ccDefault * 1000));                 // ×10^3 (缺省 tC/TJ)

    const zC = state.carbonMode === 1
      ? 100000n * cValInt
      : ncvInt * cValInt;

    const S11_0 = 44n * fcInt * ofInt * zC;                         // 精确分子 (< 2^93)
    const Q11_0 = fcInt * ncvInt;                                   // 热量细单位 (1 GJ = 10^5)
    const emA1Ton = Number(S11_0) / 12e15;                          // tCO2
    const emA1Mt = emA1Ton / 1e6;                                   // MtCO2
    const heatGJ = Number(Q11_0) / 1e5;                             // GJ
    const heatRate = state.genMWh > 0 ? heatGJ / state.genMWh : 0;  // GJ/MWh
    const heatThreshold = (1 - state.alarmTau / 100) * state.heatBaseline;
    const isHeatAlarm = heatRate < heatThreshold;

    const slot15 = [
      { idx: 1, name: "机组 u", val: "1", bits: "20b", hl: false },
      { idx: 2, name: "月份 t", val: "11", bits: "4b", hl: false },
      { idx: 3, name: "槽号 s", val: "0", bits: "1b", hl: false },
      { idx: 4, name: "燃料码 m", val: "1 (煤)", bits: "4b", hl: false },
      { idx: 5, name: "燃料量 FC'", val: fcInt.toString(), bits: "36b", hl: true },
      { idx: 6, name: "低位热值 NCV'", val: ncvInt.toString(), bits: "20b", hl: true },
      { idx: 7, name: "含碳模式 b^C", val: String(state.carbonMode), bits: "1b", hl: true },
      { idx: 8, name: state.carbonMode === 1 ? "实测碳 C'_ar" : "缺省碳 CC'", val: cValInt.toString(), bits: "17b", hl: true },
      { idx: 9, name: "氧化率 OF'", val: ofInt.toString(), bits: "14b", hl: true },
      { idx: 10, name: "发电量 E'_发", val: genInt.toString(), bits: "36b", hl: true },
      { idx: 11, name: "停运位 o", val: state.fuelQty === 0 ? "1" : "0", bits: "1b", hl: false },
      { idx: 12, name: "报告摘要 h_D[0]", val: state.carbonMode === 1 ? "0x7a319c12" : "0", bits: "64b", hl: false },
      { idx: 13, name: "报告摘要 h_D[1]", val: state.carbonMode === 1 ? "0x41b02f88" : "0", bits: "64b", hl: false },
      { idx: 14, name: "报告摘要 h_D[2]", val: state.carbonMode === 1 ? "0x99d401e3" : "0", bits: "64b", hl: false },
      { idx: 15, name: "报告摘要 h_D[3]", val: state.carbonMode === 1 ? "0x10cf84a5" : "0", bits: "64b", hl: false }
    ];

    // --- F2：月度至年度汇总 ---
    const emJiaMt = state.emJiaOther + emA1Mt;
    const emYiMt = state.emYi;
    const emBingMt = state.emBing;
    const emTotalMt = emJiaMt + emYiMt + emBingMt;

    // --- F3：双签结算净额互补 ---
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

    // 3×3 受电矩阵 N[recv][send]（单位 TWh）
    // 0=甲, 1=乙, 2=丙
    const N = [
      [0, pairs[0].fBA, pairs[2].fAB], // 甲从乙、丙受入
      [pairs[0].fAB, 0, pairs[1].fBA], // 乙从甲、丙受入
      [pairs[2].fBA, pairs[1].fAB, 0]  // 丙从甲、乙受入
    ];
    const E = [state.genJia, state.genYi, state.genBing];
    const D = [0, 1, 2].map(i => E[i] + N[i][0] + N[i][1] + N[i][2]);
    const margins = [0, 1, 2].map(i => D[i] - (N[i][0] + N[i][1] + N[i][2])); // = E[i] > 0

    // --- F4：联立方程 A x = c ---
    const A = [
      [D[0], -N[0][1], -N[0][2]],
      [-N[1][0], D[1], -N[1][2]],
      [-N[2][0], -N[2][1], D[2]]
    ];
    const cVec = [emJiaMt, emYiMt, emBingMt];
    const xHat = solve3x3(A, cVec);

    // --- F5：误差界与四位舍入 ---
    const tierCfg = {
      baseline8: { name: "对照档（8 位）", Tp: 1e-6, Tr: 1e-7, uEm: "kg", pFail: "约 46%" },
      default:   { name: "默认档（12 位）", Tp: 1e-10, Tr: 1e-11, uEm: "kg", pFail: "约 6.1×10⁻⁵" },
      high15:    { name: "高精度档（15 位）", Tp: 1e-13, Tr: 1e-14, uEm: "g", pFail: "约 6.1×10⁻⁸" }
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
      const distLo = val - cellLo;
      const distHi = cellHi - val;
      const minDist = Math.min(distLo, distHi);
      return { name: provNames[i], xHat: val, f4, lo, hi, cellLo, cellHi, locked, minDist };
    });

    // --- F6：统计披露敏感判定与保护宽度 ---
    // 假设该分组格总排放 200,000 tCO2（含 A 厂及同组其余机组）
    const cellTotalE = Math.round(emA1Ton / (state.sdcTop1Share / 100));
    const y1 = Math.round(cellTotalE * (state.sdcTop1Share / 100));
    const restShare = Math.max(0, 100 - state.sdcTop1Share);
    const y2 = state.sdcNUnits >= 2 ? Math.round(cellTotalE * (restShare * 0.55 / 100)) : 0;
    const yRest = Math.max(0, cellTotalE - y1 - y2);

    const trigN = state.sdcNUnits < state.sdcNMin;
    const trigDom = 100 * y1 > state.sdcKappa * cellTotalE;
    const trigProt = 100 * yRest < state.sdcEtaProt * y1;
    const isSensitive = trigN || trigDom || trigProt;

    const wProt = Math.max(0, Math.ceil((state.sdcEtaProt * y1 - 100 * yRest) / 100));
    const wRel = Math.ceil((state.sdcEtaRel * cellTotalE) / 100);
    const widthReq = Math.max(wProt, wRel);

    // 模拟联合已发布省级因子前后的替代表可行半宽
    // 忽略省级因子时：攻击者只能按边际和猜，看起来可行宽大；但真实联合省级因子后会夹逼可行范围
    const naiveHalfSpan = Math.round(cellTotalE * 0.24);
    const factorClampedSpan = state.sdcNUnits <= 7 && state.sdcNMin >= 10
      ? Math.round(cellTotalE * 0.022) // 复现海南 7 家单位夹逼至 ±2.2%
      : Math.round(cellTotalE * 0.145);
    const effectiveSpan = state.sdcIncludeFactor ? factorClampedSpan : naiveHalfSpan;
    const twinTablePass = !isSensitive || (effectiveSpan >= widthReq);

    return {
      fcInt, ncvInt, ofInt, genInt, cValInt, zC, S11_0, Q11_0,
      emA1Ton, emA1Mt, heatGJ, heatRate, heatThreshold, isHeatAlarm, slot15,
      emJiaMt, emYiMt, emBingMt, emTotalMt,
      pairs, N, E, D, margins, A, cVec, xHat,
      tierCfg, rounding,
      cellTotalE, y1, y2, yRest, trigN, trigDom, trigProt, isSensitive,
      wProt, wRel, widthReq, naiveHalfSpan, factorClampedSpan, effectiveSpan, twinTablePass
    };
  }

  function renderRail(res) {
    const stages = [
      { id: "F1", code: "F₁", zk: "M1–M4", name: "单槽校验与排放", val: `${res.emA1Ton.toFixed(0)} tCO₂` },
      { id: "F2", code: "F₂", zk: "M5–M6, A1–A2", name: "月度至年度汇总", val: `甲省 ${res.emJiaMt.toFixed(3)} Mt` },
      { id: "F3", code: "F₃", zk: "A3–A4", name: "双签结算与净送电", val: `D=[${res.D.join(",")}] TWh` },
      { id: "F4", code: "F₄", zk: "A5 (构造)", name: "联立方程求解", val: `x̂甲=${res.xHat[0].toFixed(6)}` },
      { id: "F5", code: "F₅", zk: "A5–A7", name: "误差界与四位舍入", val: res.rounding[0].locked ? `锁定 ${res.rounding[0].f4.toFixed(4)}` : "⚠ 甲省跨界" },
      { id: "F6", code: "F₆", zk: "D1–D5", name: "统计披露防逆推", val: res.twinTablePass ? (res.isSensitive ? "抑制且过宽检" : "非敏可直接公开") : "⛔ 触发拒发" },
      { id: "Faud", code: "Fₐᵤd", zk: "S1–S3", name: "支线：热耗与抽检", val: res.isHeatAlarm ? `⚠ 热耗 ${res.heatRate.toFixed(2)} 报警` : `正常 ${res.heatRate.toFixed(2)} GJ/MWh`, audit: true }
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

    rail.querySelectorAll(".rail-card").forEach(btn => {
      btn.addEventListener("click", () => {
        state.activeStage = btn.dataset.stage;
        renderAll();
      });
    });
  }

  function renderControls(res) {
    const el = document.getElementById("pt-controls");
    el.innerHTML = `
      <div class="control-group">
        <div class="control-group-title">① A 厂 1 号机组（11 月，甲省）</div>
        <div class="slider-item">
          <div class="slider-head"><span>发电用煤量 FC</span><span class="slider-val">${state.fuelQty.toLocaleString()} t</span></div>
          <input type="range" id="sl-fc" min="5000" max="40000" step="500" value="${state.fuelQty}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>低位热值 NCV</span><span class="slider-val">${state.ncv.toFixed(2)} GJ/t</span></div>
          <input type="range" id="sl-ncv" min="15" max="28" step="0.25" value="${state.ncv}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>发电量 E_发</span><span class="slider-val">${state.genMWh.toLocaleString()} MWh</span></div>
          <input type="range" id="sl-gen" min="25000" max="80000" step="1000" value="${state.genMWh}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>含碳模式 b^C</span><span class="slider-val">${state.carbonMode === 1 ? "1（实测报告）" : "0（规范缺省）"}</span></div>
          <div class="seg-control">
            <button class="seg-btn ${state.carbonMode === 1 ? "active" : ""}" data-cmode="1">实测 C_ar=0.60</button>
            <button class="seg-btn ${state.carbonMode === 0 ? "active" : ""}" data-cmode="0">缺省 CC=33.56</button>
          </div>
        </div>
      </div>

      <div class="control-group">
        <div class="control-group-title">② 三省双签跨省送电（TWh）</div>
        <div class="slider-item">
          <div class="slider-head"><span>甲→乙毛额 Q_甲乙（反送 4）</span><span class="slider-val">净 ${res.pairs[0].fAB} TWh</span></div>
          <input type="range" id="sl-q12" min="4" max="44" step="1" value="${state.qJiaToYi}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>乙→丙毛额 Q_乙丙（反送 2）</span><span class="slider-val">净 ${res.pairs[1].fAB} TWh</span></div>
          <input type="range" id="sl-q23" min="2" max="28" step="1" value="${state.qYiToBing}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>丙→甲毛额 Q_丙甲（反送 2）</span><span class="slider-val">净 ${res.pairs[2].fAB} TWh</span></div>
          <input type="range" id="sl-q31" min="2" max="22" step="1" value="${state.qBingToJia}" />
        </div>
      </div>

      <div class="control-group">
        <div class="control-group-title">③ F5 误差精度档位（切换看舍入跨界）</div>
        <div class="seg-control seg-3">
          <button class="seg-btn ${state.tier === "baseline8" ? "active" : ""}" data-tier="baseline8">8位对照</button>
          <button class="seg-btn ${state.tier === "default" ? "active" : ""}" data-tier="default">12位默认</button>
          <button class="seg-btn ${state.tier === "high15" ? "active" : ""}" data-tier="high15">15位高精</button>
        </div>
      </div>

      <div class="control-group">
        <div class="control-group-title">④ F6 统计披露参数</div>
        <div class="slider-item">
          <div class="slider-head"><span>头号电厂占比 y₁/Y</span><span class="slider-val">${state.sdcTop1Share}%</span></div>
          <input type="range" id="sl-top1" min="30" max="88" step="2" value="${state.sdcTop1Share}" />
        </div>
        <div class="slider-item">
          <div class="slider-head"><span>格内贡献机组数 N_c</span><span class="slider-val">${state.sdcNUnits} 家（门槛 ${state.sdcNMin}）</span></div>
          <input type="range" id="sl-nunits" min="2" max="12" step="1" value="${state.sdcNUnits}" />
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
          <button class="role-chip ${state.sdcIncludeFactor ? "active" : ""}" id="btn-toggle-sdc-factor">
            ${state.sdcIncludeFactor ? "✓ 已联合省级因子约束" : "✗ 忽略省级因子约束"}
          </button>
          <button class="role-chip" id="btn-hainan-preset">海南 7 企拒发示例</button>
        </div>
      </div>
    `;

    // 绑定滑块
    const bindSlider = (id, key, parseFn) => {
      document.getElementById(id).addEventListener("input", (e) => {
        state[key] = parseFn(e.target.value);
        renderAll();
      });
    };
    bindSlider("sl-fc", "fuelQty", Number);
    bindSlider("sl-ncv", "ncv", Number);
    bindSlider("sl-gen", "genMWh", Number);
    bindSlider("sl-q12", "qJiaToYi", Number);
    bindSlider("sl-q23", "qYiToBing", Number);
    bindSlider("sl-q31", "qBingToJia", Number);
    bindSlider("sl-top1", "sdcTop1Share", Number);
    bindSlider("sl-nunits", "sdcNUnits", Number);

    el.querySelectorAll("[data-cmode]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.carbonMode = Number(btn.dataset.cmode);
        renderAll();
      });
    });

    el.querySelectorAll("[data-tier]").forEach(btn => {
      btn.addEventListener("click", () => {
        state.tier = btn.dataset.tier;
        state.activeStage = "F5";
        renderAll();
      });
    });

    document.getElementById("btn-toggle-sdc-factor").addEventListener("click", () => {
      state.sdcIncludeFactor = !state.sdcIncludeFactor;
      state.activeStage = "F6";
      renderAll();
    });

    document.getElementById("btn-hainan-preset").addEventListener("click", () => {
      state.sdcNUnits = 7;
      state.sdcNMin = 10;
      state.sdcTop1Share = 48;
      state.sdcIncludeFactor = true;
      state.activeStage = "F6";
      renderAll();
    });
  }

  function renderStage(res) {
    const el = document.getElementById("pt-stage");
    const st = state.activeStage;

    if (st === "F1") {
      const bitsS = bitLengthBigInt(res.S11_0);
      el.innerHTML = `
        <h3 class="section-heading">F₁：单槽规则校验、15 维定点整数化与排放分子计算</h3>
        <p class="section-desc">发电企业提交的原始台账统一编码为 15 维非负整数向量 <span class="math"><b>z</b><sub>11,0</sub></span>，既是 Pedersen 向量承诺的输入，也是全链路明文计算的唯一起点。</p>

        <div class="slot-grid">
          ${res.slot15.map(c => `
            <div class="slot-cell ${c.hl ? "highlight" : ""}">
              <div class="slot-idx"><span>z[${c.idx}]</span><span>${c.bits}</span></div>
              <div class="slot-name">${c.name}</div>
              <div class="slot-num">${c.val}</div>
            </div>
          `).join("")}
        </div>

        <div class="formula-box">
          <div class="eq-line">
            <span>
              <span class="math">z<sup>C</sup><sub>11,0</sub></span> =
              ${state.carbonMode === 1
                ? `10<sup>5</sup> × ${res.cValInt} = <b>${fmtBigIntGrouped(res.zC)}</b>`
                : `${res.ncvInt} × ${res.cValInt} = <b>${fmtBigIntGrouped(res.zC)}</b>`}
            </span>
            <span class="eq-tag">式 (2) 统一含碳整数 = 10⁹ c_f</span>
          </div>
          <div class="eq-line" style="margin-top:6px;">
            <span>
              <span class="math">S<sub>11,0</sub></span> = 44 × ${res.fcInt} × ${res.ofInt} × ${res.zC} =
              <b>${fmtBigIntGrouped(res.S11_0)}</b>
            </span>
            <span class="eq-tag">式 (3) 实际位宽 ${bitsS} bit &lt; 93 bit ≪ 254 bit</span>
          </div>
        </div>

        <div class="kpi-row">
          <div class="kpi-box kpi-ok">
            <div class="kpi-label">单槽精确排放 Em₁₁,₀</div>
            <div class="kpi-value">${res.emA1Ton.toLocaleString(undefined, { maximumFractionDigits: 2 })} tCO₂</div>
            <div class="kpi-sub">= S₁₁,₀ / (12×10¹⁵)，占甲省 ${res.emA1Mt.toFixed(5)} Mt</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">投入热量 Q_heat</div>
            <div class="kpi-value">${res.heatGJ.toLocaleString(undefined, { maximumFractionDigits: 0 })} GJ</div>
            <div class="kpi-sub">细单位 Q' = ${fmtBigIntGrouped(res.Q11_0)}</div>
          </div>
          <div class="kpi-box ${res.isHeatAlarm ? "kpi-bad" : "kpi-ok"}">
            <div class="kpi-label">供电热耗 h = Q / E_发</div>
            <div class="kpi-value">${res.heatRate.toFixed(2)} GJ/MWh</div>
            <div class="kpi-sub">${res.isHeatAlarm ? `低于门槛 ${res.heatThreshold.toFixed(2)}，触发 F_aud 报警` : `正常（高于门槛 ${res.heatThreshold.toFixed(2)}）`}</div>
          </div>
        </div>
      `;
      return;
    }

    if (st === "F2") {
      el.innerHTML = `
        <h3 class="section-heading">F₂：月度至年度 31 地区排放与披露分组向量汇总</h3>
        <p class="section-desc">先按 31 个空间节点（内蒙古拆为蒙东、蒙西）逐月累加精确排放分子 <span class="math">S<sub>t,a</sub></span>，再跨 12 个月直接线性求和后统一取整，避免逐月舍入累积误差。</p>

        <div class="formula-box">
          <div class="eq-line">
            <span><span class="math">S<sub>t,a</sub> = Σ<sub>i∈Iₐ</sub> S<sub>t,i</sub></span> ， <span class="math">S<sub>a</sub><sup>yr</sup> = Σ<sub>t=1..12</sub> S<sub>t,a</sub> &lt; 2<sup>109</sup></span></span>
            <span class="eq-tag">先跨月精确求和，最后统一半进位取整</span>
          </div>
          <div class="eq-line" style="margin-top:6px;">
            <span><span class="math">D<sub>Em</sub>(2e − 1) ≤ 2 S<sup>yr</sup> &lt; D<sub>Em</sub>(2e + 1)</span> （默认 kg 档取 <span class="math">D<sub>Em</sub> = 12×10¹²</span>）</span>
            <span class="eq-tag">纯整数取整不等式</span>
          </div>
        </div>

        <table class="data-table">
          <thead>
            <tr>
              <th>汇入去向</th>
              <th>当前联动数值</th>
              <th>数据流向与下一阶段消费者</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>A 厂 1 号 · 11 月贡献</strong></td>
              <td><code>${res.emA1Mt.toFixed(5)} MtCO₂</code></td>
              <td>累加进甲省 11 月承诺 <span class="math">H<sub>11</sub></span> 与月度分组承诺 <span class="math">H<sub>11</sub><sup>grp</sup></span></td>
            </tr>
            <tr>
              <td><strong>甲省全年火电排放 Em_甲</strong></td>
              <td><code>${res.emJiaMt.toFixed(5)} MtCO₂</code></td>
              <td>跨 12 期同态群加 <span class="math">H<sub>yr</sub> = Σ H<sub>t</sub></span> 后送入 <strong>F₄ 方程右端 c₁</strong></td>
            </tr>
            <tr>
              <td><strong>乙省 / 丙省全年排放</strong></td>
              <td><code>${res.emYiMt.toFixed(2)} / ${res.emBingMt.toFixed(2)} MtCO₂</code></td>
              <td>分别送入 <strong>F₄ 方程右端 c₂, c₃</strong></td>
            </tr>
            <tr>
              <td><strong>年度披露分组向量 V_yr</strong></td>
              <td><code>(Q'_i, FC'_i) 与 Σ S_g</code></td>
              <td>经公开群加 <span class="math">C<sub>grp</sub> = Σ H<sub>t</sub><sup>grp</sup></span> 跳过年度电路打开，直交 <strong>F₆ 披露电路 Π<sup>rel</sup></strong></td>
            </tr>
          </tbody>
        </table>

        <div class="kpi-row">
          <div class="kpi-box">
            <div class="kpi-label">甲省年度排放 Em_甲</div>
            <div class="kpi-value">${res.emJiaMt.toFixed(5)} Mt</div>
            <div class="kpi-sub">其余机组 79.95688 + A 厂 ${res.emA1Mt.toFixed(5)}</div>
          </div>
          <div class="kpi-box kpi-ok">
            <div class="kpi-label">跨月同态特性</div>
            <div class="kpi-value">12 期直接群加</div>
            <div class="kpi-sub">H_yr = Σ H_t，C_grp = Σ H_t^grp</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">三省合计直接排放</div>
            <div class="kpi-value">${res.emTotalMt.toFixed(3)} Mt</div>
            <div class="kpi-sub">全国 31 节点同步算得 Em_n</div>
          </div>
        </div>
      `;
      return;
    }

    if (st === "F3") {
      el.innerHTML = `
        <h3 class="section-heading">F₃：双签结算毛额汇总、净送电互补对账与分母电量</h3>
        <p class="section-desc">单靠公开年鉴无法唯一锁定省际送电矩阵（如北京因子可被单方压低 0.15）。引入买卖双签结算记录 <span class="math">s<sub>k</sub> = (a<sub>k</sub>, b<sub>k</sub>, t<sub>k</sub>, Q<sub>k</sub>)</span> 后，电网矩阵净额被严格锁死。</p>

        <div class="formula-box">
          <div class="eq-line">
            <span><span class="math">F<sub>ab</sub> ≥ 0</span> ， <span class="math">F<sub>ab</sub> · F<sub>ba</sub> = 0</span> ， <span class="math">F<sub>ab</sub> − F<sub>ba</sub> = Q<sub>ab</sub> − Q<sub>ba</sub></span></span>
            <span class="eq-tag">式 (4) 净送电互补与双签一致性</span>
          </div>
          <div class="eq-line" style="margin-top:5px;">
            <span><span class="math">D<sub>p</sub> = E<sub>p</sub> + Σ<sub>q≠p</sub> F<sub>q→p</sub> + Σ<sub>k</sub> E<sup>imp</sup><sub>k,p</sub> + R<sub>p</sub></span></span>
            <span class="eq-tag">省级核算分母电量（含境外来电与区域缺口）</span>
          </div>
        </div>

        <table class="data-table">
          <thead>
            <tr>
              <th>节点对 (a, b)</th>
              <th>双签正向毛额 Q_ab</th>
              <th>双签反向毛额 Q_ba</th>
              <th>净送出 F_ab</th>
              <th>净反送 F_ba</th>
              <th>互补检验 F_ab·F_ba</th>
            </tr>
          </thead>
          <tbody>
            ${res.pairs.map(p => `
              <tr>
                <td><strong>${p.a}省 ↔ ${p.b}省</strong></td>
                <td>${p.qAB} TWh</td>
                <td>${p.qBA} TWh</td>
                <td><code>${p.fAB} TWh</code></td>
                <td><code>${p.fBA} TWh</code></td>
                <td><span class="tag-badge tag-proof">= ${p.compProd} ✓</span></td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <div class="kpi-row">
          <div class="kpi-box">
            <div class="kpi-label">甲省核算分母 D_甲</div>
            <div class="kpi-value">${res.D[0]} TWh</div>
            <div class="kpi-sub">本省发电 ${res.E[0]} + 外省净受入 ${res.D[0] - res.E[0]}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">乙省核算分母 D_乙</div>
            <div class="kpi-value">${res.D[1]} TWh</div>
            <div class="kpi-sub">本省发电 ${res.E[1]} + 外省净受入 ${res.D[1] - res.E[1]}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">丙省核算分母 D_丙</div>
            <div class="kpi-value">${res.D[2]} TWh</div>
            <div class="kpi-sub">本省发电 ${res.E[2]} + 外省净受入 ${res.D[2] - res.E[2]}</div>
          </div>
        </div>
      `;
      return;
    }

    if (st === "F4") {
      // 动态绘制三省环路 SVG
      const loopSvg = `
        <svg viewBox="0 0 360 225" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;background:#fbfcfe;border:1px solid #e2e9f2;border-radius:8px;">
          <defs>
            <marker id="loop-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0,1 L9,5 L0,9 z" fill="#004182"></path>
            </marker>
          </defs>
          <!-- 甲(180,44), 乙(74,174), 丙(286,174) -->
          <path d="M 148 70 Q 95 102 86 144" fill="none" stroke="#004182" stroke-width="2.2" marker-end="url(#loop-arr)"></path>
          <rect x="44" y="92" width="76" height="20" rx="10" fill="#edf3fa" stroke="#004182" stroke-width="1"></rect>
          <text x="82" y="106" text-anchor="middle" font-size="11" font-weight="700" fill="#004182">${res.pairs[0].fAB} TWh</text>

          <path d="M 118 178 Q 180 202 242 178" fill="none" stroke="#004182" stroke-width="2.2" marker-end="url(#loop-arr)"></path>
          <rect x="142" y="184" width="76" height="20" rx="10" fill="#edf3fa" stroke="#004182" stroke-width="1"></rect>
          <text x="180" y="198" text-anchor="middle" font-size="11" font-weight="700" fill="#004182">${res.pairs[1].fAB} TWh</text>

          <path d="M 274 144 Q 265 102 212 70" fill="none" stroke="#004182" stroke-width="2.2" marker-end="url(#loop-arr)"></path>
          <rect x="240" y="92" width="76" height="20" rx="10" fill="#edf3fa" stroke="#004182" stroke-width="1"></rect>
          <text x="278" y="106" text-anchor="middle" font-size="11" font-weight="700" fill="#004182">${res.pairs[2].fAB} TWh</text>

          <!-- 三省节点 -->
          <rect x="128" y="16" width="104" height="54" rx="8" fill="#ffffff" stroke="#004182" stroke-width="2"></rect>
          <text x="180" y="36" text-anchor="middle" font-size="13" font-weight="700" fill="#004182">甲省 (E=100)</text>
          <text x="180" y="53" text-anchor="middle" font-size="10.5" fill="#af2125" font-weight="700">x̂ = ${res.xHat[0].toFixed(6)}</text>

          <rect x="22" y="146" width="104" height="54" rx="8" fill="#ffffff" stroke="#004182" stroke-width="2"></rect>
          <text x="74" y="166" text-anchor="middle" font-size="13" font-weight="700" fill="#004182">乙省 (E=50)</text>
          <text x="74" y="183" text-anchor="middle" font-size="10.5" fill="#117a53" font-weight="700">x̂ = ${res.xHat[1].toFixed(6)}</text>

          <rect x="234" y="146" width="104" height="54" rx="8" fill="#ffffff" stroke="#004182" stroke-width="2"></rect>
          <text x="286" y="166" text-anchor="middle" font-size="13" font-weight="700" fill="#004182">丙省 (E=40)</text>
          <text x="286" y="183" text-anchor="middle" font-size="10.5" fill="#117a53" font-weight="700">x̂ = ${res.xHat[2].toFixed(6)}</text>
        </svg>
      `;

      el.innerHTML = `
        <h3 class="section-heading">F₄：省区耦合联立方程组 A x = c 求解与唯一性证明</h3>
        <p class="section-desc">先解 7 区域方程组，再代入区域缺口 <span class="math">R<sub>p</sub></span> 联立求解 30 省方程组。因每行严格对角占优余量 <span class="math">s<sub>j</sub> = D<sub>j</sub> − Σ N<sub>jl</sub> &gt; 0</span>，<span class="math"><b>A</b></span> 必为非奇异 M-矩阵，即便存在甲→乙→丙→甲双向环路，精确解仍唯一。</p>

        <div class="matrix-layout">
          <div>${loopSvg}</div>
          <div>
            <div class="matrix-eq">
              <div class="mat-bracket mat-3x3">
                <span class="mat-diag">${res.A[0][0]}</span><span class="mat-off">${res.A[0][1]}</span><span class="mat-off">${res.A[0][2]}</span>
                <span class="mat-off">${res.A[1][0]}</span><span class="mat-diag">${res.A[1][1]}</span><span class="mat-off">${res.A[1][2]}</span>
                <span class="mat-off">${res.A[2][0]}</span><span class="mat-off">${res.A[2][1]}</span><span class="mat-diag">${res.A[2][2]}</span>
              </div>
              <div class="mat-bracket mat-3x1">
                <span>x_甲</span><span>x_乙</span><span>x_丙</span>
              </div>
              <span>=</span>
              <div class="mat-bracket mat-3x1">
                <span>${res.cVec[0].toFixed(3)}</span><span>${res.cVec[1].toFixed(1)}</span><span>${res.cVec[2].toFixed(1)}</span>
              </div>
            </div>
            <div style="font-size:0.78rem;color:var(--ink-700);margin-top:8px;">
              <strong>对角占优余量：</strong>
              s_甲 = <code>${res.margins[0]}</code> TWh，
              s_乙 = <code>${res.margins[1]}</code> TWh，
              s_丙 = <code>${res.margins[2]}</code> TWh（全部 &gt; 0 ⇒ M-矩阵可逆且 A⁻¹ ≥ 0）。
            </div>
          </div>
        </div>

        <div class="kpi-row">
          <div class="kpi-box">
            <div class="kpi-label">甲省高精度解 x̂_甲</div>
            <div class="kpi-value">${res.xHat[0].toFixed(8)}</div>
            <div class="kpi-sub">含 A 厂煤耗变动传导</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">乙省高精度解 x̂_乙</div>
            <div class="kpi-value">${res.xHat[1].toFixed(8)}</div>
            <div class="kpi-sub">受甲省来电隐含排放联动</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">丙省高精度解 x̂_丙</div>
            <div class="kpi-value">${res.xHat[2].toFixed(8)}</div>
            <div class="kpi-sub">经环路再次反作用于甲省</div>
          </div>
        </div>
      `;
      return;
    }

    if (st === "F5") {
      // 为每个省画高倍率四位舍入数轴尺（放大窗口以观察误差条是否越界）
      const rulersHtml = res.rounding.map(r => {
        // 放大视图：以距最近边界的视角或完整舍入格展示
        const zoomSpan = state.tier === "baseline8" ? 0.000008 : 0.000055;
        const nearBound = Math.abs(r.xHat - r.cellHi) < Math.abs(r.xHat - r.cellLo) ? r.cellHi : r.cellLo;
        const center = state.tier === "baseline8" ? nearBound : r.f4;
        const viewLo = center - zoomSpan;
        const viewHi = center + zoomSpan;
        const mapX = v => {
          const ratio = (v - viewLo) / (viewHi - viewLo);
          return Math.max(18, Math.min(542, 18 + ratio * 524));
        };

        const xCenter = mapX(r.xHat);
        const xErrLo = mapX(r.lo);
        const xErrHi = mapX(r.hi);
        const errW = Math.max(4, xErrHi - xErrLo);
        const xBndLo = mapX(r.cellLo);
        const xBndHi = mapX(r.cellHi);

        return `
          <div class="ruler-card ${r.locked ? "is-pass" : "is-fail"}">
            <div class="ruler-top">
              <div>
                <strong>${r.name}</strong>：候选解 <code>${r.xHat.toFixed(8)}</code> ± <code>${res.tierCfg.Tp.toExponential(0)}</code>
                （距最近舍入边界 <code>${r.minDist.toExponential(2)}</code>）
              </div>
              <div>
                ${r.locked
                  ? `<span class="tag-badge tag-proof">✓ 锁定四位值 ${r.f4.toFixed(4)}</span>`
                  : `<span class="tag-badge tag-red">✗ 误差区间跨界！须升档重证</span>`}
              </div>
            </div>
            <svg class="ruler-svg" viewBox="0 0 560 56" xmlns="http://www.w3.org/2000/svg">
              <!-- 主轴 -->
              <line x1="18" y1="30" x2="542" y2="30" stroke="#cbd5e1" stroke-width="2"></line>
              <!-- 舍入格边界线 -->
              ${r.cellLo >= viewLo && r.cellLo <= viewHi ? `
                <line x1="${xBndLo.toFixed(1)}" y1="10" x2="${xBndLo.toFixed(1)}" y2="48" stroke="#af2125" stroke-width="1.6" stroke-dasharray="4 3"></line>
                <text x="${xBndLo.toFixed(1)}" y="54" text-anchor="middle" font-size="9.5" fill="#af2125">${r.cellLo.toFixed(6)}</text>
              ` : ""}
              ${r.cellHi >= viewLo && r.cellHi <= viewHi ? `
                <line x1="${xBndHi.toFixed(1)}" y1="10" x2="${xBndHi.toFixed(1)}" y2="48" stroke="#af2125" stroke-width="1.6" stroke-dasharray="4 3"></line>
                <text x="${xBndHi.toFixed(1)}" y="54" text-anchor="middle" font-size="9.5" fill="#af2125">${r.cellHi.toFixed(6)} (边界)</text>
              ` : ""}
              <!-- 误差区间 [x̂ - b, x̂ + b] -->
              <rect x="${(xCenter - errW / 2).toFixed(1)}" y="21" width="${errW.toFixed(1)}" height="18" rx="4"
                fill="${r.locked ? "#117a53" : "#af2125"}" opacity="0.28" stroke="${r.locked ? "#117a53" : "#af2125"}" stroke-width="1.5"></rect>
              <circle cx="${xCenter.toFixed(1)}" cy="30" r="4.2" fill="${r.locked ? "#117a53" : "#af2125"}"></circle>
              <text x="${xCenter.toFixed(1)}" y="14" text-anchor="middle" font-size="10" font-weight="700" fill="${r.locked ? "#117a53" : "#af2125"}">x̂ = ${r.xHat.toFixed(8)}</text>
            </svg>
          </div>
        `;
      }).join("");

      el.innerHTML = `
        <h3 class="section-heading">F₅：残差误差界判定与 40 个四位因子舍入可视尺</h3>
        <p class="section-desc">当前档位：<strong>${res.tierCfg.name}</strong>（<span class="math">T<sub>p</sub> = ${res.tierCfg.Tp.toExponential(0)}</span>，全 37 项跨界概率 ${res.tierCfg.pFail}）。切换左侧「8 位对照档」可直观看到甲省 <code>0.78894952</code> 跨过 <code>0.788950</code> 边界触发告警！</p>

        <div class="formula-box">
          <div class="eq-line">
            <span><span class="math">|ψ<sub>j</sub>| + γ<sub>j</sub> ≤ T·s<sub>j</sub></span> ⇒ <span class="math">||x̂ − x||<sub>∞</sub> ≤ T</span> ； 舍入锁定：<span class="math">[x̂<sub>j</sub> − b<sub>j</sub>, x̂<sub>j</sub> + b<sub>j</sub>] ⊂ [f<sub>j</sub> − 0.00005, f<sub>j</sub> + 0.00005)</span></span>
            <span class="eq-tag">式 (6)–(7)</span>
          </div>
        </div>

        ${rulersHtml}

        <div style="font-size:0.78rem;color:var(--ink-700);background:#f8fafd;border:1px solid var(--border-light);border-radius:6px;padding:8px 10px;">
          <strong>三类全国因子（精确整数交叉相乘 A7）：</strong>
          令 <span class="math">e = 10⁴ f</span>，核对 <span class="math">(2e−1)D ≤ 20000·N &lt; (2e+1)D</span>。2021 校准口径锁死：全国平均 <code>0.5568</code>、扣除非化石交易 <code>0.5942</code>、化石能源电力 <code>0.8426</code>（单位 kgCO₂/kWh）。
        </div>
      `;
      return;
    }

    if (st === "F6") {
      const pctReq = ((res.widthReq / res.cellTotalE) * 100).toFixed(1);
      const pctSpan = ((res.effectiveSpan / res.cellTotalE) * 100).toFixed(1);
      el.innerHTML = `
        <h3 class="section-heading">F₆：统计披露控制（SDC）、保护宽度与联合因子防逆推</h3>
        <p class="section-desc">公开细表 <span class="math">T<sub>pub</sub></span> 按 <span class="math">(a, cap, m)</span> 分组发布热量、燃料与排放；证明方须为每个敏感格给出满足<strong>已发布省级因子约束</strong>的上下替代表 <span class="math">Y<sup>−</sup>, Y<sup>+</sup></span>，防止外部联合因子反推单厂燃料用量。</p>

        <div class="kpi-row kpi-4">
          <div class="kpi-box ${res.trigN ? "kpi-bad" : "kpi-ok"}">
            <div class="kpi-label">贡献数门槛 N_c ≥ N_min</div>
            <div class="kpi-value">${res.trigN ? "触发敏感" : "通过"}</div>
            <div class="kpi-sub">N_c=${state.sdcNUnits} vs N_min=${state.sdcNMin}</div>
          </div>
          <div class="kpi-box ${res.trigDom ? "kpi-bad" : "kpi-ok"}">
            <div class="kpi-label">头企支配 100y₁ ≤ κY</div>
            <div class="kpi-value">${res.trigDom ? "触发敏感" : "通过"}</div>
            <div class="kpi-sub">${state.sdcTop1Share}% vs 上限 ${state.sdcKappa}%</div>
          </div>
          <div class="kpi-box ${res.trigProt ? "kpi-bad" : "kpi-ok"}">
            <div class="kpi-label">p%-规则 100Y_rest ≥ η_prot y₁</div>
            <div class="kpi-value">${res.trigProt ? "触发敏感" : "通过"}</div>
            <div class="kpi-sub">余项 ${res.yRest.toLocaleString()} tCO₂</div>
          </div>
          <div class="kpi-box ${res.twinTablePass ? "kpi-ok" : "kpi-bad"}">
            <div class="kpi-label">替代表准入判定</div>
            <div class="kpi-value">${res.twinTablePass ? "允许发布" : "⛔ 拒绝发布"}</div>
            <div class="kpi-sub">${res.isSensitive ? `需半宽 ±${pctReq}%，实际 ±${pctSpan}%` : "非敏感格直接公开"}</div>
          </div>
        </div>

        <div class="formula-box">
          <div class="eq-line">
            <span>要求最小保护半宽 <span class="math">W = max(W<sub>prot</sub>, W<sub>rel</sub>)</span> = <b>${res.widthReq.toLocaleString()} tCO₂</b>（±${pctReq}%）</span>
            <span class="eq-tag">Y⁻ ≤ y_pub − W，Y⁺ ≥ y_pub + W</span>
          </div>
        </div>

        <div class="ruler-card ${res.twinTablePass ? "is-pass" : "is-fail"}">
          <div class="ruler-top">
            <strong>上下可行替代表区间演示（当前：${state.sdcIncludeFactor ? "联合已发布省级因子约束" : "忽略省级因子约束"}）</strong>
            <span>真实格排放 y_pub = <code>${res.cellTotalE.toLocaleString()} tCO₂</code></span>
          </div>
          <svg class="ruler-svg" viewBox="0 0 560 58" xmlns="http://www.w3.org/2000/svg">
            <line x1="30" y1="32" x2="530" y2="32" stroke="#cbd5e1" stroke-width="2"></line>
            <!-- 要求保护宽度区间 [y - W, y + W]（基准 ±30% 映射 500px） -->
            ${(() => {
              const mapP = p => 280 + (p / 30) * 230;
              const reqP = Math.min(28, (res.widthReq / res.cellTotalE) * 100);
              const actP = Math.min(28, (res.effectiveSpan / res.cellTotalE) * 100);
              const xReqL = mapP(-reqP), xReqR = mapP(reqP);
              const xActL = mapP(-actP), xActR = mapP(actP);
              return `
                <rect x="${xActL.toFixed(1)}" y="18" width="${(xActR - xActL).toFixed(1)}" height="28" rx="4"
                  fill="${res.twinTablePass ? "#117a53" : "#af2125"}" opacity="0.22" stroke="${res.twinTablePass ? "#117a53" : "#af2125"}" stroke-width="1.5"></rect>
                <line x1="${xReqL.toFixed(1)}" y1="10" x2="${xReqL.toFixed(1)}" y2="50" stroke="#004182" stroke-width="2" stroke-dasharray="4 3"></line>
                <line x1="${xReqR.toFixed(1)}" y1="10" x2="${xReqR.toFixed(1)}" y2="50" stroke="#004182" stroke-width="2" stroke-dasharray="4 3"></line>
                <circle cx="280" cy="32" r="4.5" fill="#004182"></circle>
                <text x="${Math.min(xActL, 268).toFixed(1)}" y="14" text-anchor="end" font-size="9.5" fill="${res.twinTablePass ? "#117a53" : "#af2125"}" font-weight="700">Y⁻ (-${actP.toFixed(1)}%)</text>
                <text x="${Math.max(xActR, 292).toFixed(1)}" y="14" text-anchor="start" font-size="9.5" fill="${res.twinTablePass ? "#117a53" : "#af2125"}" font-weight="700">Y⁺ (+${actP.toFixed(1)}%)</text>
                <text x="${Math.max(xReqR, 292).toFixed(1)}" y="56" text-anchor="start" font-size="9" fill="#004182">保护线 +W (+${reqP.toFixed(1)}%)</text>
                <text x="${Math.min(xReqL, 268).toFixed(1)}" y="56" text-anchor="end" font-size="9" fill="#004182">保护线 -W (-${reqP.toFixed(1)}%)</text>
              `;
            })()}
          </svg>
        </div>
        <div style="font-size:0.78rem;color:var(--ink-700);">
          <strong>实证对照（2021 合成数据 323 格）：</strong>忽略已发布因子时隐去 92 格仍留 <strong>30–33 项保护不足</strong>；计入省级因子后隐去 121 格，<strong>5 批保护不足均为 0 项</strong>。点左侧「海南 7 企拒发示例」可体验省级因子夹逼至 ±2.2% 触发主动拒发！
        </div>
      `;
      return;
    }

    // F_aud 支线
    el.innerHTML = `
      <h3 class="section-heading">支线 F_aud：热耗异常检测、先定概率承诺与随机抽检</h3>
      <p class="section-desc">密码学证明保障“已登记承诺与计算结果一致”，而源头燃煤实物量与煤样真实性由本审计支线独立举证：热耗报警 → 保密抽检概率 Pedersen 承诺 → 联合取种 → 现场凭单条开口复测留样。</p>

      <div class="formula-box">
        <div class="eq-line">
          <span><span class="math">h<sub>u,t</sub> = FC · NCV / E<sub>发</sub></span> = <b>${res.heatRate.toFixed(2)} GJ/MWh</b>（历史中位基线 ${state.heatBaseline.toFixed(2)}，报警线 &lt; ${res.heatThreshold.toFixed(2)}）</span>
          <span class="eq-tag">热耗异常检测</span>
        </div>
        <div class="eq-line" style="margin-top:6px;">
          <span><span class="math">r<sub>u</sub> = PRF<sub>32</sub>(seed<sub>t</sub>, u, s<sup>π</sup><sub>u,t</sub>) &lt; ⌊2³² q<sub>u,t</sub> / 10⁶⌋</span> ⇒ 入选现场抽检名单 <span class="math">L<sub>t</sub></span></span>
          <span class="eq-tag">S1–S3 抽检名单证明 Π^sel_t</span>
        </div>
      </div>

      <div class="kpi-row">
        <div class="kpi-box ${res.isHeatAlarm ? "kpi-bad" : "kpi-ok"}">
          <div class="kpi-label">A 厂当月热耗判定</div>
          <div class="kpi-value">${res.isHeatAlarm ? "⚠ 触发低热耗报警" : "✓ 热耗正常"}</div>
          <div class="kpi-sub">试着在左侧调低煤量 FC 观察报警触发</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-label">未报警少报上限 η_und</div>
          <div class="kpi-value">1.6% – 2.4%</div>
          <div class="kpi-sub">5 批 2021 合成数据（p_FP = 5%）</div>
        </div>
        <div class="kpi-box kpi-ok">
          <div class="kpi-label">均衡少报比例 η_eq</div>
          <div class="kpi-value">2.02% → 1.80%</div>
          <div class="kpi-sub">复测预算由 5% 增至 10%</div>
        </div>
      </div>

      <div style="font-size:0.8rem;color:var(--ink-700);background:#f8fafd;border:1px solid var(--border-light);border-radius:6px;padding:10px 12px;margin-top:8px;">
        <strong>单条核查优势：</strong>核查机构到厂后只需核对被抽中机组单条 <span class="math">VerifyOpen<sub>σ</sub>(P<sub>t,i</sub>, <b>z</b><sub>t,i</sub>, β<sub>t,i</sub>) = 1</span> 即可锁定原始上报值并复测留样，不牵连其他电厂隐私；若查实错报，保留原记录并将更正项记入后续周期承诺。
      </div>
    `;
  }

  function renderZkMap() {
    const el = document.getElementById("pt-zk-map");
    const list = CONSTRAINTS[state.activeStage] || [];
    const stageTitles = {
      F1: "F₁ 单槽计算", F2: "F₂ 月/年汇总", F3: "F₃ 电网与结算",
      F4: "F₄ 方程求解", F5: "F₅ 误差界与舍入", F6: "F₆ 统计披露", Faud: "F_aud 审计支线"
    };

    el.innerHTML = `
      <div class="inspector-header" style="margin-bottom:10px;">
        <div class="inspector-kicker">1 对 1 零知识算术化映射</div>
        <h3 class="inspector-title">${stageTitles[state.activeStage]} → ZK 约束（${list.length} 组）</h3>
        <div style="font-size:0.78rem;color:var(--ink-500);">明文步骤如何精准转化为零知识证明电路约束</div>
      </div>
      ${list.map(c => `
        <div class="zk-constraint-card">
          <div class="zk-constraint-head">
            <span class="zk-id">${c.id}</span>
            <span class="zk-circuit-tag">${c.circuit}</span>
          </div>
          <div class="zk-constraint-title">${c.title}</div>
          <div class="zk-constraint-math">${c.math}</div>
          <div class="zk-constraint-desc">${c.desc}</div>
        </div>
      `).join("")}
    `;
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
