"use strict";
window.EMT_SELLO = (() => {
  const CLAVE = "emtecsa.sistema.sello.titulo";
  const TITULOS = ["Punto de medida", "Poste", "Transformador", "Acometida", "Antes", "Después"];
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const dirs = new Map();
  let ubic = null, ubicT = 0, rumbo = null, oyendo = false, logo = null;

  const ultimo = () => { try { return localStorage.getItem(CLAVE) || TITULOS[0]; } catch (e) { return TITULOS[0]; } };
  const recordar = t => { try { localStorage.setItem(CLAVE, t); } catch (e) {} };

  function oirBrujula() {
    if (oyendo) return;
    oyendo = true;
    const f = e => {
      const h = e.webkitCompassHeading != null ? e.webkitCompassHeading : e.absolute && e.alpha != null ? (360 - e.alpha) % 360 : null;
      if (h != null && isFinite(h)) rumbo = Math.round(h);
    };
    addEventListener("deviceorientationabsolute", f);
    addEventListener("deviceorientation", f);
  }
  async function pedirBrujula() {
    try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") await DeviceOrientationEvent.requestPermission(); } catch (e) {}
    oirBrujula();
  }
  function ubicacion() {
    if (ubic && Date.now() - ubicT < 60000) return Promise.resolve(ubic);
    return new Promise(ok => {
      if (!navigator.geolocation) { ok(null); return; }
      navigator.geolocation.getCurrentPosition(p => { ubic = { lat: p.coords.latitude, lng: p.coords.longitude, prec: p.coords.accuracy }; ubicT = Date.now(); ok(ubic); }, () => ok(null), { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
    });
  }
  async function direccion(u) {
    const k = u.lat.toFixed(4) + "," + u.lng.toFixed(4);
    if (dirs.has(k)) return dirs.get(k);
    try {
      const ctl = new AbortController(), reloj = setTimeout(() => ctl.abort(), 7000);
      const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${u.lat}&lon=${u.lng}&zoom=17&accept-language=es`, { signal: ctl.signal, headers: { Accept: "application/json" } });
      clearTimeout(reloj);
      const j = await r.json(), a = j.address || {};
      const partes = [...new Set([a.road || a.pedestrian || a.footway, a.neighbourhood || a.suburb || a.quarter, a.village || a.hamlet, a.town || a.city || a.municipality || a.county].filter(Boolean))];
      const d = partes.join(", ") || String(j.display_name || "").split(",").slice(0, 3).join(",").trim();
      dirs.set(k, d);
      return d;
    } catch (e) { return ""; }
  }
  async function cargarLogo() {
    if (logo) return logo;
    try { const im = new Image(); im.src = "../logo/emtecsa-logo-blanco.svg"; await im.decode(); logo = im; } catch (e) { logo = null; }
    return logo;
  }

  function selector() {
    const t = ultimo(), propio = !TITULOS.includes(t);
    return `<div class="f-campo sello-t" data-sello><span>Título de las fotos <small class="suave">sale escrito en cada foto con la fecha, la hora y la ubicación</small></span>
      <div class="sello-chips">${TITULOS.map(x => `<button type="button" data-sello-t="${esc(x)}" aria-pressed="${!propio && x === t}">${esc(x)}</button>`).join("")}</div>
      <input data-sello-otro value="${propio ? esc(t) : ""}" placeholder="Otro título" autocomplete="off" aria-label="Otro título para las fotos"></div>`;
  }
  function activar(raiz) {
    const caja = raiz.querySelector("[data-sello]"); if (!caja) return;
    const otro = caja.querySelector("[data-sello-otro]");
    caja.addEventListener("click", e => {
      const b = e.target.closest("[data-sello-t]"); if (!b) return;
      caja.querySelectorAll("[data-sello-t]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
      otro.value = ""; recordar(b.dataset.selloT);
      pedirBrujula();
    });
    otro.addEventListener("input", () => { if (otro.value.trim()) { caja.querySelectorAll("[data-sello-t]").forEach(x => x.setAttribute("aria-pressed", "false")); recordar(otro.value.trim()); } });
    oirBrujula();
  }
  function tituloDe(raiz) {
    const caja = raiz.querySelector("[data-sello]"); if (!caja) return ultimo();
    const otro = caja.querySelector("[data-sello-otro]").value.trim();
    const b = caja.querySelector('[data-sello-t][aria-pressed="true"]');
    return otro || (b ? b.dataset.selloT : ultimo());
  }

  function partir(g, texto, ancho) {
    const pal = String(texto).split(/\s+/), out = [];
    let l = "";
    for (const p of pal) { const t = l ? l + " " + p : p; if (g.measureText(t).width > ancho && l) { out.push(l); l = p; } else l = t; }
    if (l) out.push(l);
    return out;
  }
  const dos = n => String(n).padStart(2, "0");
  async function sellar(file, d) {
    let img = null;
    try { img = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch (e) { try { img = await createImageBitmap(file); } catch (e2) { return file; } }
    const max = 2200, k = Math.min(1, max / Math.max(img.width, img.height));
    const w = Math.round(img.width * k), h = Math.round(img.height * k);
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const g = cv.getContext("2d");
    g.drawImage(img, 0, 0, w, h);
    const s = Math.max(15, Math.round(Math.min(w, h) * 0.034)), pad = Math.round(s * 0.9), alto = Math.round(s * 1.32);
    const fuente = `600 ${s}px "Plus Jakarta Sans", system-ui, sans-serif`;
    try { await document.fonts.load(fuente); } catch (e) {}
    g.font = fuente;
    const f = d.fecha || new Date();
    const u = d.ubic;
    const crudas = [d.titulo, d.cliente, `${dos(f.getDate())}/${dos(f.getMonth() + 1)}/${f.getFullYear()} ${dos(f.getHours())}:${dos(f.getMinutes())}`, u ? `${u.lat.toFixed(5)}, ${u.lng.toFixed(5)} (±${Math.round(u.prec)} m)` : "Sin ubicación del teléfono", d.direccion].filter(x => String(x || "").trim());
    const anchoTxt = w * 0.78 - pad;
    const lineas = crudas.flatMap(t => partir(g, t, anchoTxt));
    const bloque = lineas.length * alto + pad * 1.6;
    const grad = g.createLinearGradient(0, h - bloque - pad * 2, 0, h);
    grad.addColorStop(0, "rgba(0,0,0,0)"); grad.addColorStop(0.35, "rgba(0,0,0,0.38)"); grad.addColorStop(1, "rgba(0,0,0,0.62)");
    g.fillStyle = grad; g.fillRect(0, h - bloque - pad * 2, w, bloque + pad * 2);
    g.textBaseline = "alphabetic";
    g.shadowColor = "rgba(0,0,0,0.55)"; g.shadowBlur = Math.round(s * 0.35); g.shadowOffsetY = Math.round(s * 0.08);
    lineas.forEach((l, i) => { g.font = i === 0 ? `700 ${Math.round(s * 1.06)}px "Plus Jakarta Sans", system-ui, sans-serif` : fuente; g.fillStyle = "#ffffff"; g.fillText(l, pad, h - bloque + pad + alto * (i + 0.82)); });
    if (rumbo != null) {
      const cx = w - pad - s * 1.3, cy = h - pad - s * 2.4, r = s * 1.05;
      g.save(); g.translate(cx, cy); g.rotate((-rumbo * Math.PI) / 180);
      g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.42, r * 0.5); g.lineTo(0, r * 0.22); g.lineTo(-r * 0.42, r * 0.5); g.closePath(); g.fill();
      g.restore();
      g.font = `700 ${Math.round(s * 1.15)}px "Plus Jakarta Sans", system-ui, sans-serif`; g.textAlign = "center"; g.fillText("N", cx, cy + r + s * 1.15);
      g.font = fuente; g.fillText(`${rumbo}°`, cx, cy + r + s * 2.3); g.textAlign = "left";
    }
    g.shadowColor = "transparent";
    const lg = await cargarLogo();
    if (lg) {
      const lw = Math.round(Math.min(w, h) * 0.24), lh = Math.round(lw * (lg.naturalHeight / lg.naturalWidth || 0.16));
      g.globalAlpha = 0.92;
      g.fillStyle = "rgba(0,0,0,0.28)";
      const rx = w - lw - pad * 1.6, ry = pad * 0.8, rw = lw + pad * 1.2, rh = lh + pad * 0.9, rr = rh / 2;
      g.beginPath(); g.moveTo(rx + rr, ry); g.arcTo(rx + rw, ry, rx + rw, ry + rh, rr); g.arcTo(rx + rw, ry + rh, rx, ry + rh, rr); g.arcTo(rx, ry + rh, rx, ry, rr); g.arcTo(rx, ry, rx + rw, ry, rr); g.closePath(); g.fill();
      g.drawImage(lg, rx + pad * 0.6, ry + pad * 0.45, lw, lh);
      g.globalAlpha = 1;
    }
    const blob = await new Promise(r => cv.toBlob(r, "image/jpeg", 0.88));
    if (!blob) return file;
    const nombre = String(file.name || "foto").replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], nombre, { type: "image/jpeg", lastModified: Date.now() });
  }

  async function lote(files, raiz, datos) {
    const titulo = tituloDe(raiz);
    recordar(titulo);
    const u = await ubicacion();
    const dir = u ? await direccion(u) : "";
    const out = [];
    for (const f of files) {
      if (!/^image\//.test(f.type || "") && !/\.(jpe?g|png|heic|webp)$/i.test(f.name || "")) { out.push(f); continue; }
      try { out.push(await sellar(f, { titulo, cliente: datos.cliente, ubic: u, direccion: dir || datos.direccion || "", fecha: new Date(f.lastModified || Date.now()) })); } catch (e) { out.push(f); }
    }
    return out;
  }

  return { selector, activar, lote, sellar };
})();
