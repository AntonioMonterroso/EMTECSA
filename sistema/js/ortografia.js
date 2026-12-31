"use strict";
window.EMT_ORTO = (() => {
  const API = "https://api.languagetool.org/v2/check";
  const CLAVE = "emtecsa.sistema.ortografia";
  const PROPIAS = ["emtecsa", "emvolt", "energuate", "eegsa", "deorsa", "deocsa", "kva", "kv", "kw", "hp", "nit", "dpi", "cui", "rtu", "sat", "igss", "fel", "iva", "isr", "banguat", "whatsapp", "tiktok", "linkedin", "youtube", "facebook", "instagram", "gt", "guatemala", "retalhuleu", "cuyotenango", "sayaxché", "petén", "quetzaltenango", "mazatenango", "escuintla", "chimaltenango", "sacatepéquez", "suchitepéquez", "huehuetenango", "totonicapán", "sololá", "alta verapaz", "baja verapaz", "izabal", "zacapa", "chiquimula", "jutiapa", "jalapa", "el progreso", "san marcos", "quiché"];
  const SALTAR = new Set(["whitespace", "typographical", "style", "locale-violation"]);
  const vistos = new Set();
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ignorar = () => { try { return new Set(JSON.parse(localStorage.getItem(CLAVE)) || []); } catch (e) { return new Set(); } };
  const guardarIgnorar = s => { try { localStorage.setItem(CLAVE, JSON.stringify([...s].slice(-400))); } catch (e) {} };

  const NO_ORTO = /^(number|email|url|tel|password|date|time|datetime-local|month|week|color|range|search|hidden|checkbox|radio|file)$/i;
  function marcar(raiz) {
    (raiz.querySelectorAll ? raiz.querySelectorAll("input, textarea") : []).forEach(el => {
      if (el.dataset.ortoListo) return;
      el.dataset.ortoListo = "1";
      const im = (el.getAttribute("inputmode") || "").toLowerCase();
      if (el.tagName === "INPUT" && (NO_ORTO.test(el.type) || ["numeric", "decimal", "tel", "email", "url"].includes(im))) return;
      if (el.closest(".f-monto, .f-pct, .f-cant") || /nit|dpi|cui|codigo|numero|telefono|correo|web|mapa/i.test(el.name || el.dataset.e || "")) return;
      el.setAttribute("spellcheck", "true");
      el.setAttribute("lang", "es");
      if (el.tagName === "TEXTAREA" && !el.getAttribute("autocapitalize")) el.setAttribute("autocapitalize", "sentences");
    });
  }
  function vigilar() {
    marcar(document);
    new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) marcar(n); }))).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", vigilar); else vigilar();

  async function consultar(texto) {
    const partes = [];
    let i = 0;
    while (i < texto.length) { let j = Math.min(texto.length, i + 15000); if (j < texto.length) { const k = texto.lastIndexOf("\n", j); if (k > i + 2000) j = k; } partes.push([i, texto.slice(i, j)]); i = j; }
    const out = [];
    for (const [ini, tx] of partes) {
      const ctl = new AbortController(); const reloj = setTimeout(() => ctl.abort(), 9000);
      try {
        const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ text: tx, language: "es", level: "default" }), signal: ctl.signal });
        if (!r.ok) throw new Error("revisor");
        const j = await r.json();
        (j.matches || []).forEach(m => out.push({ ...m, offset: m.offset + ini }));
      } finally { clearTimeout(reloj); }
    }
    return out;
  }

  function hallazgos(texto, matches) {
    const ign = ignorar();
    const claves = [...String(texto).matchAll(/\{[^{}\n]*\}/g)].map(x => [x.index, x.index + x[0].length]);
    return matches.filter(m => {
      if (claves.some(([a, b]) => m.offset < b && m.offset + m.length > a)) return false;
      const tipo = (m.rule && m.rule.issueType) || "";
      if (SALTAR.has(tipo)) return false;
      if (!m.replacements || !m.replacements.length) return false;
      const pal = texto.substr(m.offset, m.length);
      const p = pal.toLowerCase();
      if (/_{2,}|\{|\}|\d/.test(pal)) return false;
      if (PROPIAS.includes(p) || ign.has(p)) return false;
      if (/^[A-ZÁÉÍÓÚÑ]{2,}$/.test(pal)) return false;
      return true;
    }).map(m => ({ offset: m.offset, length: m.length, pal: texto.substr(m.offset, m.length), msg: m.message, opciones: m.replacements.slice(0, 4).map(r => r.value), ctx: texto.slice(Math.max(0, m.offset - 40), Math.min(texto.length, m.offset + m.length + 40)), ctxIni: Math.max(0, m.offset - 40) }));
  }

  function panel(items) {
    return new Promise(listo => {
      const velo = document.createElement("div"); velo.className = "orto-velo";
      const p = document.createElement("div"); p.className = "orto"; p.setAttribute("role", "dialog"); p.setAttribute("aria-modal", "true"); p.setAttribute("aria-label", "Revisar la ortografía");
      const elegido = items.map(x => x.h.opciones[0]);
      const total = items.length;
      p.innerHTML = `<div class="orto-cab"><h2>Revisar la ortografía</h2><span class="suave">${total} ${total === 1 ? "cosa por revisar" : "cosas por revisar"}</span></div>
        <div class="orto-l">${items.map((x, i) => { const h = x.h, a = h.offset - h.ctxIni; return `<div class="orto-f" data-i="${i}"><p class="orto-ctx">${a > 0 && h.ctxIni > 0 ? "…" : ""}${esc(h.ctx.slice(0, a))}<mark>${esc(h.pal)}</mark>${esc(h.ctx.slice(a + h.length))}…</p><p class="orto-msg suave">${esc(h.msg)}${x.campo ? ` · ${esc(x.campo)}` : ""}</p><div class="orto-op" role="radiogroup" aria-label="Cambiar «${esc(h.pal)}» por">${h.opciones.map((o, j) => `<button type="button" data-op="${i}:${j}" aria-pressed="${j === 0}">${esc(o)}</button>`).join("")}<button type="button" data-op="${i}:-1" aria-pressed="false">Dejar «${esc(h.pal)}»</button></div></div>`; }).join("")}</div>
        <div class="orto-pie"><button class="s-btn suave-b" type="button" data-orto-no>Guardar sin cambiar</button><span class="esp"></span><button class="s-btn lleno" type="button" data-orto-si>Corregir y guardar</button></div>`;
      document.body.append(velo, p);
      const cerrar = v => { velo.remove(); p.remove(); document.removeEventListener("keydown", tecla, true); listo(v); };
      const tecla = e => { if (e.key === "Escape") { e.stopPropagation(); cerrar(null); } };
      document.addEventListener("keydown", tecla, true);
      p.addEventListener("click", e => {
        const b = e.target.closest("[data-op]");
        if (b) { const [i, j] = b.dataset.op.split(":").map(Number); elegido[i] = j < 0 ? null : items[i].h.opciones[j]; b.parentNode.querySelectorAll("[data-op]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); return; }
        if (e.target.closest("[data-orto-no]")) cerrar({ cambios: [], dejar: [] });
        if (e.target.closest("[data-orto-si]")) cerrar({ cambios: items.map((x, i) => ({ ...x, por: elegido[i] })).filter(x => x.por != null), dejar: items.filter((x, i) => elegido[i] == null).map(x => x.h.pal) });
      });
      p.querySelector("[data-orto-si]").focus({ preventScroll: true });
    });
  }

  async function revisar(campos) {
    const l = [...campos].filter(el => el && !el.disabled && !el.readOnly && String(el.value || "").trim().length > 2 && !vistos.has(el.value));
    if (!l.length || !navigator.onLine) return true;
    let items = [];
    try {
      for (const el of l) {
        const hs = hallazgos(el.value, await consultar(el.value));
        const et = el.closest("label") ? (el.closest("label").firstChild && el.closest("label").firstChild.nodeType === 3 ? el.closest("label").firstChild.textContent.trim() : "") : "";
        hs.forEach(h => items.push({ el, h, campo: et }));
      }
    } catch (e) { return true; }
    if (!items.length) { l.forEach(el => vistos.add(el.value)); return true; }
    items = items.slice(0, 40);
    const r = await panel(items);
    if (!r) return false;
    const porCampo = new Map();
    r.cambios.forEach(x => { if (!porCampo.has(x.el)) porCampo.set(x.el, []); porCampo.get(x.el).push(x); });
    porCampo.forEach((cs, el) => {
      let v = el.value;
      cs.sort((a, b) => b.h.offset - a.h.offset).forEach(x => { v = v.slice(0, x.h.offset) + x.por + v.slice(x.h.offset + x.h.length); });
      el.value = v;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
    if (r.dejar.length) { const s = ignorar(); r.dejar.forEach(w => s.add(String(w).toLowerCase())); guardarIgnorar(s); }
    l.forEach(el => vistos.add(el.value));
    return true;
  }

  return { revisar, marcar };
})();
