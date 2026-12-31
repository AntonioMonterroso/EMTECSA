"use strict";
window.EMT_PLANOS = (() => {
  const D = window.EMT_DATOS;
  const A = () => window.EMT_APP;
  const S = window.EMT_SIMB;
  const W = 1224, H = 792;
  const FUENTE = "Arial, Helvetica, sans-serif";
  const LINEAS_PALETA = [["mt3f", "3F media tensión"], ["mt2f", "2F media tensión"], ["mt1f", "1F media tensión"], ["bt", "Baja tensión"], ["triplex", "Triplex No. 2"], ["at69", "Alta tensión 69 kV"], ["cerco", "Cerco o lindero"], ["zanjon", "Zanjón o quebrada"], ["camino", "Camino"]];
  const HERR = [["mover", "Mover", "map"], ["simbolo", "Símbolo", "plus"], ["linea", "Línea", "cable"], ["texto", "Texto", "pen"]];
  const MES = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
  let est = { herr: "mover", simbolo: "poste9_pr", linea: { t: "mt1f", e: "proyectado" }, sel: null, desde: null, unir: true, ult: null };
  const MOVIL = "(max-width: 760px), (max-height: 500px) and (pointer: coarse)";
  const esPoste = s => /^(poste|tubo|caja_deriv)/.test(s);
  const TRAZO = {
    deshacer: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    todo: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    gps: '<path d="M2 12h3M19 12h3M12 2v3M12 19v3"/><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/>',
    mas: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>'
  };
  const tr = (n, w = 20) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZO[n]}</svg>`;
  function aUTM(lat, lng, zonaFija) {
    const zona = zonaFija || Math.floor((lng + 180) / 6) + 1, a = 6378137, f = 1 / 298.257223563, k0 = 0.9996, e2 = f * (2 - f), ep = e2 / (1 - e2);
    const g = Math.PI / 180, fi = lat * g, dl = (lng - ((zona - 1) * 6 - 180 + 3)) * g, sn = Math.sin(fi), cs = Math.cos(fi), t = Math.tan(fi) ** 2, c = ep * cs * cs, A1 = cs * dl, N = a / Math.sqrt(1 - e2 * sn * sn);
    const M = a * ((1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256) * fi - (3 * e2 / 8 + 3 * e2 ** 2 / 32 + 45 * e2 ** 3 / 1024) * Math.sin(2 * fi) + (15 * e2 ** 2 / 256 + 45 * e2 ** 3 / 1024) * Math.sin(4 * fi) - (35 * e2 ** 3 / 3072) * Math.sin(6 * fi));
    const e = k0 * N * (A1 + (1 - t + c) * A1 ** 3 / 6 + (5 - 18 * t + t * t + 72 * c - 58 * ep) * A1 ** 5 / 120) + 500000;
    const n = k0 * (M + N * Math.tan(fi) * (A1 * A1 / 2 + (5 - t + 9 * c + 4 * c * c) * A1 ** 4 / 24 + (61 - 58 * t + t * t + 600 * c - 330 * ep) * A1 ** 6 / 720)) + (lat < 0 ? 10000000 : 0);
    return { z: `${zona} ${"CDEFGHJKLMNPQRSTUVWX"[Math.max(0, Math.min(19, Math.floor((lat + 80) / 8)))]}`, e: Math.round(e), n: Math.round(n) };
  }
  const x2 = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const n2 = n => (Math.round(n * 100) / 100).toFixed(2);

  const ref = d => d.ref || null;
  function pos(d, e) { const r = ref(d); if (e.utm && e.utm.e != null && e.utm.n != null && r) return [Number(e.utm.e) - r.e, r.n - Number(e.utm.n)]; return [e.x, e.y]; }
  const porId = d => Object.fromEntries(d.elementos.map(e => [e.id, e]));
  const metros = (d, l, m) => { const a = m[l.a], b = m[l.b]; if (!a || !b) return 0; const [ax, ay] = pos(d, a), [bx, by] = pos(d, b); return Math.hypot(bx - ax, by - ay); };
  const colorEl = e => { const p = S.P[e.s]; return p && p.e === "proyectado" ? S.ROJO : S.NEGRO; };

  function lineasEtiqueta(e) {
    const l = [];
    if (e.cod) l.push([e.cod, colorEl(e)]);
    String(e.det || "").split("\n").map(t => t.trim()).filter(Boolean).forEach(t => l.push([t, colorEl(e)]));
    if (e.verUtm && e.utm && e.utm.e != null) { l.push([`${e.utm.z || "15 P"} ${String(e.utm.e).padStart(7, "0")}`, S.NEGRO]); l.push([`UTM ${e.utm.n}`, S.NEGRO]); }
    return l;
  }

  function dibujo(d, op = {}) {
    const k = d.k || 0.25, m = porId(d), fs = 7 * k;
    let s = "";
    d.lineas.forEach(l => {
      const a = m[l.a], b = m[l.b]; if (!a || !b) return;
      const [ax, ay] = pos(d, a), [bx, by] = pos(d, b);
      s += `<g data-ln="${l.id}" class="${op.sel === "l" + l.id ? "sel" : ""}"><g transform="scale(${k})">${S.trazo(l.t, l.e, ax / k, ay / k, bx / k, by / k, op.sel === "l" + l.id ? 2.6 : 1.3)}</g>`;
      if (op.editor) s += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="transparent" stroke-width="${8 * k}"/>`;
      if (l.verM !== false && S.L[l.t] && !S.L[l.t].color) {
        const txt = l.m ? l.m : n2(Math.hypot(bx - ax, by - ay));
        const mx = (ax + bx) / 2, my = (ay + by) / 2, ang = Math.atan2(by - ay, bx - ax) * 180 / Math.PI, rot = ang > 90 || ang < -90 ? ang + 180 : ang;
        s += `<text x="${mx}" y="${my - 2.2 * k}" font-size="${fs * 1.35}" font-family="${FUENTE}" fill="${S.colorLinea(l.t, l.e)}" text-anchor="middle" transform="rotate(${rot.toFixed(1)} ${mx} ${my})">${x2(txt)}</text>`;
      }
      s += "</g>";
    });
    d.elementos.forEach(e => {
      const [x, y] = pos(d, e);
      const sel = op.sel === "e" + e.id, desde = op.desde === e.id;
      if (e.s === "punto") { if (op.editor) s += `<g data-el="${e.id}"><circle cx="${x}" cy="${y}" r="${(sel || desde ? 3 : 2) * k}" fill="${sel || desde ? "#2F6FED" : "#8F98A3"}"/><circle cx="${x}" cy="${y}" r="${8 * k}" fill="transparent"/></g>`; return; }
      const p = S.P[e.s]; if (!p) return;
      s += `<g data-el="${e.id}" class="${sel ? "sel" : ""}">${sel || desde ? `<circle cx="${x}" cy="${y}" r="${13 * k}" fill="${desde ? "rgba(47,111,237,.18)" : "rgba(200,169,106,.25)"}"/>` : ""}<g transform="translate(${x} ${y}) rotate(${e.rot || 0}) scale(${k})">${p.svg()}</g>${op.editor ? `<circle cx="${x}" cy="${y}" r="${12 * k}" fill="transparent"/>` : ""}</g>`;
      const et = lineasEtiqueta(e);
      if (et.length) {
        const dx = e.eti ? e.eti.dx : 16 * k, dy = e.eti ? e.eti.dy : -16 * k;
        const lx = x + dx, ly = y + dy, alto = fs * 1.25;
        const ancho = Math.max(...et.map(([t]) => t.length)) * fs * 0.6;
        const der = dx < 0;
        const tx = der ? lx - ancho : lx;
        s += `<g data-eti="${e.id}"><line x1="${x}" y1="${y}" x2="${lx}" y2="${ly}" stroke="${S.NEGRO}" stroke-width="${0.5 * k}"/><line x1="${tx}" y1="${ly}" x2="${tx + ancho}" y2="${ly}" stroke="${S.NEGRO}" stroke-width="${0.5 * k}"/>`;
        et.forEach(([t, c], i) => { s += `<text x="${der ? lx : tx + ancho}" y="${ly + (i + 1) * alto}" font-size="${fs}" font-family="${FUENTE}" fill="${c}" text-anchor="end">${x2(t)}</text>`; });
        if (op.editor) s += `<rect x="${tx}" y="${ly}" width="${ancho}" height="${alto * et.length + fs * 0.4}" fill="transparent"/>`;
        s += "</g>";
      }
      if (e.num) s += `<g><circle cx="${x + 9 * k}" cy="${y + 14 * k}" r="${5 * k}" fill="none" stroke="${S.NEGRO}" stroke-width="${0.6 * k}"/><text x="${x + 9 * k}" y="${y + 16.4 * k}" font-size="${fs}" font-family="${FUENTE}" text-anchor="middle" fill="${S.NEGRO}">${x2(e.num)}</text></g>`;
    });
    d.textos.forEach(t => {
      const f = fs * (t.tam || 1);
      s += `<g data-tx="${t.id}" class="${op.sel === "t" + t.id ? "sel" : ""}">`;
      String(t.txt || "").split("\n").forEach((ln, i) => { s += `<text x="${t.x}" y="${t.y + i * f * 1.2}" font-size="${f}" font-family="${FUENTE}" fill="${t.c === "r" ? S.ROJO : S.NEGRO}">${x2(ln)}</text>`; });
      if (op.editor) s += `<rect x="${t.x}" y="${t.y - f}" width="${Math.max(4, String(t.txt || "").split("\n").reduce((a, z) => Math.max(a, z.length), 0) * f * 0.6)}" height="${String(t.txt || "").split("\n").length * f * 1.2}" fill="transparent"/>`;
      s += "</g>";
    });
    return s;
  }

  function limites(d) {
    const k = d.k || 0.25, pts = [];
    d.elementos.forEach(e => { const [x, y] = pos(d, e); pts.push([x - 14 * k, y - 14 * k], [x + 14 * k, y + 14 * k]); const et = lineasEtiqueta(e); if (et.length) { const dx = e.eti ? e.eti.dx : 16 * k, dy = e.eti ? e.eti.dy : -16 * k, ancho = Math.max(...et.map(([t]) => t.length)) * 7 * k * 0.6; pts.push([x + dx + (dx < 0 ? -ancho : ancho), y + dy + et.length * 7 * k * 1.25 + 2 * k]); } });
    d.textos.forEach(t => pts.push([t.x, t.y - 7 * k], [t.x + String(t.txt || "").length * 7 * k * 0.6 * (t.tam || 1), t.y + 7 * k]));
    if (!pts.length) return { x: -50, y: -35, w: 100, h: 70 };
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(10, Math.max(...xs) - x0), h = Math.max(8, Math.max(...ys) - y0);
    return { x: x0 - w * 0.12, y: y0 - h * 0.12, w: w * 1.24, h: h * 1.24 };
  }

  const coordTrafo = d => {
    const u = e => e.utm && e.utm.e != null && e.utm.n != null ? e.utm : null;
    const t = d.elementos.find(e => e.s === "trafo_pr" && u(e)) || d.elementos.find(e => /^trafo/.test(e.s) && u(e)) || d.elementos.find(e => e.s === "trafo_pr") || d.elementos.find(e => /^trafo/.test(e.s));
    if (!t) return ["", ""];
    let x = u(t);
    if (!x) { const [tx, ty] = pos(d, t); const c = d.elementos.filter(e => /^poste/.test(e.s) && u(e)).map(e => [e, Math.hypot(pos(d, e)[0] - tx, pos(d, e)[1] - ty)]).sort((a2, b2) => a2[1] - b2[1])[0]; if (c && c[1] < 8) x = u(c[0]); }
    return x ? [`${x.z || "15 P"} ${String(x.e).padStart(7, "0")}`, `UTM ${x.n}`] : ["", ""];
  };

  function machoteSVG(mc, d, logos) {
    const t = (x, y, s, v, o = {}) => `<text x="${x}" y="${y}" font-size="${o.f || 5.6}" font-family="${FUENTE}" ${o.b ? 'font-weight="700"' : ""} ${o.m ? 'text-anchor="middle"' : ""} fill="${o.c || "#111"}">${x2(String(v == null ? "" : v))}</text>`;
    const r = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#111" stroke-width="0.6"/>`;
    const l = (a, b, c, e) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${e}" stroke="#111" stroke-width="0.5"/>`;
    const Y = 654, Hm = 124;
    let s = `<g data-machote="1">${r(14, Y, W - 28, Hm)}`;
    s += r(14, Y, 236, Hm) + t(132, Y + 13, "", (mc.proyecto || "").toUpperCase(), { f: 7.6, m: true }) + l(14, Y + 18, 250, Y + 18);
    [["Nombre del solicitante:", mc.solicitante], ["Dirección del proyecto:", mc.direccion], ["Servicio solicitado:", mc.servicio]].forEach(([a, v], i) => { const yy = Y + 18 + i * 35.33; s += (i ? l(14, yy, 250, yy) : "") + t(17, yy + 20, "", a, { f: 5.6 }) + t(92, yy + 20, "", (v || "").toUpperCase(), { f: 6.2 }); });
    s += r(250, Y, 140, Hm) + t(320, Y + 13, "", "UBICACIÓN DE DISEÑO", { f: 7, m: true }) + l(250, Y + 18, 390, Y + 18) + l(310, Y + 18, 310, Y + Hm);
    [["COMUNIDAD", mc.comunidad], ["ALDEA", mc.aldea], ["MUNICIPIO", mc.municipio], ["DEPARTAMENTO", mc.departamento]].forEach(([a, v], i) => { const yy = Y + 18 + i * 26.5; s += (i ? l(250, yy, 390, yy) : "") + t(253, yy + 15, "", a, { f: 5.4 }) + t(313, yy + 15, "", (v || "").toUpperCase(), { f: 5.6 }); });
    s += r(390, Y, 170, Hm);
    if (logos && logos.emp) s += `<image href="${logos.emp}" x="404" y="${Y + 22}" width="142" height="${Hm - 44}" preserveAspectRatio="xMidYMid meet"/>`;
    s += r(560, Y, 14, Hm) + `<text x="569" y="${Y + Hm / 2}" font-size="5.4" font-family="${FUENTE}" text-anchor="middle" transform="rotate(-90 569 ${Y + Hm / 2})">MODIFICACIONES</text>`;
    s += r(574, Y, 216, Hm);
    const cols = [574, 592, 622, 712, 738, 764, 790], rh = Hm / 6;
    for (let i = 1; i < 6; i++) s += l(574, Y + i * rh, 790, Y + i * rh);
    cols.slice(1, -1).forEach(x => { s += l(x, Y, x, Y + Hm); });
    ["N°", "FECHA", "DESCRIPCIÓN", "DISEÑO", "REVISÓ", "APROBÓ"].forEach((h, i) => { s += t((cols[i] + cols[i + 1]) / 2, Y + Hm - 6, "", h, { f: 4.6, m: true }); });
    (mc.mods || []).slice(0, 5).forEach((m, i) => { const yy = Y + (4 - i) * rh + rh - 6; [m.n, m.fecha, m.desc, m.diseno, m.reviso, m.aprobo].forEach((v, j) => { s += t((cols[j] + cols[j + 1]) / 2, yy, "", (v || "").toUpperCase(), { f: 4.8, m: true }); }); });
    s += r(790, Y, 170, Hm) + l(875, Y, 875, Y + Hm);
    [["SOLICITÓ:", mc.solicito, "SUPERVISÓ:", mc.superviso], ["LEVANTÓ:", mc.levanto, "VERIFICÓ:", mc.verifico], ["DIBUJÓ:", mc.dibujo, "JEFE PROY.:", mc.jefe], ["", "", "APROBÓ:", mc.aprobo]].forEach(([a, v, b, w2], i) => { const yy = Y + i * (Hm / 4); s += (i ? l(790, yy, 960, yy) : "") + t(793, yy + 7, "", a, { f: 4.8 }) + t(832, yy + 21, "", (v || "").toUpperCase(), { f: 6.4, m: true }) + t(878, yy + 7, "", b, { f: 4.8 }) + t(917, yy + 21, "", (w2 || "").toUpperCase(), { f: 6.4, m: true }); });
    s += r(960, Y, 120, Hm);
    s += r(1080, Y, W - 14 - 1080, Hm);
    const [c1, c2] = coordTrafo(d);
    const fil = [["TENSIÓN DE PROYECTO:", mc.tension], ["COORDENADAS UTM TRANSFORMADOR", ""], ["FECHA:", mc.fecha], ["ESCALA:", mc.escala], ["FORMATO:", mc.formato]];
    fil.forEach(([a, v], i) => { const yy = Y + i * (Hm / 5); s += (i ? l(1080, yy, W - 14, yy) : "") + t(1083, yy + 9, "", a, { f: 4.8 }) + (i === 1 ? t(1090, yy + 19, "", c1, { f: 4.8 }) + t(1150, yy + 19, "", c2, { f: 4.8 }) : t(1135, yy + 19, "", (v || "").toUpperCase(), { f: 5.6 })); if (i === 3) s += t(1160, yy + 9, "", "DIMENSIONES:", { f: 4.8 }) + t(1190, yy + 19, "", (mc.dimensiones || "").toUpperCase(), { f: 5.2 }); });
    return s + "</g>";
  }

  function leyendaSVG() {
    const x = 1004, y = 138, w = 204, filas = S.LEYENDA.length, rh = 9.6, cab = 30;
    let s = `<g data-leyenda="1"><rect x="${x}" y="${y}" width="${w}" height="${cab + filas * rh}" fill="#fff" stroke="#111" stroke-width="0.6"/><text x="${x + w / 2}" y="${y + 13}" font-size="9" font-family="${FUENTE}" text-anchor="middle" text-decoration="underline">SIMBOLOGÍA</text><line x1="${x}" y1="${y + 18}" x2="${x + w}" y2="${y + 18}" stroke="#111" stroke-width="0.5"/><text x="${x + 22}" y="${y + 26}" font-size="4.6" font-family="${FUENTE}" text-anchor="middle">SÍMBOLO</text><text x="${x + 120}" y="${y + 26}" font-size="4.6" font-family="${FUENTE}" text-anchor="middle">DESCRIPCIÓN</text><line x1="${x + 44}" y1="${y + 18}" x2="${x + 44}" y2="${y + cab + filas * rh}" stroke="#111" stroke-width="0.5"/>`;
    S.LEYENDA.forEach((f, i) => { const yy = y + cab + i * rh; s += `<line x1="${x}" y1="${yy}" x2="${x + w}" y2="${yy}" stroke="#111" stroke-width="0.35"/><g transform="translate(${x + 22} ${yy + rh / 2}) scale(0.34)">${S.muestra(f, 90)}</g><text x="${x + 47}" y="${yy + rh / 2 + 1.7}" font-size="4.5" font-family="${FUENTE}">${x2(S.textoLeyenda(f))}</text>`; });
    return s + "</g>";
  }

  function marco() {
    let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><rect x="14" y="14" width="${W - 28}" height="${H - 28}" fill="none" stroke="#111" stroke-width="0.8"/>`;
    for (let i = 0; i <= 13; i++) { const xx = 14 + i * ((W - 28) / 13.4); s += `<text x="${xx + 2}" y="12" font-size="6" font-family="${FUENTE}">${i}</text><line x1="${xx}" y1="10" x2="${xx}" y2="14" stroke="#111" stroke-width="0.5"/>`; }
    "ABCDEFGHIJKLM".split("").forEach((c, i) => { const yy = 34 + i * 48; s += `<text x="5" y="${yy + 4}" font-size="6" font-family="${FUENTE}">${c}</text><line x1="10" y1="${yy}" x2="14" y2="${yy}" stroke="#111" stroke-width="0.5"/>`; });
    return s;
  }
  const DT = () => window.EMT_DETALLE;
  const deHoja = (mc, n, t) => t > 1 && (!mc.formato || /^\s*1\s*\/\s*1\s*$/.test(mc.formato)) ? { ...mc, formato: `${n}/${t}` } : mc;

  function hojaSVG(d, mc, logos) {
    const zx = 26, zy = 34, zw = 974, zh = 612;
    const b = limites(d);
    const esc = Math.min(zw / b.w, zh / b.h, 12 / (7 * (d.k || 0.25)));
    const ox = zx + (zw - b.w * esc) / 2 - b.x * esc, oy = zy + (zh - b.h * esc) / 2 - b.y * esc;
    let s = marco();
    s += `<svg x="${zx}" y="${zy}" width="${zw}" height="${zh}" viewBox="${(zx - ox) / esc} ${(zy - oy) / esc} ${zw / esc} ${zh / esc}" overflow="hidden">${dibujo(d)}</svg>`;
    s += `<g transform="translate(1170 72) scale(1.6)">${S.P.norte.svg()}</g>`;
    s += leyendaSVG();
    if (mc.verTitulo) s += `<g><path d="M48 600 A16 16 0 1 0 48 636" fill="none" stroke="#111" stroke-width="1.6"/><line x1="40" y1="618" x2="235" y2="618" stroke="#111" stroke-width="0.8"/><text x="52" y="614" font-size="15" font-family="${FUENTE}">${x2((mc.titulo || "PLANTA DE DISTRIBUCIÓN").toUpperCase())}</text><text x="60" y="632" font-size="9.5" font-family="${FUENTE}">${x2((mc.subtitulo || "PROYECTADO").toUpperCase())}</text><text x="240" y="626" font-size="4.6" font-family="${FUENTE}">ESCALA ${x2((mc.escala || "INDICADA").toUpperCase())}</text><rect x="240" y="629" width="30" height="2.4" fill="#111"/></g>`;
    s += machoteSVG(DT().ver(d, mc) ? deHoja(mc, 1, 2) : mc, d, logos);
    return s + "</svg>";
  }
  function hojaDetallesSVG(d, mc, logos) {
    return marco() + DT().svg(d, mc) + machoteSVG(deHoja(mc, 2, 2), d, logos) + "</svg>";
  }
  const hojas = (d, mc, logos) => [hojaSVG(d, mc, logos), ...(DT().ver(d, mc) ? [hojaDetallesSVG(d, mc, logos)] : [])];

  async function aDataUrl(url) {
    const r = await fetch(url); if (!r.ok) throw new Error("No se encontró un logo del plano.");
    const b = await r.blob();
    return new Promise((bien, mal) => { const fr = new FileReader(); fr.onload = () => bien(fr.result); fr.onerror = () => mal(new Error("No se pudo leer un logo.")); fr.readAsDataURL(b); });
  }
  async function logosDe(mc) {
    const out = {};
    try { out.emp = await aDataUrl("../logo/envolt-logo.svg"); } catch (e) {}
    return out;
  }

  async function planoBytes(d, mc, nombre) {
    await DT().preparar();
    const svgs = hojas(d, mc, await logosDe(mc));
    await window.EMT_PDF.base.preparar();
    const doc = await window.PDFLib.PDFDocument.create();
    doc.setTitle(nombre); doc.setCreator("Sistema EMVOLT");
    for (const svg of svgs) {
      const img = new Image();
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      await img.decode();
      const f = 2.6, cv = document.createElement("canvas");
      cv.width = W * f; cv.height = H * f;
      const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(img, 0, 0, cv.width, cv.height);
      const png = await new Promise(r => cv.toBlob(r, "image/png"));
      const pg = doc.addPage([W, H]);
      const im = await doc.embedPng(await png.arrayBuffer());
      pg.drawImage(im, { x: 0, y: 0, width: W, height: H });
    }
    return doc.save();
  }
  async function pdf(d, mc, nombre) { window.EMT_PDF.mostrar(await planoBytes(d, mc, nombre), nombre + ".pdf", nombre); }

  function machoteInicial(base) {
    const hoy = new Date();
    return { proyecto: "Proyecto introducción energía eléctrica", titulo: "Planta de distribución", subtitulo: "Proyectado", servicio: "120V", tension: "13.8 kV", fecha: `${MES[hoy.getMonth()]} ${hoy.getFullYear()}`, escala: "Indicada", dimensiones: "Mts.", formato: "1/1", levanto: "EMVOLT", mods: [], ...base };
  }

  async function datosBase(tipo, id) {
    if (tipo === "obra") {
      const o = await D.obra(id); if (!o) return null;
      const cli = await D.cliente(o.cliente_id), sitio = cli && cli.sitios.find(s => s.id === o.sitio_id);
      return { titulo: o.numero + (o.titulo ? " · " + o.titulo : ""), volver: `#/obras/${o.id}/plano`, cot: o.cotizacion_id, base: { solicitante: cli ? (cli.razon_social || cli.nombre) : "", direccion: sitio ? sitio.direccion || sitio.nombre : "", municipio: sitio ? sitio.municipio : "", departamento: sitio ? sitio.departamento : "", solicito: cli ? (cli.razon_social || cli.nombre) : "", dibujo: A().sesion().perfil.nombre } };
    }
    const c = await D.cotizacion(id); if (!c) return null;
    const cli = await D.cliente(c.cliente_id), sitio = cli && cli.sitios.find(s => s.id === c.sitio_id);
    return { titulo: c.numero + (c.titulo ? " · " + c.titulo : ""), volver: `#/cotizaciones/${c.id}`, base: { solicitante: cli ? (cli.razon_social || cli.nombre) : "", direccion: sitio ? sitio.direccion || sitio.nombre : "", municipio: sitio ? sitio.municipio : "", departamento: sitio ? sitio.departamento : "", solicito: cli ? (cli.razon_social || cli.nombre) : "", dibujo: A().sesion().perfil.nombre } };
  }

  async function miniatura(tipo, id) {
    const p = await D.plano(tipo, id);
    if (!p || !p.datos || !(p.datos.elementos || []).length) return "";
    return hojaSVG(p.datos, p.machote || {}, null).replace("<svg ", '<svg class="mini-plano" role="img" aria-label="Vista del plano" ');
  }

  async function vista(v, tipoR, idR) {
    const { $, esc, ico, aviso, modal, cerrarCapas } = A();
    const tipo = tipoR === "obra" ? "obra" : "cot", id = Number(idR);
    const info = await datosBase(tipo, id);
    if (!info) { v.innerHTML = `<div class="vacio"><h2>No se encontró</h2><a class="s-btn suave-b" href="#/hoy">Ir a Hoy</a></div>`; return; }
    let p = await D.plano(tipo, id);
    if (!p && tipo === "obra" && info.cot) { await D.copiarPlanoAObra(info.cot, id); p = await D.plano(tipo, id); }
    const d = p && p.datos && p.datos.elementos ? p.datos : D.planoVacio();
    const mc = machoteInicial({ ...info.base, ...((p && p.machote) || {}) });
    if (/energuate|eegsa|distribuidora/i.test(mc.solicito || "")) mc.solicito = mc.solicitante || "";
    const puede = D.puede(A().sesion().perfil, "editarPlano");
    const [catC, cfgC] = tipo === "cot" ? await Promise.all([D.catalogo(), D.ajustesConteo()]) : [null, null];
    await DT().preparar();
    est.sel = null; est.desde = null; est.ult = null;
    const mq = matchMedia(MOVIL);
    let movil = mq.matches;
    if (puede && movil && !d.elementos.length) est.herr = "simbolo";
    let vb = d.vista || null, guardando = null, buscaS = "";
    v.innerHTML = `
      <div class="cuerpo plano-v${movil ? " movil" : ""}">
        <a class="volver" href="${info.volver}">${ico("chev", 16, 2.2)}${esc(info.titulo)}</a>
        <div class="cab-v"><div><h1 class="t">Plano</h1><small class="pl-sub">${esc(info.titulo)}</small></div><div class="fila-b"><span class="guardado" data-pl-est>Todo guardado</span>${tipo === "cot" ? `<button class="s-btn suave-b" type="button" data-conteo-pl>${ico("calculadora", 15)}Conteo</button>` : ""}<button class="s-btn suave-b" type="button" data-hoja>${ico("eye", 15)}Ver la hoja</button><button class="e-btn e-btn-salida" type="button" data-pl-pdf>${ico("doc", 15)}PDF tabloide</button><button class="pl-mas" type="button" data-pl-mas aria-label="Más opciones del plano">${tr("mas", 22)}</button></div></div>
        ${puede ? `<div class="pl-herr" role="toolbar" aria-label="Herramientas">${HERR.map(([k, n, i]) => `<button type="button" data-herr="${k}" aria-pressed="${est.herr === k}">${ico(i, 16)}<span>${n}</span></button>`).join("")}<span class="esp"></span><button type="button" data-zoom="-1" aria-label="Alejar">−</button><button type="button" data-zoom="1" aria-label="Acercar">+</button><button type="button" data-encajar aria-label="Ver todo">${ico("layers", 16)}</button></div>` : `<div class="pl-herr" role="toolbar" aria-label="Acercar el plano"><span class="esp"></span><button type="button" data-zoom="-1" aria-label="Alejar">−</button><button type="button" data-zoom="1" aria-label="Acercar">+</button><button type="button" data-encajar aria-label="Ver todo">${ico("layers", 16)}</button></div>`}
        <div class="pl-ayuda" data-pl-ayuda></div>
        <div class="pl-lienzo"><svg data-lienzo xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg><div class="pl-norte" aria-hidden="true"><svg viewBox="-20 -20 40 40">${S.P.norte.svg()}</svg></div><div class="pl-mira" data-mira hidden aria-hidden="true"><svg viewBox="-30 -30 60 60" width="60" height="60"><circle r="13"/><path d="M0-28V-6M0 6V28M-28 0H-6M6 0H28"/></svg></div><div class="pl-flota">${puede ? `<button type="button" data-deshacer aria-label="Deshacer" disabled>${tr("deshacer")}</button>` : ""}<button type="button" data-zoom="1" aria-label="Acercar">+</button><button type="button" data-zoom="-1" aria-label="Alejar">−</button><button type="button" data-encajar aria-label="Ver todo el plano">${tr("todo")}</button></div></div>
        <div class="pl-panel" data-pl-panel></div>
        <div data-pl-props></div>
        <details class="caja plegable pl-mach" data-pl="machote" open><summary><span class="pl-t"><h2>Machote</h2><span class="suave">Sale abajo de cada hoja</span></span><span class="chev">${ico("chev", 16, 2.2)}</span></summary><div class="pl-cuerpo"><div class="pl-mach-x"><b>Datos del plano</b><button class="s-btn lleno chico" type="button" data-mach-cerrar>Listo</button></div><div class="mach-vista" data-mach-vista></div><div data-mach-form></div><div data-dt-form></div></div></details>
      </div>`;
    const svg = $("[data-lienzo]", v), props = $("[data-pl-props]", v), ayuda = $("[data-pl-ayuda]", v);
    const encajar = () => { const b = limites(d); const r = svg.getBoundingClientRect(); const asp = r.width / Math.max(1, r.height); let w = b.w, h = b.h; if (w / h < asp) w = h * asp; else h = w / asp; vb = { x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - h / 2, w, h }; };
    if (!vb) encajar();
    const foto = () => JSON.stringify([d.elementos, d.lineas, d.textos, d.sig, d.ref || null]);
    const pila = [];
    let previo = foto(), ultCambio = 0;
    const anotar = () => {
      const f = foto(); if (f === previo) return;
      const t = Date.now(), sigue = t - ultCambio < 900 && /^(input|textarea)$/i.test((document.activeElement || {}).tagName || "");
      if (!sigue || !pila.length) { pila.push(previo); if (pila.length > 60) pila.shift(); }
      previo = f; ultCambio = t; botonDeshacer();
    };
    const botonDeshacer = () => { const b = $("[data-deshacer]", v); if (b) b.disabled = !pila.length; };
    const deshacer = () => {
      if (!pila.length) return;
      previo = pila.pop(); const [el, ln, tx, sig, rf] = JSON.parse(previo);
      d.elementos = el; d.lineas = ln; d.textos = tx; d.sig = sig; if (rf) d.ref = rf; else delete d.ref;
      est.sel = null; est.desde = el.some(x => x.id === est.desde) ? est.desde : null; est.ult = null; ultCambio = 0;
      botonDeshacer(); marcar(); pintar(); pintarProps(); pintarPanel();
    };
    const marcar = () => {
      anotar();
      const s2 = $("[data-pl-est]", v); s2.textContent = "Guardando…"; s2.className = "guardado sin";
      clearTimeout(guardando);
      guardando = setTimeout(async () => { try { d.vista = vb; await D.guardarPlano(tipo, id, d, mc); s2.textContent = "Todo guardado"; s2.className = "guardado"; } catch (err) { s2.textContent = "No se guardó"; aviso(err.message, "mal"); } }, 700);
      pintarMach(); pintarDt();
    };
    A().guardia({ limpio: () => !guardando || $("[data-pl-est]", v).textContent === "Todo guardado" });
    const pintar = () => {
      svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
      const k = d.k || 0.25, paso = vb.w > 400 ? 50 : vb.w > 120 ? 10 : 5;
      let grid = "";
      for (let x = Math.floor(vb.x / paso) * paso; x < vb.x + vb.w; x += paso) grid += `<line x1="${x}" y1="${vb.y}" x2="${x}" y2="${vb.y + vb.h}" stroke="#E6EAEF" stroke-width="${vb.w / 900}"/>`;
      for (let y = Math.floor(vb.y / paso) * paso; y < vb.y + vb.h; y += paso) grid += `<line x1="${vb.x}" y1="${y}" x2="${vb.x + vb.w}" y2="${y}" stroke="#E6EAEF" stroke-width="${vb.w / 900}"/>`;
      svg.innerHTML = `<rect x="${vb.x}" y="${vb.y}" width="${vb.w}" height="${vb.h}" fill="#fff"/>${grid}${dibujo(d, { editor: true, sel: est.sel, desde: est.desde })}${guia()}`;
      pintarDist();
      const msg = { mover: "Toque un símbolo, una línea o un texto para editarlo. Arrastre para moverlo; arrastre el fondo para recorrer el plano.", simbolo: `Toque el plano para poner: <b>${esc(S.P[est.simbolo].n)}${S.P[est.simbolo].e ? " " + S.P[est.simbolo].e : ""}</b>. <button class="s-link" type="button" data-paleta>Cambiar símbolo</button>`, linea: `${est.desde ? "Ahora toque el poste donde termina" : "Toque el poste donde empieza"} la línea: <b>${esc(S.L[est.linea.t].n)} ${S.L[est.linea.t].color ? "" : est.linea.e}</b>. Tocar el fondo pone un punto de quiebre. <button class="s-link" type="button" data-paleta-l>Cambiar línea</button>`, texto: "Toque el plano donde va el texto." };
      ayuda.innerHTML = puede ? msg[est.herr] : "Vista del plano.";
    };
    const mundo = (cx, cy) => { const pt = svg.createSVGPoint(); pt.x = cx; pt.y = cy; const r = pt.matrixTransform(svg.getScreenCTM().inverse()); return [r.x, r.y]; };
    const nuevoId = () => d.sig++;
    const centro = () => [vb.x + vb.w / 2, vb.y + vb.h / 2];
    const ultimo = () => { const l = d.elementos.filter(e => esPoste(e.s)); return l.find(e => e.id === est.ult) || l[l.length - 1] || null; };
    const encadena = () => movil && puede && est.herr === "simbolo" && est.unir && esPoste(est.simbolo) && ultimo();
    const tramo = () => { const u = encadena(); if (!u) return null; const [ax, ay] = pos(d, u), [bx, by] = centro(); return { u, ax, ay, bx, by, m: Math.hypot(bx - ax, by - ay) }; };
    const guia = () => { const t = tramo(); return t ? `<line x1="${t.ax}" y1="${t.ay}" x2="${t.bx}" y2="${t.by}" stroke="#8A6A22" stroke-width="${vb.w / 220}" stroke-dasharray="${vb.w / 55} ${vb.w / 80}"/>` : ""; };
    const pintarDist = () => { const b = $("[data-dist] b", v), t = b && tramo(); if (t) b.textContent = `${n2(t.m)} m`; };
    const centrar = (x, y) => { vb = { ...vb, x: x - vb.w / 2, y: y - vb.h / 2 }; };
    const pintarPanel = () => {
      const box = $("[data-pl-panel]", v), mira = $("[data-mira]", v);
      const conMira = movil && puede && (est.herr === "simbolo" || est.herr === "texto");
      mira.hidden = !conMira;
      if (!movil) { box.innerHTML = ""; return; }
      if (!puede) { box.innerHTML = `<p class="pl-nota">Acerque con dos dedos. Arrastre para recorrer el plano.</p>`; return; }
      if (est.herr === "mover") { box.innerHTML = `<p class="pl-nota">${d.elementos.length ? "Toque un poste, una línea o un texto para editarlo." : "El plano está vacío. Toque Símbolo para empezar."}</p>`; return; }
      if (est.herr === "texto") { box.innerHTML = `<div class="pl-dos"><button class="s-btn lleno" type="button" data-poner>Poner texto aquí</button></div>`; return; }
      const L2 = S.L[est.linea.t], nomL = `${(LINEAS_PALETA.find(x => x[0] === est.linea.t) || [0, L2.n])[1]}${L2.color ? "" : " · " + est.linea.e}`;
      if (est.herr === "linea") {
        box.innerHTML = `<button class="pl-elige" type="button" data-paleta-l><svg viewBox="-24 -6 48 12" width="48" height="14" aria-hidden="true">${S.trazo(est.linea.t, est.linea.e, -22, 0, 22, 0)}</svg><span>${esc(nomL)}</span><em>Cambiar</em></button>
          <div class="pl-linea"><span>${est.desde ? "Toque el siguiente poste" : "Toque el poste donde empieza"}</span>${est.desde ? `<button class="s-btn suave-b" type="button" data-fin-linea>Terminar línea</button>` : ""}</div>`;
        return;
      }
      const P2 = S.P[est.simbolo], puedeUnir = esPoste(est.simbolo);
      box.innerHTML = `<button class="pl-elige" type="button" data-paleta>${S.icono(["p", est.simbolo], 44)}<span>${esc(P2.n)}${P2.e ? " · " + P2.e : ""}</span><em>Cambiar</em></button>
        ${puedeUnir ? `<div class="pl-unir"><button type="button" role="switch" aria-checked="${est.unir}" data-unir><i></i><span>Unir los postes</span></button>${encadena() ? `<button class="pl-dist" type="button" data-dist aria-label="Escribir los metros exactos"><b></b>${ico("pen", 13)}</button>` : ""}</div>` : ""}
        <div class="pl-dos"><button class="s-btn suave-b" type="button" data-gps>${tr("gps", 18)}Mi ubicación</button><button class="s-btn lleno" type="button" data-poner>Poner aquí</button></div>`;
      pintarDist();
    };
    const ponerSimbolo = (x, y, extra = {}) => {
      const n = { id: d.sig, s: est.simbolo, x, y, rot: 0, ...extra };
      const u = encadena();
      if (movil && esPoste(n.s)) {
        const [nx, ny] = pos(d, n), cerca2 = d.elementos.find(e => { if (!esPoste(e.s)) return false; const [ex, ey] = pos(d, e); return Math.hypot(ex - nx, ey - ny) < 0.5; });
        if (cerca2) { aviso(`Ahí ya está ${cerca2.cod || "un poste"}. Mueva el plano hasta el siguiente.`, "mal"); return null; }
      }
      nuevoId();
      if (/^poste/.test(n.s)) n.cod = `P-${String(d.elementos.filter(z => /^poste/.test(z.s)).length).padStart(2, "0")}`;
      d.elementos.push(n);
      if (u) d.lineas.push({ id: nuevoId(), t: est.linea.t, e: est.linea.e, a: u.id, b: n.id, verM: true });
      if (esPoste(n.s)) est.ult = n.id;
      est.sel = movil ? null : "e" + n.id;
      marcar(); pintar(); pintarProps(); pintarPanel();
      return n;
    };
    const ponerTexto = (x, y) => { const n = { id: nuevoId(), x, y, txt: "Texto", c: "n", tam: 1 }; d.textos.push(n); est.sel = "t" + n.id; props.classList.add("abierto"); marcar(); pintar(); pintarProps(); setTimeout(() => { const ta = props.querySelector('[data-t="txt"]'); ta && (ta.focus(), ta.select()); }, 30); };
    const metrosExactos = () => {
      const t = tramo(); if (!t) return;
      modal({ titulo: "Metros exactos", guardarTxt: "Poner poste", cuerpo: `<label class="f-campo">Distancia desde ${esc(t.u.cod || "el poste anterior")}<input name="m" inputmode="decimal" autocomplete="off" value="${n2(t.m)}"><small>El poste queda hacia donde apunta la mira, a esa distancia.</small></label>`,
        alAbrir: f => { const i = f.querySelector("input"); i.focus(); i.select(); },
        alGuardar: async f => {
          const m = Number(String(f.querySelector("input").value).replace(/,/g, "").trim());
          if (!(m > 0)) throw new Error("Escriba los metros, por ejemplo 42.50.");
          const ux = t.m > 0.01 ? (t.bx - t.ax) / t.m : 1, uy = t.m > 0.01 ? (t.by - t.ay) / t.m : 0, x = t.ax + ux * m, y = t.ay + uy * m;
          cerrarCapas(); centrar(x, y); ponerSimbolo(x, y);
        } });
    };
    const ponerConGPS = (b, destino) => {
      if (!navigator.geolocation) { aviso("Este teléfono no da la ubicación.", "mal"); return; }
      b.disabled = true; const antes = b.innerHTML; b.textContent = "Ubicando…";
      const fin = () => { b.disabled = false; b.innerHTML = antes; };
      navigator.geolocation.getCurrentPosition(g => {
        fin(); if (!svg.isConnected) return;
        const otro = d.elementos.find(e => e !== destino && e.utm && e.utm.e != null && e.utm.n != null), zona = otro ? parseInt(otro.utm.z, 10) || null : null;
        const utm = aUTM(g.coords.latitude, g.coords.longitude, zona), [cx, cy] = centro();
        const el = destino ? d.elementos.find(e => e.id === destino.id) : !d.ref ? d.elementos.find(e => { if (!esPoste(e.s)) return false; const [ex, ey] = pos(d, e); return Math.hypot(ex - cx, ey - cy) < 0.5; }) : null;
        if (destino && !el) return;
        let n = el;
        if (el) { const [ex, ey] = pos(d, el); if (!d.ref) d.ref = { e: utm.e - ex, n: utm.n + ey }; el.utm = utm; el.verUtm = true; marcar(); }
        else { const sinRef = !d.ref; if (sinRef) d.ref = { e: utm.e - cx, n: utm.n + cy }; n = ponerSimbolo(utm.e - d.ref.e, d.ref.n - utm.n, { utm, verUtm: true }); if (!n) { if (sinRef) delete d.ref; return; } }
        const [x, y] = pos(d, n); if (!destino) centrar(x, y); pintar(); pintarProps(); pintarPanel(); marcarVista();
        const pm = Math.round(g.coords.accuracy || 0), q = n.cod || "El símbolo";
        aviso(pm > 15 ? `${q} quedó con coordenadas, pero el GPS puede fallar unos ${pm} m. Revíselas.` : `${q} quedó con sus coordenadas. Margen del GPS: ${pm} m.`, pm > 15 ? "mal" : undefined);
      }, er => { fin(); aviso(er.code === 1 ? "Dé permiso de ubicación a esta página para usar el GPS." : "No se encontró la ubicación. Pruebe al aire libre.", "mal"); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    };
    const masOpciones = () => {
      const ops = [["[data-hoja]", "eye", "Ver la hoja"], ["[data-pl-pdf]", "download", "PDF tabloide"], ["[data-conteo-pl]", "layers", "Conteo de materiales"], ["mach", "file", "Datos del plano"]].filter(([q]) => q === "mach" || $(q, v));
      const m = modal({ titulo: "Plano", guardarTxt: "Cerrar", soloUno: true, cuerpo: `<div class="pl-ops">${ops.map(([q, i, n]) => `<button type="button" data-op='${q}'>${ico(i, 20)}<span>${n}</span>${ico("chev", 16, 2.2)}</button>`).join("")}</div>`, alGuardar: async () => cerrarCapas() });
      m.querySelector(".pl-ops").addEventListener("click", ev => { const b = ev.target.closest("[data-op]"); if (!b) return; const q = b.dataset.op; cerrarCapas(); if (q === "mach") { $(".pl-mach", v).open = true; $(".plano-v", v).classList.add("ver-mach"); } else $(q, v).click(); });
    };
    const masCerca = (cx, cy, e) => {
      const px = svg.getBoundingClientRect().width / vb.w, r = (wx, wy) => { const p = svg.createSVGPoint(); p.x = wx; p.y = wy; const q = p.matrixTransform(svg.getScreenCTM()); return Math.hypot(q.x - cx, q.y - cy); };
      let mejor = null, dist = 26;
      d.elementos.forEach(x => { const [ex, ey] = pos(d, x), q = r(ex, ey); if (q < dist) { dist = q; mejor = { el: x.id }; } });
      if (mejor || e === "poste") return mejor;
      dist = 22;
      d.textos.forEach(x => { const q = r(x.x, x.y); if (q < dist) { dist = q; mejor = { tx: x.id }; } });
      if (mejor) return mejor;
      const m = porId(d), [wx, wy] = mundo(cx, cy); dist = 18;
      d.lineas.forEach(l => { const a = m[l.a], b = m[l.b]; if (!a || !b) return; const [ax, ay] = pos(d, a), [bx, by] = pos(d, b), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((wx - ax) * dx + (wy - ay) * dy) / (dx * dx + dy * dy || 1))), q = Math.hypot(wx - ax - t * dx, wy - ay - t * dy) * px; if (q < dist) { dist = q; mejor = { ln: l.id }; } });
      return mejor;
    };

    const pintarMach = () => { $("[data-mach-vista]", v).innerHTML = `<svg viewBox="12 650 ${W - 24} 130" class="mach-svg" role="img" aria-label="Machote">${machoteSVG(mc, d, { emp: "../logo/envolt-logo.svg" })}</svg>`; };
    const CAMPOS = [["proyecto", "Proyecto"], ["solicitante", "Nombre del solicitante"], ["direccion", "Dirección del proyecto"], ["servicio", "Servicio solicitado"], ["comunidad", "Comunidad"], ["aldea", "Aldea"], ["departamento", "Departamento"], ["municipio", "Municipio"], ["solicito", "Solicitó"], ["superviso", "Supervisó"], ["levanto", "Levantó"], ["verifico", "Verificó"], ["dibujo", "Dibujó"], ["jefe", "Jefe de proyecto"], ["aprobo", "Aprobó"], ["tension", "Tensión de proyecto"], ["fecha", "Fecha"], ["escala", "Escala"], ["dimensiones", "Dimensiones"], ["formato", "Formato"], ["titulo", "Título del plano"], ["subtitulo", "Subtítulo"]];
    const DEL_TITULO = ["titulo", "subtitulo"];
    const pintarForm = () => {
      $("[data-mach-form]", v).innerHTML = `<fieldset class="bloq" ${puede ? "" : "disabled"}><label class="f-check mach-ver"><input type="checkbox" data-mc-ver ${mc.verTitulo ? "checked" : ""}><span>Título en el plano (abajo a la izquierda del dibujo)</span></label><div class="mach-campos">${CAMPOS.filter(([k2]) => mc.verTitulo || !DEL_TITULO.includes(k2)).map(([k2, n]) => `<label class="f-campo">${n}${k2 === "departamento" ? `<select data-mc="${k2}" data-geo-depto="mach">${window.EMT_GEO.opcionesDepto(mc[k2])}</select>` : `<input data-mc="${k2}" value="${esc(mc[k2] || "")}" autocomplete="off" ${k2 === "municipio" ? 'data-geo-muni="mach"' : ""}>`}</label>`).join("")}</div>
        <div class="f-campo"><span>Modificaciones</span>${[0, 1, 2, 3, 4].map(i => `<div class="mod-f">${[["n", "N°"], ["fecha", "Fecha"], ["desc", "Descripción"], ["diseno", "Diseño"], ["reviso", "Revisó"], ["aprobo", "Aprobó"]].map(([k2, n]) => `<input data-mod="${i}:${k2}" value="${esc(((mc.mods || [])[i] || {})[k2] || "")}" placeholder="${n}" aria-label="${n} de la modificación ${i + 1}" autocomplete="off">`).join("")}</div>`).join("")}</div></fieldset>`;
    };
    const pintarDt = forzar => {
      const box = $("[data-dt-form]", v);
      if (!forzar && box.contains(document.activeElement)) return;
      if (!DT().hay(d)) { box.innerHTML = ""; return; }
      const a = DT().auto(d, mc), dt = mc.dt || {}, on = mc.verDetalles !== false;
      box.innerHTML = `<fieldset class="bloq dt-form" ${puede ? "" : "disabled"}><label class="f-check mach-ver"><input type="checkbox" data-dt-ver ${on ? "checked" : ""}><span>Hoja 2 con los detalles del transformador: estructura, diagrama de conexión y diagrama unifilar</span></label>${on ? `<div class="mach-campos">${DT().CAMPOS.map(([k2, n]) => `<label class="f-campo">${n}<input data-dt="${k2}" value="${esc(dt[k2] || "")}" placeholder="${esc(a[k2] || "")}" autocomplete="off"></label>`).join("")}</div><p class="suave dt-nota">Vacío = lo que sale del plano y del machote.</p>` : ""}</fieldset>`;
    };
    pintarMach(); pintarForm(); pintarDt();

    const elSel = () => est.sel && est.sel[0] === "e" ? d.elementos.find(e => e.id === Number(est.sel.slice(1))) : null;
    const lnSel = () => est.sel && est.sel[0] === "l" ? d.lineas.find(l => l.id === Number(est.sel.slice(1))) : null;
    const txSel = () => est.sel && est.sel[0] === "t" ? d.textos.find(t => t.id === Number(est.sel.slice(1))) : null;
    const pintarProps = () => {
      if (props.contains(document.activeElement) && document.activeElement.matches("select[data-pe]")) document.activeElement.blur();
      const e = elSel(), l = lnSel(), t = txSel();
      if (!puede || (!e && !l && !t)) { props.innerHTML = ""; return; }
      const quitar = `<span class="acc"><button class="s-btn suave-b chico pl-datos" type="button" data-datos-sel>${props.classList.contains("abierto") ? "Ocultar" : "Editar"}</button><button class="s-btn suave-b chico" type="button" data-quitar-sel>${ico("trash", 14)}Quitar</button><button class="s-btn lleno chico" type="button" data-listo-sel>Listo</button></span>`;
      if (e && e.s === "punto") { props.innerHTML = `<div class="caja pl-props"><div class="caja-cab"><h2>Punto de quiebre</h2>${quitar}</div><p class="suave" style="margin:0;font-size:13.5px">Sirve para doblar una línea. Arrástrelo para moverlo.</p></div>`; return; }
      if (e) {
        const u = e.utm || {};
        props.innerHTML = `<div class="caja pl-props"><div class="caja-cab"><h2>${e.cod ? `<span class="pl-cod">${esc(e.cod)} · </span>` : ""}${esc(S.P[e.s].n)}</h2>${quitar}</div>
          <div class="f-fila"><label class="f-campo">Símbolo<select data-p="s">${S.PALETA.map(([g, ks]) => `<optgroup label="${esc(g)}">${ks.map(k2 => `<option value="${k2}" ${e.s === k2 ? "selected" : ""}>${esc(S.P[k2].n)}${S.P[k2].e ? " · " + S.P[k2].e : ""}</option>`).join("")}</optgroup>`).join("")}</select></label>
          <label class="f-campo">Código<input data-p="cod" value="${esc(e.cod || "")}" placeholder="P-01" autocomplete="off"></label></div>
          ${window.EMT_CONTEO.propsElemento(e, d, catC, cfgC, mc)}
          <label class="f-campo">Detalle<textarea data-p="det" rows="2" placeholder="10/500daN METAL, 10 KVA, TEN 13.8…">${esc(e.det || "")}</textarea></label>
          <button class="s-btn suave-b pl-gps-el" type="button" data-gps-el>${tr("gps", 18)}Usar mi ubicación</button>
          <div class="f-fila utm-f"><label class="f-campo">Zona<input data-u="z" value="${esc(u.z || "15 P")}" autocomplete="off"></label><label class="f-campo">Este (X)<input data-u="e" inputmode="numeric" value="${esc(u.e ?? "")}" placeholder="0609490" autocomplete="off"></label><label class="f-campo">Norte (Y)<input data-u="n" inputmode="numeric" value="${esc(u.n ?? "")}" placeholder="1674240" autocomplete="off"></label></div>
          <div class="f-fila"><label class="f-check"><input type="checkbox" data-p="verUtm" ${e.verUtm ? "checked" : ""}><span>Mostrar las coordenadas en el plano</span></label><label class="f-campo">Número en círculo<input data-p="num" value="${esc(e.num || "")}" inputmode="numeric" placeholder="1" autocomplete="off"></label></div>
          <label class="f-campo">Girar<input type="range" min="-180" max="180" step="5" data-p="rot" value="${e.rot || 0}"></label>
          ${e.utm && e.utm.e != null && e.utm.n != null ? `<p class="suave" style="margin:0;font-size:13px">Con coordenadas queda en su lugar real. Para moverlo, cambie las coordenadas.</p>` : ""}</div>`;
        return;
      }
      if (l) {
        const m = porId(d);
        props.innerHTML = `<div class="caja pl-props"><div class="caja-cab"><h2>Línea</h2>${quitar}</div>
          <div class="f-fila"><label class="f-campo">Tipo<select data-l="t">${LINEAS_PALETA.map(([k2, n]) => `<option value="${k2}" ${l.t === k2 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
          <label class="f-campo">Estado<select data-l="e" ${S.L[l.t].color ? "disabled" : ""}><option value="proyectado" ${l.e === "proyectado" ? "selected" : ""}>Proyectado (rojo)</option><option value="existente" ${l.e === "existente" ? "selected" : ""}>Existente (negro)</option></select></label></div>
          <div class="f-fila"><label class="f-campo">Metros<input data-l="m" value="${esc(l.m || "")}" placeholder="${n2(metros(d, l, m))}" inputmode="decimal" autocomplete="off"><small>Vacío = la distancia medida en el plano.</small></label><label class="f-check"><input type="checkbox" data-l="verM" ${l.verM !== false ? "checked" : ""}><span>Mostrar los metros</span></label></div></div>`;
        return;
      }
      props.innerHTML = `<div class="caja pl-props"><div class="caja-cab"><h2>Texto</h2>${quitar}</div><label class="f-campo">Texto<textarea data-t="txt" rows="3">${esc(t.txt || "")}</textarea></label>
        <div class="f-fila"><label class="f-campo">Color<select data-t="c"><option value="n" ${t.c !== "r" ? "selected" : ""}>Negro (existente)</option><option value="r" ${t.c === "r" ? "selected" : ""}>Rojo (proyectado)</option></select></label><label class="f-campo">Tamaño<select data-t="tam">${[[0.8, "Pequeño"], [1, "Normal"], [1.5, "Grande"], [2.2, "Título"]].map(([x, n]) => `<option value="${x}" ${(t.tam || 1) === x ? "selected" : ""}>${n}</option>`).join("")}</select></label></div></div>`;
    };

    const paleta = () => modal({
      titulo: "Escoger símbolo", guardarTxt: "Cerrar",
      cuerpo: `<label class="busca-v ancho-busca"><span class="sr">Buscar símbolo</span>${ico("search", 16)}<input type="search" data-bs placeholder="Buscar: poste, transformador, retenida…" value="${esc(buscaS)}" autocomplete="off"></label><div class="paleta" data-pal-lista></div>`,
      alAbrir: (f, mm) => {
        const caja = f.querySelector("[data-pal-lista]");
        const pin = () => { const q = A().normal(buscaS); caja.innerHTML = S.PALETA.map(([g, ks]) => { const l = ks.filter(k2 => !q || A().normal(S.P[k2].n + " " + g + " " + S.P[k2].e).includes(q)); return l.length ? `<p class="res-t">${esc(g)}</p><div class="paleta-g">${l.map(k2 => `<button type="button" class="pal-b ${est.simbolo === k2 ? "on" : ""}" data-escoger="${k2}">${S.icono(["p", k2], 44)}<span>${esc(S.P[k2].n)}${S.P[k2].e ? `<small>${S.P[k2].e}</small>` : ""}</span></button>`).join("")}</div>` : ""; }).join("") || `<p class="suave">Nada con «${esc(buscaS)}».</p>`; };
        pin();
        f.querySelector("[data-bs]").addEventListener("input", ev => { buscaS = ev.target.value; pin(); });
        mm.addEventListener("click", ev => { const b = ev.target.closest("[data-escoger]"); if (!b) return; est.simbolo = b.dataset.escoger; est.herr = "simbolo"; cerrarCapas(); actualizarHerr(); pintar(); pintarPanel(); });
      },
      alGuardar: async () => cerrarCapas()
    });
    const paletaL = () => modal({
      titulo: "Escoger línea", guardarTxt: "Listo",
      cuerpo: `<div class="seg ancho" role="group" aria-label="Estado de la línea"><button type="button" data-le="proyectado" aria-pressed="${est.linea.e === "proyectado"}">Proyectada (roja)</button><button type="button" data-le="existente" aria-pressed="${est.linea.e === "existente"}">Existente (negra)</button></div><div class="paleta-g lineas">${LINEAS_PALETA.map(([k2, n]) => `<button type="button" class="pal-b ${est.linea.t === k2 ? "on" : ""}" data-lt="${k2}"><svg viewBox="-24 -6 48 12" width="70" height="18" aria-hidden="true">${S.trazo(k2, est.linea.e, -22, 0, 22, 0)}</svg><span>${n}</span></button>`).join("")}</div>`,
      alAbrir: (f, mm) => { mm.addEventListener("click", ev => { const a = ev.target.closest("[data-le]"); if (a) { est.linea.e = a.dataset.le; f.querySelectorAll("[data-le]").forEach(b => b.setAttribute("aria-pressed", String(b === a))); f.querySelectorAll("[data-lt] svg").forEach((s2, i) => { s2.innerHTML = S.trazo(LINEAS_PALETA[i][0], est.linea.e, -22, 0, 22, 0); }); } const b = ev.target.closest("[data-lt]"); if (b) { est.linea.t = b.dataset.lt; f.querySelectorAll("[data-lt]").forEach(x => x.classList.toggle("on", x === b)); } }); },
      alGuardar: async () => { est.herr = "linea"; est.desde = null; cerrarCapas(); actualizarHerr(); pintar(); pintarPanel(); }
    });
    const actualizarHerr = () => v.querySelectorAll("[data-herr]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.herr === est.herr)));

    const ptrs = new Map();
    let arr = null, pinch = null;
    svg.addEventListener("pointerdown", e => {
      try { svg.setPointerCapture(e.pointerId); } catch (er) {}
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptrs.size === 2) { const [p1, p2] = [...ptrs.values()]; pinch = { dist: Math.hypot(p1[0] - p2[0], p1[1] - p2[1]), vb: { ...vb }, c: mundo((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2) }; arr = null; return; }
      const [wx, wy] = mundo(e.clientX, e.clientY);
      const el = e.target.closest("[data-el]"), eti = e.target.closest("[data-eti]"), ln = e.target.closest("[data-ln]"), tx = e.target.closest("[data-tx]");
      arr = { x0: e.clientX, y0: e.clientY, wx, wy, mov: false, el: el && Number(el.dataset.el), eti: eti && Number(eti.dataset.eti), ln: ln && Number(ln.dataset.ln), tx: tx && Number(tx.dataset.tx), vb: { ...vb }, dedo: e.pointerType !== "mouse" };
      if (arr.dedo && puede) {
        const c = est.herr === "mover" ? masCerca(e.clientX, e.clientY) : est.herr === "linea" ? masCerca(e.clientX, e.clientY, "poste") : null;
        if (c && (arr.eti == null || arr.eti === c.el || c.el != null)) { if (c.el != null && arr.eti === c.el && est.sel === "e" + c.el) arr.el = null; else { arr.el = arr.eti = arr.ln = arr.tx = null; Object.assign(arr, c); } }
        const mio = arr.el != null ? "e" + arr.el : arr.eti != null ? "e" + arr.eti : arr.tx != null ? "t" + arr.tx : null;
        arr.fijo = movil && mio !== est.sel;
      }
    });
    svg.addEventListener("pointermove", e => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && ptrs.size === 2) { const [p1, p2] = [...ptrs.values()]; const f = pinch.dist / Math.max(10, Math.hypot(p1[0] - p2[0], p1[1] - p2[1])); const w = Math.min(5000, Math.max(5, pinch.vb.w * f)), h = pinch.vb.h * (w / pinch.vb.w); const r2 = svg.getBoundingClientRect(); vb = { x: pinch.c[0] - ((p1[0] + p2[0]) / 2 - r2.left) / r2.width * w, y: pinch.c[1] - ((p1[1] + p2[1]) / 2 - r2.top) / r2.height * h, w, h }; pintar(); return; }
      if (!arr) return;
      if (!arr.mov && Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) < (arr.dedo ? 10 : 6)) return;
      arr.mov = true;
      const [wx, wy] = mundo(e.clientX, e.clientY);
      const editable = puede && est.herr === "mover" && !arr.fijo;
      if (editable && arr.eti != null) { const x = d.elementos.find(z => z.id === arr.eti); const [px, py] = pos(d, x); x.eti = { dx: wx - px, dy: wy - py }; pintar(); arr.cambio = true; return; }
      if (editable && arr.el != null) { const x = d.elementos.find(z => z.id === arr.el); if (!(x.utm && x.utm.e != null && x.utm.n != null && ref(d))) { if (arr.dedo && !arr.off) arr.off = [x.x - arr.wx, x.y - arr.wy]; const o = arr.off || [0, 0]; x.x = wx + o[0]; x.y = wy + o[1]; pintar(); arr.cambio = true; return; } }
      if (editable && arr.tx != null) { const x = d.textos.find(z => z.id === arr.tx); if (!arr.off) arr.off = [x.x - arr.wx, x.y - arr.wy]; x.x = wx + arr.off[0]; x.y = wy + arr.off[1]; pintar(); arr.cambio = true; return; }
      const r = svg.getBoundingClientRect(), esc2 = arr.vb.w / r.width;
      vb = { ...arr.vb, x: arr.vb.x - (e.clientX - arr.x0) * esc2, y: arr.vb.y - (e.clientY - arr.y0) * esc2 * (arr.vb.h / arr.vb.w) / (r.height / r.width) };
      pintar();
    });
    const soltar = e => {
      ptrs.delete(e.pointerId);
      if (pinch) { if (ptrs.size < 2) pinch = null; marcarVista(); return; }
      const a = arr; arr = null;
      if (!a) return;
      if (a.mov) { if (a.cambio) marcar(); else marcarVista(); return; }
      if (!puede) return;
      const [wx, wy] = [a.wx, a.wy];
      if (est.herr === "simbolo") { ponerSimbolo(wx, wy); return; }
      if (est.herr === "texto") { ponerTexto(wx, wy); return; }
      if (est.herr === "linea") {
        let destino = a.el != null ? a.el : a.eti;
        if (destino == null) { const n = { id: nuevoId(), s: "punto", x: wx, y: wy }; d.elementos.push(n); destino = n.id; }
        if (est.desde == null) est.desde = destino;
        else if (est.desde !== destino) { d.lineas.push({ id: nuevoId(), t: est.linea.t, e: est.linea.e, a: est.desde, b: destino, verM: true }); est.desde = destino; marcar(); }
        pintar(); pintarPanel(); return;
      }
      est.sel = a.el != null ? "e" + a.el : a.eti != null ? "e" + a.eti : a.ln != null ? "l" + a.ln : a.tx != null ? "t" + a.tx : null;
      props.classList.remove("abierto");
      if (est.sel && !movil && matchMedia("(max-width: 900px)").matches) {
        const r = svg.getBoundingClientRect(), tope = innerHeight * 0.46, py = a.y0;
        if (py > tope) { const deseado = (Math.max(r.top, 70) + tope) / 2; vb = { ...vb, y: vb.y + (py - deseado) * (vb.h / r.height) }; }
      }
      pintar(); pintarProps();
    };
    let vistaT = null;
    const marcarVista = () => { clearTimeout(vistaT); vistaT = setTimeout(() => { d.vista = vb; D.guardarPlano(tipo, id, d, mc).catch(() => {}); }, 1200); };
    svg.addEventListener("pointerup", soltar);
    svg.addEventListener("pointercancel", soltar);
    svg.addEventListener("wheel", e => { e.preventDefault(); const [cx, cy] = mundo(e.clientX, e.clientY); const f = Math.exp(e.deltaY * 0.0015); const w = Math.min(5000, Math.max(5, vb.w * f)), h = vb.h * (w / vb.w); vb = { x: cx - (cx - vb.x) * (w / vb.w), y: cy - (cy - vb.y) * (w / vb.w), w, h }; pintar(); marcarVista(); }, { passive: false });

    v.oninput = e => {
      const t = e.target;
      if (t.matches("[data-dt-ver]")) { mc.verDetalles = t.checked; marcar(); pintarDt(true); $("[data-dt-ver]", v).focus(); return; }
      if (t.dataset.dt) { mc.dt = { ...(mc.dt || {}), [t.dataset.dt]: t.value }; if (!t.value.trim()) delete mc.dt[t.dataset.dt]; marcar(); return; }
      if (t.matches("[data-mc-ver]")) { mc.verTitulo = t.checked; pintarForm(); marcar(); return; }
      if (t.dataset.mc) { mc[t.dataset.mc] = t.value; marcar(); return; }
      if (t.dataset.mod) { const [i, k2] = t.dataset.mod.split(":"); mc.mods = mc.mods || []; for (let j = 0; j <= Number(i); j++) mc.mods[j] = mc.mods[j] || {}; mc.mods[Number(i)][k2] = t.value; marcar(); return; }
      const x = elSel(), l = lnSel(), tx = txSel();
      if (x && t.dataset.p) { const k2 = t.dataset.p; x[k2] = t.type === "checkbox" ? t.checked : k2 === "rot" ? Number(t.value) : t.value; if (k2 === "s") { pintarProps(); } pintar(); marcar(); return; }
      if (x && t.dataset.u) {
        x.utm = x.utm || { z: "15 P", e: null, n: null };
        const k2 = t.dataset.u; x.utm[k2] = k2 === "z" ? t.value : (t.value.replace(/[^\d.]/g, "") === "" ? null : Number(t.value.replace(/[^\d.]/g, "")));
        if (x.utm.e != null && x.utm.n != null) {
          if (!d.ref) { d.ref = { e: x.utm.e - x.x, n: x.utm.n + x.y }; }
          if (!x.verUtm && k2 !== "z") x.verUtm = true;
        }
        pintar(); marcar(); return;
      }
      if (l && t.dataset.l) { const k2 = t.dataset.l; l[k2] = t.type === "checkbox" ? t.checked : t.value; if (k2 === "t") pintarProps(); pintar(); marcar(); return; }
      if (tx && t.dataset.t) { const k2 = t.dataset.t; tx[k2] = k2 === "tam" ? Number(t.value) : t.value; pintar(); marcar(); }
    };
    v.onchange = e => {
      if (e.target.dataset.p === "verUtm" || e.target.dataset.l === "verM") v.oninput(e);
      const x = elSel(), k2 = e.target.dataset.pe;
      if (x && k2) { if (k2 === "noCot") { if (e.target.checked) x.noCot = true; else delete x.noCot; } else if (e.target.value === "") delete x[k2]; else x[k2] = k2 === "kva" ? Number(e.target.value) : e.target.value; marcar(); pintarProps(); }
    };
    v.onclick = async e => {
      const h = e.target.closest("[data-herr]");
      if (h) { if (h.dataset.herr === "simbolo" && est.herr === "simbolo") { paleta(); return; } if (h.dataset.herr === "linea" && est.herr === "linea") { paletaL(); return; } est.herr = h.dataset.herr; est.desde = null; if (movil && est.sel) { est.sel = null; pintarProps(); } if (est.herr === "simbolo" && !d.elementos.length && !movil) paleta(); actualizarHerr(); pintar(); pintarPanel(); return; }
      if (e.target.closest("[data-deshacer]")) { deshacer(); return; }
      if (e.target.closest("[data-unir]")) { est.unir = !est.unir; pintar(); pintarPanel(); return; }
      if (e.target.closest("[data-poner]")) { const [cx, cy] = centro(); if (est.herr === "texto") ponerTexto(cx, cy); else ponerSimbolo(cx, cy); return; }
      if (e.target.closest("[data-dist]")) { metrosExactos(); return; }
      if (e.target.closest("[data-gps]")) { ponerConGPS(e.target.closest("[data-gps]")); return; }
      if (e.target.closest("[data-gps-el]")) { ponerConGPS(e.target.closest("[data-gps-el]"), elSel()); return; }
      if (e.target.closest("[data-fin-linea]")) { est.desde = null; pintar(); pintarPanel(); return; }
      if (e.target.closest("[data-pl-mas]")) { masOpciones(); return; }
      if (e.target.closest("[data-mach-cerrar]")) { $(".plano-v", v).classList.remove("ver-mach"); return; }
      if (e.target.closest("[data-datos-sel]")) {
        const ab = props.classList.toggle("abierto"); pintarProps();
        const x = elSel(), tx2 = txSel(), l = lnSel(), m = porId(d);
        const p2 = x ? pos(d, x) : tx2 ? [tx2.x, tx2.y] : l && m[l.a] && m[l.b] ? [(pos(d, m[l.a])[0] + pos(d, m[l.b])[0]) / 2, (pos(d, m[l.a])[1] + pos(d, m[l.b])[1]) / 2] : null;
        if (ab && p2) { const r2 = svg.getBoundingClientRect(), libre = Math.max(80, innerHeight * 0.45 - r2.top); vb = { ...vb, x: p2[0] - vb.w / 2, y: p2[1] - vb.h * (libre / 2) / r2.height }; pintar(); }
        return;
      }
      if (e.target.closest("[data-paleta]")) { paleta(); return; }
      if (e.target.closest("[data-paleta-l]") && !e.target.closest(".modal")) { paletaL(); return; }
      const z = e.target.closest("[data-zoom]"); if (z) { const f = Math.min(5000, Math.max(5, vb.w * (z.dataset.zoom === "1" ? 0.7 : 1.4))) / vb.w; const cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2; vb = { x: cx - vb.w * f / 2, y: cy - vb.h * f / 2, w: vb.w * f, h: vb.h * f }; pintar(); marcarVista(); return; }
      if (e.target.closest("[data-encajar]")) { encajar(); pintar(); marcarVista(); return; }
      if (e.target.closest("[data-listo-sel]")) { est.sel = null; pintar(); pintarProps(); return; }
      if (e.target.closest("[data-quitar-sel]")) {
        const x = elSel(), l = lnSel(), tx = txSel();
        if (x) { d.elementos = d.elementos.filter(z2 => z2 !== x); d.lineas = d.lineas.filter(z2 => z2.a !== x.id && z2.b !== x.id); }
        if (l) d.lineas = d.lineas.filter(z2 => z2 !== l);
        if (tx) d.textos = d.textos.filter(z2 => z2 !== tx);
        est.sel = null; pintar(); pintarProps(); marcar(); pintarPanel(); aviso("Quitado del plano."); return;
      }
      if (e.target.closest("[data-conteo-pl]")) {
        const c = await D.cotizacion(id); if (!c) return;
        await window.EMT_CONTEO.revisar({ d, mc, c, guardarPlano: async () => { d.vista = vb; await D.guardarPlano(tipo, id, d, mc); },
          aplicar: async () => { await D.guardarCotizacion(c, D.calcularCotizacion(c, catC)); } });
        return;
      }
      if (e.target.closest("[data-hoja]")) {
        const logos = await logosDe(mc);
        const hs = hojas(d, mc, logos);
        const m = modal({ titulo: hs.length > 1 ? "Hojas del plano" : "Hoja del plano", guardarTxt: "Cerrar", cuerpo: hs.map(h => `<div class="hoja-z"><div class="hoja-z-b"><button type="button" data-hz="-1" aria-label="Alejar">−</button><button type="button" data-hz="1" aria-label="Acercar">+</button><button type="button" data-hz="0" aria-label="Ver toda la hoja">${ico("layers", 16)}</button></div><div class="hoja-plano">${h}</div></div>`).join(""), alGuardar: async () => cerrarCapas() });
        m.classList.add("modal-hoja");
        m.querySelectorAll(".hoja-z").forEach(acercarHoja);
        return;
      }
      if (e.target.closest("[data-pl-pdf]")) {
        const b = e.target.closest("[data-pl-pdf]"); b.disabled = true;
        try { aviso("Armando el PDF del plano…"); await pdf(d, mc, `Plano ${info.titulo.split(" · ")[0]} - ${(mc.solicitante || "").replace(/[\\/:*?"<>|]/g, "")}`); }
        catch (err) { aviso(/[áéíóúñ]/i.test(err.message) ? err.message : "No se pudo armar el PDF del plano.", "mal"); }
        finally { b.disabled = false; }
      }
    };
    $(".plano-v", v).addEventListener("keydown", e => { if ((e.key === "Delete" || e.key === "Backspace") && est.sel && !/input|textarea|select/i.test(e.target.tagName)) v.querySelector("[data-quitar-sel]")?.click(); });
    pintar(); pintarProps(); pintarPanel();
    const cambioAncho = () => { if (!svg.isConnected) { mq.removeEventListener("change", cambioAncho); return; } movil = mq.matches; $(".plano-v", v).classList.toggle("movil", movil); $(".plano-v", v).classList.remove("ver-mach"); pintar(); pintarProps(); pintarPanel(); };
    mq.addEventListener("change", cambioAncho);
    let anchoAntes = 0;
    new ResizeObserver(() => { const r = svg.getBoundingClientRect(); if (r.width && r.height && vb) { const h = vb.w * r.height / r.width; vb = { ...vb, y: r.width === anchoAntes ? vb.y : vb.y + (vb.h - h) / 2, h }; anchoAntes = r.width; pintar(); } }).observe(svg);
  }

  function acercarHoja(caja) {
    const hoja = caja.querySelector(".hoja-plano"), svg = hoja.querySelector("svg");
    const [x0, y0, w0, h0] = svg.getAttribute("viewBox").split(/[ ,]+/).map(Number);
    let z = 1, x = x0, y = y0, dos = null, uno = null;
    const poner = () => {
      z = Math.min(12, Math.max(1, z));
      const w = w0 / z, h = h0 / z;
      x = Math.min(x0 + w0 - w, Math.max(x0, x)); y = Math.min(y0 + h0 - h, Math.max(y0, y));
      svg.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
      caja.classList.toggle("cerca", z > 1.001);
      caja.querySelector('[data-hz="-1"]').disabled = caja.querySelector('[data-hz="0"]').disabled = z <= 1.001;
      caja.querySelector('[data-hz="1"]').disabled = z >= 12;
    };
    const parte = (cx, cy) => { const r = svg.getBoundingClientRect(); return [(cx - r.left) / r.width, (cy - r.top) / r.height]; };
    const hacia = (nz, fx, fy, px = x + fx * w0 / z, py = y + fy * h0 / z) => { z = Math.min(12, Math.max(1, nz)); x = px - fx * w0 / z; y = py - fy * h0 / z; poner(); };
    const medir = t => ({ d: Math.max(10, Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)), f: parte((t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2) });
    const empezar = e => {
      uno = null; dos = null;
      if (e.touches.length === 2) { const m = medir(e.touches); dos = { d: m.d, z, px: x + m.f[0] * w0 / z, py: y + m.f[1] * h0 / z }; e.preventDefault(); }
      else if (e.touches.length === 1 && z > 1.001) uno = { cx: e.touches[0].clientX, cy: e.touches[0].clientY, x, y };
    };
    const correr = (cx, cy) => { const r = svg.getBoundingClientRect(); x = uno.x - (cx - uno.cx) / r.width * w0 / z; y = uno.y - (cy - uno.cy) / r.height * h0 / z; poner(); };
    hoja.addEventListener("touchstart", empezar, { passive: false });
    hoja.addEventListener("touchmove", e => {
      if (dos && e.touches.length === 2) { e.preventDefault(); const m = medir(e.touches); hacia(dos.z * m.d / dos.d, m.f[0], m.f[1], dos.px, dos.py); }
      else if (uno && e.touches.length === 1) { e.preventDefault(); correr(e.touches[0].clientX, e.touches[0].clientY); }
    }, { passive: false });
    hoja.addEventListener("touchend", empezar, { passive: false });
    hoja.addEventListener("touchcancel", () => { uno = dos = null; });
    hoja.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button === 0 && z > 1.001) { uno = { cx: e.clientX, cy: e.clientY, x, y }; hoja.setPointerCapture(e.pointerId); } });
    hoja.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && uno) correr(e.clientX, e.clientY); });
    hoja.addEventListener("pointerup", e => { if (e.pointerType === "mouse") uno = null; });
    hoja.addEventListener("wheel", e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); const f = parte(e.clientX, e.clientY); hacia(z * Math.exp(-e.deltaY * 0.01), f[0], f[1]); }, { passive: false });
    caja.addEventListener("click", e => { const b = e.target.closest("[data-hz]"); if (!b) return; const k = Number(b.dataset.hz); hacia(k === 0 ? 1 : z * (k > 0 ? 1.6 : 1 / 1.6), 0.5, 0.5); });
    poner();
  }

  return { vista, hojaSVG, miniatura, planoBytes, machoteInicial };
})();
