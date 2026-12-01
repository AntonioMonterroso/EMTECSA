"use strict";
(() => {
  const CFG = window.EMTECSA_CONFIG || {};
  const nube = !!(CFG.url && CFG.llave && window.supabase);
  const sb = nube ? window.supabase.createClient(CFG.url, CFG.llave, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  const raiz = document.getElementById("f");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const t = s => String(s == null ? "" : s).trim();
  const ico = (n, w = 18) => window.EMT && window.EMT.ico ? window.EMT.ico(n, w) : "";
  const nitBonito = n => { const x = t(n).toUpperCase().replace(/[^0-9K]/g, ""); return x.length > 1 ? x.slice(0, -1) + "-" + x.slice(-1) : t(n); };
  const url = u => { const x = t(u); if (!x) return ""; return /^https?:\/\//i.test(x) ? x : "https://" + x.replace(/^\/+/, ""); };
  const soloNum = s => t(s).replace(/[^0-9]/g, "");
  const tel = s => { const n = soloNum(s); return n.length === 8 ? "+502" + n : n ? "+" + n : ""; };
  const REDES = [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["linkedin", "LinkedIn"], ["youtube", "YouTube"]];

  function aviso(texto) {
    const caja = document.querySelector("[data-avisos]");
    const el = document.createElement("div"); el.className = "aviso"; el.textContent = texto;
    caja.appendChild(el); setTimeout(() => el.remove(), 3200);
  }

  function vcard(e) {
    const l = ["BEGIN:VCARD", "VERSION:3.0", `FN:${e.nombre || "EMTECSA"}`, `ORG:${e.razon_social || e.nombre || "EMTECSA"}`];
    if (e.telefono) l.push(`TEL;TYPE=WORK,VOICE:${tel(e.telefono)}`);
    if (e.whatsapp) l.push(`TEL;TYPE=CELL:${tel(e.whatsapp)}`);
    if (e.correo) l.push(`EMAIL;TYPE=WORK:${e.correo}`);
    if (e.web) l.push(`URL:${url(e.web)}`);
    if (e.direccion) l.push(`ADR;TYPE=WORK:;;${e.direccion};${e.ciudad || ""};;;Guatemala`);
    l.push("END:VCARD");
    return new Blob([l.join("\r\n")], { type: "text/vcard" });
  }

  function pintar(e) {
    const fila = (k, v) => t(v) ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : "";
    const fiscales = [fila("Razón social", esc(e.razon_social)), fila("Nombre comercial", esc(e.nombre)), fila("NIT", e.nit ? `${esc(nitBonito(e.nit))}<button class="f-copia" type="button" data-copiar="${esc(nitBonito(e.nit))}">Copiar</button>` : ""), fila("Dirección", esc([e.direccion, e.ciudad].filter(x => t(x)).join(", "))), fila("Representante legal", esc([e.rep_nombre, e.rep_puesto].filter(x => t(x)).join(", ")))].join("");
    const contacto = [fila("Teléfono", e.telefono ? `<a href="tel:${esc(tel(e.telefono))}">${esc(e.telefono)}</a>` : ""), fila("WhatsApp", e.whatsapp ? `<a href="https://wa.me/${esc(soloNum(tel(e.whatsapp)))}" target="_blank" rel="noopener">${esc(e.whatsapp)}</a>` : ""), fila("Correo", e.correo ? `<a href="mailto:${esc(e.correo)}">${esc(e.correo)}</a>` : ""), fila("Sitio web", e.web ? `<a href="${esc(url(e.web))}" target="_blank" rel="noopener">${esc(e.web)}</a>` : ""), fila("Ubicación", e.mapa ? `<a href="${esc(url(e.mapa))}" target="_blank" rel="noopener">Ver en el mapa</a>` : "")].join("");
    const redes = REDES.filter(([k]) => t(e[k])).map(([k, n]) => `<a class="e-btn" href="${esc(url(e[k]))}" target="_blank" rel="noopener">${esc(n)}</a>`).join("");
    const banco = [fila("Banco", esc(e.banco)), fila("Tipo de cuenta", esc(e.banco_tipo)), fila("Número de cuenta", e.banco_numero ? `${esc(e.banco_numero)}<button class="f-copia" type="button" data-copiar="${esc(e.banco_numero)}">Copiar</button>` : ""), fila("A nombre de", esc(e.banco_titular)), fila("Moneda", esc(e.banco_moneda))].join("");
    raiz.innerHTML = `
      <section class="f-hero">
        <span class="eti">Datos de la empresa</span>
        <h1>${esc(e.razon_social || e.nombre || "EMTECSA")}</h1>
        ${e.razon_social && e.nombre ? `<p>${esc(e.nombre)}</p>` : ""}
        <div class="f-acc">
          ${e.telefono ? `<a class="e-btn e-btn-salida" href="tel:${esc(tel(e.telefono))}">${ico("phone", 17)}Llamar</a>` : ""}
          ${e.whatsapp ? `<a class="e-btn e-btn-salida" href="https://wa.me/${esc(soloNum(tel(e.whatsapp)))}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
          <button class="e-btn e-btn-salida" type="button" data-vcard>${ico("download", 17)}Guardar contacto</button>
          <a class="e-btn e-btn-salida" href="../logo/emtecsa-logo.svg" download="EMTECSA-logo.svg">${ico("download", 17)}Logo</a>
        </div>
      </section>
      ${fiscales ? `<section class="f-caja"><h2>Datos fiscales</h2><dl class="f-dl">${fiscales}</dl></section>` : ""}
      ${contacto ? `<section class="f-caja"><h2>Contacto</h2><dl class="f-dl">${contacto}</dl></section>` : ""}
      ${redes ? `<section class="f-caja"><h2>Redes sociales</h2><div class="f-redes">${redes}</div></section>` : ""}
      ${banco ? `<section class="f-caja"><h2>Cuenta para pagos</h2><dl class="f-dl">${banco}</dl></section>` : ""}
      <p class="f-pie suave">${esc(e.nombre || "EMTECSA")} · ${new Date().getFullYear()}</p>`;
    raiz.addEventListener("click", async ev => {
      const c = ev.target.closest("[data-copiar]");
      if (c) { try { await navigator.clipboard.writeText(c.dataset.copiar); aviso("Copiado."); } catch (er) { aviso("No se pudo copiar."); } return; }
      if (ev.target.closest("[data-vcard]")) {
        const u = URL.createObjectURL(vcard(e)), a = document.createElement("a");
        a.href = u; a.download = `${e.nombre || "EMTECSA"}.vcf`; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(u), 30000);
      }
    });
  }

  async function iniciar() {
    if (!nube) { raiz.innerHTML = `<div class="vacio"><h1>Datos de la empresa</h1><p class="suave">Esta página se ve cuando el sistema está conectado.</p></div>`; return; }
    try {
      const r = await sb.rpc("ficha_empresa");
      if (r.error) throw r.error;
      const e = r.data || {};
      if (!Object.keys(e).length) { raiz.innerHTML = `<div class="vacio"><h1>Todavía no hay datos</h1><p class="suave">La empresa aún no ha llenado sus datos.</p></div>`; return; }
      document.title = `Datos de ${e.nombre || "EMTECSA"}`;
      pintar(e);
    } catch (er) {
      raiz.innerHTML = `<div class="vacio"><h1>No se pudieron cargar los datos</h1><p class="suave">Revise el internet y vuelva a abrir el enlace.</p></div>`;
    }
  }
  iniciar();
})();
