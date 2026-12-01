"use strict";
window.EMT_FICHA = (() => {
  const A = () => window.EMT_APP;
  const D = window.EMT_DATOS;
  const QR_LIB = ["https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js", "sha384-mZT2gIty7ZDdOGkxfP6joZcYdMW1Jvj9dRlfpTmaJAKKXTqzygtB22k7FLe+KZC1"];
  let qrCarga = null;
  const REDES = [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["linkedin", "LinkedIn"], ["youtube", "YouTube"]];
  const t = s => String(s == null ? "" : s).trim();
  const enlace = () => new URL("../ficha/", location.href).href;

  function cargarQR() {
    if (window.qrcode) return Promise.resolve();
    return qrCarga || (qrCarga = new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = QR_LIB[0]; s.integrity = QR_LIB[1]; s.crossOrigin = "anonymous";
      s.onload = ok; s.onerror = () => { qrCarga = null; mal(new Error("No se pudo armar el código QR. Revise el internet.")); };
      document.head.appendChild(s);
    }));
  }
  function matriz(texto) {
    const q = window.qrcode(0, "M"); q.addData(texto); q.make();
    const n = q.getModuleCount(), m = [];
    for (let y = 0; y < n; y++) { m.push([]); for (let x = 0; x < n; x++) m[y].push(q.isDark(y, x)); }
    return m;
  }
  function qrSVG(texto) {
    const m = matriz(texto), n = m.length, b = 2;
    let d = "";
    m.forEach((f, y) => f.forEach((v, x) => { if (v) d += `M${x + b} ${y + b}h1v1h-1z`; }));
    return `<svg viewBox="0 0 ${n + 2 * b} ${n + 2 * b}" role="img" aria-label="Código QR de los datos de la empresa" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#07111F"/></svg>`;
  }
  async function qrPNG(texto, px = 720) {
    const m = matriz(texto), n = m.length, b = 3, c = Math.floor(px / (n + 2 * b));
    const cv = document.createElement("canvas"); cv.width = cv.height = c * (n + 2 * b);
    const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#07111F";
    m.forEach((f, y) => f.forEach((v, x) => { if (v) g.fillRect((x + b) * c, (y + b) * c, c, c); }));
    return new Promise(r => cv.toBlob(r, "image/png"));
  }

  const filasDe = e => ({
    fiscales: [["Razón social", e.razon_social], ["Nombre comercial", e.nombre], ["NIT", e.nit ? D.nitBonito(e.nit) : ""], ["Dirección", [e.direccion, e.ciudad].filter(x => t(x)).join(", ")], ["Representante legal", [e.rep_nombre, e.rep_puesto].filter(x => t(x)).join(", ")]],
    contacto: [["Teléfono", e.telefono], ["WhatsApp", e.whatsapp], ["Correo", e.correo], ["Sitio web", e.web], ["Ubicación", e.mapa]],
    redes: REDES.map(([k, n]) => [n, e[k]]),
    banco: [["Banco", e.banco], ["Tipo de cuenta", e.banco_tipo], ["Número de cuenta", e.banco_numero], ["A nombre de", e.banco_titular], ["Moneda", e.banco_moneda]]
  });

  async function pdf(e, papeles) {
    const PDF = window.EMT_PDF.base;
    const [fR, fS, fB, fX] = await PDF.preparar();
    const { PDFDocument, rgb } = window.PDFLib;
    const hex = h => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
    const doc = await PDFDocument.create();
    doc.registerFontkit(window.fontkit);
    doc.setTitle(`Datos de ${e.nombre || "EMTECSA"}`);
    const F = { r: await doc.embedFont(fR), s: await doc.embedFont(fS), b: await doc.embedFont(fB), x: await doc.embedFont(fX) };
    const { W, H, M, COL } = PDF;
    const pg = doc.addPage([W, H]);
    const txt = (s, x, y, o = {}) => { const f = o.f || F.r, sz = o.s || 10; const w = f.widthOfTextAtSize(s, sz); pg.drawText(s, { x: o.der ? x - w : x, y, size: sz, font: f, color: hex(o.c || COL.texto) }); };
    const logo = await doc.embedPng(await PDF.svgAPng("../logo/emtecsa-logo.svg", 700));
    const lw = 170, lh = lw * logo.height / logo.width;
    pg.drawImage(logo, { x: M, y: H - M - lh, width: lw, height: lh });
    const qr = await doc.embedPng(await (await qrPNG(enlace(), 600)).arrayBuffer());
    const qs = 118;
    pg.drawImage(qr, { x: W - M - qs, y: H - M - qs + 10, width: qs, height: qs });
    txt("Escanee para ver estos datos", W - M - qs / 2 - F.r.widthOfTextAtSize("Escanee para ver estos datos", 7.5) / 2, H - M - qs, { s: 7.5, c: COL.gris });
    let y = H - M - lh - 34;
    txt("Datos de la empresa", M, y, { f: F.x, s: 22 }); y -= 18;
    txt(new Date().toLocaleDateString("es-GT", { day: "numeric", month: "long", year: "numeric" }), M, y, { s: 9.5, c: COL.gris }); y -= 30;
    y = Math.min(y, H - M - qs - 26);
    const ancho = W - 2 * M;
    const seccion = (titulo, filas) => {
      const l = filas.filter(([, v]) => t(v));
      if (!l.length) return;
      if (y < 160) return;
      txt(titulo.toUpperCase(), M, y, { f: F.b, s: 8.5, c: COL.latonT }); y -= 8;
      pg.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: hex(COL.linea) }); y -= 16;
      l.forEach(([k, v]) => {
        const ls = PDF.partir(t(v), F.s, 10, ancho - 150);
        txt(k, M, y, { s: 9.5, c: COL.gris });
        ls.forEach((ln, i) => txt(ln, M + 150, y - i * 13, { f: F.s, s: 10 }));
        y -= Math.max(1, ls.length) * 13 + 7;
      });
      y -= 12;
    };
    const fl = filasDe(e);
    seccion("Datos fiscales", fl.fiscales);
    seccion("Contacto", fl.contacto);
    seccion("Redes sociales", fl.redes);
    seccion("Cuenta para pagos", fl.banco);
    if (papeles.length) { txt("PAPELES ADJUNTOS", M, y, { f: F.b, s: 8.5, c: COL.latonT }); y -= 16; papeles.forEach(p => { if (y > 70) { txt("• " + p.nombre, M, y, { s: 10 }); y -= 14; } }); }
    txt(`Enlace: ${enlace()}`, M, 40, { s: 8, c: COL.gris });
    const fallas = [];
    for (const p of papeles) {
      try {
        const url = await D.archivoLicitacion(p.archivo); if (!url) throw new Error("sin archivo");
        const bl = await (await fetch(url)).blob(), buf = await bl.arrayBuffer();
        if (/pdf/i.test(bl.type) || /\.pdf$/i.test(p.archivo_nombre || "")) {
          const otro = await PDFDocument.load(buf, { ignoreEncryption: true });
          (await doc.copyPages(otro, otro.getPageIndices())).forEach(x => doc.addPage(x));
        } else if (/image\/(png|jpe?g)/i.test(bl.type)) {
          const img = /png/i.test(bl.type) ? await doc.embedPng(buf) : await doc.embedJpg(buf);
          const hp = doc.addPage([W, H]), esc = Math.min((W - 2 * M) / img.width, (H - 2 * M) / img.height);
          hp.drawImage(img, { x: (W - img.width * esc) / 2, y: (H - img.height * esc) / 2, width: img.width * esc, height: img.height * esc });
        } else throw new Error("tipo");
      } catch (er) { fallas.push(p.nombre); }
    }
    return { bytes: await doc.save(), fallas };
  }

  async function compartir() {
    const { modal, esc, ico, aviso, cerrarCapas } = A();
    const [e, docs] = await Promise.all([D.empresa(), D.documentosEmpresa ? D.documentosEmpresa().catch(() => []) : []]);
    const conArch = docs.filter(x => x.archivo);
    await cargarQR();
    const url = enlace();
    const vencido = x => x.vence && x.vence < new Date().toLocaleDateString("en-CA", { timeZone: "America/Guatemala" });
    modal({
      titulo: "Compartir los datos de la empresa", guardarTxt: "Ver el PDF",
      extra: `<button class="s-btn suave-b" type="button" data-f-qr>${ico("download", 15)}Bajar el QR</button>`,
      cuerpo: `<div class="ficha-c"><div class="ficha-qr">${qrSVG(url)}</div><div class="ficha-t"><p class="suave">Datos fiscales, contacto, redes, cuenta para pagos y logo de ${esc(e.nombre || "EMTECSA")}. Lo que esté vacío en Empresa no sale.</p><code class="ficha-url">${esc(url)}</code><div class="fila-b"><button class="s-btn suave-b chico" type="button" data-f-copiar>${ico("layers", 14)}Copiar el enlace</button><button class="s-btn suave-b chico" type="button" data-f-wa>${ico("chat", 14)}WhatsApp</button><a class="s-btn suave-b chico" href="${esc(url)}" target="_blank" rel="noopener">${ico("eye", 14)}Abrir</a></div></div></div>
        <div class="f-campo"><span>Papeles que van en el PDF</span>${conArch.length ? `<div class="inc-auto">${conArch.map(x => `<label class="inc-f"><input type="checkbox" name="papel" value="${x.id}" ${vencido(x) ? "" : "checked"}><span>${esc(x.nombre)}${vencido(x) ? ' <span class="chip ambar chico-c">Vencido</span>' : ""}</span></label>`).join("")}</div><small>El enlace y el QR muestran los datos. Los papeles solo van en el PDF.</small>` : `<small>Todavía no hay papeles con archivo. Se suben en Ventas › Licitaciones › Papeles de la empresa.</small>`}</div>`,
      alAbrir: (f, m) => {
        m.addEventListener("click", async ev => {
          if (ev.target.closest("[data-f-copiar]")) { try { await navigator.clipboard.writeText(url); aviso("Enlace copiado."); } catch (er) { aviso("No se pudo copiar. Mantenga presionado el enlace para copiarlo.", "mal"); } }
          if (ev.target.closest("[data-f-wa]")) window.open(`https://wa.me/?text=${encodeURIComponent(`Datos de ${e.nombre || "EMTECSA"}: ${url}`)}`, "_blank", "noopener");
          if (ev.target.closest("[data-f-qr]")) { const b = await qrPNG(url, 1200); window.EMT_PREVIA.bajar(b, `QR ${e.nombre || "EMTECSA"}.png`); }
        });
      },
      alGuardar: async f => {
        const ids = new Set([...f.querySelectorAll("[name=papel]:checked")].map(x => Number(x.value)));
        const r = await pdf(e, conArch.filter(x => ids.has(Number(x.id))));
        cerrarCapas();
        if (r.fallas.length) aviso(`No se pudo agregar: ${r.fallas.join(", ")}.`, "mal");
        window.EMT_PREVIA.abrir({ titulo: "Datos de la empresa", pdf: r.bytes, nombre: `Datos de ${e.nombre || "EMTECSA"}.pdf` });
      }
    });
  }

  return { compartir, REDES, enlace };
})();
