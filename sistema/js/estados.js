"use strict";
window.EMT_ESTADOS = (() => {
  const D = window.EMT_DATOS;
  const A = () => window.EMT_APP;
  const P = () => window.EMT_PERSONAL;
  const L = () => window.EMT_LECTOR;
  const hoy = () => (d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10))(new Date());
  const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
  const fCorta = f => { const [y, m, d] = String(f).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("es-GT", { day: "numeric", month: "short" }); };
  const mesTxt = m => { const [y, n] = String(m).split("-").map(Number); return new Date(y, n - 1, 1).toLocaleDateString("es-GT", { month: "long", year: "numeric" }); };
  const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
  const dias = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
  const dinero = (n, moneda) => moneda === "USD" ? "US$ " + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : A().Q(n);
  const efecto = (m, cid) => m.cuenta_id === cid ? (m.tipo === "ingreso" ? m.monto : -m.monto) : (m.monto_destino || m.monto);
  const toca = (m, cid) => m.cuenta_id === cid || m.cuenta_destino_id === cid;
  const CAT_INT = "Intereses de tarjeta", CAT_CARGOS = "Comisiones y seguros de tarjeta";
  const ESTADO_ACEPTA = ".pdf,.xlsx,.xls,.csv,.txt,application/pdf";

  const diaEn = (base, dia, mas) => { const [y, m] = base.split("-").map(Number); const k = (mas || 0); const ult = new Date(Date.UTC(y, m - 1 + k + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + k, Math.min(dia, ult))).toISOString().slice(0, 10); };
  const proximoDia = dia => { const h = hoy(); const a = diaEn(h, dia, 0); return a >= h ? a : diaEn(h, dia, 1); };
  function pagadas(c) { const h = hoy(); let n = 0; for (let k = 0; k < c.cuotas; k++) { if (diaEn(c.primera, Number(c.primera.slice(8, 10)), k) <= h) n++; else break; } return n; }

  function saldoAl(f, c, fecha) {
    return r2((Number(c.saldo_inicial) || 0) + f.movimientos.filter(m => !m.anulado && toca(m, c.id) && (!fecha || m.fecha <= fecha)).reduce((a, m) => a + efecto(m, c.id), 0));
  }
  const ultimoEstado = (x, cid) => x.estados.filter(e => e.cuenta_id === cid).sort((a, b) => b.mes.localeCompare(a.mes))[0] || null;
  const cuentasConEstado = f => f.cuentas.filter(c => c.activo !== false && (c.tipo === "banco" || c.tipo === "tarjeta" || c.tipo === "caja"));

  function seccionEstados(f, x) {
    const { esc, ico } = A();
    const cs = cuentasConEstado(f);
    if (!cs.length) return "";
    const pend = x.estados.reduce((a, e) => a + (e.pendientes || 0), 0);
    const ult = x.estados.slice().sort((a, b) => String(b.subido).localeCompare(String(a.subido)))[0];
    const res = pend ? `${pend === 1 ? "1 línea" : pend + " líneas"} por clasificar` : ult ? `Al día · último: ${(f.cuentas.find(c => c.id === ult.cuenta_id) || {}).nombre || ""} de ${mesTxt(ult.mes).split(" ")[0]}` : "Suba el PDF o el Excel del banco";
    const fila = c => {
      const l = x.estados.filter(e => e.cuenta_id === c.id).sort((a, b) => b.mes.localeCompare(a.mes)), u = l[0];
      return `<div class="fila con-lapiz est-cta" style="cursor:default"><span class="icono ${c.tipo === "tarjeta" ? "ambar" : "mezcla"} chico">${ico(c.tipo === "tarjeta" ? "tarjeta" : "banco", 15)}</span><span><b>${esc(c.nombre)}</b><small>${u ? `${esc(mayus(mesTxt(u.mes)))}${u.hasta ? " · hasta el " + esc(fCorta(u.hasta)) : ""} · ${u.pendientes ? `<span class="falta">${u.pendientes} por clasificar</span>` : "todo clasificado"}` : "Sin estados de cuenta todavía"}</small>${l.length > 1 ? `<span class="est-meses">${l.slice(1, 13).map(e => `<button class="chip-b ${e.pendientes ? "est azul" : ""}" type="button" data-est-abrir="${e.id}">${esc(mesTxt(e.mes).split(" ")[0].slice(0, 3))}${e.pendientes ? " · " + e.pendientes : ""}</button>`).join("")}</span>` : ""}</span><span class="der">${u ? `<button class="s-btn suave-b chico" type="button" data-est-abrir="${u.id}">Abrir</button>` : ""}</span><label class="s-ib" aria-label="Subir estado de cuenta de ${esc(c.nombre)}" title="Subir estado de cuenta">${ico("download", 15)}<input type="file" accept="${ESTADO_ACEPTA}" hidden data-est-subir="${c.id}"></label></div>`;
    };
    return `<details class="caja plegable fin-pl" ${pend || !ult ? "open" : ""}><summary><span class="pl-t"><h2>Estados de cuenta</h2><span class="suave ${pend ? "falta" : ""}">${esc(res)}</span></span><span class="chev">${ico("chev", 16, 2.2)}</span></summary><div class="pl-cuerpo">
      <p class="suave" style="margin:0;font-size:13.5px">Suba el PDF o el Excel de BAC, BAM, Banco Industrial, Banrural o G&amp;T. Se guarda uno por mes: si sube uno más nuevo del mismo mes, reemplaza al anterior y lo que ya clasificó se queda.</p>
      <label class="s-btn suave-b chico est-subir">${ico("subir", 14)}Subir estado de cuenta<input type="file" accept="${ESTADO_ACEPTA}" hidden data-est-subir=""></label>
      <div class="lista">${cs.map(fila).join("")}</div>
    </div></details>`;
  }

  function seccionTarjetas(f, x) {
    const { esc, ico, Q } = A();
    const tjs = f.cuentas.filter(c => c.activo !== false && c.tipo === "tarjeta");
    if (!tjs.length) return "";
    const catId = Object.fromEntries(f.categorias.map(c => [c.id, c.nombre]));
    const anio = hoy().slice(0, 4);
    const tarjeta = c => {
      const deuda = Math.max(0, -c.saldo), cuo = x.cuotas.filter(k => k.activo !== false && k.cuenta_id === c.id).map(k => ({ ...k, pag: pagadas(k) })).filter(k => k.pag < k.cuotas);
      const porVenir = r2(cuo.reduce((a, k) => a + k.cuota * (k.cuotas - k.pag), 0)), alMes = r2(cuo.reduce((a, k) => a + k.cuota, 0));
      const lim = c.limite != null ? Number(c.limite) : null, disp = lim != null ? r2(lim - deuda - porVenir) : null, uso = lim ? (deuda + porVenir) / lim : 0;
      const u = ultimoEstado(x, c.id), dt = (u && u.datos) || {};
      const comp = f.compromisos.find(k => k.tarjeta_id === c.id && k.activo !== false);
      const cob = f.movimientos.filter(m => !m.anulado && m.cuenta_id === c.id && m.tipo === "gasto" && String(m.fecha).slice(0, 4) === anio);
      const int = r2(cob.filter(m => catId[m.categoria_id] === CAT_INT).reduce((a, m) => a + m.monto, 0)), car = r2(cob.filter(m => catId[m.categoria_id] === CAT_CARGOS).reduce((a, m) => a + m.monto, 0));
      const prox = comp ? comp.proximo : null, n = prox ? dias(prox, hoy()) : null;
      const abonado = dt.corte ? r2(f.movimientos.filter(m => !m.anulado && m.tipo === "transferencia" && m.cuenta_destino_id === c.id && m.fecha > dt.corte).reduce((a, m) => a + (m.monto_destino || m.monto), 0)) : 0;
      const yaPago = dt.contado != null && abonado >= dt.contado - 0.005;
      return `<div class="tj">
        <div class="tj-cab"><span class="icono ambar chico">${ico("tarjeta", 15)}</span><span><b>${esc(c.nombre)}</b><small>${esc([c.banco, c.numero ? "··" + String(c.numero).slice(-4) : "", c.dia_corte ? "corte el " + c.dia_corte : "", c.dia_pago ? "pago el " + c.dia_pago : ""].filter(Boolean).join(" · ")) || "Ponga el límite y los días de corte y pago"}</small></span><button class="s-ib" type="button" aria-label="Datos de ${esc(c.nombre)}" data-tj-ed="${c.id}">${ico("pen", 15)}</button></div>
        <div class="fin-flujo"><div><small>Debe hoy</small><b class="e-cifra">${esc(dinero(deuda, c.moneda))}</b></div><div><small>Disponible</small><b class="e-cifra ${disp != null && disp < 0 ? "falta" : ""}">${disp == null ? "—" : esc(dinero(disp, c.moneda))}</b></div><div><small>${prox ? (n < 0 ? "Pago vencido" : "Próximo pago") : "Próximo pago"}</small><b class="${n != null && n < 0 ? "falta" : ""}">${prox ? esc(fCorta(prox)) : "—"}</b></div><div><small>${dt.corte ? "Corte del " + esc(fCorta(dt.corte)) : "Contado · mínimo"}</small>${yaPago ? `<b class="fin-mas">Pagado</b><small>contado ${esc(Q(dt.contado))}</small>` : `<b class="e-cifra">${dt.contado != null ? esc(Q(dt.contado)) : "—"}</b>${dt.minimo != null ? `<small>mínimo ${esc(Q(dt.minimo))}${abonado ? " · abonó " + esc(Q(abonado)) : ""}</small>` : ""}`}</div></div>
        ${lim ? `<div><i class="mini-av fin-barra ${uso > 0.9 ? "pasa" : uso > 0.7 ? "casi" : ""}"><span style="transform:scaleX(${Math.max(0, Math.min(1, uso))})"></span></i><small class="suave tj-uso">Usa ${Math.round(uso * 100)} % del límite de ${esc(dinero(lim, c.moneda))}${porVenir ? ` · ${esc(Q(porVenir))} en cuotas por venir` : ""}</small></div>` : ""}
        <p class="suave tj-nota">${cuo.length ? `Cuotas: ${esc(Q(alMes))} al mes en ${cuo.length === 1 ? "1 compra" : cuo.length + " compras"}` : "Sin compras a cuotas"}${int || car ? ` · Este año el banco le cobró ${esc(Q(r2(int + car)))}${int && car ? ` (intereses ${esc(Q(int))} · cargos y seguros ${esc(Q(car))})` : int ? " de intereses" : " en cargos y seguros"}` : ""}</p>
        <div class="fila-b"><button class="s-btn suave-b chico" type="button" data-tj-pagar="${c.id}">${ico("dinero", 14)}Pagar</button><button class="s-btn suave-b chico" type="button" data-tj-cuotas="${c.id}">${ico("tarjeta", 14)}Cuotas y extrafinanciamientos</button></div>
      </div>`;
    };
    return `<section class="caja"><div class="caja-cab"><h2>Tarjetas de crédito</h2></div><div class="tj-l">${tjs.map(tarjeta).join("")}</div></section>`;
  }

  function seccionProyectos(f, x) {
    const { esc, ico, Q } = A();
    const act = x.proyectos.filter(p => p.activo !== false);
    const tot = p => { const l = f.movimientos.filter(m => !m.anulado && m.proyecto_id === p.id); const por = Object.fromEntries(f.cuentas.map(c => [c.id, c])); const q = m => D.enQ(m.monto, (por[m.cuenta_id] || {}).moneda, f.cambio); return { g: r2(l.filter(m => m.tipo === "gasto").reduce((a, m) => a + q(m), 0)), i: r2(l.filter(m => m.tipo === "ingreso").reduce((a, m) => a + q(m), 0)), n: l.length }; };
    const filas = act.map(p => ({ p, t: tot(p) }));
    const gas = filas.reduce((a, z) => a + z.t.g, 0);
    return `<details class="caja plegable fin-pl"><summary><span class="pl-t"><h2>Proyectos</h2><span class="suave">${act.length ? `${act.length === 1 ? "1 proyecto" : act.length + " proyectos"} · ${esc(Q(gas))} gastado` : "Ninguno todavía"}</span></span><span class="chev">${ico("chev", 16, 2.2)}</span></summary><div class="pl-cuerpo">
      ${filas.length ? `<div class="lista">${filas.map(({ p, t }) => { const pr = p.presupuesto ? t.g / p.presupuesto : 0; return `<div class="fila con-lapiz" style="cursor:default"><span class="icono mezcla chico">${ico("chart", 15)}</span><span><b>${esc(p.nombre)}</b><small>${t.n ? `${t.n} ${t.n === 1 ? "movimiento" : "movimientos"}${t.i ? " · entró " + esc(Q(t.i)) : ""}` : "Sin movimientos todavía"}</small>${p.presupuesto ? `<i class="mini-av fin-barra ${pr > 1 ? "pasa" : pr >= 0.9 ? "casi" : ""}"><span style="transform:scaleX(${Math.max(0, Math.min(1, pr))})"></span></i>` : ""}</span><span class="der"><b class="e-cifra">${esc(Q(t.g))}</b>${p.presupuesto ? `<small>de ${esc(Q(p.presupuesto))}</small>` : "<small>gastado</small>"}<small><button class="chip-b" type="button" data-pry-ver="${p.id}">Ver</button></small></span><button class="s-ib" type="button" aria-label="Editar ${esc(p.nombre)}" data-pry-ed="${p.id}">${ico("pen", 15)}</button></div>`; }).join("")}</div>` : `<p class="suave" style="margin:0;font-size:14px">Por ejemplo: la remodelación de la casa, un viaje o un negocio aparte. Al clasificar el estado de cuenta o anotar un gasto, escoja el proyecto y aquí ve cuánto lleva.</p>`}
      <button class="s-btn suave-b chico" type="button" data-pry-nuevo>${ico("plus", 14)}Agregar proyecto</button>
    </div></details>`;
  }

  function editarProyecto(ambito, p0, recargar) {
    const { modal, esc, campoMonto, formatoAlSalir, numero, cerrarCapas, aviso, ico } = A();
    modal({
      titulo: p0 ? "Editar proyecto" : "Proyecto nuevo",
      extra: p0 ? `<button class="s-btn suave-b" type="button" data-pry-arch>${ico("box", 15)}${p0.activo === false ? "Volver a activar" : "Archivar"}</button>` : "",
      cuerpo: `<label class="f-campo">Nombre<input name="nombre" value="${esc(p0 ? p0.nombre : "")}" placeholder="Ej. Remodelación de la casa" autocomplete="off"></label>${campoMonto("presupuesto", "Presupuesto <small class=\"suave\">opcional</small>", p0 ? p0.presupuesto : null, "Cuánto piensa gastar en total.")}`,
      alAbrir: (fm, mm) => { formatoAlSalir(fm); mm.addEventListener("click", async ev => { if (!ev.target.closest("[data-pry-arch]")) return; try { await D.guardarProyecto(ambito, { ...p0, activo: p0.activo === false }); cerrarCapas(); aviso(p0.activo === false ? "Proyecto activado." : "Proyecto archivado. Sus movimientos se quedan."); await recargar(); } catch (err) { aviso(err.message, "mal"); } }); },
      alGuardar: async fm => { await D.guardarProyecto(ambito, { ...(p0 || {}), nombre: fm.nombre.value, presupuesto: numero(fm.presupuesto.value) }); cerrarCapas(); aviso(p0 ? "Proyecto guardado." : "Proyecto agregado."); await recargar(); }
    });
  }

  function verProyecto(f, p) {
    const { modal, esc, Q, cerrarCapas } = A();
    const por = Object.fromEntries(f.cuentas.map(c => [c.id, c])), cat = Object.fromEntries(f.categorias.map(c => [c.id, c.nombre]));
    const l = f.movimientos.filter(m => !m.anulado && m.proyecto_id === p.id);
    const q = m => D.enQ(m.monto, (por[m.cuenta_id] || {}).moneda, f.cambio);
    const g = r2(l.filter(m => m.tipo === "gasto").reduce((a, m) => a + q(m), 0)), i = r2(l.filter(m => m.tipo === "ingreso").reduce((a, m) => a + q(m), 0));
    const porCat = {}; l.filter(m => m.tipo === "gasto").forEach(m => { const k = cat[m.categoria_id] || "Sin categoría"; porCat[k] = (porCat[k] || 0) + q(m); });
    const mm = modal({
      titulo: p.nombre, guardarTxt: "Cerrar", soloUno: true,
      cuerpo: `<div class="fin-flujo"><div><small>Gastado</small><b class="e-cifra">${esc(Q(g))}</b></div><div><small>Entró</small><b class="e-cifra fin-mas">${esc(Q(i))}</b></div><div><small>Presupuesto</small><b class="e-cifra">${p.presupuesto ? esc(Q(p.presupuesto)) : "—"}</b></div><div><small>${p.presupuesto ? (g > p.presupuesto ? "Se pasó" : "Le queda") : "Movimientos"}</small><b class="e-cifra ${p.presupuesto && g > p.presupuesto ? "falta" : ""}">${p.presupuesto ? esc(Q(Math.abs(p.presupuesto - g))) : l.length}</b></div></div>
        ${Object.keys(porCat).length ? `<h3 class="fin-sub">Por categoría</h3><div class="lista">${Object.entries(porCat).sort((a, b) => b[1] - a[1]).map(([n, v]) => `<div class="fila fin-pr" style="cursor:default"><span><b>${esc(n)}</b></span><span class="der"><b class="e-cifra">${esc(Q(v))}</b></span></div>`).join("")}</div>` : ""}
        <h3 class="fin-sub">Movimientos</h3>${l.length ? `<div class="lista">${l.map(m => `<div class="fila fin-pr" style="cursor:default"><span><b>${esc(m.descripcion || cat[m.categoria_id] || "Movimiento")}</b><small>${esc(fCorta(m.fecha))} · ${esc((por[m.cuenta_id] || {}).nombre || "")}${cat[m.categoria_id] ? " · " + esc(cat[m.categoria_id]) : ""}</small></span><span class="der"><span class="e-cifra ${m.tipo === "ingreso" ? "fin-mas" : ""}">${m.tipo === "ingreso" ? "+" : "−"}${esc(dinero(m.monto, (por[m.cuenta_id] || {}).moneda))}</span></span></div>`).join("")}</div>` : `<p class="suave" style="margin:0">Todavía no hay movimientos en este proyecto.</p>`}`,
      alGuardar: async () => cerrarCapas()
    });
    mm.classList.add("modal-ancho");
  }

  function pedirClave(mala) {
    const { modal, cerrarCapas } = A();
    return new Promise(ok => {
      let listo = false;
      const fin = v => { if (listo) return; listo = true; ok(v); };
      const m = modal({
        titulo: "El PDF tiene clave", guardarTxt: "Abrir",
        cuerpo: `<p class="suave" style="font-size:14px;margin:0">${mala ? "Esa clave no abrió el PDF. Pruebe otra vez." : "El banco le puso clave a este PDF. Escríbala para leerlo; no se guarda en ningún lado."}</p><label class="f-campo">Clave del PDF<input name="clave" type="password" autocomplete="off"></label>`,
        alGuardar: async fm => { const v = fm.clave.value; if (!v) throw new Error("Escriba la clave."); fin(v); cerrarCapas(); }
      });
      m.addEventListener("click", ev => { if (ev.target.closest("[data-cerrar]")) fin(null); });
      const velo = document.querySelector(".velo"); if (velo) velo.addEventListener("click", () => fin(null));
    });
  }

  function elegirCuenta(f, lec, fija) {
    const cs = cuentasConEstado(f);
    if (fija) return cs.find(c => c.id === fija) || cs[0];
    const n = L().normal, tarjetaQ = lec.resumen.minimo != null || lec.resumen.corte != null;
    const pts = c => (c.numero && lec.numeros.includes(String(c.numero).replace(/\D/g, "").slice(-4)) ? 5 : 0) + (lec.banco && c.banco && (n(c.banco).includes(n(lec.banco).split(" ")[0]) || n(lec.banco).includes(n(c.banco).split(" ")[0])) ? 2 : 0) + ((c.tipo === "tarjeta") === tarjetaQ ? 1 : 0);
    return cs.slice().sort((a, b) => pts(b) - pts(a))[0];
  }

  async function subir(file, fija, ctx) {
    const { modal, esc, Q, campoMonto, formatoAlSalir, numero, montoTxt, cerrarCapas, aviso, ico } = A();
    const { ambito, f, x } = ctx;
    if (!cuentasConEstado(f).length) { aviso("Primero agregue la cuenta del banco o la tarjeta.", "mal"); return; }
    let lec;
    try { aviso("Leyendo el estado de cuenta…"); lec = await L().leer(file, { pedirClave, hoy: hoy(), alMirar: () => aviso("Este PDF no trae letras: lo leo como imagen. Tarda unos segundos…") }); }
    catch (err) { aviso(err.message || "No se pudo leer el archivo.", "mal"); return; }
    let cuenta = elegirCuenta(f, lec, fija), it = L().interpretar(lec, cuenta.tipo === "tarjeta");
    const res = lec.resumen;
    const mesDe = () => String(res.corte || (it && it.hasta) || hoy()).slice(0, 7);
    const cs = cuentasConEstado(f);
    const mm = modal({
      titulo: "Estado de cuenta nuevo", guardarTxt: "Guardar y clasificar",
      cuerpo: `<div class="ficha-fila"><span>${ico("file", 15)}<b>${esc(file.name)}</b><small>${lec.banco ? "Banco: " + esc(lec.banco) : "No reconocí el banco"}</small></span></div>
        <div class="f-fila"><label class="f-campo">Cuenta<select name="cuenta">${cs.map(c => `<option value="${c.id}" ${c.id === cuenta.id ? "selected" : ""}>${esc(c.nombre)}${c.banco ? " · " + esc(c.banco) : ""}</option>`).join("")}</select></label><label class="f-campo">Mes del estado<input type="month" name="mes" max="${hoy().slice(0, 7)}"><small>Uno por mes: reemplaza al que ya esté.</small></label></div>
        ${lec.imagen ? `<p class="aviso-cot">${ico("bell", 15)}<span>Este PDF no trae letras y lo leí como imagen. Compare las líneas de abajo con su estado antes de guardar.</span></p>` : ""}
        <div data-est-res></div>
        <div class="f-fila">${campoMonto("sa", "Saldo anterior", res.saldoAnterior, "Del estado.")}${campoMonto("sf", "Saldo final", res.saldoFinal, "Del estado.")}</div>
        <div data-solo-tj hidden><h3 class="fin-sub">Datos de la tarjeta</h3>
          <div class="f-fila"><label class="f-campo">Fecha de corte<input type="date" name="corte" value="${esc(res.corte || "")}"></label><label class="f-campo">Fecha límite de pago<input type="date" name="pago" value="${esc(res.pago || "")}"></label></div>
          <div class="f-fila">${campoMonto("contado", "Pago de contado", res.contado)}${campoMonto("minimo", "Pago mínimo", res.minimo)}</div>
          ${campoMonto("limite", "Límite de crédito", res.limite)}</div>
        <details class="plegable-l" ${lec.imagen ? "open" : ""}><summary data-est-n>Ver las líneas leídas</summary><div data-est-l></div></details>`,
      alAbrir: (fm, m2) => {
        formatoAlSalir(fm);
        fm.mes.value = mesDe();
        const pintar = () => {
          it = L().interpretar(lec, cuenta.tipo === "tarjeta");
          if (!fm.sa.dataset.tocado) fm.sa.value = montoTxt(res.saldoAnterior != null ? res.saldoAnterior : it.saldoIni);
          if (!fm.sf.dataset.tocado) fm.sf.value = montoTxt(res.saldoFinal != null ? res.saldoFinal : it.saldoFin);
          const ya = x.estados.find(e => e.cuenta_id === cuenta.id && e.mes === fm.mes.value);
          fm.querySelector("[data-solo-tj]").hidden = cuenta.tipo !== "tarjeta";
          let sa = null, sf = null; try { sa = numero(fm.sa.value); sf = numero(fm.sf.value); } catch (e) {}
          const k = cuenta.tipo === "tarjeta" ? -1 : 1;
          const cuadra = sa != null && sf != null ? Math.abs(r2(sa + it.suma * k) - sf) < 0.011 : null;
          const usd = it.lineas.filter(l => l.usd).length;
          fm.querySelector("[data-est-res]").innerHTML = `<div class="fin-flujo"><div><small>Líneas</small><b>${it.lineas.length}</b></div><div><small>Del · al</small><b>${it.desde ? esc(fCorta(it.desde)) + " · " + esc(fCorta(it.hasta)) : "—"}</b></div><div><small>Entran</small><b class="e-cifra fin-mas">${esc(Q(it.entran))}</b></div><div><small>Salen</small><b class="e-cifra">${esc(Q(it.salen))}</b></div></div>
            ${cuadra === true ? `<p class="suave" style="margin:0;color:var(--exito)">${ico("check", 14)} Las líneas cuadran con los saldos del estado.</p>` : cuadra === false ? `<p class="aviso-cot">${ico("alerta", 15)}<span>Las líneas no cuadran con los saldos del estado por ${esc(Q(Math.abs(r2(sa + it.suma * k) - sf)))}. Puede que haya leído mal alguna; revíselas abajo antes de guardar.</span></p>` : ""}
            ${usd ? `<p class="aviso-cot">${ico("bell", 15)}<span>${usd === 1 ? "1 línea está" : usd + " líneas están"} en dólares: se anotan en quetzales al cambio de ${esc(Q(f.cambio))}.</span></p>` : ""}
            ${ya ? `<p class="aviso-cot">${ico("bell", 15)}<span>Ya hay un estado de ${esc(mesTxt(ya.mes))}${ya.hasta ? " (hasta el " + esc(fCorta(ya.hasta)) + ")" : ""}. Este lo reemplaza: lo que ya clasificó se queda y solo le pregunto lo nuevo o lo distinto.</span></p>` : ""}`;
          fm.querySelector("[data-est-n]").textContent = `Ver las ${it.lineas.length} líneas leídas`;
          fm.querySelector("[data-est-l]").innerHTML = `<div class="lista">${it.lineas.map(l => `<div class="fila fin-pr" style="cursor:default"><span><b>${esc(L().bonito(l.d))}</b><small>${esc(fCorta(l.f))}${l.r ? " · " + esc(l.r) : ""}${l.usd ? " · en dólares" : ""}</small></span><span class="der"><span class="e-cifra ${l.m > 0 ? "fin-mas" : ""}">${l.m > 0 ? "+" : "−"}${esc(l.usd ? "US$ " + montoTxt(Math.abs(l.m)) : Q(Math.abs(l.m)))}</span></span></div>`).join("")}</div>`;
        };
        pintar();
        fm.addEventListener("change", ev => { if (ev.target.name === "cuenta") { cuenta = cs.find(c => c.id === Number(ev.target.value)) || cuenta; pintar(); } if (ev.target.name === "mes") pintar(); });
        fm.addEventListener("input", ev => { if (ev.target.name === "sa" || ev.target.name === "sf") { ev.target.dataset.tocado = "1"; pintar(); } });
      },
      alGuardar: async fm => {
        const num = v => { try { return numero(v); } catch (e) { return null; } };
        const mes = fm.mes.value; if (!mes) throw new Error("Escoja el mes del estado.");
        const extra = { saldo_anterior: num(fm.sa.value), saldo_final: num(fm.sf.value), datos: cuenta.tipo === "tarjeta" ? { corte: fm.corte.value || null, pago: fm.pago.value || null, contado: num(fm.contado.value), minimo: num(fm.minimo.value), limite: num(fm.limite.value) } : {} };
        await procesar(file, cuenta, mes, it, extra, lec, ctx);
      }
    });
    mm.classList.add("modal-ancho");
  }

  async function procesar(file, cuenta, mes, it, extra, lec, ctx) {
    const { ambito, f } = ctx;
    const previas = await D.lineasDeCuenta(cuenta.id);
    const mismo = previas.find(e => e.mes === mes);
    const pool = new Map();
    previas.forEach(e => (e.lineas || []).forEach(l => { if (!pool.has(l.k)) pool.set(l.k, []); pool.get(l.k).push(l); }));
    const usadas = new Set();
    const nuevas = it.lineas.map(l => {
      const n = { k: l.k, f: l.f, d: l.d, r: l.r || null, m: l.m, s: l.s, usd: l.usd || false, st: "pend", mov: null, cl: null };
      const v = (pool.get(l.k) || []).find(o => !usadas.has(o));
      if (v) { usadas.add(v); n.st = v.st === "antes" ? "pend" : v.st; n.mov = v.mov || null; n.cl = v.cl || null; n.vino = true; }
      return n;
    });
    const viejas = mismo ? (mismo.lineas || []).filter(o => !usadas.has(o) && o.mov && o.st === "ok") : [];
    const libres = nuevas.filter(n => !n.vino);
    const difs = [];
    viejas.forEach(o => {
      let n = libres.find(z => !z.par && z.m === o.m && Math.abs(dias(z.f, o.f)) <= 4);
      if (n) { n.par = true; difs.push({ tipo: "misma", o, n }); return; }
      n = libres.find(z => !z.par && z.f === o.f && L().comercio(z.d) === L().comercio(o.d));
      if (n) { n.par = true; difs.push({ tipo: "monto", o, n }); return; }
      difs.push({ tipo: "falta", o });
    });
    const finalizar = async () => {
      const ini = cuenta.fecha_inicial;
      nuevas.forEach(n => { delete n.vino; delete n.par; if (n.st === "pend" && ini && n.f < ini) n.st = "antes"; });
      const id = await D.guardarEstadoFin(ambito, { cuenta_id: cuenta.id, mes, desde: it.desde, hasta: it.hasta, banco: lec.banco, saldo_anterior: extra.saldo_anterior, saldo_final: extra.saldo_final, datos: extra.datos, lineas: nuevas }, file);
      if (cuenta.tipo === "tarjeta") {
        const dt = extra.datos || {};
        const cambios = {};
        if (dt.limite > 0 && Number(cuenta.limite) !== dt.limite) cambios.limite = dt.limite;
        if (dt.corte && !cuenta.dia_corte) cambios.dia_corte = Number(dt.corte.slice(8, 10));
        if (dt.pago && !cuenta.dia_pago) cambios.dia_pago = Number(dt.pago.slice(8, 10));
        if (Object.keys(cambios).length) await D.guardarCuentaFin(ambito, { ...cuenta, ...cambios }).catch(() => {});
        if (dt.pago && dt.pago >= hoy()) {
          const comp = f.compromisos.find(k => k.tarjeta_id === cuenta.id);
          await D.asegurarPagoTarjeta(ambito, cuenta, { proximo: dt.pago, monto: dt.contado, aviso_dias: comp ? comp.aviso_dias : 3, activo: true }).catch(() => {});
        }
      }
      A().cerrarCapas();
      A().aviso(mismo ? "Estado reemplazado. Lo ya clasificado se quedó." : "Estado de cuenta guardado.");
      await abrir(id, ctx, true);
    };
    if (!difs.length) { await finalizar(); return; }
    preguntarDifs(difs, cuenta, f, ambito, nuevas, finalizar);
  }

  function preguntarDifs(difs, cuenta, f, ambito, nuevas, finalizar) {
    const { modal, esc, Q, ico } = A();
    const porMov = Object.fromEntries(f.movimientos.map(m => [m.id, m]));
    const OPC = {
      misma: [["si", "Es la misma"], ["no", "Son distintas"]],
      monto: [["si", "Cambiar al monto nuevo"], ["no", "Anular y clasificar de nuevo"]],
      falta: [["anular", "Anular el movimiento"], ["dejar", "Dejarlo"]]
    };
    const eleg = difs.map(d => d.o.cl && d.o.cl.t === "ligar" && d.tipo === "falta" ? "dejar" : OPC[d.tipo][0][0]);
    const lin = l => `${esc(fCorta(l.f))} · ${esc(L().bonito(l.d))} · ${l.m > 0 ? "+" : "−"}${esc(Q(Math.abs(l.m)))}`;
    const mm = modal({
      titulo: "Diferencias con el estado anterior", guardarTxt: "Seguir",
      cuerpo: `<p class="suave" style="font-size:13.5px;margin:0">Lo demás ya estaba clasificado y se queda igual. Solo esto cambió entre el estado anterior y el nuevo:</p>
        <div class="est-difs">${difs.map((d, i) => `<div class="est-dif"><span class="icono ambar chico">${ico("alerta", 15)}</span><div><b>${d.tipo === "misma" ? "Parece la misma línea, con otra fecha o descripción" : d.tipo === "monto" ? "Cambió el monto" : "Estaba antes y ya no sale"}</b>
          <small>Antes: ${lin(d.o)}${porMov[d.o.mov] ? "" : " · el movimiento ya no está"}</small>${d.n ? `<small>Ahora: ${lin(d.n)}</small>` : ""}
          <div class="seg ancho" role="group">${OPC[d.tipo].map(([k, n]) => `<button type="button" data-dif="${i}" data-v="${k}" aria-pressed="${eleg[i] === k}">${n}</button>`).join("")}</div></div></div>`).join("")}</div>`,
      alAbrir: (fm, m2) => m2.addEventListener("click", ev => { const b = ev.target.closest("[data-dif]"); if (!b) return; const i = Number(b.dataset.dif); eleg[i] = b.dataset.v; m2.querySelectorAll(`[data-dif="${i}"]`).forEach(x => x.setAttribute("aria-pressed", String(x === b))); }),
      alGuardar: async () => {
        for (let i = 0; i < difs.length; i++) {
          const d = difs[i], v = eleg[i], mov = porMov[d.o.mov], ligada = d.o.cl && d.o.cl.t === "ligar";
          if (d.tipo === "misma") {
            if (v === "si") { Object.assign(d.n, { st: d.o.st, mov: d.o.mov, cl: d.o.cl }); if (mov && !ligada && mov.fecha !== d.n.f) await D.guardarMovimientoFin(ambito, { ...mov, fecha: d.n.f }, null); }
            else await soltar(d.o, mov);
          } else if (d.tipo === "monto") {
            if (v === "si" && mov && !ligada) { Object.assign(d.n, { st: d.o.st, mov: d.o.mov, cl: d.o.cl }); const nuevo = Math.abs(d.n.m); await D.guardarMovimientoFin(ambito, mov.tipo === "transferencia" && mov.cuenta_destino_id === cuenta.id && mov.monto_destino ? { ...mov, monto_destino: nuevo } : { ...mov, monto: nuevo }, null); }
            else await soltar(d.o, mov);
          } else if (v === "anular") await soltar(d.o, mov);
        }
        await finalizar();
      }
    });
    mm.classList.add("modal-ancho");
  }

  async function soltar(l, mov) {
    if (!mov) return;
    if (l.cl && l.cl.t === "ligar") { await D.marcarConciliado([mov.id], false); return; }
    if (!mov.anulado) await D.anularMovimientoFin(mov.id, "Ya no sale en el estado de cuenta");
  }

  function sugeridor(f, cuenta, ligados) {
    const n = L().normal, com = L().comercio;
    const hist = new Map();
    f.movimientos.filter(m => !m.anulado && m.origen === "estado" && m.origen_id).slice().reverse().forEach(m => {
      const partes = String(m.origen_id).split("|"); if (partes.length < 3) return;
      const k = com(partes[2].split("#")[0]); if (!k) return;
      const signo = Number(partes[1]) < 0 ? -1 : 1;
      let cl = null;
      if (m.tipo === "transferencia") { const otra = m.cuenta_id === cuenta.id ? m.cuenta_destino_id : m.cuenta_destino_id === cuenta.id ? m.cuenta_id : null; if (otra) cl = { t: "trans", o: otra }; }
      else if (m.empresa) cl = { t: "emp", e: m.empresa };
      else if (m.prestamo_id) cl = { t: "prest", pr: m.prestamo_id };
      else cl = { t: m.tipo, c: m.categoria_id, p: m.proyecto_id || null };
      if (cl) hist.set(k + "|" + signo, cl);
    });
    const efectivo = f.cuentas.find(c => c.activo !== false && c.tipo === "efectivo" && c.id !== cuenta.id);
    const tarjetas = f.cuentas.filter(c => c.activo !== false && c.tipo === "tarjeta" && c.id !== cuenta.id);
    const catN = nombre => (f.categorias.find(c => c.tipo === "gasto" && c.nombre.toLowerCase() === nombre.toLowerCase()) || {}).id || null;
    const ultimoPagador = (() => { const m = f.movimientos.find(z => !z.anulado && z.tipo === "transferencia" && z.cuenta_destino_id === cuenta.id); return m ? m.cuenta_id : null; })();
    const candidatos = l => f.movimientos.filter(m => !m.anulado && toca(m, cuenta.id) && !ligados.has(m.id) && Math.abs(efecto(m, cuenta.id) - l.m * (l.usd ? f.cambio : 1)) < 0.011 && Math.abs(dias(m.fecha, l.f)) <= 4 && !(m.origen === "estado" && String(m.origen_id) === l.k));
    const vivos = (f.prestamos || []).filter(p => p.activo !== false), claves = vivos.map(p => ({ id: p.id, palabras: p.palabras, tipo: "x" })), catEmp = nombre => (((f.emp || {}).cats || []).find(c => c.tipo === "gasto" && c.nombre === nombre) || {}).id || null;
    const pagables = signo => vivos.filter(p => signo < 0 ? p.saldo > 0 && p.sentido !== "me_deben" : p.sentido === "me_deben" ? p.saldo > 0 : true);
    return l => {
      const cand = candidatos(l);
      if (cand.length) return { cl: { t: "ligar", mov: cand[0].id }, cand };
      const d = n(l.d), k = com(l.d), signo = l.m < 0 ? -1 : 1;
      const pc = D.finReglaDe(l.d, claves);
      if (pc) return { cl: { t: "prest", pr: pc.id }, cand, fija: true };
      const rg = D.finReglaDe(l.d, (f.reglas || []).filter(r => signo < 0 ? r.tipo !== "ingreso" : r.tipo === "ingreso"));
      if (rg) return { cl: rg.tipo === "empresa" ? { t: "emp", e: "gasto", jus: rg.nombre, ecat: catEmp(rg.categoria_empresa) } : { t: rg.tipo, c: rg.categoria_id, p: null }, cand, fija: true, regla: rg.nombre };
      const h = hist.get(k + "|" + signo);
      if (h && (h.t !== "prest" || vivos.some(p => p.id === h.pr)) && (h.t !== "trans" || f.cuentas.some(c => c.id === h.o && c.activo !== false))) return { cl: { ...h }, cand, hist: true };
      if (/prestamo|\bptmo\b|\bpmo\b|desembolso/.test(d)) {
        const ps = pagables(signo), monto = Math.abs(l.m), px = ps.length === 1 ? ps[0] : ps.find(p => p.cuota && Math.abs(p.cuota - monto) <= p.cuota * 0.02);
        return { cl: px ? { t: "prest", pr: px.id } : null, cand, prest: true };
      }
      if (cuenta.tipo !== "tarjeta" && l.m < 0 && /retiro|cajero|\batm\b|efectivo/.test(d) && efectivo) return { cl: { t: "trans", o: efectivo.id }, cand };
      if (cuenta.tipo !== "tarjeta" && l.m < 0 && /tarjeta|\btc\b|credomatic|visa|mastercard/.test(d) && tarjetas.length) { const t2 = tarjetas.find(c => c.banco && d.includes(n(c.banco).split(" ")[0])) || (tarjetas.length === 1 ? tarjetas[0] : null); if (t2) return { cl: { t: "trans", o: t2.id }, cand }; }
      const pagador = ultimoPagador && f.cuentas.find(c => c.id === ultimoPagador);
      if (cuenta.tipo === "tarjeta" && l.m > 0 && /pago|abono|gracias/.test(d) && pagador && (!pagador.fecha_inicial || pagador.fecha_inicial <= l.f)) return { cl: { t: "trans", o: ultimoPagador }, cand };
      if (cuenta.tipo === "tarjeta" && l.m < 0 && /interes|financiamiento/.test(d)) return { cl: { t: "gasto", c: catN(CAT_INT), cn: CAT_INT }, cand };
      if (cuenta.tipo === "tarjeta" && l.m < 0 && /comision|seguro|membresia|anualidad|cargo por|\biva\b|timbre|mora|cuota de manejo/.test(d)) return { cl: { t: "gasto", c: catN(CAT_CARGOS), cn: CAT_CARGOS }, cand };
      return { cl: null, cand };
    };
  }

  function textoCl(cl, f) {
    if (!cl) return "";
    const por = Object.fromEntries(f.cuentas.map(c => [c.id, c])), cat = Object.fromEntries(f.categorias.map(c => [c.id, c.nombre])), pry = Object.fromEntries((f.proyectos || []).map(p => [p.id, p.nombre]));
    if (cl.t === "nada") return "No se anota";
    if (cl.t === "ligar") { const m = f.movimientos.find(z => z.id === cl.mov); return m ? `Ya anotado: ${m.descripcion || cat[m.categoria_id] || "movimiento"} del ${fCorta(m.fecha)}` : "Ya anotado"; }
    if (cl.t === "emp") return `De la empresa · ${cl.e === "gasto" || cl.e === "ingreso" ? cl.jus || "falta decir qué fue" : (D.FIN_EMPRESA[cl.e] || {}).n || ""}`;
    if (cl.t === "prest") { const p = (f.prestamos || []).find(z => z.id === cl.pr); return `Préstamo · ${p ? p.nombre : "ya no está"}`; }
    if (cl.t === "trans") return `Entre mis cuentas · ${(por[cl.o] || {}).nombre || "otra cuenta"}`;
    return [cl.t === "ingreso" ? "Ingreso" : "Gasto", cat[cl.c] || cl.cn || "Sin categoría", pry[cl.p]].filter(Boolean).join(" · ");
  }

  async function abrir(id, ctx, recien) {
    const { modal, esc, Q, ico, cerrarCapas, aviso, montoTxt, numero } = A();
    const { ambito } = ctx;
    let e = await D.estadoFin(id);
    if (!e) { aviso("No se encontró el estado de cuenta.", "mal"); return; }
    let f = await D.finanzas(ambito), x = await D.finExtra(ambito);
    f.proyectos = x.proyectos;
    const emp = ctx.f && ctx.f.emp || await P().datosEmpresa();
    f.emp = emp;
    let cuenta = f.cuentas.find(c => c.id === e.cuenta_id);
    const vivos = new Set(f.movimientos.filter(m => !m.anulado).map(m => m.id));
    let cambio = false;
    e.lineas.forEach(l => { if (l.mov && !vivos.has(l.mov)) { l.mov = null; l.cl = null; l.st = "pend"; cambio = true; } });
    if (cambio) await D.guardarLineasEstado(e.id, e.lineas);
    let filtro = e.lineas.some(l => l.st === "pend") ? "pend" : "todas", abierta = -1, marcadas = new Set(), ligados = new Set(), sug = null;
    const todas = await D.lineasDeCuenta(cuenta.id);
    const calcLigados = () => { ligados = new Set(); todas.forEach(z => (z.id === e.id ? e.lineas : z.lineas || []).forEach(l => { if (l.mov) ligados.add(l.mov); })); };
    const rehacer = () => { calcLigados(); sug = sugeridor(f, cuenta, ligados); };
    rehacer();
    const sugs = new Map(), catCache = new Map();
    const sugDe = i => { if (!sugs.has(i)) sugs.set(i, sug(e.lineas[i])); return sugs.get(i); };
    const esT = cuenta.tipo === "tarjeta";
    const lista = s => !!(s && s.cl) && (s.cl.t === "gasto" || s.cl.t === "ingreso" ? !!(s.cl.c || s.cl.cn || s.fija) : s.cl.t === "emp" ? !!s.cl.jus : true);
    const marcarFijas = () => e.lineas.forEach((l, i) => { if (l.st === "pend" && sugDe(i).fija && lista(sugDe(i))) marcadas.add(i); });
    marcarFijas();
    let cuadraAhora = false;
    const mm = modal({
      titulo: `${cuenta.nombre} · ${mayus(mesTxt(e.mes))}`, guardarTxt: "Listo", soloUno: true,
      extra: `<button class="s-btn suave-b" type="button" data-est-quitar>${ico("trash", 15)}Quitar</button>${e.archivo ? `<button class="s-btn suave-b" type="button" data-est-ver>${ico("eye", 15)}Ver el estado</button>` : ""}<label class="s-btn suave-b">${ico("subir", 15)}Subir uno más nuevo<input type="file" accept="${ESTADO_ACEPTA}" hidden data-est-otro></label>`,
      cuerpo: `<div data-est-cab></div><div data-est-lista></div>`,
      alAbrir: (fm, m2) => {
        m2.querySelector("[data-guardar]").classList.replace("lleno", "suave-b");
        const cab = fm.querySelector("[data-est-cab]"), box = fm.querySelector("[data-est-lista]");
        const pintarCab = () => {
          const pend = e.lineas.filter(l => l.st === "pend").length, ok2 = e.lineas.filter(l => l.st === "ok" || l.st === "nada").length, antes = e.lineas.filter(l => l.st === "antes");
          const sis = saldoAl(f, cuenta, e.hasta), banco = e.saldo_final == null ? null : (esT ? -e.saldo_final : e.saldo_final);
          const porMov = Object.fromEntries(f.movimientos.filter(m => !m.anulado).map(m => [m.id, m]));
          const enUsd = r2(todas.flatMap(z => z.id === e.id ? e.lineas : z.lineas || []).filter(l => l.usd && l.mov && porMov[l.mov] && (!e.hasta || porMov[l.mov].fecha <= e.hasta) && !(l.cl && l.cl.t === "ligar")).reduce((a, l) => a + efecto(porMov[l.mov], cuenta.id), 0));
          let dif = banco == null ? null : r2(sis - banco);
          const sinUsd = dif != null && enUsd && r2(dif - enUsd) === 0;
          if (sinUsd) dif = 0;
          cuadraAhora = dif === 0;
          cab.innerHTML = `<div class="fin-flujo"><div><small>Líneas</small><b>${e.lineas.length}</b></div><div><small>Clasificadas</small><b>${ok2}</b></div><div><small>Por clasificar</small><b class="${pend ? "falta" : ""}">${pend}</b></div><div><small>${esT ? "Debe según el banco" : "Saldo del banco"}</small><b class="e-cifra">${e.saldo_final == null ? "—" : esc(Q(e.saldo_final))}</b>${e.hasta ? `<small>al ${esc(fCorta(e.hasta))}</small>` : ""}</div></div>
            ${dif == null ? "" : dif === 0 ? `<p class="suave" style="margin:0;color:var(--exito)">${ico("check", 14)} Cuadra con el banco al ${esc(fCorta(e.hasta))}${sinUsd ? `, sin contar ${esc(Q(Math.abs(enUsd)))} de compras en dólares que el banco lleva aparte` : ""}.</p>` : `<p class="aviso-cot">${ico("alerta", 15)}<span>${pend ? (pend === 1 ? "Falta 1 línea por clasificar. " : `Faltan ${pend} líneas por clasificar. `) : ""}El sistema dice ${esc(Q(esT ? -sis : sis))}${enUsd ? ` (con ${esc(Q(Math.abs(enUsd)))} de líneas en dólares)` : ""} y el banco ${esc(Q(e.saldo_final))}: diferencia de ${esc(Q(Math.abs(dif)))}.${!pend ? " Revise lo anotado a mano en esta cuenta que no esté en el estado." : ""}</span></p>`}
            ${antes.length ? `<div class="aviso-cot">${ico("bell", 15)}<span>${antes.length === 1 ? "1 línea es" : antes.length + " líneas son"} de antes del ${esc(fCorta(cuenta.fecha_inicial))}, el día en que empezó a llevar esta cuenta, y no se cuentan.${e.saldo_anterior != null && e.desde ? ` <button class="chip-b" type="button" data-est-inicio>Empezar la cuenta el ${esc(fCorta(e.desde))} con ${esc(Q(e.saldo_anterior))}</button>` : ""}</span></div>` : ""}
            <div class="est-herr"><div class="chips-f" role="group" aria-label="Qué líneas ver">${[["pend", `Por clasificar · ${pend}`], ["ok", `Clasificadas · ${ok2}`], ["todas", "Todas"]].map(([k, n]) => `<button type="button" data-est-f="${k}" aria-pressed="${filtro === k}">${n}</button>`).join("")}</div>
            ${filtro === "pend" && pend ? `<div class="fila-b"><button class="s-btn suave-b chico" type="button" data-est-marcar>Marcar las sugeridas</button><button class="s-btn lleno chico" type="button" data-est-conf ${marcadas.size ? "" : "disabled"}>${ico("check", 14)}Confirmar las marcadas${marcadas.size ? " · " + marcadas.size : ""}</button></div>` : ""}</div>`;
        };
        const editor = (l, i) => {
          const s = sugDe(i), cl = l.st === "ok" || l.st === "nada" ? (l.cl || (l.st === "nada" ? { t: "nada" } : null)) : s.cl;
          const tipo0 = cl ? cl.t : (l.m < 0 ? "gasto" : "ingreso");
          const sentido = l.m < 0 ? "gasto" : "ingreso";
          const otras = f.cuentas.filter(c => c.activo !== false && c.id !== cuenta.id);
          const cats = tp => f.categorias.filter(c => c.tipo === tp && c.activo !== false);
          const pr = (f.proyectos || []).filter(p => p.activo !== false);
          const cand = s.cand || [];
          const opc = [[sentido, sentido === "gasto" ? "Gasto mío" : "Ingreso mío"], ...(emp ? [["emp", "De la empresa"]] : []), ["prest", "Préstamo"], ["trans", "Entre mis cuentas"], ...(cand.length || tipo0 === "ligar" ? [["ligar", "Ya anotado"]] : []), ["nada", "No anotar"]];
          const palabra = L().comercio(l.d), conRegla = D.finReglaDe(l.d, f.reglas || []), antes = l.mov && f.movimientos.find(z => z.id === l.mov);
          const vEmp = cl && cl.t === "emp" ? { ...cl, jus: cl.jus || (antes && antes.motivo) || "" } : null;
          return `<div class="est-ed" data-ed="${i}">
            <div class="fin-que" role="group" aria-label="Qué es">${opc.map(([k, n]) => `<button type="button" data-ed-t="${k}" aria-pressed="${(tipo0 === k || (k === sentido && (tipo0 === "gasto" || tipo0 === "ingreso")))}">${n}</button>`).join("")}</div>
            <div data-p="mov" class="est-campos"><div class="f-fila"><label class="f-campo">Categoría<select data-ed-cat><option value="">Sin categoría</option>${cats(sentido).map(c => `<option value="${c.id}" ${cl && (cl.c === c.id || (!cl.c && cl.cn && cl.cn === c.nombre)) ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}${cl && cl.cn && !cl.c ? `<option value="n:${esc(cl.cn)}" selected>${esc(cl.cn)} (nueva)</option>` : ""}<option value="+">+ Categoría nueva…</option></select></label>
              <label class="f-campo"><span>Proyecto <small class="suave">opcional</small></span><select data-ed-pry><option value="">Sin proyecto</option>${pr.map(p => `<option value="${p.id}" ${cl && cl.p === p.id ? "selected" : ""}>${esc(p.nombre)}</option>`).join("")}<option value="+">+ Proyecto nuevo…</option></select></label></div>
              <div class="f-fila"><label class="f-campo" data-ed-catn hidden>Nombre de la categoría nueva<input data-ed-catn-i autocomplete="off"></label><label class="f-campo" data-ed-pryn hidden>Nombre del proyecto nuevo<input data-ed-pryn-i autocomplete="off"></label></div>
              <label class="f-campo">Descripción<input data-ed-desc value="${esc(L().bonito(l.d))}" autocomplete="off"></label></div>
            ${emp ? `<div data-p="emp">${P().campoEmp(sentido, f, vEmp, true)}</div>` : ""}
            <div data-p="prest">${P().campoPrest(sentido, f, cl && cl.t === "prest" ? cl.pr : null)}</div>
            <div data-p="trans" class="est-campos"><label class="f-campo">${l.m < 0 ? "Pasa a la cuenta" : "Viene de la cuenta"}<select data-ed-otra><option value="">Escoja…</option>${otras.map(c => `<option value="${c.id}" ${cl && cl.t === "trans" && cl.o === c.id ? "selected" : ""}>${esc(c.nombre)}${c.moneda !== cuenta.moneda ? " (" + (c.moneda === "USD" ? "US$" : "Q") + ")" : ""}</option>`).join("")}</select>${/retiro|cajero|atm/.test(L().normal(l.d)) ? "<small>Si lo sacó en efectivo, escoja su cuenta de Efectivo.</small>" : ""}</label>
              <div data-ed-cambio hidden><label class="f-campo">${l.m < 0 ? "Lo que llegó a esa cuenta" : "Lo que salió de esa cuenta"}<span class="f-monto"><span>#</span><input data-ed-mo inputmode="decimal" autocomplete="off" placeholder="0.00"></span><small>Las dos cuentas tienen distinta moneda.</small></label></div></div>
            <div data-p="ligar" class="est-campos">${cand.length ? `<div class="lista">${cand.map((m, j) => `<label class="fila fin-pr est-cand" style="cursor:pointer"><span><b>${esc(m.descripcion || "Movimiento")}</b><small>${esc(fCorta(m.fecha))}${m.referencia ? " · " + esc(m.referencia) : ""}</small></span><span class="der"><input type="radio" name="cand-${i}" value="${m.id}" ${(cl && cl.mov === m.id) || (!cl && j === 0) || (cl && cl.t !== "ligar" && j === 0) ? "checked" : ""}></span></label>`).join("")}</div><small class="suave">Se liga con lo que ya anotó y no se duplica.</small>` : `<p class="suave" style="margin:0">${tipo0 === "ligar" ? esc(textoCl(cl, f)) : "No hay nada anotado con ese monto en esas fechas."}</p>`}</div>
            <div data-p="nada" class="est-campos"><p class="suave" style="margin:0;font-size:13.5px">No se anota en ningún lado. Sirve para reversiones del banco o líneas que se anulan entre sí.</p></div>
            ${conRegla ? `<p class="suave fin-ex" data-siempre>Se reconoce por la palabra clave «${esc(conRegla.nombre)}».</p>` : palabra.length >= 3 ? `<div data-siempre class="est-campos"><label class="f-check"><input type="checkbox" data-ed-sp><span>Reconocerlo solo la próxima vez</span></label><label class="f-campo" data-ed-pal-c hidden>Palabra clave<input data-ed-pal value="${esc(palabra)}" autocomplete="off" autocapitalize="off"><small>Toda línea que la traiga saldrá ya marcada.</small></label></div>` : ""}
            <div class="fila-b"><button class="s-btn lleno chico" type="button" data-ed-ok>${ico("guardar", 14)}Guardar esta línea</button><button class="s-btn suave-b chico" type="button" data-ed-x>Cancelar</button></div>
          </div>`;
        };
        const pintarLista = () => {
          const idx = e.lineas.map((l, i) => i).filter(i => { const l = e.lineas[i]; return filtro === "todas" || (filtro === "pend" ? l.st === "pend" : l.st === "ok" || l.st === "nada"); });
          if (!idx.length) { box.innerHTML = `<div class="vacio chico"><p>${filtro === "pend" ? "Todo está clasificado. Si sube uno más nuevo de este mes, solo le pregunto lo nuevo." : "Nada aquí todavía."}</p></div>`; return; }
          const porDia = [...new Set(idx.map(i => e.lineas[i].f))];
          box.innerHTML = porDia.map(dd => `<div class="grupo-t">${esc(fCorta(dd))}</div><div class="lista">${idx.filter(i => e.lineas[i].f === dd).map(i => {
            const l = e.lineas[i], s = l.st === "pend" ? sugDe(i) : null, puede = lista(s);
            const sub = l.st === "pend" ? (s && s.cl ? `<span class="est-sug">${s.regla ? `${esc(s.regla)}: ` : "Sugerido: "}${esc(textoCl(s.cl, f))}</span>` : s && s.prest ? "Parece de un préstamo: escoja cuál" : "Escoja qué es") : l.st === "antes" ? "Antes del inicio de la cuenta" : esc(textoCl(l.cl || { t: l.st === "nada" ? "nada" : "" }, f));
            return `<div class="fila est-l ${l.st === "pend" ? "" : "hecha"} ${l.st === "antes" ? "anulado" : ""}" style="cursor:default">${l.st === "pend" ? `<button class="chk" type="button" aria-pressed="${marcadas.has(i)}" aria-label="Marcar ${esc(l.d)}" data-est-mk="${i}" ${puede ? "" : "disabled"}>${marcadas.has(i) ? ico("check", 15) : ""}</button>` : `<span class="icono ${l.st === "ok" ? "verde" : "gris"} chico">${ico(l.st === "ok" ? "check" : "x", 14)}</span>`}<span><b>${esc(L().bonito(l.d))}</b><small>${l.r ? esc(l.r) + " · " : ""}${sub}${l.usd ? " · en dólares" : ""}</small></span><span class="der"><b class="e-cifra ${l.m > 0 ? "fin-mas" : ""}">${l.m > 0 ? "+" : "−"}${esc(l.usd ? "US$ " + montoTxt(Math.abs(l.m)) : Q(Math.abs(l.m)))}</b></span>${l.st === "antes" ? "<span></span>" : `<button class="s-ib" type="button" aria-label="Clasificar ${esc(l.d)}" data-est-ed="${i}">${ico("pen", 15)}</button>`}</div>${abierta === i ? editor(l, i) : ""}`;
          }).join("")}</div>`).join("");
          const ed = box.querySelector("[data-ed]"); if (ed) ponerTipo(ed, (ed.querySelector("[data-ed-t][aria-pressed=\"true\"]") || {}).dataset?.edT || "gasto");
        };
        const ponerTipo = (ed, t) => {
          ed.querySelectorAll("[data-ed-t]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.edT === t)));
          ed.querySelectorAll("[data-p]").forEach(p => { p.hidden = !(p.dataset.p === t || (p.dataset.p === "mov" && (t === "gasto" || t === "ingreso"))); });
          ed.dataset.t = t;
          const sp = ed.querySelector("[data-siempre]"); if (sp) sp.hidden = !(t === "gasto" || t === "ingreso" || (t === "emp" && ed.querySelector("[data-emp-e]").value === "gasto"));
          const em = ed.querySelector("[data-emp]"); if (em) P().pintarEmp(em);
          cambioMon(ed);
        };
        const cambioMon = ed => { const o = f.cuentas.find(c => c.id === Number(ed.querySelector("[data-ed-otra]").value)); ed.querySelector("[data-ed-cambio]").hidden = !(ed.dataset.t === "trans" && o && o.moneda !== cuenta.moneda); };
        const pintar = () => { pintarCab(); pintarLista(); };
        pintar();
        const recargarDatos = async () => { f = await D.finanzas(ambito); x = await D.finExtra(ambito); f.proyectos = x.proyectos; f.emp = emp; cuenta = f.cuentas.find(c => c.id === e.cuenta_id); sugs.clear(); rehacer(); };
        const guardarCl = async (i, cl) => {
          const l = e.lineas[i];
          const prev = l.cl, movPrev = l.mov ? f.movimientos.find(m => m.id === l.mov) : null;
          const propio = movPrev && movPrev.origen === "estado" && String(movPrev.origen_id) === l.k;
          let catId = cl.c || null;
          if (!catId && cl.cn) { const tp = cl.t === "ingreso" ? "ingreso" : "gasto", ex = f.categorias.find(c => c.tipo === tp && c.nombre.toLowerCase() === cl.cn.toLowerCase()); catId = ex ? ex.id : catCache.get(tp + cl.cn) || await D.guardarCategoriaFin(ambito, { nombre: cl.cn, tipo: tp }); catCache.set(tp + cl.cn, catId); }
          const monto = r2(Math.abs(l.m) * (l.usd ? f.cambio : 1));
          const desc = (cl.desc || L().bonito(l.d)) + (l.usd ? ` (US$ ${montoTxt(Math.abs(l.m))})` : "");
          let movId = null;
          if (["gasto", "ingreso", "trans", "emp", "prest"].includes(cl.t)) {
            let datos;
            const limpio = { prestamo_id: null, empresa: null, motivo: null }, tp = l.m < 0 ? "gasto" : "ingreso";
            if (cl.t === "trans") {
              if (!cl.o) throw new Error("Escoja la otra cuenta.");
              const otra = f.cuentas.find(c => c.id === cl.o), dist = otra && otra.moneda !== cuenta.moneda;
              if (dist && !(cl.mo > 0)) throw new Error("Escriba el monto en la otra moneda.");
              datos = l.m < 0 ? { tipo: "transferencia", cuenta_id: cuenta.id, cuenta_destino_id: cl.o, monto, monto_destino: dist ? cl.mo : null } : { tipo: "transferencia", cuenta_id: cl.o, cuenta_destino_id: cuenta.id, monto: dist ? cl.mo : monto, monto_destino: dist ? monto : null };
            } else if (cl.t === "emp") { catId = null; datos = { ...limpio, tipo: tp, cuenta_id: cuenta.id, monto, categoria_id: null, proyecto_id: null, empresa: cl.e, motivo: cl.jus || null, emp: { cuenta_id: cl.ec || null, categoria_id: cl.ecat || null, sinEspejo: !!cl.ya } }; }
            else if (cl.t === "prest") {
              const p = f.prestamos.find(z => z.id === cl.pr); if (!p) throw new Error("Escoja de cuál préstamo es.");
              catId = tp === "gasto" && p.sentido !== "me_deben" ? await D.finCategoriaCuotas(ambito) : null;
              datos = { ...limpio, tipo: tp, cuenta_id: cuenta.id, monto, categoria_id: catId, proyecto_id: null, prestamo_id: p.id };
            } else datos = { ...limpio, tipo: cl.t, cuenta_id: cuenta.id, monto, categoria_id: catId, proyecto_id: cl.p || null };
            if (cl.t === "trans") datos = { ...limpio, ...datos };
            datos = { ...datos, fecha: l.f, descripcion: desc, referencia: l.r, origen: "estado", origen_id: l.k };
            if (propio && !movPrev.anulado) { movId = await D.guardarMovimientoFin(ambito, { ...movPrev, ...datos, id: movPrev.id }, cl.archivo || null); }
            else { if (movPrev && prev && prev.t === "ligar") await D.marcarConciliado([movPrev.id], false); movId = await D.guardarMovimientoFin(ambito, datos, cl.archivo || null); }
            await D.marcarConciliado([movId], true);
          } else {
            if (propio && !movPrev.anulado) await D.anularMovimientoFin(movPrev.id, "Reclasificado en el estado de cuenta");
            else if (movPrev && prev && prev.t === "ligar" && (cl.t !== "ligar" || cl.mov !== movPrev.id)) await D.marcarConciliado([movPrev.id], false);
            if (cl.t === "ligar") { if (!cl.mov) throw new Error("Escoja cuál es."); movId = cl.mov; await D.marcarConciliado([movId], true); }
          }
          l.mov = movId; l.st = cl.t === "nada" ? "nada" : "ok"; l.cl = { t: cl.t, c: catId, p: cl.p || null, o: cl.o || null, mov: cl.t === "ligar" ? movId : undefined };
          if (cl.t === "emp") Object.assign(l.cl, { e: cl.e, jus: cl.jus || null, ec: cl.ec || null, ecat: cl.ecat || null, ya: !!cl.ya });
          if (cl.t === "prest") l.cl.pr = cl.pr;
          if (l.cl.mov === undefined) delete l.cl.mov;
        };
        const leerEditor = ed => {
          const t = ed.dataset.t, cl = { t };
          if (t === "gasto" || t === "ingreso") {
            const c = ed.querySelector("[data-ed-cat]").value, p = ed.querySelector("[data-ed-pry]").value;
            if (c === "+") { const nn = ed.querySelector("[data-ed-catn-i]").value.trim(); if (!nn) throw new Error("Escriba el nombre de la categoría nueva."); cl.cn = nn; }
            else if (c.startsWith("n:")) cl.cn = c.slice(2); else cl.c = Number(c) || null;
            if (p === "+") { const nn = ed.querySelector("[data-ed-pryn-i]").value.trim(); if (!nn) throw new Error("Escriba el nombre del proyecto nuevo."); cl.pn = nn; } else cl.p = Number(p) || null;
            cl.desc = ed.querySelector("[data-ed-desc]").value.trim();
          } else if (t === "trans") { cl.o = Number(ed.querySelector("[data-ed-otra]").value) || null; const mo = ed.querySelector("[data-ed-mo]").value; try { cl.mo = mo ? numero(mo) : null; } catch (er) { throw new Error("Revise el monto de la otra cuenta."); } }
          else if (t === "emp") { Object.assign(cl, P().leerEmp(ed.querySelector("[data-emp]"))); const a = ed.querySelector("[data-emp-foto]"); cl.archivo = a && a.files[0] || null; }
          else if (t === "prest") { const s = ed.querySelector("[data-prs-id]"); cl.pr = s ? Number(s.value) || null : null; if (!cl.pr) throw new Error(s ? "Escoja de cuál préstamo es." : "Primero agregue el préstamo en la pestaña Préstamos."); }
          else if (t === "ligar") { const r = ed.querySelector("input[type=radio]:checked"); cl.mov = r ? Number(r.value) : null; }
          const sp = ed.querySelector("[data-ed-sp]");
          if (sp && sp.checked && !sp.closest("[data-siempre]").hidden) cl.palabra = ed.querySelector("[data-ed-pal]").value.trim();
          return cl;
        };
        const crearRegla = async (l, i) => {
          const cl = e.lineas[i].cl, palabra = l.palabra;
          const ec = cl.t === "emp" ? (((emp || {}).cats || []).find(c => c.id === cl.ecat) || {}).nombre : null;
          await D.guardarRegla(ambito, { nombre: cl.t === "emp" ? cl.jus.slice(0, 60) : L().bonito(palabra), palabras: [palabra], tipo: cl.t === "emp" ? "empresa" : cl.t, categoria_id: cl.c, categoria_empresa: ec });
        };
        m2.addEventListener("change", async ev => {
          const t = ev.target;
          if (t.matches("[data-ed-sp]")) { t.closest("[data-siempre]").querySelector("[data-ed-pal-c]").hidden = !t.checked; return; }
          if (P().cambioEmp(ev)) { if (t.matches("[data-emp-e]")) ponerTipo(t.closest("[data-ed]"), "emp"); return; }
          if (t.matches("[data-ed-cat]")) { t.closest("[data-ed]").querySelector("[data-ed-catn]").hidden = t.value !== "+"; return; }
          if (t.matches("[data-ed-pry]")) { t.closest("[data-ed]").querySelector("[data-ed-pryn]").hidden = t.value !== "+"; return; }
          if (t.matches("[data-ed-otra]")) { cambioMon(t.closest("[data-ed]")); return; }
          if (t.matches("[data-est-otro]") && t.files[0]) { const fl = t.files[0]; t.value = ""; cerrarCapas(); await subir(fl, cuenta.id, { ...ctx, f, x }); }
        });
        m2.addEventListener("click", async ev => {
          const t = ev.target;
          const fb = t.closest("[data-est-f]"); if (fb) { filtro = fb.dataset.estF; abierta = -1; pintar(); return; }
          const mk = t.closest("[data-est-mk]"); if (mk) { const i = Number(mk.dataset.estMk); marcadas.has(i) ? marcadas.delete(i) : marcadas.add(i); pintar(); return; }
          if (t.closest("[data-est-marcar]")) { e.lineas.forEach((l, i) => { if (l.st !== "pend") return; const s = sugDe(i); if (lista(s)) marcadas.add(i); }); if (!marcadas.size) aviso("No hay líneas con sugerencia: clasifíquelas con el lápiz.", "mal"); pintar(); return; }
          const eb = t.closest("[data-est-ed]"); if (eb) { const i = Number(eb.dataset.estEd); abierta = abierta === i ? -1 : i; pintarLista(); const ed = box.querySelector("[data-ed]"); if (ed) ed.scrollIntoView({ block: "nearest", behavior: "smooth" }); return; }
          const tb = t.closest("[data-ed-t]"); if (tb) { ponerTipo(tb.closest("[data-ed]"), tb.dataset.edT); return; }
          if (t.closest("[data-ed-x]")) { abierta = -1; pintarLista(); return; }
          const okb = t.closest("[data-ed-ok]");
          if (okb) {
            const ed = okb.closest("[data-ed]"), i = Number(ed.dataset.ed);
            okb.disabled = true;
            try {
              const cl = leerEditor(ed);
              if (cl.pn) { await recargarDatos(); const ex = (f.proyectos || []).find(p => p.nombre.toLowerCase() === cl.pn.toLowerCase()); cl.p = ex ? ex.id : await D.guardarProyecto(ambito, { nombre: cl.pn }); delete cl.pn; await recargarDatos(); }
              await guardarCl(i, cl);
              await D.guardarLineasEstado(e.id, e.lineas);
              marcadas.delete(i);
              let nota = "Línea clasificada.";
              if (cl.palabra) { try { await crearRegla(cl, i); nota = "Clasificada. La próxima vez se reconoce sola."; } catch (er) { nota = "Clasificada, pero no se guardó la palabra clave: " + er.message; } }
              await recargarDatos();
              if (cl.palabra) marcarFijas();
              const sig = e.lineas.findIndex((l, j) => j > i && l.st === "pend");
              abierta = filtro === "pend" && sig >= 0 ? sig : -1;
              aviso(nota);
              pintar();
            } catch (err) { aviso(err.message, "mal"); okb.disabled = false; }
            return;
          }
          const cf = t.closest("[data-est-conf]");
          if (cf) {
            cf.disabled = true;
            let n = 0;
            try {
              for (const i of [...marcadas].sort((a, b) => a - b)) { const s = sugDe(i); if (!s.cl) continue; await guardarCl(i, { ...s.cl }); n++; }
            } catch (err) { aviso(err.message, "mal"); }
            await D.guardarLineasEstado(e.id, e.lineas).catch(err => aviso(err.message, "mal"));
            marcadas.clear(); await recargarDatos();
            aviso(n === 1 ? "1 línea clasificada." : `${n} líneas clasificadas.`); pintar(); return;
          }
          if (t.closest("[data-est-inicio]")) {
            try {
              await D.guardarCuentaFin(ambito, { ...cuenta, saldo_inicial: esT ? -Math.abs(e.saldo_anterior) : e.saldo_anterior, fecha_inicial: e.desde });
              e.lineas.forEach(l => { if (l.st === "antes" && l.f >= e.desde) l.st = "pend"; });
              await D.guardarLineasEstado(e.id, e.lineas); await recargarDatos(); filtro = "pend"; aviso("La cuenta ahora empieza con el saldo del estado."); pintar();
            } catch (err) { aviso(err.message, "mal"); }
            return;
          }
          if (t.closest("[data-est-quitar]")) {
            const otros = new Set(); todas.filter(z => z.id !== e.id).forEach(z => (z.lineas || []).forEach(l => { if (l.mov) otros.add(l.mov); }));
            const propias = e.lineas.filter(l => l.mov && !otros.has(l.mov));
            const c2 = modal({
              titulo: "¿Quitar este estado de cuenta?", guardarTxt: "Quitar",
              cuerpo: `<p class="suave" style="font-size:14.5px;margin:0">Se quita el estado de ${esc(mesTxt(e.mes))} de <b style="color:var(--text)">${esc(cuenta.nombre)}</b> con su archivo.${propias.length ? ` Lo que se anotó al clasificarlo (${propias.length === 1 ? "1 movimiento" : propias.length + " movimientos"}) se anula, no se borra, y lo que estaba ligado a lo anotado a mano se suelta.` : ""} Sirve si lo subió a la cuenta equivocada.</p>`,
              alGuardar: async () => {
                for (const l of propias) await soltar(l, f.movimientos.find(z => z.id === l.mov));
                await D.quitarEstadoFin(e.id);
                cerrarCapas(); aviso("Estado de cuenta quitado."); await ctx.recargar();
              }
            });
            c2.querySelector("[data-guardar]").classList.add("peligro-b");
            return;
          }
          if (t.closest("[data-est-ver]")) {
            const b = await D.archivoEstadoFin(e.archivo); if (!b) { aviso("No se encontró el archivo.", "mal"); return; }
            if (/pdf$/i.test(e.archivo) && window.EMT_PREVIA) window.EMT_PREVIA.abrir({ titulo: `${cuenta.nombre} · ${mayus(mesTxt(e.mes))}`, pdf: b, nombre: e.nombre_archivo || "estado.pdf" });
            else if (window.EMT_PREVIA) window.EMT_PREVIA.bajar(b, e.nombre_archivo || "estado de cuenta");
          }
        });
      },
      alGuardar: async () => {
        const banco = e.saldo_final == null ? null : (esT ? -e.saldo_final : e.saldo_final);
        if (banco != null && e.hasta && cuadraAhora) await D.guardarCuadre(cuenta.id, { mes: e.mes, saldo_banco: e.saldo_final, fecha: hoy() }).catch(() => {});
        cerrarCapas(); await ctx.recargar();
      }
    });
    mm.classList.add("modal-ancho");
    if (recien) mm.querySelector(".modal-cuerpo").scrollTop = 0;
  }

  function editarTarjeta(ambito, c, f, x, recargar) {
    const { modal, esc, campoMonto, formatoAlSalir, numero, cerrarCapas, aviso } = A();
    const comp = f.compromisos.find(k => k.tarjeta_id === c.id && k.activo !== false);
    const dias31 = sel => `<option value="">—</option>${Array.from({ length: 31 }, (_, i) => `<option value="${i + 1}" ${Number(sel) === i + 1 ? "selected" : ""}>${i + 1}</option>`).join("")}`;
    modal({
      titulo: c.nombre,
      cuerpo: `${campoMonto("limite", "Límite de crédito", c.limite)}
        <div class="f-fila"><label class="f-campo">Día de corte<select name="corte">${dias31(c.dia_corte)}</select></label><label class="f-campo">Día límite de pago<select name="pago">${dias31(c.dia_pago)}</select></label></div>
        ${P().campoAvisos(comp ? D.finAvisosDe(comp) : [3, 0], "Recordarme el pago")}`,
      alAbrir: fm => { formatoAlSalir(fm); P().montarAvisos(fm); },
      alGuardar: async fm => {
        const lim = numero(fm.limite.value), dc = Number(fm.corte.value) || null, dp = Number(fm.pago.value) || null;
        await D.guardarCuentaFin(ambito, { ...c, limite: lim, dia_corte: dc, dia_pago: dp });
        if (dp) {
          const u = ultimoEstado(x, c.id), dt = (u && u.datos) || {};
          const proximo = comp && Number(String(comp.proximo).slice(8, 10)) === dp ? comp.proximo : proximoDia(dp);
          await D.asegurarPagoTarjeta(ambito, c, { proximo, monto: dt.contado, aviso_dias: 3, avisos: P().leerAvisos(fm), activo: true });
        }
        cerrarCapas(); aviso(dp ? "Guardado. El pago ya está en Por pagar con su aviso." : "Guardado."); await recargar();
      }
    });
  }

  function pagarTarjeta(ambito, c, f, x, recargar) {
    const { modal, esc, Q, campoMonto, formatoAlSalir, numero, montoTxt, cerrarCapas, aviso } = A();
    const cs = f.cuentas.filter(z => z.activo !== false && z.tipo !== "tarjeta" && z.moneda === c.moneda);
    if (!cs.length) { aviso("Agregue la cuenta de la que paga la tarjeta.", "mal"); return; }
    const comp = f.compromisos.find(k => k.tarjeta_id === c.id && k.activo !== false);
    const u = ultimoEstado(x, c.id), dt = (u && u.datos) || {}, deuda = Math.max(0, -c.saldo);
    const opc = [dt.contado > 0 ? ["contado", "Contado", dt.contado] : null, dt.minimo > 0 ? ["minimo", "Mínimo", dt.minimo] : null, deuda > 0 ? ["todo", "Todo lo que debe", deuda] : null, ["otro", "Otro", null]].filter(Boolean);
    const paga = (() => { const m = f.movimientos.find(z => !z.anulado && z.tipo === "transferencia" && z.cuenta_destino_id === c.id); return m ? m.cuenta_id : (comp && comp.cuenta_id) || cs[0].id; })();
    modal({
      titulo: `Pagar ${c.nombre}`, guardarTxt: "Anotar el pago",
      cuerpo: `<p class="suave" style="font-size:13.5px;margin:0">Debe hoy ${esc(Q(deuda))}${comp ? ` · el pago vence el ${esc(fCorta(comp.proximo))}` : ""}. Se anota como paso entre cuentas: lo que compró con la tarjeta ya está en sus gastos.</p>
        <div class="seg ancho" role="group" aria-label="Cuánto paga">${opc.map(([k, n, v], i) => `<button type="button" data-pt="${k}" data-v="${v == null ? "" : v}" aria-pressed="${i === 0}">${n}${v != null ? `<small style="display:block;font-weight:600">${esc(Q(v))}</small>` : ""}</button>`).join("")}</div>
        <div class="f-fila">${campoMonto("monto", "Monto", opc[0][2])}<label class="f-campo">Fecha<input type="date" name="fecha" value="${hoy()}" max="${hoy()}"></label></div>
        <label class="f-campo">Sale de la cuenta<select name="cuenta">${cs.map(z => `<option value="${z.id}" ${z.id === paga ? "selected" : ""}>${esc(z.nombre)}</option>`).join("")}</select></label>
        <label class="f-campo">Referencia<input name="ref" autocomplete="off" placeholder="No. de transferencia"></label>`,
      alAbrir: (fm, mm) => { formatoAlSalir(fm); mm.addEventListener("click", ev => { const b = ev.target.closest("[data-pt]"); if (!b) return; mm.querySelectorAll("[data-pt]").forEach(z => z.setAttribute("aria-pressed", String(z === b))); fm.monto.value = b.dataset.v ? montoTxt(Number(b.dataset.v)) : ""; if (!b.dataset.v) fm.monto.focus(); }); },
      alGuardar: async fm => {
        const monto = numero(fm.monto.value); if (!(monto > 0)) throw new Error("Escriba el monto.");
        const p = { monto, fecha: fm.fecha.value, cuenta_id: Number(fm.cuenta.value), referencia: fm.ref.value };
        if (comp) await D.pagarCompromiso(ambito, comp, p, null);
        else await D.guardarMovimientoFin(ambito, { tipo: "transferencia", monto, fecha: p.fecha, cuenta_id: p.cuenta_id, cuenta_destino_id: c.id, descripcion: "Pago de " + c.nombre, referencia: p.referencia }, null);
        cerrarCapas(); aviso(comp ? "Pago anotado. El próximo ya quedó para el mes que viene." : "Pago anotado."); await recargar();
      }
    });
  }

  function cuotas(ambito, c, f, x, recargar) {
    const { modal, esc, Q, ico, cerrarCapas } = A();
    const l = x.cuotas.filter(k => k.cuenta_id === c.id).map(k => ({ ...k, pag: pagadas(k) }));
    const act = l.filter(k => k.activo !== false && k.pag < k.cuotas), fin = l.filter(k => k.activo === false || k.pag >= k.cuotas);
    const fila = k => `<div class="fila con-lapiz" style="cursor:default"><span class="icono ${k.tipo === "extra" ? "azul" : "mezcla"} chico">${ico(k.tipo === "extra" ? "wallet" : "layers", 15)}</span><span><b>${esc(k.nombre)}</b><small>${k.tipo === "extra" ? "Extrafinanciamiento" : "Compra a cuotas"} · van ${k.pag} de ${k.cuotas} · ${esc(Q(k.cuota))} al mes</small><i class="mini-av fin-barra ${k.pag >= k.cuotas ? "lista" : ""}"><span style="transform:scaleX(${Math.min(1, k.pag / k.cuotas)})"></span></i></span><span class="der"><b class="e-cifra">${esc(Q(r2(k.cuota * (k.cuotas - k.pag))))}</b><small>falta de ${esc(Q(k.monto))}</small></span><button class="s-ib" type="button" aria-label="Editar ${esc(k.nombre)}" data-cu-ed="${k.id}">${ico("pen", 15)}</button></div>`;
    const mm = modal({
      titulo: `Cuotas · ${c.nombre}`, guardarTxt: "Cerrar", soloUno: true,
      extra: `<button class="s-btn suave-b" type="button" data-cu-nueva>${ico("plus", 15)}Agregar</button>`,
      cuerpo: `${act.length ? `<div class="fin-flujo"><div><small>Cae cada mes</small><b class="e-cifra">${esc(Q(r2(act.reduce((a, k) => a + k.cuota, 0))))}</b></div><div><small>Falta pagar</small><b class="e-cifra">${esc(Q(r2(act.reduce((a, k) => a + k.cuota * (k.cuotas - k.pag), 0))))}</b></div><div><small>Compras</small><b>${act.length}</b></div><div><small>Última cuota</small><b>${esc(mayus(mesTxt(act.map(k => diaEn(k.primera, Number(k.primera.slice(8, 10)), k.cuotas - 1)).sort().pop())))}</b></div></div><div class="lista">${act.map(fila).join("")}</div>` : `<p class="suave" style="margin:0;font-size:14px">Anote cada compra a cuotas (Tasa Cero, por ejemplo) o extrafinanciamiento: le digo cuánto cae cada mes, cuántas cuotas faltan y cuánto le aparta del límite. Cada cuota se clasifica cuando sale en el estado de cuenta.</p>`}
        ${fin.length ? `<details class="plegable-l"><summary>Terminadas · ${fin.length}</summary><div class="lista">${fin.map(fila).join("")}</div></details>` : ""}`,
      alAbrir: (fm, m2) => m2.addEventListener("click", ev => {
        if (ev.target.closest("[data-cu-nueva]")) { editarCuota(ambito, c, null, f, x, recargar); return; }
        const b = ev.target.closest("[data-cu-ed]"); if (b) editarCuota(ambito, c, l.find(k => k.id === Number(b.dataset.cuEd)), f, x, recargar);
      }),
      alGuardar: async () => cerrarCapas()
    });
    mm.classList.add("modal-ancho");
  }

  function editarCuota(ambito, c, k0, f, x, recargar) {
    const { modal, esc, campoMonto, formatoAlSalir, numero, montoTxt, cerrarCapas, aviso, ico } = A();
    let tipo = k0 ? k0.tipo : "cuotas";
    const volver = async () => { await recargar(); const nx = await D.finExtra(ambito); const nf = await D.finanzas(ambito); cuotas(ambito, nf.cuentas.find(z => z.id === c.id) || c, nf, nx, recargar); };
    modal({
      titulo: k0 ? "Editar" : "Compra a cuotas o extrafinanciamiento",
      extra: k0 ? `<button class="s-btn suave-b" type="button" data-cu-arch>${ico("box", 15)}${k0.activo === false ? "Volver a activar" : "Ya terminó"}</button>` : "",
      cuerpo: `<div class="seg ancho" role="group" aria-label="Qué es">${[["cuotas", "Compra a cuotas"], ["extra", "Extrafinanciamiento"]].map(([k, n]) => `<button type="button" data-cu-t="${k}" aria-pressed="${tipo === k}">${n}</button>`).join("")}</div>
        <label class="f-campo">Qué es<input name="nombre" value="${esc(k0 ? k0.nombre : "")}" placeholder="Ej. Refrigeradora · Tasa Cero" autocomplete="off"></label>
        <div class="f-fila">${campoMonto("monto", "Monto total", k0 ? k0.monto : null)}<label class="f-campo">Número de cuotas<input name="n" inputmode="numeric" value="${esc(k0 ? k0.cuotas : "")}" autocomplete="off"></label></div>
        <div class="f-fila">${campoMonto("cuota", "Cuota al mes", k0 ? k0.cuota : null, "Se calcula sola; cámbiela si lleva interés.")}<label class="f-campo">Primera cuota<input type="date" name="primera" value="${esc(k0 ? k0.primera : hoy())}"></label></div>`,
      alAbrir: (fm, mm) => {
        formatoAlSalir(fm);
        let tocada = !!k0;
        fm.addEventListener("input", ev => { if (ev.target.name === "cuota") { tocada = true; return; } if (tocada) return; try { const mo = numero(fm.monto.value), n = Number(fm.n.value); if (mo > 0 && n > 0) fm.cuota.value = montoTxt(r2(mo / n)); } catch (e) {} });
        mm.addEventListener("click", async ev => {
          const b = ev.target.closest("[data-cu-t]"); if (b) { tipo = b.dataset.cuT; mm.querySelectorAll("[data-cu-t]").forEach(z => z.setAttribute("aria-pressed", String(z === b))); return; }
          if (ev.target.closest("[data-cu-arch]")) { try { await D.guardarCuota(ambito, { ...k0, activo: k0.activo === false }); cerrarCapas(); aviso("Guardado."); await volver(); } catch (err) { aviso(err.message, "mal"); } }
        });
      },
      alGuardar: async fm => { await D.guardarCuota(ambito, { ...(k0 || {}), cuenta_id: c.id, tipo, nombre: fm.nombre.value, monto: numero(fm.monto.value), cuotas: fm.n.value, cuota: numero(fm.cuota.value), primera: fm.primera.value }); cerrarCapas(); aviso(k0 ? "Guardado." : "Agregado."); await volver(); }
    });
  }

  function clic(ev, ctx) {
    const { ambito, f, x, recargar } = ctx, t = ev.target;
    const b = (sel, k) => { const z = t.closest(sel); return z ? z.dataset[k] : null; };
    let v;
    if (t.closest("[data-est-subir]")) return false;
    if ((v = b("[data-est-abrir]", "estAbrir"))) { abrir(Number(v), ctx).catch(err => A().aviso(err.message, "mal")); return true; }
    if ((v = b("[data-tj-ed]", "tjEd"))) { editarTarjeta(ambito, f.cuentas.find(c => c.id === Number(v)), f, x, recargar); return true; }
    if ((v = b("[data-tj-pagar]", "tjPagar"))) { pagarTarjeta(ambito, f.cuentas.find(c => c.id === Number(v)), f, x, recargar); return true; }
    if ((v = b("[data-tj-cuotas]", "tjCuotas"))) { cuotas(ambito, f.cuentas.find(c => c.id === Number(v)), f, x, recargar); return true; }
    if (t.closest("[data-pry-nuevo]")) { editarProyecto(ambito, null, recargar); return true; }
    if ((v = b("[data-pry-ed]", "pryEd"))) { editarProyecto(ambito, x.proyectos.find(p => p.id === Number(v)), recargar); return true; }
    if ((v = b("[data-pry-ver]", "pryVer"))) { verProyecto(f, x.proyectos.find(p => p.id === Number(v))); return true; }
    return false;
  }
  function cambio(ev, ctx) {
    const t = ev.target;
    if (t.matches("[data-est-subir]") && t.files[0]) { const fl = t.files[0], fija = Number(t.dataset.estSubir) || null; t.value = ""; subir(fl, fija, ctx); return true; }
    return false;
  }

  return { ultimoEstado, seccionEstados, seccionTarjetas, seccionProyectos, clic, cambio, pagarTarjeta, abrir };
})();
