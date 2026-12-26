"use strict";
(function (raiz) {
  const PDFJS = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  const XLSX_URL = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
  const MESES = { ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12, dec: 12 };
  const normal = s => String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
  const dosD = n => String(n).padStart(2, "0");

  function cargar(url, sri, global) {
    return new Promise((ok, mal) => {
      if (raiz[global]) { ok(raiz[global]); return; }
      const s = document.createElement("script");
      s.src = url; s.integrity = sri; s.crossOrigin = "anonymous";
      s.onload = () => raiz[global] ? ok(raiz[global]) : mal(new Error("No se pudo abrir el lector."));
      s.onerror = () => mal(new Error("No se pudo abrir el lector. Revise el internet."));
      document.head.appendChild(s);
    });
  }
  let pPdf = null, pXls = null;
  const libPdf = () => pPdf || (pPdf = cargar(PDFJS + "pdf.min.js", "sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e", "pdfjsLib").then(l => { if (!l.GlobalWorkerOptions.workerSrc) l.GlobalWorkerOptions.workerSrc = PDFJS + "pdf.worker.min.js"; return l; }).catch(e => { pPdf = null; throw e; }));
  const libXls = () => pXls || (pXls = cargar(XLSX_URL, "sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw", "XLSX").catch(e => { pXls = null; throw e; }));

  const OCR_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  let pOcr = null;
  const libOcr = () => pOcr || (pOcr = cargar(OCR_URL, "sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F", "Tesseract").catch(e => { pOcr = null; throw e; }));

  const RE_MONTO = /^(-|\()?(?:q\.?|us\$|\$|gtq|usd)?(-)?((?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2})(\))?(-)?(cr)?$/i;
  const RE_SOLO_MON = /^(q\.?|us\$|\$|gtq|usd)$/i;
  function montoTok(t) {
    const m = String(t).replace(/\s+/g, "").match(RE_MONTO);
    if (!m) return null;
    return { v: Number(m[3].replace(/,/g, "")), neg: !!(m[1] || m[2] || m[4] || m[5]), cr: !!m[6] };
  }

  function fechaTexto(s) {
    const t = normal(s);
    let m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?\b/);
    if (m && +m[2] >= 1 && +m[2] <= 12 && +m[1] >= 1 && +m[1] <= 31) return { d: +m[1], m: +m[2], y: m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : null, n: m[0].length };
    m = t.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})\b/);
    if (m) return { d: +m[3], m: +m[2], y: +m[1], n: m[0].length };
    m = t.match(/^(\d{1,2})[\s\-\/.]?(ene|feb|mar|abr|may|jun|jul|ago|sep|set|oct|nov|dic|jan|apr|aug|dec)[a-z]*\.?(?:[\s\-\/.,]+(?:de )?(\d{4}|\d{2})\b)?/);
    if (m && +m[1] >= 1 && +m[1] <= 31) return { d: +m[1], m: MESES[m[2]], y: m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : null, n: m[0].length };
    m = t.match(/^(\d{1,2}) de ([a-z]+) de (\d{4})/);
    if (m && MESES[m[2].slice(0, 3)]) return { d: +m[1], m: MESES[m[2].slice(0, 3)], y: +m[3], n: m[0].length };
    return null;
  }
  function fechaEn(s) {
    const t = normal(s);
    for (let i = 0; i < t.length; i++) {
      if (i && /[0-9a-z]/.test(t[i - 1])) continue;
      if (!/\d/.test(t[i])) continue;
      const f = fechaTexto(t.slice(i));
      if (f && f.y) return f;
    }
    return null;
  }
  const iso = f => f && f.y ? `${f.y}-${dosD(f.m)}-${dosD(f.d)}` : null;

  const CABS = [
    ["deb", /^(debitos?|cargos?|retiros?|debe|egresos?|salidas?)$/],
    ["cred", /^(creditos?|abonos?|depositos?|haber|ingresos?|entradas?|pagos?)$/],
    ["saldo", /^saldos?$/],
    ["monto", /^(montos?|valor|importe|consumos?)$/],
    ["q", /^(quetzales|gtq|q\.?)$/],
    ["usd", /^(dolares|us\$|usd)$/]
  ];
  function cabecera(toks) {
    const txt = normal(toks.map(t => t.t).join(" "));
    if (!/fecha/.test(txt)) return null;
    if (toks.some(t => montoTok(t.t))) return null;
    const col = {};
    toks.forEach(t => { const w = normal(t.t).replace(/[^a-z$.]/g, ""); CABS.forEach(([k, r]) => { if (col[k] == null && r.test(w)) col[k] = (t.x0 + t.x1) / 2; }); });
    if (col.deb == null && col.cred == null && col.monto == null && col.saldo == null && col.q == null) return null;
    return col;
  }
  const RESUMEN = /^(saldo|total|sub ?total|pago minimo|pago de contado|pago contado|limite|disponible|intereses del periodo|resumen|movimientos del periodo)\b/;

  function filasDeLineas(paginas, imagen) {
    const filas = [], textos = [];
    paginas.forEach(lineas => {
      let col = null, ultima = null, lugar = null;
      lineas.forEach((toks, li) => {
        const texto = toks.map(t => t.t).join(" ");
        const reg = { texto, toks };
        textos.push(reg);
        const c = cabecera(toks); if (c) { col = c; ultima = null; const lu = imagen && toks.find(t => /^(lugar|agencia|oficina)$/.test(normal(t.t))); lugar = lu ? (lu.x0 + lu.x1) / 2 : null; return; }
        let k = 0, f = null;
        for (; k < Math.min(2, toks.length); k++) {
          const resto = toks.slice(k).map(t => t.t).join(" ");
          f = fechaTexto(resto);
          if (f) break;
          if (!/^\d{3,}$/.test(toks[k].t)) break;
        }
        if (!f) {
          const sinMontos = !toks.some(t => montoTok(t.t));
          if (ultima && ultima.li === li - 1 && (!imagen || toks[0].y - ultima.y < 16) && sinMontos && texto.length < 70 && !RESUMEN.test(normal(texto)) && !fechaEn(texto)) { ultima.desc = (ultima.desc + " " + texto).slice(0, 160); ultima.li = li; }
          else ultima = null;
          return;
        }
        let pref = toks.slice(0, k).map(t => t.t);
        let usados = 0, cuenta = 0;
        const resto = toks.slice(k);
        for (let i = 0; i < resto.length && cuenta < f.n; i++) { cuenta += resto[i].t.length + (i ? 1 : 0); usados = i + 1; }
        let cuerpo = resto.slice(usados);
        if (cuerpo.length) { const f2 = fechaTexto(cuerpo.map(t => t.t).join(" ")); if (f2) { let c2 = 0, u2 = 0; for (let i = 0; i < cuerpo.length && c2 < f2.n; i++) { c2 += cuerpo[i].t.length + (i ? 1 : 0); u2 = i + 1; } cuerpo = cuerpo.slice(u2); } }
        const amts = [], palabras = [];
        cuerpo.forEach((t, i) => {
          if (RE_SOLO_MON.test(t.t)) return;
          if (/^cr$/i.test(t.t) && amts.length) { amts[amts.length - 1].cr = true; return; }
          const x = (t.x0 + t.x1) / 2;
          let c3 = null;
          if (col) { let best = Infinity; Object.entries(col).forEach(([kk, cx]) => { const d = Math.abs(cx - x); if (d < best) { best = d; c3 = kk; } }); if (best > (t.celda ? 50 : 120)) c3 = null; }
          let mt = t.num ? null : montoTok(t.t);
          if (t.num && (c3 || !col)) mt = { v: Math.abs(t.val), neg: t.val < 0, cr: false };
          if (mt && t.celda && col && !c3) mt = null;
          if (mt) { amts.push({ ...mt, x, col: c3 }); return; }
          if (lugar != null && /^\d{1,4}$/.test(t.t) && Math.abs(x - lugar) < 20) return;
          palabras.push(t.t);
        });
        if (!amts.length) { ultima = null; return; }
        let ref = pref.find(x => /^\d{4,}$/.test(x)) || null;
        if (!ref) { const i = palabras.findIndex(x => /^\d{5,}$/.test(x)); if (i === 0 || i === palabras.length - 1) ref = palabras.splice(i, 1)[0]; }
        const desc = palabras.join(" ").replace(/\s+/g, " ").trim();
        if (RESUMEN.test(normal(desc))) { ultima = null; return; }
        const fila = { f, desc, ref, amts, li, y: toks[0].y };
        filas.push(fila); ultima = fila; reg.mov = true;
      });
    });
    return { filas, textos };
  }

  function resumenDe(textos) {
    const r = {};
    const primerMonto = toks => { for (const t of toks) { const m = montoTok(t.t); if (m) return m.v * (m.neg || m.cr ? -1 : 1); } return null; };
    const reglas = [
      ["saldoAnterior", /saldo (anterior|inicial|al corte anterior)/, "m"],
      ["saldoFinal", /(saldo (final|actual|al corte|a la fecha|nuevo|a pagar)|nuevo saldo|saldo total)/, "m"],
      ["contado", /(pago (de )?contado|saldo de contado|pago total)/, "m"],
      ["minimo", /pago minimo/, "m"],
      ["limite", /limite (de )?credito|limite autorizado|credito autorizado/, "m"],
      ["disponible", /disponible/, "m"],
      ["corte", /fecha (de )?corte|corte al/, "f"],
      ["pago", /fecha (limite|maxima) (de|para) pago|fecha de pago|pagar antes|pague antes/, "f"]
    ];
    textos.forEach(({ texto, toks }) => {
      const n = normal(texto);
      reglas.forEach(([k, re, tipo]) => {
        if (r[k] != null || !re.test(n)) return;
        if (tipo === "m") { const v = primerMonto(toks); if (v != null) r[k] = v; }
        else { const i = n.search(re); const f = fechaEn(n.slice(i)); if (f) r[k] = iso(f); }
      });
      if (!r.desde) { const m = n.match(/(?:del|desde) (.+?) (?:al|hasta) (.+)/); if (m) { const a = fechaEn(m[1]), b = fechaEn(m[2]); if (a && b) { r.desde = iso(a); r.hasta = iso(b); } } }
    });
    return r;
  }

  function bancoDe(t) {
    const n = normal(t);
    const l = [["BAC Credomatic", /credomatic|\bbac\b/], ["Banco Industrial", /banco industrial|bi en linea|bienlinea/], ["Banrural", /banrural|desarrollo rural/], ["BAM", /\bbam\b|bamvirtual|agromercantil/], ["G&T Continental", /g ?& ?t\b|\bg y t\b|continental/]].map(([b, re]) => [b, n.search(re)]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1]);
    return l.length ? l[0][0] : null;
  }
  function numerosDe(t) {
    const s = new Set();
    String(t).replace(/(?:[x*•]{2,}[\s\-]?)(\d{4})\b/gi, (a, b) => { s.add(b); return a; });
    String(t).replace(/[x*•]{2,}[\s\-]?(\d[\d\-]{4,}\d)\b/gi, (a, b) => { const d = b.replace(/\D/g, ""); if (d.length >= 5) s.add(d.slice(-4)); return a; });
    String(t).replace(/\b(\d[\d\-]{6,}\d)\b/g, a => { const d = a.replace(/\D/g, ""); if (d.length >= 8 && d.length <= 20) s.add(d.slice(-4)); return a; });
    return [...s];
  }

  async function lineasPDF(buf, pedirClave, alMirar) {
    const pdfjs = await libPdf();
    let clave = undefined, doc = null;
    for (let intento = 0; intento < 4 && !doc; intento++) {
      try { doc = await pdfjs.getDocument({ data: new Uint8Array(buf.slice(0)), password: clave }).promise; }
      catch (e) {
        if (e && e.name === "PasswordException" && pedirClave) { clave = await pedirClave(e.code === 2); if (clave == null) throw new Error("Sin la clave del PDF no se puede leer."); continue; }
        throw new Error("No se pudo abrir el PDF.");
      }
    }
    if (!doc) throw new Error("La clave del PDF no es correcta.");
    const paginas = [];
    let letras = 0;
    for (let p = 1; p <= doc.numPages; p++) {
      const pg = await doc.getPage(p);
      const tc = await pg.getTextContent();
      const items = tc.items.filter(i => i.str && i.str.trim()).map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width || 0, h: Math.abs(i.transform[3]) || 8 }));
      letras += items.reduce((a, i) => a + i.s.length, 0);
      items.sort((a, b) => b.y - a.y || a.x - b.x);
      const grupos = [];
      items.forEach(it => { const g = grupos.find(gg => Math.abs(gg.y - it.y) <= Math.max(2, Math.min(gg.h, it.h) * 0.45)); if (g) g.items.push(it); else grupos.push({ y: it.y, h: it.h, items: [it] }); });
      grupos.sort((a, b) => b.y - a.y);
      paginas.push(grupos.map(g => {
        const toks = [];
        g.items.sort((a, b) => a.x - b.x).forEach(it => {
          const largo = it.s.length || 1, paso = it.w / largo;
          let i = 0;
          it.s.split(/(\s+)/).forEach(parte => { if (parte.trim()) toks.push({ t: parte, x0: it.x + i * paso, x1: it.x + (i + parte.length) * paso }); i += parte.length; });
        });
        return toks;
      }));
    }
    if (letras < 40) return lineasImagen(doc, alMirar);
    return paginas;
  }

  async function lineasImagen(doc, alMirar) {
    if (doc.numPages > 12) throw new Error("Este PDF no trae texto y tiene muchas páginas. Descargue de la banca en línea el Excel.");
    if (alMirar) alMirar();
    const T = await libOcr(), ESC = 3, paginas = [];
    let letras = 0;
    const w = await T.createWorker("spa", 1);
    try {
      await w.setParameters({ tessedit_pageseg_mode: "11", preserve_interword_spaces: "1" });
      for (let p = 1; p <= doc.numPages; p++) {
        const pg = await doc.getPage(p), vp = pg.getViewport({ scale: ESC }), c = document.createElement("canvas");
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        const cx = c.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, c.width, c.height);
        await pg.render({ canvasContext: cx, viewport: vp }).promise;
        const { data } = await w.recognize(c);
        c.width = c.height = 0;
        const pal = (data.words || []).filter(z => z.text.trim() && /[0-9a-záéíóúñ]/i.test(z.text)).map(z => ({ t: z.text.trim().replace(/^[|\[\]]+|[|\[\]]+$/g, ""), x0: z.bbox.x0 / ESC, x1: z.bbox.x1 / ESC, y: (z.bbox.y0 + z.bbox.y1) / 2 / ESC, h: (z.bbox.y1 - z.bbox.y0) / ESC })).filter(z => z.t);
        letras += pal.reduce((a, z) => a + z.t.length, 0);
        const grupos = [];
        pal.sort((a, b) => a.y - b.y).forEach(z => { const g = grupos.find(gg => Math.abs(gg.y - z.y) <= Math.max(2.5, Math.min(gg.h, z.h) * 0.5)); if (g) g.items.push(z); else grupos.push({ y: z.y, h: z.h, items: [z] }); });
        paginas.push(grupos.sort((a, b) => a.y - b.y).map(g => g.items.sort((a, b) => a.x0 - b.x0).map(({ t, x0, x1 }) => ({ t, x0, x1, y: g.y }))));
      }
    } finally { await w.terminate(); }
    if (letras < 40) throw new Error("No se pudo leer este PDF. Descargue de la banca en línea el PDF original o el Excel.");
    paginas.imagen = true;
    return paginas;
  }

  async function lineasHoja(file) {
    const X = await libXls();
    let wb;
    if (/\.(csv|txt)$/i.test(file.name) || /^text\//.test(file.type)) {
      const buf = await file.arrayBuffer();
      let txt = new TextDecoder("utf-8").decode(buf);
      if (txt.includes("\uFFFD")) txt = new TextDecoder("windows-1252").decode(buf);
      wb = X.read(txt.replace(/^\uFEFF/, ""), { type: "string", cellDates: false, raw: true });
    } else wb = X.read(await file.arrayBuffer(), { type: "array", cellDates: true, raw: true });
    const paginas = [];
    wb.SheetNames.slice(0, 3).forEach(nombre => {
      const filas = X.utils.sheet_to_json(wb.Sheets[nombre], { header: 1, raw: true, blankrows: false, defval: null });
      paginas.push(filas.map(r => (r || []).map((v, i) => {
        if (v == null || v === "") return null;
        let t, num = false;
        if (v instanceof Date) t = `${dosD(v.getDate())}/${dosD(v.getMonth() + 1)}/${v.getFullYear()}`;
        else if (typeof v === "number") { t = Number.isInteger(v) ? String(v) : v.toFixed(2); num = true; }
        else t = String(v).trim();
        return t ? { t, x0: i * 100 + 10, x1: i * 100 + 90, celda: true, num, val: v } : null;
      }).filter(Boolean)).filter(r => r.length).map(r => r.flatMap(c => {
        if (c.num || montoTok(c.t) || fechaTexto(c.t) && fechaTexto(c.t).n === normal(c.t).length) return [c];
        const ws = c.t.split(/\s+/); return ws.map(w => ({ t: w, x0: c.x0, x1: c.x1 }));
      })));
    });
    return paginas;
  }

  async function leer(file, opciones) {
    const op = opciones || {};
    const esPdf = /\.pdf$/i.test(file.name) || /pdf/.test(file.type);
    if (file.size > 25e6) throw new Error("El archivo pesa mucho. Use uno de menos de 25 MB.");
    const paginas = esPdf ? await lineasPDF(await file.arrayBuffer(), op.pedirClave, op.alMirar) : await lineasHoja(file);
    return analizar(paginas, { pdf: esPdf, hoy: op.hoy });
  }

  function analizar(paginas, op) {
    const { filas, textos } = filasDeLineas(paginas, !!paginas.imagen);
    const todo = textos.map(t => t.texto).join("\n");
    const res = resumenDe(textos);
    const conAnio = filas.filter(x => x.f.y).map(x => iso(x.f)).sort();
    const ref = res.hasta || res.corte || conAnio[conAnio.length - 1] || (op && op.hoy) || new Date().toISOString().slice(0, 10);
    const [ry, rm] = ref.split("-").map(Number);
    filas.forEach(x => { if (!x.f.y) x.f = { ...x.f, y: x.f.m > rm + 1 ? ry - 1 : ry }; x.fecha = iso(x.f); });
    if (!filas.length) throw new Error("No encontré movimientos en el archivo. Si es de su banco, mándemelo para ajustar el lector.");
    const fuera = textos.filter(t => !t.mov).map(t => t.texto).join("\n");
    return { banco: bancoDe(fuera), numeros: numerosDe(fuera), filas, resumen: res, pdf: !!(op && op.pdf), imagen: !!paginas.imagen, dual: filas.some(f => f.amts.some(a => a.col === "usd")) };
  }

  function interpretar(lec, tarjeta) {
    const pal = /deposito|abono|credito|acreditamiento|transferencia recibida|nota de credito|reembolso|devolucion|intereses ganados|pago recibido|su pago/;
    const lineas = lec.filas.map(x => {
      const a = x.amts;
      const deb = a.find(z => z.col === "deb"), cred = a.find(z => z.col === "cred"), sal = a.find(z => z.col === "saldo");
      const usd = a.length && a.every(z => z.col === "usd");
      let m = null, s = sal ? sal.v * (sal.neg ? -1 : 1) : null;
      if (deb || cred) m = (cred ? cred.v : 0) - (deb ? deb.v : 0);
      else {
        let libres = a.filter(z => z.col !== "saldo" && (usd || z.col !== "usd"));
        if (!libres.length) libres = a.filter(z => z.col !== "saldo");
        if (!sal && libres.length >= 2 && !tarjeta) { const ult = libres[libres.length - 1]; s = ult.v * (ult.neg ? -1 : 1); libres = libres.slice(0, -1); }
        const mo = libres.find(z => z.col === "monto" || z.col === "q") || libres[0];
        if (!mo) return null;
        const credito = mo.neg || mo.cr;
        if (tarjeta) m = credito ? mo.v : -mo.v;
        else m = credito ? -mo.v : (mo.cr || pal.test(normal(x.desc)) ? mo.v : -mo.v);
        if (mo.cr && !tarjeta) m = mo.v;
      }
      if (!m) return null;
      return { f: x.fecha, d: x.desc || "Sin descripción", r: x.ref, m: r2(m), s: s == null ? null : r2(s), usd: !!usd };
    }).filter(Boolean);
    const conS = lineas.filter(l => l.s != null);
    let saldoIni = null, saldoFin = null;
    if (conS.length === 1) { saldoFin = conS[0].s; saldoIni = r2(conS[0].s - conS[0].m * (tarjeta ? -1 : 1)); }
    if (conS.length >= 2) {
      const k = tarjeta ? -1 : 1;
      const prueba = orden => { let n = 0; for (let i = 1; i < orden.length; i++) { const d = r2((orden[i].s - orden[i - 1].s) * k); if (Math.abs(Math.abs(d) - Math.abs(orden[i].m)) < 0.011) n++; } return n; };
      const ida = lineas.filter(l => l.s != null), vuelta = ida.slice().reverse();
      const orden = prueba(vuelta) > prueba(ida) ? vuelta : ida;
      if (lec.resumen.saldoAnterior != null && orden[0]) { const d = r2((orden[0].s - lec.resumen.saldoAnterior) * k); if (Math.abs(Math.abs(d) - Math.abs(orden[0].m)) < 0.011 && d) orden[0].m = d; }
      for (let i = 1; i < orden.length; i++) { const d = r2((orden[i].s - orden[i - 1].s) * k); if (d && Math.abs(Math.abs(d) - Math.abs(orden[i].m)) < 0.011) orden[i].m = d; }
      saldoFin = orden[orden.length - 1].s; saldoIni = r2(orden[0].s - orden[0].m * k);
    }
    lineas.sort((a, b) => a.f.localeCompare(b.f));
    const cuenta = {};
    lineas.forEach(l => { const b = `${l.f}|${l.m.toFixed(2)}|${clave(l.d)}`; cuenta[b] = (cuenta[b] || 0) + 1; l.k = b + "#" + cuenta[b]; });
    const res = lec.resumen;
    const desde = res.desde || (lineas[0] && lineas[0].f) || null, hasta = res.hasta || (lineas.length ? lineas[lineas.length - 1].f : null);
    const suma = r2(lineas.filter(l => !l.usd).reduce((a2, l) => a2 + l.m, 0));
    const k2 = tarjeta ? -1 : 1;
    const cuadra = res.saldoAnterior != null && res.saldoFinal != null ? Math.abs(r2(res.saldoAnterior + suma * k2) - res.saldoFinal) < 0.011 : null;
    return { lineas, desde, hasta, suma, cuadra, saldoIni, saldoFin, entran: r2(lineas.filter(l => l.m > 0 && !l.usd).reduce((a2, l) => a2 + l.m, 0)), salen: r2(-lineas.filter(l => l.m < 0 && !l.usd).reduce((a2, l) => a2 + l.m, 0)) };
  }

  const clave = d => normal(d).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const comercio = d => clave(d).replace(/\b\d+\b/g, " ").replace(/\b(pos|compra|consumo|pago|ref|no|gt|gua|guatemala|zona|z)\b/g, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 3).join(" ");
  function bonito(t) {
    let s = String(t || "").replace(/\s+/g, " ").trim();
    const letras = s.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, "");
    if (letras && letras === letras.toUpperCase()) s = s.toLowerCase().replace(/(^|[\s\-\/(])([a-záéíóúñ])/g, (a, b, c) => b + c.toUpperCase()).replace(/\b(Bac|Bi|Atm|Pos|Gt|Sa|S\.a\.)\b/g, w => w.toUpperCase());
    return s.slice(0, 280);
  }

  const api = { leer, analizar, interpretar, montoTok, fechaTexto, fechaEn, clave, comercio, bonito, normal, bancoDe, numerosDe };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else raiz.EMT_LECTOR = api;
})(typeof window !== "undefined" ? window : globalThis);
