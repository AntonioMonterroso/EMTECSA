"use strict";
window.EMT_DETALLE = (() => {
  const S = () => window.EMT_SIMB;
  const F = "Arial, Helvetica, sans-serif";
  const N = "#111";
  const x2 = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const may = s => String(s == null ? "" : s).toUpperCase();
  const fmt = n => { let s = (Math.round(n * 1000) / 1000).toFixed(3); if (s.endsWith("0")) s = s.slice(0, -1); return s; };
  const ln = (a, b, c, d, w = 1, o = "") => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${N}" stroke-width="${w}" ${o}/>`;
  const tx = (x, y, t, o = {}) => `<text x="${x}" y="${y}" font-size="${o.f || 10}" font-family="${F}" ${o.b ? 'font-weight="700"' : ""} ${o.a ? `text-anchor="${o.a}"` : ""} ${o.r != null ? `transform="rotate(${o.r} ${x} ${y})"` : ""} fill="${N}">${x2(t)}</text>`;
  const pa = (d, w = 1, f = "none") => `<path d="${d}" fill="${f}" stroke="${N}" stroke-width="${w}" stroke-linejoin="round"/>`;

  const CAMPOS = [
    ["estructura", "Estructura"], ["altura", "Altura del poste (m)"], ["kva", "Capacidad (kVA)"], ["primario", "Primario"], ["secundario", "Secundario"],
    ["conductor", "Línea de media tensión"], ["acometida", "Acometida"], ["medidor", "Medidor"], ["proteccion", "Protección principal"],
    ["bajada", "Bajada a tierra"], ["tierraBt", "Tierra de la protección"], ["varillas", "Varillas de tierra"]
  ];

  let cfgC = null;
  async function preparar() { try { cfgC = await window.EMT_DATOS.ajustesConteo(); } catch (e) { cfgC = null; } }
  const trafo = d => (d.elementos || []).find(e => e.s === "trafo_pr");
  const hay = d => !!trafo(d);
  const ver = (d, mc) => hay(d) && mc.verDetalles !== false;

  function posDe(d, e) {
    const r = d.ref;
    if (e.utm && e.utm.e != null && e.utm.n != null && r) return [Number(e.utm.e) - r.e, r.n - Number(e.utm.n)];
    return [e.x, e.y];
  }
  function alturaPoste(d, t) {
    const [tx0, ty0] = posDe(d, t);
    const c = (d.elementos || []).filter(e => /^poste\d/.test(e.s)).map(e => { const [x, y] = posDe(d, e); return [e, Math.hypot(x - tx0, y - ty0)]; }).sort((a, b) => a[1] - b[1])[0];
    if (!c || c[1] > 15) return 12;
    const p = S().P[c[0].s], m = p && /(\d+(?:[.,]\d+)?)\s*m\b/.exec(p.n);
    return m ? Number(m[1].replace(",", ".")) : 12;
  }

  function auto(d, mc) {
    const t = trafo(d) || {};
    const o = cfgC ? window.EMT_DATOS.opcionesConteo(d, cfgC, mc) : { calibre: (d.conteo || {}).calibre || "4/0 ACSR", triplex: (d.conteo || {}).triplex || "1/0" };
    const kv = String(mc.tension || "13.8 kV").replace(/\s*kv\s*$/i, "").trim() || "13.8";
    const cal = String(o.calibre || "4/0 ACSR"), num = (/[\d/]+/.exec(cal) || ["4/0"])[0];
    return {
      estructura: "1F Tipo VI", altura: String(alturaPoste(d, t)), kva: t.kva ? String(t.kva) : "", primario: `${kv} kV`, secundario: "120/240V",
      conductor: `2 ACSR ${num}`, acometida: `Triplex aluminio No. ${o.triplex || "1/0"}`, medidor: "CI-200 7 terminales", proteccion: "Breaker de 2 x 125 A.",
      bajada: "Conductor de cobre No. 2", tierraBt: "Cable de cobre No. 4", varillas: "5/8 X 8'"
    };
  }
  function valores(d, mc) {
    const a = auto(d, mc), dt = mc.dt || {};
    const v = { ...a };
    Object.keys(a).forEach(k => { if (dt[k] != null && String(dt[k]).trim() !== "") v[k] = String(dt[k]).trim(); });
    return v;
  }
  const kvTxt = v => may(v.primario).replace(/\s*KV\.?$/, "") + " KV";

  function estructura(v) {
    const h = Math.max(4, Number(String(v.altura).replace(",", ".")) || 12);
    const ent = h * 0.1 + 0.6, mid = Math.max(0.5, h - 0.405 - 1.545 - ent);
    const cx = 200, Y = [0, 43, 170, 425, 520];
    const xl = y => cx - 9 - 9 * y / 520, xr = y => cx + 9 + 9 * y / 520;
    let s = "";
    s += pa(`M${xl(0)} 0 L${xr(0)} 0 L${xr(339)} 339 M${xl(0)} 0 L${xl(339)} 339`, 1.1);
    s += pa(`M${xl(339)} 339 C${xl(339) + 7} 331 ${cx - 2} 347 ${cx} 339 C${cx + 2} 331 ${xr(339) - 7} 347 ${xr(339)} 339`, 1);
    s += pa(`M${xl(353)} 353 C${xl(353) + 7} 345 ${cx - 2} 361 ${cx} 353 C${cx + 2} 345 ${xr(353) - 7} 361 ${xr(353)} 353`, 1);
    s += pa(`M${xl(353)} 353 L${xl(520)} 520 L${xr(520)} 520 L${xr(353)} 353`, 1.1);
    s += ln(cx, -4, cx, 336, 0.35) + ln(cx, 356, cx, 524, 0.35);
    s += ln(cx - 30, 20, xl(20), 20, 1.4) + `<rect x="${cx - 30}" y="17" width="4" height="6" fill="${N}"/>`;
    for (let i = 0; i < 8; i++) s += ln(cx + 14 + i * 4, 13, cx + 14 + i * 4, 27, 2.2);
    s += ln(xr(20), 20, cx + 46, 20, 1.2) + `<ellipse cx="${cx + 56}" cy="20" rx="6" ry="3" fill="none" stroke="${N}" stroke-width="0.9"/>` + ln(cx + 62, 20, cx + 175, 20, 1.3);
    s += `<rect x="${cx + 88}" y="20" width="5" height="5" fill="none" stroke="${N}" stroke-width="0.8"/>` + pa(`M${cx + 90} 25 C${cx + 92} 45 ${cx + 74} 56 ${cx + 64} 70`, 1.1);
    s += pa(`M${cx + 58} 82 L${cx + 61} 70 L${cx + 67} 70 L${cx + 70} 82 Z`, 0.9, N);
    s += pa(`M${cx + 30} 92 Q${cx + 49} 78 ${cx + 72} 92`, 1);
    s += `<rect x="${cx + 30}" y="92" width="42" height="60" fill="#fff" stroke="${N}" stroke-width="1.1"/>`;
    s += `<rect x="${xr(100)}" y="100" width="${cx + 30 - xr(100)}" height="6" fill="none" stroke="${N}" stroke-width="0.8"/><rect x="${xr(130)}" y="130" width="${cx + 30 - xr(130)}" height="6" fill="none" stroke="${N}" stroke-width="0.8"/>`;
    s += `<circle cx="${cx + 56}" cy="104" r="1.8" fill="none" stroke="${N}" stroke-width="0.8"/><circle cx="${cx + 63}" cy="104" r="1.8" fill="none" stroke="${N}" stroke-width="0.8"/>`;
    s += pa(`M${cx + 56} 106 L${cx + 44} 198`, 1) + pa(`M${cx + 63} 106 C${cx + 61} 150 ${cx + 52} 180 ${cx + 48} 198`, 1) + pa(`M${cx + 72} 140 C${cx + 76} 170 ${cx + 64} 196 ${cx + 50} 202`, 0.9);
    s += `<rect x="${xr(194)}" y="194" width="${cx + 46 - xr(194)}" height="14" fill="none" stroke="${N}" stroke-width="1.6"/><rect x="${cx + 26}" y="190" width="7" height="22" fill="#fff" stroke="${N}" stroke-width="0.8"/><rect x="${cx + 35}" y="190" width="7" height="22" fill="#fff" stroke="${N}" stroke-width="0.8"/>`;
    s += pa(`M${cx + 30} 150 C${cx + 22} 166 ${xr(185) + 2} 178 ${xr(196) + 1} 198`, 0.9);
    s += pa(`M${xr(208) + 2} 208 L${cx + 46} 234`, 0.6) + tx(cx + 48, 238, may(v.bajada), { f: 8 });
    const yg = Y[3];
    s += pa(`M60 ${yg - 3} L80 ${yg - 3} L82 ${yg + 1} L125 ${yg + 1} L127 ${yg - 3} L${xl(yg)} ${yg - 3}`, 3.4) + pa(`M${xr(yg)} ${yg - 3} L270 ${yg - 3} L272 ${yg + 1} L330 ${yg + 1}`, 3.4);
    [[92, 5, [44, 62, 30, 52, 40]], [134, 4, [38, 26, 48, 30]], [256, 5, [40, 56, 28, 50, 36]], [296, 4, [30, 46, 24, 40]]].forEach(([x0, n, lens]) => { for (let i = 0; i < n; i++) s += ln(x0 + i * 3.4, yg + 4, x0 + i * 3.4, yg + 4 + lens[i], 0.5); });
    s += ln(cx + 3, 404, cx + 3, 414, 0.8) + ln(cx - 1, 404, cx + 7, 404, 0.8) + ln(cx + 3, 414, cx + 30, 450, 0.7);
    s += ln(88, 452, 300, 452, 0.8) + `<rect x="${cx + 28}" y="449" width="6" height="6" fill="#fff" stroke="${N}" stroke-width="0.8"/><circle cx="88" cy="452" r="1.6" fill="#fff" stroke="${N}" stroke-width="0.7"/><circle cx="300" cy="452" r="1.6" fill="#fff" stroke="${N}" stroke-width="0.7"/>`;
    s += ln(88, 454, 88, 552, 1.3) + ln(300, 454, 300, 552, 1.3);
    s += pa(`M${cx + 60} 398 Q${cx + 38} 410 ${cx + 31} 447`, 0.6) + tx(cx + 50, 393, "CONECTOR DE COBRE", { f: 8 });
    s += pa(`M90 540 Q140 536 158 578`, 0.6) + pa(`M298 540 Q262 532 246 578`, 0.6) + tx(cx, 590, `VARILLAS DE COBRE DE ${may(v.varillas)}`, { f: 8, a: "middle" });
    s += ln(30, 0, 30, 520, 0.6) + ln(62, 0, 62, 520, 0.6);
    [[22, 0, 135], [55, 43, 104], [55, 170, 104], [55, 425, 75], [22, 520, 135]].forEach(([a, y, b]) => { s += ln(a, y, b, y, 0.45); });
    [[30, 0], [30, 520], ...Y.map(y => [62, y])].forEach(([x, y]) => { s += ln(x, y - 4, x, y + 4, 3.2, 'stroke-linecap="round"'); });
    s += tx(24, 260, fmt(h), { f: 11, b: true, a: "middle", r: -90 });
    [fmt(0.405), fmt(1.545), fmt(mid), fmt(ent)].forEach((t, i) => { s += tx(56, (Y[i] + Y[i + 1]) / 2, t, { f: 10, b: true, a: "middle", r: -90 }); });
    s += tx(0, 628, `ESTRUCTURA ${may(v.estructura)} + BANCO`, { f: 17, b: true }) + tx(0, 649, "DE TRANSFORMACIÓN", { f: 17, b: true }) + tx(0, 670, "+ DETALLE DE TIERRA FÍSICA", { f: 17, b: true });
    s += ln(0, 679, 300, 679, 2.6) + ln(0, 684, 300, 684, 0.6);
    return s;
  }

  function tierra(x, y, w = 1) { return ln(x, y, x, y + 8, w) + ln(x - 7, y + 8, x + 7, y + 8, w) + ln(x - 4.5, y + 11, x + 4.5, y + 11, w) + ln(x - 2, y + 14, x + 2, y + 14, w); }
  const flecha = (x, y1, y2) => ln(x, y1, x, y2, 0.9) + pa(`M${x - 4} ${y2 + (y2 > y1 ? -8 : 8)} L${x} ${y2} L${x + 4} ${y2 + (y2 > y1 ? -8 : 8)}`, 0.9);

  function unifilar(v) {
    const kv = kvTxt(v);
    let s = ln(165, 22, 165, 400, 5);
    s += pa("M135 75 L165 103 L195 72", 2.2) + pa("M80 95 C 90 70, 105 110, 115 82 C 120 70, 124 74, 128 76", 0.8) + pa("M121 70 L131 77 L120 80 Z", 0.8, N);
    s += tx(56, 92, `L. M. T. ${kv}.`, { f: 13, b: true, r: 90 }) + tx(38, 92, `MONOFÁSICA EXISTENTE`, { f: 13, b: true, r: 90 });
    s += pa("M200 160 L232 190 L200 222", 2.4) + ln(165, 190, 548, 190, 2.2);
    s += tx(310, 184, `L. M. T. 1F ${kv}`, { f: 14, b: true }) + tx(316, 207, "PROYECTADA", { f: 14, b: true }) + tx(310, 228, may(v.conductor), { f: 14, b: true });
    s += tierra(517, 190, 1.4) + flecha(517, 275, 214) + tx(418, 298, may(`Bajada a tierra física`), { f: 17, b: true });
    s += `<circle cx="576" cy="190" r="28" fill="none" stroke="${N}" stroke-width="2.4"/><circle cx="610" cy="190" r="28" fill="none" stroke="${N}" stroke-width="2.4"/>`;
    s += tx(593, 118, v.kva ? `1x${v.kva} KVA` : "TRANSFORMADOR", { f: 21, b: true, a: "middle" }) + tx(600, 145, "PROYECTADO", { f: 21, b: true, a: "middle" }) + tx(594, 242, may(v.secundario), { f: 21, b: true, a: "middle" });
    s += ln(638, 190, 760, 190, 2.2) + tx(694, 183, "ACOMETIDA", { f: 14, b: true, a: "middle" }) + tx(694, 205, "AÉREA", { f: 14, b: true, a: "middle" });
    s += `<rect x="760" y="174" width="40" height="18" fill="#fff" stroke="${N}" stroke-width="1.2"/>` + pa("M760 192 A20 20 0 0 0 800 192", 1.2);
    s += flecha(780, 115, 150) + tx(780, 84, "Medición directa BT", { f: 14, b: true, a: "middle" }) + tx(780, 105, "con demanda", { f: 14, b: true, a: "middle" }) + tx(780, 248, v.medidor, { f: 14, b: true, a: "middle" });
    s += ln(800, 190, 918, 190, 2.2) + ln(932, 190, 965, 190, 2.2) + tx(868, 182, "TRIPLEX", { f: 14, b: true, a: "middle" }) + tx(880, 203, may(v.acometida.replace(/^triplex\s*/i, "")), { f: 14, b: true, a: "middle" });
    s += `<rect x="965" y="165" width="45" height="43" fill="#fff" stroke="${N}" stroke-width="1.2"/>` + pa("M978 192 A10 10 0 0 1 998 192", 1.2) + `<circle cx="979" cy="194" r="2" fill="#fff" stroke="${N}" stroke-width="1"/><circle cx="997" cy="194" r="2" fill="#fff" stroke="${N}" stroke-width="1"/>`;
    s += flecha(993, 120, 156) + tx(920, 92, "Protección principal", { f: 14, b: true }) + tx(920, 114, v.proteccion, { f: 14, b: true });
    s += ln(968, 208, 968, 232, 1.2) + tierra(968, 232, 1.2) + tx(965, 274, may(v.tierraBt), { f: 14, b: true });
    s += tx(172, 495, "DIAGRAMA UNIFILAR", { f: 40, b: true }) + ln(172, 508, 995, 508, 1.2);
    return s;
  }

  function rizos(x0, x1, y, n, arriba) {
    const w = (x1 - x0) / n; let d = `M${x0} ${y}`;
    for (let i = 0; i < n; i++) d += ` a${w / 2} ${w / 2} 0 0 ${arriba ? 1 : 0} ${w} 0`;
    return pa(d, 1.6);
  }
  const salto = (x, y) => pa(`M${x} ${y - 7} a7 7 0 0 1 0 14`, 1.6);
  const punto = (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="${N}"/>`;
  const borne = (x, y) => `<rect x="${x - 8}" y="${y - 4}" width="16" height="8" fill="#fff" stroke="${N}" stroke-width="1.6"/>`;

  function conexion(v) {
    let s = ln(170, 335, 750, 335, 4) + ln(170, 373, 750, 373, 4);
    s += tx(787, 320, "PRIMARIO", { f: 24, b: true }) + tx(790, 352, kvTxt(v), { f: 24, b: true });
    s += ln(410, 373, 410, 422, 1.8) + ln(470, 335, 470, 422, 1.8) + punto(410, 373) + punto(470, 335);
    s += `<circle cx="440" cy="503" r="77" fill="none" stroke="${N}" stroke-width="2"/>`;
    s += borne(410, 426) + borne(470, 426) + tx(421, 413, "H₁", { f: 11 }) + tx(480, 413, "H₂", { f: 11 });
    s += ln(410, 430, 410, 470, 1.6) + ln(470, 430, 470, 470, 1.6) + rizos(410, 470, 470, 4, false);
    s += rizos(404, 440, 537, 2, true) + rizos(440, 478, 537, 2, true) + ln(432, 552, 448, 540, 1.4) + ln(432, 540, 448, 552, 1.4);
    s += ln(404, 537, 404, 575, 1.6) + ln(478, 537, 478, 575, 1.6) + ln(440, 545, 440, 575, 1.6);
    s += borne(403, 579) + borne(440, 579) + borne(478, 579) + tx(413, 593, "X₃", { f: 11 }) + tx(450, 593, "X₂", { f: 11 }) + tx(487, 593, "X₁", { f: 11 });
    s += ln(170, 663, 750, 663, 1.4) + ln(170, 688, 750, 688, 1.4) + ln(170, 713, 750, 713, 1.4);
    s += ln(404, 583, 404, 663, 1.6) + punto(404, 663) + ln(478, 583, 478, 688, 1.6) + punto(478, 688);
    s += ln(440, 583, 440, 656, 1.6) + salto(440, 663) + ln(440, 670, 440, 681, 1.6) + salto(440, 688) + ln(440, 695, 440, 736, 1.6) + punto(440, 713) + tierra(440, 736, 1.6);
    s += tx(785, 674, "SECUNDARIO", { f: 24, b: true }) + tx(785, 706, may(v.secundario), { f: 24, b: true });
    s += tx(140, 820, "DIAGRAMA CONEXIÓN", { f: 52, b: true }) + ln(137, 828, 943, 828, 6) + ln(137, 838, 943, 838, 1.4) + tx(803, 852, "SIN ESCALA", { f: 13, b: true });
    return s;
  }

  function svg(d, mc) {
    const v = valores(d, mc);
    return `<g data-detalles="1"><g transform="translate(44 44) scale(0.86)">${estructura(v)}</g><g transform="translate(400 30) scale(0.62)">${unifilar(v)}</g><g transform="translate(${566 - 130 * 0.48} ${372 - 290 * 0.48}) scale(0.48)">${conexion(v)}</g></g>`;
  }

  return { preparar, hay, ver, auto, valores, svg, CAMPOS };
})();
