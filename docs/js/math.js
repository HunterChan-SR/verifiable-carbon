/* ==========================================================================
   离线 KaTeX 渲染与 SVG 数学下标/上标格式化辅助模块
   与 report_plan/figures/shared/notation.tex 保持宏定义完全一致
   ========================================================================== */
window.VC = window.VC || {};

window.VC.MATH = (function () {
  const MACROS = {
    "\\Em": "\\mathit{Em}",
    "\\EF": "\\mathit{EF}",
    "\\FC": "\\mathit{FC}",
    "\\NCV": "\\mathit{NCV}",
    "\\CC": "\\mathit{CC}",
    "\\OF": "\\mathit{OF}",
    "\\imp": "\\mathrm{imp}",
    "\\slotfields": "\\mathbf{z}",
    "\\nodeflows": "\\mathbf{F}^{\\mathrm{node}}",
    "\\pubtable": "\\mathcal{T}_{\\mathrm{pub}}",
    "\\rosterdigest": "h_R",
    "\\capdigest": "h_{\\mathrm{cap}}",
    "\\pkgmanifest": "M_{\\mathrm{pkg}}",
    "\\pkgdigest": "h_{\\mathrm{pkg}}",
    "\\bytehash": "\\mathsf{H}_{\\mathrm{B}}",
    "\\reporthash": "\\mathsf{H}_{\\mathrm{rep}}",
    "\\pedcommit": "\\mathsf{Com}_{\\sigma}",
    "\\pedopen": "\\mathsf{VerifyOpen}_{\\sigma}",
    "\\siggen": "\\mathsf{KeyGen}",
    "\\sigsign": "\\mathsf{Sign}",
    "\\sigverify": "\\mathsf{VerifySig}",
    "\\zkprove": "\\mathsf{Prove}",
    "\\zkverify": "\\mathsf{VerifyZK}",
    "\\verifyinc": "\\mathsf{VerifyIncl}",
    "\\verifycons": "\\mathsf{VerifyCons}",
    "\\receiptroot": "r^{\\mathrm{rcp}}",
    "\\receiptpath": "\\mathcal{P}^{\\mathrm{rcp}}",
    "\\probsalt": "s^{\\pi}",
    "\\listdigest": "h^{\\mathrm{sel}}",
    "\\annualpub": "\\mathsf{x}_{\\mathrm{yr}}",
    "\\witnesscm": "\\mathsf{cm}(#1)",
    "\\policytuple": "(\\kappa,\\eta_{\\mathrm{prot}},\\eta_{\\mathrm{rel}})",
    "\\signedobj": "\\langle #2 \\rangle_{#1}",
    "\\orgsk": "\\mathsf{sk}_{#1}",
    "\\orgpk": "\\mathsf{pk}_{#1}",
    "\\orgsig": "\\mathsf{sig}_{#1}(#2)",
    "\\regentry": "(\\mathit{id},\\mathit{org},a,\\mathit{mask},\\mathit{cap},m_0,m_1)",
    "\\round": "\\mathrm{round}"
  };

  function tex(expr, displayMode) {
    if (typeof window.katex === "undefined") {
      return `<code>${expr}</code>`;
    }
    return window.katex.renderToString(expr, {
      displayMode: !!displayMode,
      throwOnError: false,
      strict: false,
      macros: Object.assign({}, MACROS)
    });
  }

  function typeset(el) {
    if (!el || typeof window.renderMathInElement !== "function") return;
    window.renderMathInElement(el, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false }
      ],
      throwOnError: false,
      strict: false,
      macros: Object.assign({}, MACROS)
    });
  }

  function escapeXml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 将带 _{...} / ^{...} 的简写表达式转为标准 SVG <tspan> 排版（绝不出现原始 _ 或 ^）
  function svgLabel(raw) {
    const str = String(raw);
    const re = /([_^])(\{[^}]+\}|[A-Za-z0-9\u4e00-\u9fff\u0370-\u03ff★⋆*′']+)/g;
    let out = "";
    let last = 0;
    let m;
    while ((m = re.exec(str)) !== null) {
      if (m.index > last) out += escapeXml(str.slice(last, m.index));
      const kind = m[1];
      let inner = m[2];
      if (inner.startsWith("{") && inner.endsWith("}")) inner = inner.slice(1, -1);
      if (kind === "_") {
        out += `<tspan baseline-shift="sub" font-size="74%">${escapeXml(inner)}</tspan>`;
      } else {
        out += `<tspan baseline-shift="super" font-size="74%">${escapeXml(inner)}</tspan>`;
      }
      last = re.lastIndex;
    }
    if (last < str.length) out += escapeXml(str.slice(last));
    return out;
  }

  return { tex, typeset, svgLabel, MACROS };
})();
