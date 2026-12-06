"use strict";
window.EMT_CLIENTES = (() => {
  let cliTab = "cotizaciones", cliTabDe = 0;
  const D = window.EMT_DATOS;
  const A = () => window.EMT_APP;
  const ICONO = { industria: ["building", "marino"], comercio: ["cart", "azul"], gobierno: ["shield", "gris"], residencial: ["home", "mezcla"], distribuidora: ["zap", "laton"] };
  const VOLT_P = ["13.2 kV", "34.5 kV", "69 kV"];
  const VOLT_S = ["120/240 V", "240/120 V", "208/120 V", "480/277 V"];
  const telLimpio = t => String(t || "").replace(/[^\d+]/g, "");
  const iniciales = n => (n || "?").trim().split(/\s+/).slice(0, 2).map(p => p[0]).join("").toUpperCase();
  let tipoF = "", buscaC = "";
  const equipoTxt = q => {
    const nom = { transformador: "Transformador", tablero: "Tablero", medidor: "Medidor", otro: "Equipo" }[q.tipo] || "Equipo";
    return [nom + (q.kva ? ` ${A().cant(q.kva)} kVA` : ""), q.fases ? (q.fases === 3 ? "trifásico" : "monofásico") : ""].filter(Boolean).join(" · ");
  };

  async function vista(v, sub) {
    const id = Number(sub);
    if (sub && id) return ficha(v, id);
    return lista(v);
  }

  async function lista(v) {
    const { $, esc, ico } = A();
    const p = A().sesion().perfil;
    const puede = D.puede(p, "editarCliente");
    const todos = await D.clientes();
    v.innerHTML = `
      <div class="cuerpo">
        <div class="cab-v"><div><h1 class="t">Clientes</h1><p class="desc">Las empresas que le compran a EMTECSA, con sus plantas, contactos, crédito y equipos instalados.</p></div>${puede ? `<button class="s-btn lleno" type="button" data-nuevo-cli>${ico("plus", 16)}Agregar cliente</button>` : ""}</div>
        ${todos.length ? (() => { const act = todos.filter(c => c.activo !== false), cred = act.filter(c => c.dias_credito), rev = act.filter(c => !D.nitValido(c.nit)), mes = (d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 7))(new Date()), nuevos = act.filter(c => String(c.creado || "").slice(0, 7) === mes); return `<div class="widgets cifras">
          <div class="w"><span class="w-cab"><span class="icono azul">${ico("building", 18)}</span></span><span class="l">Clientes</span><b>${act.length}</b><small>${todos.length - act.length ? `${todos.length - act.length} archivados` : "Todos activos"}</small></div>
          <div class="w"><span class="w-cab"><span class="icono verde">${ico("wallet", 18)}</span></span><span class="l">Con crédito</span><b>${cred.length}</b><small>${act.length - cred.length} de contado</small></div>
          <div class="w"><span class="w-cab"><span class="icono laton">${ico("plus", 18)}</span></span><span class="l">Nuevos este mes</span><b>${nuevos.length}</b><small>${nuevos.length === 1 ? "Cliente agregado" : "Clientes agregados"}</small></div>
          <div class="w"><span class="w-cab"><span class="icono ${rev.length ? "ambar" : "gris"}">${ico("alerta", 18)}</span></span><span class="l">NIT por revisar</span><b>${rev.length}</b><small>${rev.length ? "No pasa la validación" : "Todos los NIT bien"}</small></div>
        </div>`; })() : ""}
        ${D.nube ? "" : `<div class="nota-local">${ico("shield", 18)}<span>Modo de prueba: los clientes se guardan en esta computadora y se suben a la base de EMTECSA cuando se conecte.</span></div>`}
        <div class="herr">
          <div class="chips-f" role="group" aria-label="Tipo de cliente">${[["", "Todos"], ...Object.entries(D.TIPOS), ...(todos.some(c => c.activo === false) ? [["archivados", "Archivados"]] : [])].map(([k, n]) => `<button type="button" data-tipo="${k}" aria-pressed="${tipoF === k}">${esc(n)} · ${todos.filter(c => k === "archivados" ? c.activo === false : c.activo !== false && (!k || c.tipo === k)).length}</button>`).join("")}</div>
          <label class="busca-v"><span class="sr">Buscar cliente</span>${ico("search", 16)}<input type="search" placeholder="Buscar por nombre, NIT, contacto o teléfono" value="${esc(buscaC)}" data-busca-cli></label>
        </div>
        <div data-res-cli></div>
      </div>`;
    const res = $("[data-res-cli]", v);
    const pintar = () => {
      const q = buscaC.toLowerCase().trim(), qn = D.normalNit(buscaC), qt = buscaC.replace(/\D/g, "");
      const l = todos.filter(c => (tipoF === "archivados" ? c.activo === false : c.activo !== false && (!tipoF || c.tipo === tipoF)) && (!q
        || [c.nombre, c.razon_social, c.codigo, c.correo, ...c.contactos.map(k => k.nombre + " " + (k.correo || ""))].join(" ").toLowerCase().includes(q)
        || (qn.length > 2 && D.normalNit(c.nit).includes(qn))
        || (qt.length > 3 && [c.telefono, ...c.contactos.map(k => k.telefono)].some(t => telLimpio(t).includes(qt)))));
      if (!todos.length) { res.innerHTML = `<div class="vacio"><span class="icono azul">${ico("building", 24)}</span><h2>Todavía no hay clientes</h2><p>Agregue la primera empresa con su NIT. Después le pone sus plantas, contactos y los equipos que tiene instalados.</p>${puede ? `<button class="s-btn lleno" type="button" data-nuevo-cli>${ico("plus", 16)}Agregar cliente</button>` : ""}</div>`; return; }
      res.innerHTML = l.length ? `<div class="grupo-t">${l.length} ${l.length === 1 ? "cliente" : "clientes"}</div><div class="lista">${l.map(c => {
        const [i, col] = ICONO[c.tipo] || ICONO.industria;
        return `<a class="fila" href="#/clientes/${c.id}"><span class="icono ${col}">${ico(i, 18)}</span><span><b>${esc(c.nombre)}</b><small>NIT ${esc(D.nitBonito(c.nit))}${D.nitValido(c.nit) ? "" : ' <span class="falta">por revisar</span>'} · ${esc(D.TIPOS[c.tipo])} · ${c.sitios} ${c.sitios === 1 ? "sitio" : "sitios"} · ${c.contactos.length} ${c.contactos.length === 1 ? "contacto" : "contactos"}</small></span>
          <span class="der">${c.activo === false ? '<span class="chip gris">Archivado</span>' : c.dias_credito ? `<span class="chip verde">Crédito ${c.dias_credito} días</span>` : '<span class="chip gris">Contado</span>'}</span><span class="chev">${ico("chev", 16, 2.2)}</span></a>`; }).join("")}</div>`
        : `<div class="vacio"><h2>Nadie con «${esc(buscaC)}»</h2><p>Busque por nombre, NIT, contacto o teléfono${tipoF ? ", o quite el filtro de tipo" : ""}.</p></div>`;
    };
    pintar();
    $("[data-busca-cli]", v).addEventListener("input", e => { buscaC = e.target.value; pintar(); });
    v.onclick = e => {
      const t = e.target.closest("[data-tipo]");
      if (t) { tipoF = t.dataset.tipo; v.querySelectorAll("[data-tipo]").forEach(b => b.setAttribute("aria-pressed", String(b === t))); pintar(); }
      if (e.target.closest("[data-nuevo-cli]")) editarCliente(null);
    };
  }

  async function ficha(v, id) {
    const { $, esc, ico, Q } = A();
    const c = await D.cliente(id);
    const cots = c ? await window.EMT_COTIZACIONES.delCliente(id) : [];
    const obrasC = c ? (await D.obras().catch(() => [])).filter(o => o.cliente_id === id) : [];
    const ec = c && D.puede(A().sesion().perfil, "verCobros") && D.estadoCuenta ? await D.estadoCuenta(id).catch(() => null) : null;
    if (cliTabDe !== id) { cliTabDe = id; cliTab = "cotizaciones"; }
    const p = A().sesion().perfil;
    const edC = D.puede(p, "editarCliente"), edQ = D.puede(p, "editarEquipo");
    if (!c) { v.innerHTML = `<div class="vacio"><h2>No se encontró ese cliente</h2><p>Puede que lo hayan quitado.</p><a class="s-btn suave-b" href="#/clientes">Ver clientes</a></div>`; return; }
    const [ic, col] = ICONO[c.tipo] || ICONO.industria;
    const nitOk = D.nitValido(c.nit);
    const sitioDe = sid => (c.sitios.find(s => s.id === sid) || {}).nombre;
    v.innerHTML = `
      <div class="cuerpo">
        <a class="volver" href="#/clientes">${ico("chev", 16, 2.2)}Clientes</a>
        <div class="cab-v">
          <div class="cab-cli"><span class="icono ${col} grande">${ico(ic, 26)}</span><div><h1 class="t">${esc(c.nombre)}</h1>${c.activo === false ? '<p><span class="chip gris">Archivado</span></p>' : ""}<p>${c.razon_social ? esc(c.razon_social) + " · " : ""}NIT ${esc(D.nitBonito(c.nit))} · ${esc(D.TIPOS[c.tipo])} · ${esc(c.codigo)}</p>${!nitOk ? `<p class="aviso-nit">${ico("alerta", 15)}El dígito verificador del NIT no coincide. Revíselo.</p>` : ""}</div></div>
          <div class="fila-b">${edC ? `<button class="s-btn suave-b" type="button" data-ed-cli>${ico("pen", 15)}Editar</button>` : ""}${D.puede(p, "editarCotizacion") ? `<button class="s-btn lleno" type="button" data-nueva-cot>${ico("plus", 16)}Nueva cotización</button>` : ""}</div>
        </div>
        <div class="datos-cli">
          <div><small>Dirección fiscal</small><span>${esc([c.direccion, c.municipio, c.departamento].filter(Boolean).join(", ") || "—")}</span></div>
          <div><small>Teléfono</small><span>${c.telefono ? `<a href="tel:${esc(telLimpio(c.telefono))}">${esc(c.telefono)}</a>` : "—"}</span></div>
          <div><small>Correo</small><span>${c.correo ? `<a href="mailto:${esc(c.correo)}">${esc(c.correo)}</a>` : "—"}</span></div>
          <div><small>Crédito</small><span>${c.dias_credito ? `${c.dias_credito} días` : "Contado"}${c.limite_credito != null ? ` · límite <span class="e-cifra">${esc(Q(c.limite_credito))}</span>` : ""}${c.agente_iva ? `<br>Agente de retención de IVA · ${esc(A().cant(c.ret_iva_pct))} %` : ""}</span></div>
          ${ec && (ec.cargos || ec.abonos) ? `<div><small>${ec.saldo < 0 ? "A favor" : "Saldo"}</small><span class="e-cifra"><b>${esc(Q(Math.abs(ec.saldo)))}</b></span></div><div><small>Vencido</small><span class="e-cifra ${ec.vencido ? "falta" : ""}">${esc(Q(ec.vencido))}</span></div><div class="ancho2"><small>Dinero</small><span><a href="#/cobros/clientes/${c.id}">Ver su estado de cuenta</a></span></div>` : ""}
          ${c.notas ? `<div class="ancho2"><small>Notas</small><span>${esc(c.notas)}</span></div>` : ""}
        </div>

        <nav class="seg pest-o pest-cli" aria-label="Partes del cliente">${[["cotizaciones", "Cotizaciones", cots.length], ["obras", "Obras", obrasC.length], ["sitios", "Sitios", c.sitios.length], ["contactos", "Contactos", c.contactos.length]].map(([k, t, n]) => `<button type="button" data-cli-tab="${k}" aria-pressed="${cliTab === k}">${t}<span class="cuenta-t">${n}</span></button>`).join("")}</nav>
        <div class="cli-sec" data-cli-sec="sitios" ${cliTab === "sitios" ? "" : "hidden"}>
        <div class="sub"><h2>Sitios · ${c.sitios.length}</h2>${edC ? `<button class="s-btn suave-b" type="button" data-nuevo-sitio>${ico("plus", 15)}Agregar sitio</button>` : ""}</div>
        ${c.sitios.length ? c.sitios.map(s => `
          <section class="sitio">
            <div class="sitio-cab"><span class="icono azul">${ico("map", 18)}</span><div><b>${esc(s.nombre)}</b><small>${esc([s.direccion, s.municipio, s.departamento].filter(Boolean).join(", ") || "Sin dirección")}</small>${s.lat != null ? `<small class="coords-s">${esc(s.lat + ", " + s.lng)}</small>` : ""}</div>
              <div class="acc">${s.lat != null || s.mapa_url ? `<a class="s-ib" href="${esc(s.mapa_url || `https://www.google.com/maps?q=${s.lat},${s.lng}`)}" target="_blank" rel="noopener" aria-label="Abrir ${esc(s.nombre)} en el mapa">${ico("map", 16)}</a>` : ""}${edC ? `<button class="s-ib" type="button" aria-label="Editar ${esc(s.nombre)}" data-ed-sitio="${s.id}">${ico("pen", 15)}</button>` : ""}</div></div>
            <div class="equipos">${s.equipos.length ? s.equipos.map(q => `<div class="equipo"><span class="icono laton chico">${ico("zap", 15)}</span><div><b>${esc(equipoTxt(q))}</b><small>${esc([[q.voltaje_primario, q.voltaje_secundario].filter(Boolean).join(" → "), q.marca, q.serie ? "serie " + q.serie : "", q.anio].filter(Boolean).join(" · ") || "Sin datos técnicos")}</small></div>
              ${edQ ? `<div class="acc"><button class="s-ib" type="button" aria-label="Editar equipo" data-ed-equipo="${q.id}">${ico("pen", 15)}</button></div>` : ""}</div>`).join("") : `<p class="suave sin">Sin equipos registrados.</p>`}
              ${edQ ? `<button class="s-btn suave-b chico" type="button" data-nuevo-equipo="${s.id}">${ico("plus", 14)}Agregar equipo</button>` : ""}</div>
          </section>`).join("") : `<div class="vacio chico"><p>Todavía no tiene sitios. Agregue la planta o el lugar donde se trabaja.</p></div>`}
        </div>
        <div class="cli-sec" data-cli-sec="contactos" ${cliTab === "contactos" ? "" : "hidden"}>
        <div class="sub"><h2>Contactos · ${c.contactos.length}</h2>${edC ? `<button class="s-btn suave-b" type="button" data-nuevo-contacto>${ico("plus", 15)}Agregar contacto</button>` : ""}</div>
        ${c.contactos.length ? `<div class="lista">${c.contactos.map(k => `
          <div class="fila contacto" style="cursor:default"><span class="av-k">${esc(iniciales(k.nombre))}</span><span><b>${esc(k.nombre)}${k.principal ? ' <span class="chip azul">Principal</span>' : ""}</b><small>${esc([k.puesto, sitioDe(k.sitio_id)].filter(Boolean).join(" · ") || "Sin puesto")}${k.telefono ? " · " + esc(k.telefono) : ""}</small></span>
            <span class="acc">${k.telefono ? `<a class="s-ib" href="tel:${esc(telLimpio(k.telefono))}" aria-label="Llamar a ${esc(k.nombre)}">${ico("phone", 15)}</a>` : ""}${k.correo ? `<a class="s-ib" href="mailto:${esc(k.correo)}" aria-label="Escribir a ${esc(k.nombre)}">${ico("send", 15)}</a>` : ""}${edC ? `<button class="s-ib" type="button" aria-label="Editar ${esc(k.nombre)}" data-ed-contacto="${k.id}">${ico("pen", 15)}</button>` : ""}</span></div>`).join("")}</div>` : `<div class="vacio chico"><p>Todavía no tiene contactos.</p></div>`}
        </div>
        <div class="cli-sec" data-cli-sec="cotizaciones" ${cliTab === "cotizaciones" ? "" : "hidden"}>
        ${cots.length ? `<div class="lista">${cots.map(q => `<a class="fila" href="#/cotizaciones/${q.id}"><span class="icono laton">${ico("file", 18)}</span><span><b>${esc(q.numero)}${q.titulo ? " · " + esc(q.titulo) : ""}</b><small>${esc(window.EMT_COTIZACIONES.fechaCorta(q.fecha))}</small></span><span class="der"><span class="e-cifra">${esc(Q(q.total))}</span><small><span class="chip ${window.EMT_COTIZACIONES.CHIP[q.estado]}">${esc(D.ESTADOS[q.estado])}</span></small></span><span class="chev">${ico("chev", 16, 2.2)}</span></a>`).join("")}</div>` : `<div class="vacio chico"><p>Todavía no tiene cotizaciones.</p></div>`}
        </div>
        <div class="cli-sec" data-cli-sec="obras" ${cliTab === "obras" ? "" : "hidden"}>
        ${obrasC.length ? `<div class="lista">${obrasC.map(o => `<a class="fila" href="#/obras/${o.id}"><span class="icono mezcla">${ico("hammer", 18)}</span><span><b>${esc(o.numero)}${o.titulo ? " · " + esc(o.titulo) : ""}</b><small>${esc(D.ESTADOS_OBRA[o.estado] || o.estado)}${o.etapa_actual ? " · ahora: " + esc(o.etapa_actual) : ""}</small><i class="mini-av"><span style="transform:scaleX(${(o.avance || 0) / 100})"></span></i></span><span class="der"><b class="e-cifra">${o.avance || 0} %</b></span><span class="chev">${ico("chev", 16, 2.2)}</span></a>`).join("")}</div>` : `<div class="vacio chico"><p>Todavía no tiene obras.</p></div>`}
        </div>
      </div>`;
    v.onclick = e => {
      const tb = e.target.closest("[data-cli-tab]");
      if (tb) { cliTab = tb.dataset.cliTab; v.querySelectorAll("[data-cli-tab]").forEach(b => b.setAttribute("aria-pressed", String(b === tb))); v.querySelectorAll("[data-cli-sec]").forEach(s => { s.hidden = s.dataset.cliSec !== cliTab; }); return; }
      if (e.target.closest("[data-ed-cli]")) editarCliente(c);
      if (e.target.closest("[data-nueva-cot]")) window.EMT_COTIZACIONES.nueva(c.id);
      if (e.target.closest("[data-nuevo-sitio]")) editarSitio(c, null);
      const es = e.target.closest("[data-ed-sitio]"); if (es) editarSitio(c, c.sitios.find(s => s.id === Number(es.dataset.edSitio)));
      if (e.target.closest("[data-nuevo-contacto]")) editarContacto(c, null);
      const ek = e.target.closest("[data-ed-contacto]"); if (ek) editarContacto(c, c.contactos.find(k => k.id === Number(ek.dataset.edContacto)));
      const nq = e.target.closest("[data-nuevo-equipo]"); if (nq) editarEquipo(Number(nq.dataset.nuevoEquipo), null);
      const eq = e.target.closest("[data-ed-equipo]"); if (eq) { const q = c.sitios.flatMap(s => s.equipos).find(x => x.id === Number(eq.dataset.edEquipo)); editarEquipo(q.sitio_id, q); }
      const qq = e.target.closest("[data-quitar]"); if (qq) { const [t, i] = qq.dataset.quitar.split(":"); confirmarQuitar(t, Number(i), qq.getAttribute("aria-label").replace(/^Quitar /, "")); }
    };
  }

  async function recargar() {
    const [, sub = ""] = location.hash.replace(/^#\/?/, "").split("/");
    await A().quieto(() => vista(document.getElementById("vista"), sub));
  }

  function confirmarQuitar(tabla, id, que) {
    const { modal, esc, cerrarCapas, aviso } = A();
    const m = modal({ titulo: "¿Quitar?", guardarTxt: "Quitar", cuerpo: `<p class="suave" style="font-size:15px">Se quita <b style="color:var(--text)">${esc(que)}</b> de este cliente. No se puede deshacer.</p>`,
      alGuardar: async () => { await D.quitar(tabla, id); cerrarCapas(); aviso("Listo, se quitó."); await recargar(); } });
    m.querySelector("[data-guardar]").classList.add("peligro-b");
  }

  async function editarCliente(c) {
    const { modal, esc, campoMonto, formatoAlSalir, numero, cerrarCapas, aviso, ir } = A();
    const nuevo = !c;
    const c0 = c || { codigo: await D.codigoNuevo(), nombre: "", razon_social: "", nit: "", tipo: D.TIPOS[tipoF] ? tipoF : "industria", direccion: "", departamento: "", municipio: "", telefono: "", correo: "", dias_credito: 0, limite_credito: null, notas: "" };
    let okNombre = "", okNit = "";
    const archivado = c && c.activo === false;
    modal({
      titulo: nuevo ? "Cliente nuevo" : "Editar cliente",
      extra: c ? `<button class="s-btn suave-b" type="button" data-archivar>${A().ico(archivado ? "download" : "box", 15)}${archivado ? "Sacar del archivo" : "Archivar"}</button>` : "",
      cuerpo: `
        <div class="f-fila"><label class="f-campo">Código<input name="codigo" value="${esc(c0.codigo)}" autocomplete="off"></label>
        <label class="f-campo">Tipo<select name="tipo">${Object.entries(D.TIPOS).map(([k, n]) => `<option value="${k}" ${c0.tipo === k ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label></div>
        <label class="f-campo">Nombre comercial<input name="nombre" value="${esc(c0.nombre)}" autocomplete="off" data-orto placeholder="Como lo conocen"></label>
        <label class="f-campo">Razón social<input name="razon_social" value="${esc(c0.razon_social || "")}" autocomplete="off" data-orto placeholder="Nombre legal de la empresa"></label>
        <div class="f-fila"><label class="f-campo">NIT<input name="nit" value="${esc(c0.nit ? D.nitBonito(c0.nit) : "")}" autocomplete="off" placeholder="1234567-8 o CF"><small data-nit-ok></small></label>
        <label class="f-campo">Teléfono<input name="telefono" value="${esc(c0.telefono || "")}" inputmode="tel" autocomplete="off"></label></div>
        <label class="f-campo">Correo<input name="correo" type="email" value="${esc(c0.correo || "")}" autocomplete="off"></label>
        <label class="f-campo">Dirección fiscal<input name="direccion" value="${esc(c0.direccion || "")}" autocomplete="off" data-orto></label>
        <div class="f-fila"><label class="f-campo">Departamento<select name="departamento" data-geo-depto="fiscal">${window.EMT_GEO.opcionesDepto(c0.departamento || "", "Sin escoger")}</select></label>
        <label class="f-campo">Municipio<input name="municipio" data-geo-muni="fiscal" value="${esc(c0.municipio || "")}" autocomplete="off"></label></div>
        <div class="f-fila"><label class="f-campo">Días de crédito<input name="dias" inputmode="numeric" value="${esc(c0.dias_credito || 0)}" autocomplete="off"><small>0 es al contado.</small></label>
        ${campoMonto("limite", "Límite de crédito", c0.limite_credito, "Opcional.")}</div>
        <div class="f-fila ret-cli"><label class="chk-f"><input type="checkbox" name="agente_iva" ${c0.agente_iva ? "checked" : ""}><span>Es agente de retención de IVA<small>Al pagar retiene parte del IVA y entrega una constancia.</small></span></label>
        <label class="f-campo" data-ret-pct ${c0.agente_iva ? "" : "hidden"}>Retiene del IVA (%)<input name="ret_pct" inputmode="decimal" value="${esc(c0.ret_iva_pct || 15)}" autocomplete="off"><small>Lo más común es 15 %.</small></label></div>
        <label class="f-campo">Notas<textarea name="notas" rows="3">${esc(c0.notas || "")}</textarea></label>`,
      alAbrir: (f, m) => {
        formatoAlSalir(f);
        f.agente_iva.addEventListener("change", () => { f.querySelector("[data-ret-pct]").hidden = !f.agente_iva.checked; });
        const ar = m.querySelector("[data-archivar]");
        if (ar) ar.addEventListener("click", async () => { ar.disabled = true; try { await D.archivarCliente(c.id, !archivado); cerrarCapas(); aviso(archivado ? "El cliente volvió a la lista." : "Cliente archivado. Lo encuentra en «Archivados»."); await recargar(); } catch (err) { ar.disabled = false; aviso(err.message, "mal"); } });
        const hint = () => { const el = f.querySelector("[data-nit-ok]"); const t = f.nit.value.trim(); if (!t) { el.textContent = ""; return; } const ok = D.nitValido(t); el.textContent = ok ? "NIT con dígito verificador correcto." : "El dígito verificador no coincide; revíselo."; el.className = ok ? "ok" : "mal"; };
        f.nit.addEventListener("input", hint); f.nit.addEventListener("blur", () => { if (f.nit.value.trim()) f.nit.value = D.nitBonito(f.nit.value); hint(); }); hint();
      },
      alGuardar: async f => {
        const nom = A().normal(f.nombre.value.trim());
        if (nom && okNombre !== nom) { const otro = (await D.clientes()).find(x => (!c || x.id !== c.id) && A().normal(x.nombre) === nom); if (otro) { okNombre = nom; throw new Error(`Ya hay un cliente llamado «${otro.nombre}» (NIT ${D.nitBonito(otro.nit)}). Si de verdad es otro cliente, toque «Guardar» otra vez.`); } }
        const nitN = D.normalNit(f.nit.value.trim());
        if (nitN && !D.nitValido(nitN) && okNit !== nitN) { okNit = nitN; throw new Error("El dígito verificador del NIT no coincide. Revíselo; si está seguro, toque «Guardar» otra vez."); }
        const datos = { id: c ? c.id : null, codigo: f.codigo.value, tipo: f.tipo.value, nombre: f.nombre.value, razon_social: f.razon_social.value, nit: f.nit.value, telefono: f.telefono.value, correo: f.correo.value, direccion: f.direccion.value, departamento: f.departamento.value, municipio: f.municipio.value, dias_credito: f.dias.value.trim() === "" ? 0 : Number(f.dias.value), limite_credito: numero(f.limite.value), notas: f.notas.value, agente_iva: f.agente_iva.checked, ret_iva_pct: f.ret_pct.value };
        const id = await D.guardarCliente(datos);
        cerrarCapas(); aviso(nuevo ? "Cliente agregado." : "Cliente guardado.");
        if (nuevo) ir("clientes", id); else await recargar();
      }
    });
  }

  function editarSitio(c, s) {
    const { modal, esc, cerrarCapas, aviso } = A();
    const s0 = s || { nombre: "", direccion: "", municipio: "", departamento: "", lat: null, lng: null };
    modal({
      titulo: s ? "Editar sitio" : "Sitio nuevo",
      quitar: s ? () => confirmarQuitar("sitios", s.id, s.nombre) : null,
      cuerpo: `
        <label class="f-campo">Nombre del sitio<input name="nombre" value="${esc(s0.nombre)}" autocomplete="off" data-orto placeholder="Planta Villa Nueva, Bodega central…"></label>
        <label class="f-campo">Dirección<input name="direccion" value="${esc(s0.direccion || "")}" autocomplete="off" data-orto></label>
        <div class="f-fila"><label class="f-campo">Departamento<select name="departamento" data-geo-depto="sitio">${window.EMT_GEO.opcionesDepto(s0.departamento, "Sin escoger")}</select></label>
        <label class="f-campo">Municipio<input name="municipio" data-geo-muni="sitio" value="${esc(s0.municipio || "")}" autocomplete="off"></label></div>
        <div class="f-campo"><span>Buscar el lugar en Google Maps</span><div class="mapa-buscar"><input data-mapa-q value="" autocomplete="off" placeholder="Aldea, colonia o referencia" aria-label="Qué buscar en Google Maps"><a class="s-btn suave-b" data-mapa-ir href="#" target="_blank" rel="noopener">${A().ico("map", 15)}Abrir Maps</a></div><small>Escoja el punto en Maps, toque «Compartir», copie el enlace y péguelo abajo.</small></div>
        <label class="f-campo">Enlace de Google Maps<input name="mapa" value="${esc(s0.mapa_url || "")}" autocomplete="off" inputmode="url" placeholder="Pegue el enlace de Google Maps"><small data-coords>Se guarda tal cual y de ahí salen las coordenadas.</small></label>
        <div class="f-campo"><span>Coordenadas</span><div class="mapa-buscar"><input name="coords" value="${s0.lat != null ? esc(s0.lat + ", " + s0.lng) : ""}" autocomplete="off" inputmode="decimal" placeholder="14.6349, -90.5069" aria-label="Coordenadas: latitud, longitud"><button class="s-btn suave-b" type="button" data-gps>${A().ico("map", 15)}Usar mi ubicación</button></div><small data-gps-est>Latitud y longitud. Estando en el lugar, toque «Usar mi ubicación».</small></div>`,
      alAbrir: f => {
        const q = f.querySelector("[data-mapa-q]"), ir = f.querySelector("[data-mapa-ir]");
        let propio = false;
        const sugerida = () => [f.direccion.value, f.municipio.value, f.departamento.value].map(x => x.trim()).filter(Boolean).join(", ");
        const pintarQ = () => { if (!propio) q.value = sugerida(); ir.href = window.EMT_GEO.mapa([q.value]); };
        q.addEventListener("input", () => { propio = !!q.value.trim(); ir.href = window.EMT_GEO.mapa([q.value]); });
        ["direccion", "municipio"].forEach(n => f[n].addEventListener("input", pintarQ)); f.departamento.addEventListener("change", pintarQ);
        pintarQ();
        let turno = 0;
        const ver = async () => {
          const el = f.querySelector("[data-coords]"); const t = f.mapa.value.trim(); const yo = ++turno;
          if (!t) { el.textContent = "Abra el lugar en Google Maps, copie el enlace y péguelo aquí."; el.className = ""; return; }
          const k0 = D.coordsDe(t);
          if (!k0 && /goo\.gl/.test(t)) { el.textContent = "Buscando la ubicación del enlace…"; el.className = ""; }
          let k = k0, msg = "No se encuentra la ubicación en ese texto.";
          if (!k0) { try { k = await D.resolverMapa(t); } catch (err) { msg = err.message; } }
          if (yo !== turno) return;
          el.textContent = k ? `Ubicación encontrada: ${k.lat}, ${k.lng}` : msg; el.className = k ? "ok" : "mal";
          if (k && !tocadas) f.coords.value = `${k.lat}, ${k.lng}`;
        };
        let tocadas = !!f.coords.value.trim();
        f.coords.addEventListener("input", () => { tocadas = !!f.coords.value.trim(); });
        f.mapa.addEventListener("input", () => { if (!s0.lat || f.coords.value.trim() === `${s0.lat}, ${s0.lng}`) tocadas = false; ver(); });
        if (f.mapa.value.trim()) ver();
        f.querySelector("[data-gps]").addEventListener("click", () => {
          const est = f.querySelector("[data-gps-est]");
          if (!navigator.geolocation) { est.textContent = "Este teléfono no da la ubicación."; est.className = "mal"; return; }
          est.textContent = "Buscando su ubicación…"; est.className = "";
          navigator.geolocation.getCurrentPosition(pos => {
            const la = Math.round(pos.coords.latitude * 1e6) / 1e6, lo = Math.round(pos.coords.longitude * 1e6) / 1e6;
            f.coords.value = `${la}, ${lo}`; tocadas = true;
            est.textContent = `Ubicación tomada con una precisión de ±${Math.round(pos.coords.accuracy)} m.`; est.className = "ok";
          }, err => { est.textContent = err.code === 1 ? "Hay que dar permiso de ubicación al navegador." : "No se pudo tomar la ubicación. Intente al aire libre."; est.className = "mal"; }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
        });
      },
      alGuardar: async f => {
        await D.guardarSitio({ id: s ? s.id : null, cliente_id: c.id, nombre: f.nombre.value, direccion: f.direccion.value, municipio: f.municipio.value, departamento: f.departamento.value, mapa: f.mapa.value.trim(), coords: f.coords.value.trim() });
        cerrarCapas(); aviso(s ? "Sitio guardado." : "Sitio agregado."); await recargar();
      }
    });
  }

  function editarContacto(c, k) {
    const { modal, esc, cerrarCapas, aviso } = A();
    const k0 = k || { nombre: "", puesto: "", telefono: "", correo: "", sitio_id: null, principal: !c.contactos.length };
    modal({
      titulo: k ? "Editar contacto" : "Contacto nuevo",
      quitar: k ? () => confirmarQuitar("contactos", k.id, k.nombre) : null,
      cuerpo: `
        <label class="f-campo">Nombre<input name="nombre" value="${esc(k0.nombre)}" autocomplete="off"></label>
        <div class="f-fila"><label class="f-campo">Puesto o área<input name="puesto" value="${esc(k0.puesto || "")}" autocomplete="off" placeholder="Gerencia, mantenimiento, compras…"></label>
        <label class="f-campo">Sitio<select name="sitio"><option value="">Todos los sitios</option>${c.sitios.map(s => `<option value="${s.id}" ${k0.sitio_id === s.id ? "selected" : ""}>${esc(s.nombre)}</option>`).join("")}</select></label></div>
        <div class="f-fila"><label class="f-campo">Teléfono<input name="telefono" value="${esc(k0.telefono || "")}" inputmode="tel" autocomplete="off"></label>
        <label class="f-campo">Correo<input name="correo" type="email" value="${esc(k0.correo || "")}" autocomplete="off"></label></div>
        <label class="f-check"><input type="checkbox" name="principal" ${k0.principal ? "checked" : ""}><span>Contacto principal del cliente</span></label>`,
      alGuardar: async f => {
        await D.guardarContacto({ id: k ? k.id : null, cliente_id: c.id, nombre: f.nombre.value, puesto: f.puesto.value, sitio_id: f.sitio.value ? Number(f.sitio.value) : null, telefono: f.telefono.value, correo: f.correo.value, principal: f.principal.checked });
        cerrarCapas(); aviso(k ? "Contacto guardado." : "Contacto agregado."); await recargar();
      }
    });
  }

  function editarEquipo(sitioId, q) {
    const { modal, esc, cerrarCapas, aviso, cant } = A();
    const q0 = q || { tipo: "transformador", kva: null, fases: 1, voltaje_primario: "13.2 kV", voltaje_secundario: "", marca: "", serie: "", anio: null, notas: "" };
    modal({
      titulo: q ? "Editar equipo" : "Equipo nuevo",
      quitar: q ? () => confirmarQuitar("equipos", q.id, "el equipo " + equipoTxt(q)) : null,
      cuerpo: `
        <div class="f-fila"><label class="f-campo">Tipo<select name="tipo">${[["transformador", "Transformador"], ["tablero", "Tablero"], ["medidor", "Medidor"], ["otro", "Otro"]].map(([v2, n]) => `<option value="${v2}" ${q0.tipo === v2 ? "selected" : ""}>${n}</option>`).join("")}</select></label>
        <label class="f-campo">Fases<select name="fases"><option value="">Sin dato</option><option value="1" ${q0.fases === 1 ? "selected" : ""}>Monofásico</option><option value="3" ${q0.fases === 3 ? "selected" : ""}>Trifásico</option></select></label></div>
        <div class="f-fila"><label class="f-campo">kVA<input name="kva" inputmode="decimal" value="${q0.kva == null ? "" : esc(cant(q0.kva))}" autocomplete="off"></label>
        <label class="f-campo">Año<input name="anio" inputmode="numeric" value="${q0.anio == null ? "" : esc(q0.anio)}" autocomplete="off"></label></div>
        <div class="f-fila"><label class="f-campo">Voltaje primario<input name="vp" list="volt-p" value="${esc(q0.voltaje_primario || "")}" autocomplete="off"></label>
        <label class="f-campo">Voltaje secundario<input name="vs" list="volt-s" value="${esc(q0.voltaje_secundario || "")}" autocomplete="off"></label></div>
        <datalist id="volt-p">${VOLT_P.map(x => `<option value="${x}">`).join("")}</datalist><datalist id="volt-s">${VOLT_S.map(x => `<option value="${x}">`).join("")}</datalist>
        <div class="f-fila"><label class="f-campo">Marca<input name="marca" value="${esc(q0.marca || "")}" autocomplete="off"></label>
        <label class="f-campo">Número de serie<input name="serie" value="${esc(q0.serie || "")}" autocomplete="off"></label></div>
        <label class="f-campo">Notas<textarea name="notas" rows="2">${esc(q0.notas || "")}</textarea></label>`,
      alGuardar: async f => {
        await D.guardarEquipo({ id: q ? q.id : null, sitio_id: sitioId, tipo: f.tipo.value, fases: f.fases.value, kva: f.kva.value.trim(), anio: f.anio.value.trim(), voltaje_primario: f.vp.value, voltaje_secundario: f.vs.value, marca: f.marca.value, serie: f.serie.value, notas: f.notas.value });
        cerrarCapas(); aviso(q ? "Equipo guardado." : "Equipo agregado."); await recargar();
      }
    });
  }

  return { vista };
})();
