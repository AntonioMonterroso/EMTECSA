"use strict";
window.EMT_PERSONAL = (() => {
  const D = window.EMT_DATOS;
  const A = () => window.EMT_APP;
  const PEST = [["resumen", "Resumen"], ["movimientos", "Movimientos"], ["limites", "Límites"], ["prestamos", "Préstamos"]];
  const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
  const hoy = () => (d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10))(new Date());
  const fecha = f => { const [y, m, d] = String(f).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
  const fCorta = f => fecha(f).toLocaleDateString("es-GT", { day: "numeric", month: "short", ...(String(f).slice(0, 4) !== hoy().slice(0, 4) ? { year: "numeric" } : {}) });
  const mesTxt = m => fecha(m + "-01").toLocaleDateString("es-GT", { month: "long", year: "numeric" });
  const mesSolo = m => mesTxt(m).split(" ")[0];
  const mesMas = (m, k) => { const [y, n] = m.split("-").map(Number); return new Date(Date.UTC(y, n - 1 + k, 1)).toISOString().slice(0, 7); };
  const diasMes = m => { const [y, n] = m.split("-").map(Number); return new Date(Date.UTC(y, n, 0)).getUTCDate(); };
  const faltanDias = f => Math.round((Date.parse(f) - Date.parse(hoy())) / 864e5);
  const barra = (p, cls) => `<i class="mini-av fin-barra ${cls || ""}"><span style="transform:scaleX(${Math.max(0, Math.min(1, p || 0))})"></span></i>`;
  const lista = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  const monDe = f => Object.fromEntries(f.cuentas.map(c => [c.id, c.moneda]));
  const enQ = (m, mon, f) => D.enQ(m.monto, mon[m.cuenta_id], f.cambio);

  function pestanas(act, f, x) {
    const { esc, ico } = A(), mes = hoy().slice(0, 7);
    const pend = (x ? x.estados.reduce((a, e) => a + (e.pendientes || 0), 0) : 0) + sinCat(f, mes).length, z = medir(f, mes), pas = z.l.filter(l => l.est === "pasa").length, pr = prestVivos(f);
    const venc = pr.filter(p => { const c = f.compromisos.find(q => q.id === p.compromiso_id && q.activo !== false), d = c ? c.proximo : p.proxima; return d && faltanDias(d) < 0; }).length;
    const delMes = f.movimientos.filter(m => !m.anulado && String(m.fecha).slice(0, 7) === mes).length;
    const P = {
      resumen: ["pastel", mesSolo(mes).replace(/^./, c => c.toUpperCase()), 0, "Cómo va el mes, lo que le toca hacer y sus cuentas"],
      movimientos: ["mover", pend ? `${pend} por clasificar` : `${delMes} este mes`, pend, "Todo lo que entró y salió, y sus estados de cuenta"],
      limites: ["medidor", pas ? lista(pas, "pasado", "pasados") : z.l.length ? "Todo bien" : "Sin límites", pas, "Cuánto puede gastar en cada cosa y cuánto lleva"],
      prestamos: ["dinero", venc ? lista(venc, "vencido", "vencidos") : pr.length ? lista(pr.length, "activo", "activos") : "Ninguno", venc, "Lo que debe, lo que le deben y sus cuotas"]
    };
    return `<nav class="partes" aria-label="Partes de Finanzas personales">${PEST.map(([k, t]) => { const [i, d, n, q] = P[k]; return `<button type="button" data-pest-p="${k}" aria-pressed="${act === k}" title="${esc(q)}"><span class="partes-i">${ico(i, 20)}${n ? `<b class="partes-n" aria-hidden="true">${n}</b>` : ""}</span><span class="partes-t"><b>${t}</b><small class="${n ? "falta" : ""}">${esc(d)}</small></span></button>`; }).join("")}</nav>`;
  }

  const prestVivos = f => f.prestamos.filter(p => p.activo !== false && p.saldo > 0);
  const sinPoner = f => prestVivos(f).filter(p => !p.al_dia && p.sentido === "debo" && p.proxima && faltanDias((f.compromisos.find(c => c.id === p.compromiso_id) || {}).proximo || p.proxima) < -20);
  const viejos = f => f.movimientos.filter(m => !m.anulado && !m.empresa && m.origen === "retiro" && /^Préstamo de la empresa/.test(m.descripcion || ""));
  function sueltos(f) {
    if (!f.prestamos.some(p => p.activo !== false)) return [];
    const cat = Object.fromEntries(f.categorias.map(c => [c.id, c.nombre])), ligados = new Set(f.prestamos.flatMap(p => p.movs.map(m => m.id)));
    return f.movimientos.filter(m => !m.anulado && !m.prestamo_id && !m.empresa && !ligados.has(m.id) && m.origen !== "prestamo" && m.origen !== "retiro" && m.tipo !== "ingreso" && (cat[m.categoria_id] === "Cuotas de préstamos" || /prestamo|ptmo/.test(D.finPlano([m.descripcion, D.finTextoBanco(m)].join(" ")))));
  }

  function medir(f, mes) {
    const mon = monDe(f), h = hoy(), act = mes === h.slice(0, 7), dm = diasMes(mes), dia = act ? Number(h.slice(8)) : dm;
    const gastos = f.movimientos.filter(m => m.cuenta === "gasto");
    const de = (fn, m) => r2(gastos.filter(z => String(z.fecha).slice(0, 7) === m && fn(z)).reduce((a, z) => a + enQ(z, mon, f), 0));
    const cat = Object.fromEntries(f.categorias.map(c => [c.id, c]));
    const l = [
      ...f.reglas.filter(r => r.activo !== false && r.limite > 0).map(r => ({ k: "r" + r.id, tipo: "regla", id: r.id, id2: r.categoria_id, nombre: r.nombre, sub: [(cat[r.categoria_id] || {}).nombre ? "Dentro de " + cat[r.categoria_id].nombre : "", r.palabras.join(", ")].filter(Boolean).join(" · "), limite: r.limite, fn: z => z.regla_id === r.id })),
      ...f.presupuestos.filter(p => cat[p.categoria_id]).map(p => ({ k: "c" + p.categoria_id, tipo: "cat", id: p.categoria_id, nombre: cat[p.categoria_id].nombre, sub: "Toda la categoría", limite: p.monto, fn: z => z.categoria_id === p.categoria_id }))
    ].map(z => {
      const g = de(z.fn, mes), queda = r2(z.limite - g), porDia = act && queda > 0 ? r2(queda / (dm - dia + 1)) : null, ritmo = act && dia >= 5 ? r2(g / dia * dm) : null;
      return { ...z, g, queda, porDia, p: z.limite ? g / z.limite : 0, ritmo, est: g > z.limite ? "pasa" : g >= z.limite * 0.9 ? "casi" : ritmo && ritmo > z.limite * 1.02 ? "ritmo" : "bien" };
    }).sort((a, b) => b.p - a.p);
    return { l, act, dia, dm, de, gastos, cat, mon };
  }
  const ultimos = (de, fn, mes, n) => Array.from({ length: n }, (_, i) => mesMas(mes, i - n + 1)).map(m => ({ m, v: de(fn, m) }));

  function columnas(datos, limite) {
    const { esc, Q } = A();
    const tope = Math.max(limite || 0, ...datos.map(d => d.v), 1), corto = n => "Q" + Math.round(n).toLocaleString("en-US");
    return `<figure class="fin-cols" role="img" aria-label="${esc(datos.map(d => `${mesSolo(d.m)}: ${Q(d.v)}`).join(", "))}"><div class="fin-cols-z">${limite ? `<i class="fin-lim" style="bottom:${limite / tope * 100}%"><span>Límite ${esc(corto(limite))}</span></i>` : ""}${datos.map((d, i) => `<div class="fin-col ${limite && d.v > limite ? "pasa" : ""} ${i === datos.length - 1 ? "act" : ""}" title="${esc(mesTxt(d.m))}: ${esc(Q(d.v))}"><b>${esc(corto(d.v))}</b><i style="height:${Math.max(d.v ? 2 : 0, d.v / tope * 100)}%"></i></div>`).join("")}</div><div class="fin-cols-m">${datos.map(d => `<span>${esc(mesSolo(d.m).slice(0, 3))}</span>`).join("")}</div></figure>`;
  }

  function loQueToca(f, x) {
    const { esc, ico, Q } = A(), it = [];
    if (!f.cuentas.some(c => c.activo !== false)) it.push({ i: "wallet", c: "laton", t: "Agregar su primera cuenta", d: "Banco, tarjeta o efectivo, con lo que tiene hoy", b: "Agregar", a: "data-nueva-cuenta" });
    x.estados.filter(e => e.pendientes).sort((a, b) => b.mes.localeCompare(a.mes)).slice(0, 2).forEach(e => { const c = f.cuentas.find(z => z.id === e.cuenta_id) || {}; it.push({ i: "file", c: "azul", t: `Clasificar ${lista(e.pendientes, "línea", "líneas")} del banco`, d: `${c.nombre || ""} · ${mesTxt(e.mes)}`, b: "Clasificar", a: `data-est-abrir="${e.id}"` }); });
    const legado = sinPoner(f);
    legado.forEach(p => it.push({ i: "alerta", c: "ambar", t: `Poner cuánto debe hoy de ${p.nombre}`, d: "Con ese dato el préstamo queda al día", b: "Poner", a: `data-ed-prest="${p.id}"` }));
    const s = sueltos(f); if (s.length) it.push({ i: "layers", c: "azul", t: `Ligar ${lista(s.length, "pago de préstamo", "pagos de préstamos")}`, d: "Todavía no le bajan a ninguna deuda", b: "Ligar", a: "data-sueltos" });
    const v = viejos(f); if (v.length) it.push({ i: "building", c: "azul", t: `Pasar ${lista(v.length, "retiro", "retiros")} a préstamo`, d: "Se anotaron como «Préstamo de la empresa», pero contaban como ingreso", b: "Revisar", a: "data-viejos" });
    medir(f, hoy().slice(0, 7)).l.filter(z => z.est === "pasa" || z.est === "casi").forEach(z => it.push({ i: "medidor", c: z.est === "pasa" ? "ambar" : "laton", t: z.est === "pasa" ? `${z.nombre}: se pasó del límite` : `${z.nombre}: ${z.queda <= 0 ? "llegó al límite" : "ya casi llega al límite"}`, d: `Lleva ${Q(z.g)} de ${Q(z.limite)}`, b: "Ver", a: `data-lim="${z.k}"` }));
    if ((f.notif === "apagado" || f.notif === "instalar") && f.compromisos.some(c => c.activo !== false && D.finAvisosDe(c).length)) it.push({ i: "bell", c: "laton", t: f.notif === "instalar" ? "Instalar la app para recibir recordatorios" : "Activar las notificaciones", d: "Para recordarle sus pagos antes de que venzan", b: f.notif === "instalar" ? "Ver cómo" : "Activar", a: "data-notif" });
    if (!it.length && !x.estados.length) it.push({ i: "file", c: "azul", t: "Subir su estado de cuenta", d: "El PDF o el Excel del banco: el sistema anota los movimientos", b: "Subir", a: 'data-pest-p="movimientos"' });
    const fila = z => `<div class="fila fin-toca" style="cursor:default"><span class="icono ${z.c} chico">${ico(z.i, 15)}</span><span><b>${esc(z.t)}</b><small>${esc(z.d)}</small></span><span class="der"><button class="s-btn suave-b chico" type="button" ${z.a}>${z.b}</button></span></div>`;
    if (!it.length) return "";
    return `<section class="caja ag-toca"><div class="caja-cab"><h2>Lo que toca</h2><span class="suave">${lista(it.length, "paso", "pasos")}</span></div><div class="lista">${it.slice(0, 5).map(fila).join("")}</div>${it.length > 5 ? `<details class="plegable-l"><summary>Ver ${it.length - 5} más</summary><div class="lista">${it.slice(5).map(fila).join("")}</div></details>` : ""}</section>`;
  }

  const DIAS_AG = 30, FILAS_AG = 6;
  const diaMas = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  const nomPago = n => n.replace(/^Cuota: /, "").replace(/^Pago de /, "");

  function agenda(f, x) {
    const h = hoy(), fin = diaMas(h, DIAS_AG), legado = sinPoner(f), l = [];
    const serie = (o, d, frec, monto, una, p) => {
      let resto = p ? p.saldo : null, atras = null;
      for (let n = 0; d && d <= fin && n < 400; n++) {
        const m = monto == null ? null : p ? r2(Math.min(monto, resto * (1 + (p.tasa_anual || p.tasa_calculada || 0) / 1200))) : monto;
        if (d < h) { if (atras) { atras.veces++; atras.monto = m == null ? null : r2(atras.monto + m); } else l.push(atras = { ...o, d, monto: m, veces: 1, paga: true }); }
        else l.push({ ...o, d, monto: m, veces: 1, paga: !n });
        if (una) break;
        if (p && m != null) { resto = r2(resto * (1 + (p.tasa_anual || p.tasa_calculada || 0) / 1200) - m); if (resto <= 0.01) break; }
        d = D.finSiguiente(d, frec);
      }
    };
    f.compromisos.filter(c => c.activo !== false && !legado.some(p => p.compromiso_id === c.id)).forEach(c => {
      const p = f.prestamos.find(z => z.compromiso_id === c.id), t = c.tarjeta_id && f.cuentas.find(z => z.id === c.tarjeta_id);
      if (p && (p.activo === false || !(p.saldo > 0))) return;
      let monto = c.monto;
      if (t && monto != null) {
        const u = window.EMT_ESTADOS.ultimoEstado(x, t.id), corte = u && u.datos && u.datos.corte;
        const abonado = corte ? f.movimientos.filter(m => !m.anulado && m.tipo === "transferencia" && m.cuenta_destino_id === t.id && m.fecha > corte).reduce((a, m) => a + (m.monto_destino || m.monto), 0) : 0;
        monto = r2(monto - abonado); if (monto <= 0.005) return;
        monto = r2(D.enQ(monto, t.moneda, f.cambio));
      }
      serie({ nombre: nomPago(c.nombre), pagar: `data-pagar="${c.id}"`, aprox: !!c.variable && !t, tarjeta: !!t }, c.proximo, c.frecuencia, monto, c.tipo === "unico" || !!t, p);
    });
    prestVivos(f).filter(p => p.sentido === "debo" && p.cuota && p.proxima && !legado.includes(p) && !compDe(p, f)).forEach(p => serie({ nombre: p.nombre, pagar: `data-abonar="${p.id}"` }, p.proxima, "mensual", p.cuota, false, p));
    l.sort((a, b) => a.d.localeCompare(b.d));
    const cuentas = f.cuentas.filter(c => c.activo !== false), tiene = r2(cuentas.filter(c => c.tipo !== "tarjeta").reduce((a, c) => a + D.enQ(c.saldo, c.moneda, f.cambio), 0));
    let q = tiene; l.forEach(z => { if (z.monto != null) q = r2(q - z.monto); z.queda = q; });
    return { l, tiene, queda: q, hay: !!cuentas.length, sin: l.filter(z => z.monto == null).length };
  }

  function filasAgenda(g, dia) {
    const { esc, ico, Q } = A(), l = dia ? g.l.filter(z => z.d === dia) : g.l;
    if (!l.length) return dia ? `<p class="suave ag-nada">El ${esc(fecha(dia).toLocaleDateString("es-GT", { weekday: "long", day: "numeric", month: "long" }).replace(",", ""))} no tiene pagos.</p>` : `<p class="suave ag-nada">No tiene pagos en los próximos ${DIAS_AG} días. Anote el colegio, la luz o el teléfono y aquí le salen antes de que venzan.</p><button class="s-btn suave-b chico ag-mas" type="button" data-nuevo-pp>${ico("plus", 14)}Agregar pago fijo</button>`;
    const fila = z => {
      const n = faltanDias(z.d), cuanto = z.monto == null ? (z.tarjeta ? "Falta su estado de cuenta" : "Falta saber el monto") : (z.aprox ? "≈ " : "") + Q(z.monto);
      const que = n < 0 ? `<span class="falta">${z.veces > 1 ? `${z.veces} pagos atrasados` : esc(cuandoPaga(z.d))}</span>` : z.monto == null ? esc(cuandoPaga(z.d)) : z.queda < 0 ? `<span class="falta">le faltarían ${esc(Q(-z.queda))}</span>` : `le quedan ${esc(Q(z.queda))}`;
      return `<div class="fila pr-viene ag-f" style="cursor:default"><span class="pr-dia ${n < 0 ? "tarde" : n <= 3 ? "ya" : ""}"><b>${Number(z.d.slice(8, 10))}</b><small>${MESES[Number(z.d.slice(5, 7)) - 1]}</small></span><span><b>${esc(z.nombre)}</b><small><span class="ag-q">${esc(cuanto)}</span> <span class="ag-r">${que}</span></small></span><span class="der">${z.paga ? `<button class="s-btn suave-b chico" type="button" aria-label="Pagar ${esc(z.nombre)}" title="Anotar el pago de ${esc(z.nombre)}" ${z.pagar}>${ico("dinero", 14)}Pagar</button>` : ""}</span></div>`;
    };
    const corta = !dia && l.length > FILAS_AG + 1;
    return `<div class="lista">${(corta ? l.slice(0, FILAS_AG) : l).map(fila).join("")}</div>${corta ? `<details class="plegable-l"><summary>Ver ${l.length - FILAS_AG} más</summary><div class="lista">${l.slice(FILAS_AG).map(fila).join("")}</div></details>` : ""}`;
  }

  function resumen(f, x) {
    const { esc, ico, Q } = A(), g = agenda(f, x), h = hoy(), ds = Array.from({ length: 14 }, (_, i) => diaMas(h, i)), falta = g.queda < 0;
    if (!g.hay) return loQueToca(f, x);
    const boton = d => { const l = g.l.filter(z => z.d === d), t = fecha(d), txt = t.toLocaleDateString("es-GT", { weekday: "long", day: "numeric", month: "long" }) + (l.length ? `: ${l.map(z => z.nombre).join(", ")}` : ": sin pagos"); return `<button type="button" class="${l.length ? "con" : ""}" data-ag-dia="${d}" aria-pressed="false" aria-label="${esc(txt)}" title="${esc(txt)}"><small>${d === h ? "Hoy" : ["do", "lu", "ma", "mi", "ju", "vi", "sá"][t.getDay()]}</small><b>${t.getDate()}</b><i></i></button>`; };
    return `<div class="ag">
      <section class="caja ag-cal"><div class="caja-cab"><h2>Próximas dos semanas</h2><span class="ag-cab-d"><span class="suave" data-ag-rango>${Number(ds[0].slice(8))} ${MESES[Number(ds[0].slice(5, 7)) - 1]} al ${Number(ds[13].slice(8))} ${MESES[Number(ds[13].slice(5, 7)) - 1]}</span><button class="s-btn suave-b chico" type="button" data-ag-dia="" hidden>${ico("lista", 14)}Ver todo</button></span></div><div class="ag-dias" role="group" aria-label="Ver los pagos de un día">${ds.map(boton).join("")}</div></section>
      <section class="caja ag-lis"><div class="pr-gran"><span><small>Hoy tiene</small><b class="pr-n">${esc(Q(g.tiene))}</b></span>${g.l.length ? `<span class="der"><small>${falta ? "Le faltarían" : "Le quedan"} en ${DIAS_AG} días</small><b class="e-cifra ${falta ? "falta" : ""}">${esc(Q(Math.abs(g.queda)))}</b></span>` : ""}</div><div data-ag-filas aria-live="polite">${filasAgenda(g)}</div>${g.l.length ? `<p class="suave tj-nota">Son los pagos de los próximos ${DIAS_AG} días, sin contar el dinero que le falta recibir${g.sin ? ` ni ${lista(g.sin, "pago", "pagos")} sin monto` : ""}.</p>` : ""}</section>
      ${loQueToca(f, x)}
    </div>`;
  }

  function verDia(b, f, x) {
    const c = b.closest(".ag"), d = b.dataset.agDia && b.getAttribute("aria-pressed") !== "true" ? b.dataset.agDia : "", foco = c.contains(document.activeElement) && !b.dataset.agDia;
    c.querySelectorAll(".ag-dias button").forEach(z => z.setAttribute("aria-pressed", String(z.dataset.agDia === d)));
    c.querySelector("[data-ag-rango]").hidden = !!d; c.querySelector('[data-ag-dia=""]').hidden = !d;
    c.querySelector("[data-ag-filas]").innerHTML = filasAgenda(agenda(f, x), d);
    if (foco) c.querySelector(".ag-dias button").focus({ preventScroll: true });
  }

  const FILTROS_MV = [["", "Todo"], ["gasto", "Gastos"], ["ingreso", "Ingresos"], ["transferencia", "Entre cuentas"], ["emp", "De la empresa"], ["sincat", "Sin categoría"]];
  const ORIGEN_MV = { retiro: "sacado de la empresa", estado: "del estado de cuenta" };
  const DIAS_MV = 7, FIJOS_MV = ["pago", "gasto_obra", "socio", "prestamo", "retiro"];
  const mv = { salta: new Set(), ult: null };
  const mayus = t => t.replace(/^./, c => c.toUpperCase());
  const faltaCat = m => !!m.cuenta && !m.categoria_id && !m.empresa && !m.prestamo_id && !FIJOS_MV.includes(m.origen);
  const sinCat = (f, mes) => f.movimientos.filter(m => faltaCat(m) && String(m.fecha).slice(0, 7) === mes).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || b.id - a.id);
  const dineroMv = (n, moneda) => moneda === "USD" ? "US$ " + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : A().Q(n);
  const signoMv = m => m.tipo === "ingreso" ? "+" : m.tipo === "gasto" ? "−" : "";

  function catsPara(m, f) {
    const L = window.EMT_LECTOR, llave = z => L ? L.comercio(D.finTextoBanco(z) || z.descripcion || "") : D.finPlano(z.descripcion || ""), k = llave(m), corte = mesMas(hoy().slice(0, 7), -3), usos = {};
    const vivas = f.categorias.filter(c => c.tipo === m.tipo && c.activo !== false && c.nombre !== "Cuotas de préstamos"), ids = new Set(vivas.map(c => c.id));
    let igual = null;
    f.movimientos.forEach(z => {
      if (z.anulado || z.tipo !== m.tipo || !ids.has(z.categoria_id) || z.prestamo_id || z.empresa) return;
      if (String(z.fecha).slice(0, 7) >= corte) usos[z.categoria_id] = (usos[z.categoria_id] || 0) + 1;
      if (k.length >= 4 && (!igual || z.fecha > igual.fecha) && llave(z) === k) igual = z;
    });
    const l = vivas.slice().sort((a, b) => (usos[b.id] || 0) - (usos[a.id] || 0)).slice(0, 4);
    if (igual && !l.some(c => c.id === igual.categoria_id)) l.splice(Math.min(3, l.length), 1, vivas.find(c => c.id === igual.categoria_id));
    return { l, sug: igual ? igual.categoria_id : null };
  }

  function queFue(f, mes) {
    const { esc, ico } = A(), todos = sinCat(f, mes), l = todos.filter(m => !mv.salta.has(m.id)), m = l[0] || todos[0];
    if (!l.length) mv.salta.clear();
    const u = mv.ult && mv.ult.mes === mes ? `<p class="mv-ult"><span>${esc(mv.ult.t)} quedó en <b>${esc(mv.ult.c)}</b></span><button class="s-btn suave-b chico" type="button" data-mv-deshacer>${ico("deshacer", 14)}Deshacer</button></p>` : "";
    if (!m) return u ? `<section class="caja mv-que listo"><h2>${ico("check", 17)}Todo clasificado</h2>${u}</section>` : "";
    const c = f.cuentas.find(z => z.id === m.cuenta_id) || {}, { l: cs, sug } = catsPara(m, f);
    return `<section class="caja mv-que"><div class="mv-que-c"><span><h2>¿Qué fue ${m.descripcion ? esc(m.descripcion) : m.tipo === "ingreso" ? "este ingreso" : "este gasto"}?</h2><small><b>${signoMv(m)}${esc(dineroMv(m.monto, c.moneda))}</b> · ${esc(fCorta(m.fecha))}${c.nombre ? " · " + esc(c.nombre) : ""}</small></span><span class="suave">${todos.length === 1 ? "falta 1" : `faltan ${todos.length}`}</span></div>
      <div class="mv-cats" role="group" aria-label="Escoja la categoría" data-sin-ico>${cs.map(z => `<button type="button" class="${z.id === sug ? "sug" : ""}" data-mv-cat="${m.id}:${z.id}" title="Ponerlo en ${esc(z.nombre)}${z.id === sug ? ": así lo puso la vez pasada" : ""}">${EMT_ICONOS.svg(EMT_ICONOS.de(z.nombre, "gasto"), 15)}<span>${esc(z.nombre)}</span></button>`).join("")}<button type="button" data-mv-otra="${m.id}" title="Escoger otra categoría o cambiar el movimiento">${ico("mas", 15)}<span>Otra</span></button>${todos.length > 1 ? `<button type="button" class="luego" data-mv-salta="${m.id}" title="Dejar este para después y ver el siguiente"><span>Después</span></button>` : ""}</div>${u}</section>`;
  }

  const hayFiltro = e => (e.filtro ? 1 : 0) + (e.cuenta ? 1 : 0);

  function movimientos(f, x, e, otros) {
    const { esc, ico } = A(), act = f.cuentas.filter(c => c.activo !== false), n = hayFiltro(e), tope = hoy().slice(0, 7);
    if (!act.length) return `${window.EMT_ESTADOS.seccionEstados(f, x)}${otros}`;
    return `<div class="mv">
      <div class="mv-a"><div data-mv-que>${queFue(f, e.mes)}</div>${window.EMT_ESTADOS.seccionEstados(f, x)}</div>
      <div class="mv-l">
        <div class="mv-herr">
          <div class="mv-mes" role="group" aria-label="Mes"><button class="s-ib" type="button" data-mv-mes="-1" aria-label="Mes anterior" title="Ver ${esc(mesTxt(mesMas(e.mes, -1)))}">${ico("chev", 17, 2.2)}</button><b aria-live="polite">${esc(mayus(mesTxt(e.mes).replace(" de ", " ")))}</b><button class="s-ib" type="button" data-mv-mes="1" aria-label="Mes siguiente" title="Mes siguiente" ${e.mes >= tope ? "disabled" : ""}>${ico("chev", 17, 2.2)}</button></div>
          <button class="s-btn suave-b" type="button" data-mv-filtros aria-expanded="${!!e.filtros}" title="Ver solo gastos, ingresos, una cuenta u otro mes">${ico("ajustes", 15)}<span>Filtros</span><b class="mv-n" data-mv-n ${n ? "" : "hidden"}>${n}</b></button>
          <label class="busca-v"><span class="sr">Buscar en los movimientos</span>${ico("search", 16)}<input type="search" data-f-busca placeholder="Nombre, categoría o monto" value="${esc(e.busca)}" autocomplete="off"></label>
        </div>
        <div class="caja mv-filtros" data-mv-panel ${e.filtros ? "" : "hidden"}>
          <div class="mv-tipos" role="group" aria-label="Qué movimientos ver">${FILTROS_MV.map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${e.filtro === k}">${t}</button>`).join("")}</div>
          <div class="mv-campos"><label class="f-campo">Cuenta<select data-f-cuenta><option value="">Todas</option>${act.map(c => `<option value="${c.id}" ${String(e.cuenta) === String(c.id) ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label>
          <label class="f-campo">Ir a otro mes<input type="month" data-f-mes value="${e.mes}" max="${tope}"></label></div>
          <button class="s-btn suave-b chico" type="button" data-mv-limpiar ${n ? "" : "hidden"}>${ico("deshacer", 14)}Quitar filtros</button>
        </div>
        <div class="mv-dias" data-movs></div>
      </div>
      <div class="mv-o">${otros}</div>
    </div>`;
  }

  function diasMov(f, e, v) {
    const { esc, ico, normal } = A(), q = normal(e.busca), por = Object.fromEntries(f.cuentas.concat(f.socios || []).map(c => [c.id, c])), cat = Object.fromEntries(f.categorias.map(c => [c.id, c.nombre])), pry = Object.fromEntries((f.proyectos || []).map(p => [p.id, p.nombre])), prs = Object.fromEntries(f.prestamos.map(p => [p.id, "Préstamo: " + p.nombre])), n = hayFiltro(e);
    v.querySelector("[data-mv-n]").textContent = n; v.querySelector("[data-mv-n]").hidden = !n; v.querySelector("[data-mv-limpiar]").hidden = !n;
    const l = f.movimientos.filter(m => String(m.fecha).slice(0, 7) === e.mes && (!e.filtro || (e.filtro === "sincat" ? faltaCat(m) : e.filtro === "emp" ? !!m.empresa && !m.anulado : m.tipo === e.filtro)) && (!e.cuenta || String(m.cuenta_id) === String(e.cuenta) || String(m.cuenta_destino_id) === String(e.cuenta)) && (!q || normal([m.descripcion, m.referencia, cat[m.categoria_id] || (faltaCat(m) ? "sin categoría" : ""), (por[m.cuenta_id] || {}).nombre, m.monto, dineroMv(m.monto, (por[m.cuenta_id] || {}).moneda)].join(" ")).includes(q)));
    if (!l.length) return `<div class="vacio chico"><p>${!f.movimientos.length ? "Todavía no hay movimientos. Toque «Registrar movimiento»." : q ? `Nada con «${esc(e.busca)}» en ${esc(mesSolo(e.mes))}.` : n ? `Nada en ${esc(mesSolo(e.mes))} con ese filtro.` : `No hay movimientos en ${esc(mesSolo(e.mes))}.`}</p></div>`;
    const g = new Map(); l.forEach(m => { const d = String(m.fecha).slice(0, 10); if (!g.has(d)) g.set(d, []); g.get(d).push(m); });
    const ds = [...g.keys()].sort((a, b) => b.localeCompare(a)), corta = !e.todo && !q && !n && ds.length > DIAS_MV + 1;
    const fila = m => {
      const c = por[m.cuenta_id] || {}, k = cat[m.categoria_id], dest = por[m.cuenta_destino_id], falta = faltaCat(m), tr = m.tipo === "transferencia";
      const t = m.descripcion || (tr ? `A ${dest ? dest.nombre : "otra cuenta"}` : k || "Sin descripción");
      const s = tr ? `${c.nombre || ""} → ${dest ? dest.nombre : ""}` : [m.empresa ? "De la empresa" : prs[m.prestamo_id] || "", k && m.descripcion ? k : "", pry[m.proyecto_id], c.nombre, m.referencia].filter(Boolean).join(" · ");
      const mas = `${m.foto ? " · con recibo" : ""}${ORIGEN_MV[m.origen] ? " · " + ORIGEN_MV[m.origen] : ""}`;
      return `<div class="fila con-lapiz mv-f ${m.anulado ? "anulado" : ""}" style="cursor:default"><span class="icono ${falta ? "ambar" : m.tipo === "ingreso" ? "verde" : tr ? "azul" : "gris"} chico">${falta ? EMT_ICONOS.svg("ayuda", 16) : ico(k && !tr ? EMT_ICONOS.de(k, "gasto") : m.tipo === "ingreso" ? "entra" : tr ? "mover" : "sale", 16)}</span><span class="mv-t"><b>${esc(t)}</b><small title="${esc(s + mas)}">${m.anulado ? "Anulado: " + esc(m.motivo_anulado || "") + " · " : ""}${falta ? `<span class="falta">Sin categoría</span> · ` : ""}${esc(s + mas)}</small></span><span class="der"><b class="e-cifra ${m.tipo === "ingreso" ? "fin-mas" : ""}">${signoMv(m)}${esc(dineroMv(m.monto, c.moneda))}</b></span><button class="s-ib" type="button" aria-label="Abrir ${esc(t)}" title="Ver o corregir ${esc(t)}" data-ed-mov="${m.id}">${ico("pen", 15)}</button></div>`;
    };
    const dia = d => {
      const z = g.get(d), k = faltanDias(d), vale = z.filter(m => !m.anulado && m.tipo !== "transferencia"), s = r2(vale.reduce((a, m) => a + (m.tipo === "ingreso" ? 1 : -1) * D.enQ(m.monto, (por[m.cuenta_id] || {}).moneda, f.cambio), 0));
      return `<section class="lista mv-dia"><div class="mv-dc"><h2 title="${esc(mayus(fecha(d).toLocaleDateString("es-GT", { weekday: "long", day: "numeric", month: "long" })))}">${k === 0 ? "Hoy" : k === -1 ? "Ayer" : esc(fCorta(d))}</h2>${vale.length > 1 ? `<span class="e-cifra" title="Lo que entró menos lo que salió ese día">${s > 0 ? "+" : s < 0 ? "−" : ""}${esc(A().Q(Math.abs(s)))}</span>` : ""}</div>${z.map(fila).join("")}</section>`;
    };
    return (corta ? ds.slice(0, DIAS_MV) : ds).map(dia).join("") + (corta ? `<button class="s-btn suave-b mv-todo" type="button" data-mv-todo>${ico("lista", 15)}Ver los otros ${ds.length - DIAS_MV} días de ${esc(mesSolo(e.mes))}</button>` : "");
  }

  async function ponerCat(b, ctx, m, cid, deshacer) {
    const { f, ambito, recargar } = ctx, caja = b.closest(".mv-que"), cat = f.categorias.find(c => c.id === cid);
    if (!m || caja.dataset.guarda) return;
    caja.dataset.guarda = "1"; caja.querySelectorAll("button").forEach(z => { z.disabled = true; }); b.classList.add("va");
    try {
      await D.guardarMovimientoFin(ambito, { ...m, categoria_id: cid });
      mv.ult = deshacer ? null : { id: m.id, mes: String(m.fecha).slice(0, 7), t: m.descripcion || (m.tipo === "ingreso" ? "El ingreso" : "El gasto"), c: cat ? cat.nombre : "" };
      mv.salta.delete(m.id);
      await recargar();
      const n = document.querySelector(".mv-que button"); if (n) n.focus({ preventScroll: true });
    } catch (err) { delete caja.dataset.guarda; caja.querySelectorAll("button").forEach(z => { z.disabled = false; }); b.classList.remove("va"); A().aviso(err.message, "mal"); }
  }

  function clicMov(ev, ctx) {
    const t = ev.target, { f, e, v } = ctx, busca = id => f.movimientos.find(m => m.id === Number(id));
    let b;
    if ((b = t.closest("[data-mv-cat]"))) { const [id, c] = b.dataset.mvCat.split(":"); ponerCat(b, ctx, busca(id), Number(c)); return true; }
    if ((b = t.closest("[data-mv-deshacer]"))) { if (mv.ult) ponerCat(b, ctx, busca(mv.ult.id), null, true); return true; }
    if ((b = t.closest("[data-mv-otra]"))) { ctx.abrirMov(Number(b.dataset.mvOtra)); return true; }
    if ((b = t.closest("[data-mv-salta]"))) { mv.salta.add(Number(b.dataset.mvSalta)); v.querySelector("[data-mv-que]").innerHTML = queFue(f, e.mes); const n = v.querySelector("[data-mv-salta]"); if (n) n.focus({ preventScroll: true }); return true; }
    if ((b = t.closest("[data-mv-mes]"))) { const k = b.dataset.mvMes; e.mes = mesMas(e.mes, Number(k)); e.todo = false; ctx.recargar().then(() => { const n = v.querySelector(`[data-mv-mes="${k}"]:not(:disabled)`) || v.querySelector("[data-mv-mes]"); if (n) n.focus({ preventScroll: true }); }); return true; }
    if ((b = t.closest("[data-mv-filtros]"))) { e.filtros = !e.filtros; b.setAttribute("aria-expanded", String(e.filtros)); v.querySelector("[data-mv-panel]").hidden = !e.filtros; return true; }
    if ((b = t.closest("[data-mv-limpiar]"))) { e.filtro = ""; e.cuenta = ""; v.querySelectorAll("[data-f]").forEach(z => z.setAttribute("aria-pressed", String(!z.dataset.f))); v.querySelector("[data-f-cuenta]").value = ""; ctx.pintarMovs(); v.querySelector("[data-mv-filtros]").focus({ preventScroll: true }); return true; }
    if ((b = t.closest("[data-mv-todo]"))) { e.todo = true; const y = scrollY; ctx.pintarMovs(); scrollTo({ top: y, behavior: "instant" }); const n = v.querySelectorAll(".mv-dia")[DIAS_MV]; if (n) { n.tabIndex = -1; n.focus({ preventScroll: true }); } return true; }
    return false;
  }

  function frecuentes(f) {
    const L = window.EMT_LECTOR; if (!L) return [];
    const g = {}, corte = mesMas(hoy().slice(0, 7), -3);
    f.movimientos.filter(m => m.cuenta === "gasto" && !m.regla_id && !m.prestamo_id && String(m.fecha).slice(0, 7) >= corte).forEach(m => { const k = L.comercio(D.finTextoBanco(m) || m.descripcion || ""); if (k.length >= 4) (g[k] = g[k] || []).push(m); });
    return Object.entries(g).filter(([, l]) => l.length >= 3).sort((a, b) => b[1].length - a[1].length).slice(0, 4).map(([k, l]) => ({ k, n: L.bonito(k), v: l.length }));
  }

  function limites(f, mes) {
    const { esc, ico, Q } = A();
    const z = medir(f, mes), tot = z.de(() => true, mes), ant = mesMas(mes, -1), totA = z.de(() => true, ant), sin = f.reglas.filter(r => !(r.limite > 0) && r.activo !== false), sug = frecuentes(f);
    const dias = z.dm - z.dia + 1, parte = z.dia / z.dm, pasados = z.l.filter(l => l.est === "pasa").length, tope = hoy().slice(0, 7);
    const fila = l => {
      const rapido = z.act && z.dia >= 5 && l.p > parte, c = l.est === "pasa" || l.queda <= 0 ? "pasa" : rapido ? "casi" : "bien";
      const t = l.est === "pasa" ? `<b class="li-mal">Se pasó ${esc(Q(-l.queda))}</b>` : l.queda <= 0 ? `<b class="li-mal">Llegó al límite</b>` : !z.act ? `Le sobraron ${esc(Q(l.queda))}` : `${rapido ? `<b class="li-ojo">Va rápido:</b> puede` : "Puede"} gastar ${esc(Q(l.porDia))} por día`;
      return `<button class="li-f" type="button" data-lim="${l.k}" title="Ver los movimientos de ${esc(l.nombre)} y cambiar su límite"><span class="li-n">${EMT_ICONOS.svg(EMT_ICONOS.de([l.nombre, l.sub].join(" ").replace("Toda la categoría", ""), "gasto"), 17)}<b>${esc(l.nombre)}</b></span><span class="li-v"><b class="e-cifra">${esc(Q(l.g))}</b> de ${esc(Q(l.limite))}</span><span class="li-b">${barra(l.p, c)}${z.act ? `<i class="li-raya" style="left:min(${r2(parte * 100)}%, 100% - 2px)"></i>` : ""}</span><span class="li-t"><span>${t}</span>${l.tipo === "regla" && (z.cat[l.id2] || {}).nombre ? `<small>Dentro de ${esc(z.cat[l.id2].nombre)}</small>` : ""}</span></button>`;
    };
    const porCat = {}; z.gastos.filter(m => String(m.fecha).slice(0, 7) === mes).forEach(m => { const k = m.categoria_id || 0; porCat[k] = (porCat[k] || 0) + enQ(m, z.mon, f); });
    const top = Object.entries(porCat).map(([k, v]) => ({ k: Number(k), n: (z.cat[k] || {}).nombre || "Sin categoría", v: r2(v), a: z.de(m => (m.categoria_id || 0) === Number(k), ant) })).sort((a, b) => b.v - a.v);
    const filaTop = t2 => { const dif = r2(t2.v - t2.a); return `<div class="fila fin-top" style="cursor:default"><span class="icono gris chico">${EMT_ICONOS.svg(EMT_ICONOS.de(t2.n, "gasto"), 15)}</span><span><b>${esc(t2.n)}</b><small>${!t2.a ? `Nada en ${esc(mesSolo(ant))}` : Math.abs(dif) < 1 ? `Igual que en ${esc(mesSolo(ant))}` : `${esc(Q(Math.abs(dif)))} ${dif > 0 ? "más" : "menos"} que en ${esc(mesSolo(ant))}`}</small>${barra(tot ? t2.v / tot : 0)}</span><span class="der"><b class="e-cifra">${esc(Q(t2.v))}</b><small>${tot ? Math.round(t2.v / tot * 100) : 0} %</small></span></div>`; };
    return `<div class="li"><div class="li-cab"><div class="mv-mes" role="group" aria-label="Mes"><button class="s-ib" type="button" data-mv-mes="-1" aria-label="Mes anterior" title="Ver ${esc(mesTxt(ant))}">${ico("chev", 17, 2.2)}</button><b aria-live="polite">${esc(mayus(mesTxt(mes).replace(" de ", " ")))}</b><button class="s-ib" type="button" data-mv-mes="1" aria-label="Mes siguiente" title="Mes siguiente" ${mes >= tope ? "disabled" : ""}>${ico("chev", 17, 2.2)}</button></div></div>
      <section class="caja li-l"><div class="caja-cab"><h2>${z.act ? "Este mes" : `Así terminó ${esc(mesSolo(mes))}`}</h2>${z.l.length ? `<span class="suave">${z.act ? (dias === 1 ? "queda 1 día" : `quedan ${dias} días`) : pasados ? lista(pasados, "pasado", "pasados") : "todo bien"}</span>` : ""}</div>
        ${z.l.length ? `<div class="li-filas">${z.l.map(fila).join("")}</div>${z.act ? `<p class="suave li-nota"><i class="li-raya" aria-hidden="true"></i><span>La raya marca el día en que vamos: si la barra la pasa, va más rápido de lo que debería.</span></p>` : ""}` : `<div class="vacio chico"><p>Ponga un límite al mes y aquí verá cuánto lleva y cuánto puede gastar por día.</p></div>`}
        <div class="fila-b"><button class="s-btn suave-b chico" type="button" data-presu>${ico("medidor", 14)}Límites por categoría</button><button class="s-btn suave-b chico" type="button" data-regla-nueva="">${ico("plus", 14)}Límite por nombre</button></div>
        ${sug.length || !f.reglas.length ? `<p class="suave fin-sugs"><span>${sug.length ? "Se repiten mucho:" : "Por ejemplo:"}</span>${(sug.length ? sug : [{ k: "pedidosya", n: "PedidosYa" }]).map(s => `<button class="chip-b" type="button" data-regla-nueva="${esc(s.k)}" data-nom="${esc(s.n)}">${ico("plus", 12)}${esc(s.n)}</button>`).join("")}</p>` : ""}
      </section>
      <div class="li-g">
      <section class="caja"><div class="caja-cab"><h2>Lo que ha gastado</h2><span class="suave">Últimos 6 meses</span></div>${columnas(ultimos(z.de, () => true, mes, 6))}
        <p class="suave" style="margin:0;font-size:13.5px">En ${esc(mesSolo(mes))} lleva ${esc(Q(tot))}${totA ? `. En ${esc(mesSolo(ant))} gastó ${esc(Q(totA))}` : ""}. No cuenta lo de la empresa ni lo que pasó entre sus cuentas.</p></section>
      ${top.length ? `<section class="caja"><div class="caja-cab"><h2>En qué se fue</h2></div><div class="lista">${top.slice(0, 6).map(filaTop).join("")}</div>${top.length > 6 ? `<details class="plegable-l"><summary>Ver ${top.length - 6} más</summary><div class="lista">${top.slice(6).map(filaTop).join("")}</div></details>` : ""}</section>` : ""}</div>
      <details class="caja plegable fin-pl li-p"><summary><span class="pl-t"><h2>Palabras clave</h2><span class="suave">${f.reglas.length ? lista(f.reglas.length, "nombre", "nombres") + " que se reconocen solos" : "Para que se clasifique solo"}</span></span><span class="chev">${ico("chev", 16, 2.2)}</span></summary><div class="pl-cuerpo">
        <p class="suave" style="margin:0;font-size:14px">Cuando el estado de cuenta trae una de estas palabras, la línea ya sale clasificada y marcada: usted solo confirma.</p>
        ${f.reglas.length > 6 ? `<label class="busca-v"><span class="sr">Buscar</span>${ico("search", 16)}<input type="search" data-busca-regla placeholder="Buscar un nombre o palabra" autocomplete="off"></label>` : ""}
        <button class="s-btn suave-b chico" type="button" data-regla-nueva="">${ico("plus", 14)}Agregar</button>
        ${f.reglas.length ? `<div class="lista">${f.reglas.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map(r => `<div class="fila con-lapiz fin-regla" data-regla-t="${esc(D.finPlano(r.nombre + r.palabras.join("")))}" style="cursor:default"><span><b>${esc(r.nombre)}</b><small>${esc([r.palabras.join(", "), r.tipo === "empresa" ? "Gasto de la empresa" : (z.cat[r.categoria_id] || {}).nombre || "Sin categoría", r.limite ? "límite " + Q(r.limite) : ""].filter(Boolean).join(" · "))}</small></span><span></span><button class="s-ib" type="button" aria-label="Editar ${esc(r.nombre)}" data-regla-ed="${r.id}">${ico("pen", 15)}</button></div>`).join("")}</div>` : ""}
      </div></details></div>`;
  }

  function verLimite(ambito, k, f, mes, recargar) {
    const { modal, esc, Q, cerrarCapas, ico } = A();
    const z = medir(f, mes), l = z.l.find(q => q.k === k); if (!l) return;
    const serie = ultimos(z.de, l.fn, mes, 6), previos = serie.slice(0, 5).filter(s => s.v > 0), prom = previos.length ? r2(previos.reduce((a, s) => a + s.v, 0) / previos.length) : 0;
    const movs = z.gastos.filter(m => String(m.fecha).slice(0, 7) === mes && l.fn(m)), por = Object.fromEntries(f.cuentas.map(c => [c.id, c.nombre]));
    const mm = modal({
      titulo: l.nombre, guardarTxt: "Cerrar", soloUno: true,
      extra: `<button class="s-btn suave-b" type="button" data-lim-ed>${ico("pen", 15)}Cambiar el límite</button>`,
      cuerpo: `<div class="fin-flujo"><div><small>Lleva</small><b class="e-cifra">${esc(Q(l.g))}</b></div><div><small>Límite</small><b class="e-cifra">${esc(Q(l.limite))}</b></div><div><small>${l.queda < 0 ? "Se pasó por" : "Le quedan"}</small><b class="e-cifra ${l.queda < 0 ? "falta" : ""}">${esc(Q(Math.abs(l.queda)))}</b></div><div><small>${l.porDia != null ? "Puede gastar por día" : "Veces"}</small><b class="e-cifra">${l.porDia != null ? esc(Q(l.porDia)) : movs.length}</b></div></div>
        ${l.ritmo && l.est !== "pasa" ? `<p class="suave" style="margin:0;font-size:14px">A este paso termina el mes en ${esc(Q(l.ritmo))}: ${l.ritmo > l.limite ? `se pasaría por ${esc(Q(l.ritmo - l.limite))}` : "dentro del límite"}.</p>` : ""}
        ${columnas(serie, l.limite)}
        ${prom ? `<p class="suave" style="margin:0;font-size:13.5px">Antes gastaba ${esc(Q(prom))} al mes en promedio.</p>` : ""}
        <h3 class="fin-sub">Movimientos de ${esc(mesSolo(mes))} · ${movs.length}</h3>${movs.length ? `<div class="lista">${movs.map(m => `<div class="fila fin-pr" style="cursor:default"><span><b>${esc(m.descripcion || "Movimiento")}</b><small>${esc(fCorta(m.fecha))} · ${esc(por[m.cuenta_id] || "")}</small></span><span class="der"><span class="e-cifra">${esc(Q(enQ(m, z.mon, f)))}</span></span></div>`).join("")}</div>` : `<p class="suave" style="margin:0">Nada este mes.</p>`}`,
      alAbrir: (fm, m2) => m2.addEventListener("click", ev => { if (!ev.target.closest("[data-lim-ed]")) return; if (l.tipo === "regla") editarRegla(ambito, f.reglas.find(r => r.id === l.id), f, recargar); else editarLimiteCat(ambito, l, prom, recargar); }),
      alGuardar: async () => cerrarCapas()
    });
    mm.classList.add("modal-ancho");
  }
  function editarLimiteCat(ambito, l, prom, recargar) {
    const { modal, esc, Q, campoMonto, formatoAlSalir, numero, cerrarCapas, aviso } = A();
    modal({
      titulo: `Límite de ${l.nombre}`,
      cuerpo: `${campoMonto("limite", "Límite al mes", l.limite, "Déjelo vacío para quitarlo.")}${prom ? `<p class="suave" style="margin:0;font-size:13.5px">En promedio gasta ${esc(Q(prom))} al mes.</p>` : ""}`,
      alAbrir: fm => formatoAlSalir(fm),
      alGuardar: async fm => { await D.guardarPresupuestos(ambito, [{ categoria_id: l.id, monto: numero(fm.limite.value) }]); cerrarCapas(); aviso("Límite guardado."); await recargar(); }
    });
  }

  function editarRegla(ambito, r0, f, recargar, pre) {
    const { modal, esc, Q, ico, campoMonto, formatoAlSalir, numero, montoTxt, cerrarCapas, aviso } = A();
    const r = r0 || { nombre: pre && pre.nombre || "", palabras: pre && pre.palabra ? [pre.palabra] : [], tipo: pre && pre.tipo || "gasto", categoria_id: null, limite: null };
    let tipo = r.tipo, catsEmp = null;
    const mes = hoy().slice(0, 7), mon = monDe(f), comida = f.categorias.find(c => c.tipo === "gasto" && /comida/i.test(c.nombre));
    const defCat = r.categoria_id || (!r0 && /pedidos ?ya|uber ?eats|restaurante|pollo|pizza/i.test(r.nombre) && comida ? comida.id : "");
    const mm = modal({
      titulo: r0 ? r0.nombre : "Límite por nombre",
      extra: r0 ? `<button class="s-btn suave-b" type="button" data-regla-quitar>${ico("trash", 15)}Quitar</button>` : "",
      cuerpo: `<label class="f-campo">Nombre<input name="nombre" value="${esc(r.nombre)}" placeholder="Ej. PedidosYa" autocomplete="off"></label>
        <label class="f-campo">Palabras clave<input name="palabras" value="${esc(r.palabras.join(", "))}" placeholder="Ej. pedidosya, pedidos ya" autocomplete="off" autocapitalize="off"><small>Como sale en el banco. Si son varias, sepárelas con coma. No importan espacios, tildes ni mayúsculas.</small></label>
        <p class="fin-hallo" data-hallo></p>
        <div class="seg ancho" role="group" aria-label="Qué es">${[["gasto", "Gasto mío"], ["empresa", "De la empresa"], ["ingreso", "Ingreso"]].map(([k, n]) => `<button type="button" data-rt="${k}" aria-pressed="${tipo === k}">${n}</button>`).join("")}</div>
        <label class="f-campo" data-r-cat>Categoría<select name="categoria"></select></label>
        <div data-r-lim>${campoMonto("limite", "<span>Límite al mes <small class=\"suave\">opcional</small></span>", r.limite)}<p class="fin-sugs suave" data-r-sug></p></div>
        <label class="f-check" data-r-apl hidden><input type="checkbox" name="aplicar" checked><span data-r-apl-t></span></label>`,
      alAbrir: (fm, m2) => {
        formatoAlSalir(fm);
        const pals = () => fm.palabras.value.split(",").map(s => s.trim()).filter(Boolean);
        const hallados = () => { const tmp = [{ id: -1, tipo: "x", palabras: pals(), activo: true }]; return f.movimientos.filter(m => !m.anulado && m.tipo === (tipo === "ingreso" ? "ingreso" : "gasto") && !m.prestamo_id && !m.empresa && D.finReglaDe([m.descripcion, D.finTextoBanco(m)], tmp)); };
        fm._hallados = hallados; fm._pals = pals;
        const pintar = () => {
          m2.querySelectorAll("[data-rt]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.rt === tipo)));
          fm.querySelector("[data-r-lim]").hidden = tipo !== "gasto";
          const l = hallados(), suma = mm2 => r2(l.filter(m => String(m.fecha).slice(0, 7) === mm2).reduce((a, m) => a + enQ(m, mon, f), 0));
          fm.querySelector("[data-hallo]").innerHTML = !pals().length ? "" : l.length ? `${ico("check", 14)}<span>Encontré ${lista(l.length, "movimiento", "movimientos")} con esas palabras: el último, «${esc(l[0].descripcion || "")}» del ${esc(fCorta(l[0].fecha))}.</span>` : `<span class="suave">Todavía no hay movimientos con esas palabras. Se usará cuando aparezcan.</span>`;
          const prev = [1, 2, 3].map(k => suma(mesMas(mes, -k))).filter(v => v > 0), prom = prev.length ? r2(prev.reduce((a, v) => a + v, 0) / prev.length) : 0, prop = Math.round(prom * 0.9 / 10) * 10;
          fm.querySelector("[data-r-sug]").innerHTML = prom ? `<span>Gasta ${esc(Q(prom))} al mes en promedio.</span>${prop > 0 ? `<button class="chip-b" type="button" data-usar="${prop}">Usar ${esc(Q(prop))} (10 % menos)</button>` : ""}` : "";
          const sinCat = l.filter(m => !m.categoria_id), ap = fm.querySelector("[data-r-apl]"); ap.hidden = tipo === "empresa" || !sinCat.length || !Number(fm.categoria.value);
          fm.querySelector("[data-r-apl-t]").textContent = `Poner la categoría también a ${sinCat.length === 1 ? "1 movimiento que no la tiene" : sinCat.length + " movimientos que no la tienen"}`;
        };
        const pintarCats = async () => {
          const sel = fm.categoria;
          if (tipo === "empresa") { catsEmp = catsEmp || (await D.categoriasFin("empresa")).filter(c => c.tipo === "gasto"); sel.innerHTML = `<option value="">Sin categoría</option>${catsEmp.map(c => `<option value="${esc(c.nombre)}" ${r.categoria_empresa === c.nombre ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}`; }
          else sel.innerHTML = `<option value="">Sin categoría</option>${f.categorias.filter(c => c.tipo === tipo && c.activo !== false).map(c => `<option value="${c.id}" ${String(defCat) === String(c.id) ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}`;
          pintar();
        };
        pintarCats();
        fm.addEventListener("input", ev => { if (ev.target.name === "palabras") pintar(); if (ev.target.name === "nombre" && !r0 && !fm.palabras.dataset.tocada) { fm.palabras.value = ev.target.value.toLowerCase(); pintar(); } if (ev.target.name === "palabras") fm.palabras.dataset.tocada = "1"; });
        fm.addEventListener("change", ev => { if (ev.target.name === "categoria") pintar(); });
        m2.addEventListener("click", async ev => {
          const b = ev.target.closest("[data-rt]"); if (b) { tipo = b.dataset.rt; await pintarCats(); return; }
          const u = ev.target.closest("[data-usar]"); if (u) { fm.limite.value = montoTxt(Number(u.dataset.usar)); return; }
          if (ev.target.closest("[data-regla-quitar]")) { const c2 = modal({ titulo: `¿Quitar «${r0.nombre}»?`, guardarTxt: "Quitar", cuerpo: `<p class="suave" style="font-size:14.5px;margin:0">Se quitan sus palabras clave y su límite. Los movimientos ya anotados se quedan igual.</p>`, alGuardar: async () => { await D.quitarRegla(r0.id); cerrarCapas(); aviso("Palabras clave quitadas."); await recargar(); } }); c2.querySelector("[data-guardar]").classList.add("peligro-b"); }
        });
      },
      alGuardar: async fm => {
        const cat = fm.categoria.value, ids = !fm.querySelector("[data-r-apl]").hidden && fm.aplicar.checked ? fm._hallados().filter(m => !m.categoria_id).map(m => m.id) : [];
        await D.guardarRegla(ambito, { ...(r0 || {}), nombre: fm.nombre.value, palabras: fm._pals(), tipo, categoria_id: tipo === "empresa" ? null : cat, categoria_empresa: tipo === "empresa" ? cat : null, limite: tipo === "gasto" ? numero(fm.limite.value) : null });
        if (ids.length) await D.guardarCategoriaDe(ids, Number(cat));
        cerrarCapas(); aviso("Guardado. Ya se reconoce solo."); await recargar();
      }
    });
    return mm;
  }

  const DIAS_AV = [0, 1, 2, 3, 5, 7, 10, 15], diaAv = n => n === 0 ? "El mismo día" : n === 1 ? "1 día antes" : n + " días antes";
  function campoAvisos(dias, etiqueta) {
    const { esc } = A(), sel = new Set(dias), todos = [...new Set([...DIAS_AV, ...dias])].sort((a, b) => a - b);
    return `<div class="f-campo fin-rec" data-rec><span>${esc(etiqueta || "Recordarme")} <small class="suave">cuántos días antes; puede escoger varios</small></span><div class="fin-dias" role="group" aria-label="Cuánto antes recordarle">${todos.map(n => `<button type="button" data-dia="${n}" aria-pressed="${sel.has(n)}" aria-label="${diaAv(n)}">${n === 0 ? "Mismo día" : n === 1 ? "1 día" : n + " días"}</button>`).join("")}</div><small data-rec-t></small><div data-rec-n></div></div>`;
  }
  const leerAvisos = fm => { const c = fm.querySelector("[data-rec]"); return c ? [...c.querySelectorAll('[data-dia][aria-pressed="true"]')].map(b => Number(b.dataset.dia)) : null; };
  function montarAvisos(fm) {
    const c = fm.querySelector("[data-rec]"); if (!c) return;
    const { ico, aviso } = A(), PF = window.EMT_PERFIL;
    const texto = () => { const l = leerAvisos(fm).sort((a, b) => b - a).map(n => diaAv(n).toLowerCase()); c.querySelector("[data-rec-t]").textContent = !l.length ? "Sin recordatorio." : `Le ${l.length === 1 ? "llega un aviso" : "llegan " + l.length + " avisos"} a las 7 de la mañana: ${l.length > 1 ? l.slice(0, -1).join(", ") + " y " + l[l.length - 1] : l[0]}.`; };
    const estado = async () => {
      const st = await PF.estadoAvisos().catch(() => "no"), z = c.querySelector("[data-rec-n]");
      z.innerHTML = { apagado: `<div class="aviso-cot">${ico("bell", 15)}<span>Las notificaciones están apagadas en este aparato. <button class="chip-b" type="button" data-rec-on>Activar notificaciones</button></span></div>`, instalar: `<div class="aviso-cot">${ico("bell", 15)}<span>En el iPhone, primero instale la app para que lleguen. <button class="chip-b" type="button" data-rec-inst>Cómo instalarla</button></span></div>`, bloqueado: `<div class="aviso-cot">${ico("alerta", 15)}<span>Las notificaciones están bloqueadas. Permítalas en los ajustes del teléfono o del navegador.</span></div>`, no: `<small class="suave">Este aparato no recibe notificaciones. El aviso igual sale en Hoy.</small>` }[st] || "";
    };
    c.addEventListener("click", async ev => {
      const b = ev.target.closest("[data-dia]"); if (b) { b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true")); texto(); return; }
      if (ev.target.closest("[data-rec-on]")) { ev.target.disabled = true; try { await PF.activarAvisos(); aviso("Notificaciones activadas. Le llegará una de prueba."); } catch (err) { aviso(err.message, "mal"); } await estado(); return; }
      if (ev.target.closest("[data-rec-inst]") && D.pedirInstalar) D.pedirInstalar();
    });
    texto(); estado();
  }

  const verbo = p => p.sentido === "me_deben" ? "Le debe" : "Debe";
  const cuotas = n => lista(n, "cuota", "cuotas");
  const mesAnio = m => fecha(String(m).slice(0, 7) + "-01").toLocaleDateString("es-GT", { month: "short", year: "numeric" }).replace(/\./g, "").replace(/ de /g, " ");
  const tiempo = n => [Math.floor(n / 12) ? lista(Math.floor(n / 12), "año", "años") : "", n % 12 ? lista(n % 12, "mes", "meses") : ""].filter(Boolean).join(" y ");
  const mesesA = (a, b) => { const [y, m] = a.split("-").map(Number), [z, n] = b.split("-").map(Number); return (z - y) * 12 + n - m; };
  const compDe = (p, f) => f.compromisos.find(c => c.id === p.compromiso_id && c.activo !== false);
  const proxDe = (p, f) => { const c = compDe(p, f); return c ? c.proximo : p.proxima; };
  const cuandoPaga = d => { const n = faltanDias(d); return n < 0 ? `venció el ${fCorta(d)}` : n === 0 ? "vence hoy" : n === 1 ? "vence mañana" : n < 32 ? `en ${n} días` : `el ${fCorta(d)}`; };
  function termina(p, f) {
    const prox = proxDe(p, f), z = p.cuota ? D.finPlan(p.saldo, p.tasa_anual, p.cuota) : null;
    return z ? { ...z, prox, mes: mesMas(String(prox || hoy()).slice(0, 7), z.n - 1) } : null;
  }

  function montoGrande(nombre, etiqueta, valor) {
    const { esc, montoTxt } = A();
    return `<label class="mg"><span class="mg-t">${etiqueta}</span><span class="mg-c"><span aria-hidden="true">Q</span><input name="${nombre}" inputmode="decimal" autocomplete="off" value="${esc(montoTxt(valor))}" placeholder="0.00" data-mg></span></label>`;
  }
  function agrupar(i) {
    const der = i.value.slice(i.selectionStart).replace(/[^0-9.]/g, "").length;
    const v = i.value.replace(/[^0-9.]/g, ""), k = v.indexOf("."), en = (k < 0 ? v : v.slice(0, k)).replace(/^0+(?=\d)/, "") || (k === 0 ? "0" : "");
    i.value = en.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (k < 0 ? "" : "." + v.slice(k + 1).replace(/\./g, "").slice(0, 2));
    let pos = i.value.length, n = der; while (n > 0 && pos > 0) { pos--; if (i.value[pos] !== ",") n--; }
    i.setSelectionRange(pos, pos);
  }
  function montarMontos(fm) {
    const { numero, montoTxt } = A();
    fm.addEventListener("input", ev => { if (ev.target.matches("[data-mg], .f-monto input")) agrupar(ev.target); }, true);
    fm.addEventListener("focusout", ev => { if (ev.target.matches("[data-mg]")) try { ev.target.value = montoTxt(numero(ev.target.value)); } catch (e) {} });
  }

  const MESES = Array.from({ length: 12 }, (_, i) => new Date(2024, i, 1).toLocaleDateString("es-GT", { month: "short" }).replace(".", ""));
  function campoMes(valor) {
    const { ico } = A(), v = valor ? String(valor).slice(0, 7) : "", y = v ? v.slice(0, 4) : hoy().slice(0, 4);
    return `<div class="cm" data-cm><input type="hidden" name="inicio" value="${v ? v + "-01" : ""}"><div class="cm-a"><button class="s-ib" type="button" data-cm-a="-1" aria-label="Un año antes" title="Un año antes">${ico("atras", 17)}</button><input data-cm-y inputmode="numeric" maxlength="4" value="${y}" aria-label="Año" autocomplete="off"><button class="s-ib" type="button" data-cm-a="1" aria-label="Un año después" title="Un año después">${ico("sigue", 17)}</button></div><div class="cm-m" role="group" aria-label="Mes">${MESES.map((n, i) => `<button type="button" data-cm-m="${String(i + 1).padStart(2, "0")}">${n}</button>`).join("")}</div></div>`;
  }
  function montarMes(fm, alCambiar) {
    const c = fm.querySelector("[data-cm]"); if (!c) return;
    const h = c.querySelector('[name="inicio"]'), y = c.querySelector("[data-cm-y]"), act = hoy().slice(0, 7);
    const pintar = () => {
      c.querySelectorAll("[data-cm-m]").forEach(b => { const k = `${y.value}-${b.dataset.cmM}`; b.setAttribute("aria-pressed", String(h.value.slice(0, 7) === k)); b.disabled = !/^(19|20)\d\d$/.test(y.value) || k > act; });
      c.querySelector('[data-cm-a="1"]').disabled = Number(y.value) >= Number(act.slice(0, 4));
    };
    const mover = () => { if (h.value && /^(19|20)\d\d$/.test(y.value)) { const k = `${y.value}-${h.value.slice(5, 7)}`; h.value = k <= act ? k + "-01" : ""; alCambiar(); } pintar(); };
    c.addEventListener("click", ev => {
      const a = ev.target.closest("[data-cm-a]"); if (a) { y.value = String((Number(y.value) || Number(act.slice(0, 4))) + Number(a.dataset.cmA)); mover(); return; }
      const m = ev.target.closest("[data-cm-m]"); if (m) { h.value = `${y.value}-${m.dataset.cmM}-01`; pintar(); alCambiar(); }
    });
    y.addEventListener("input", ev => { ev.stopPropagation(); y.value = y.value.replace(/\D/g, ""); mover(); });
    y.addEventListener("focus", () => y.select());
    pintar();
  }

  function cuentasDe(x) {
    const saldo = x.saldo || 0, h = D.finHistoria({ monto: x.monto || saldo, saldo, cuota: x.cuota, tasa: x.tasa, inicio: x.inicio, proxima: x.prox });
    return { ...h, plan: x.cuota ? D.finPlan(saldo, h.tasa, x.cuota) : null };
  }
  function resultado(x) {
    const { esc, Q, ico } = A(); if (!(x.saldo > 0)) return "";
    const h = cuentasDe(x), t = [], n = [], mal = [];
    if (h.antes) t.push([x.me ? "Le ha pagado" : "Ya pagó", cuotas(h.antes)]);
    if (h.plan) t.push(["Faltan", cuotas(h.plan.n)]);
    if (h.plan && x.prox) t.push(["Termina", mesAnio(mesMas(x.prox.slice(0, 7), h.plan.n - 1))]);
    if (h.antes) n.push(`La primera cuota fue en ${mesAnio(h.primera)}. Van unos ${Q(h.pagado)} en cuotas${h.interes ? `; de eso, unos ${Q(h.interes)} fueron de interés` : ""}.`);
    if (h.calculada) n.push(h.tasa > 0 ? `El interés sale en ${h.tasa} % al año. Lo calculamos con lo que puso.` : "Con lo que puso, no paga interés.");
    if (!x.cuota && x.inicio) { const k = mesesA(x.inicio, hoy()); n.push(`${k > 0 ? `Van ${tiempo(k)}` : "Empezó este mes"}${h.sabe ? `: ya ${x.me ? "le pagó" : "pagó"} ${Q(r2(x.monto - x.saldo))} de ${Q(x.monto)}` : ""}.`); }
    if (h.antes && !h.sabe && !x.tasa && !x.me) n.push("Si pone cuánto le prestaron, le decimos cuánto interés paga.");
    if (h.noCuadra) mal.push("Los números no cuadran entre sí. Revise el mes en que empezó, la cuota o cuánto le prestaron. Se puede guardar así.");
    if (x.cuota && !h.plan) mal.push("Con esa cuota la deuda no baja: el interés de cada mes es más grande.");
    return `${t.length ? `<div class="pr-tres">${t.map(([a, b]) => `<div><small>${a}</small><b>${esc(b)}</b></div>`).join("")}</div>` : ""}${n.map(z => `<p>${esc(z)}</p>`).join("")}${mal.map(z => `<p class="aviso-cot">${ico("alerta", 15)}<span>${z}</span></p>`).join("")}`;
  }

  function prestamos(f, ambito) {
    const { esc, ico, Q } = A(), per = ambito === "personal", ruta = `#/${per ? "personal" : "finanzas"}/`;
    const vivos = prestVivos(f), fin = f.prestamos.filter(p => p.activo === false || !(p.saldo > 0)), e = f.conEmpresa, faltos = sinPoner(f);
    const debo = vivos.filter(p => p.sentido === "debo").map(p => ({ p, z: termina(p, f), prox: proxDe(p, f) })).sort((a, b) => (a.z ? a.z.mes : "9") < (b.z ? b.z.mes : "9") ? -1 : 1), meD = vivos.filter(p => p.sentido === "me_deben");
    const act = hoy().slice(0, 7), con = debo.filter(d => d.z), ult = con[con.length - 1], tope = Math.max(12, ...con.map(d => mesesA(act, d.z.mes))), total = r2(debo.reduce((a, d) => a + d.p.saldo, 0) + (e ? e.leDebo : 0)), alMes = r2(debo.reduce((a, d) => a + (d.p.cuota || 0), 0));
    const viene = debo.filter(d => d.p.cuota && d.prox && !faltos.includes(d.p)).sort((a, b) => a.prox.localeCompare(b.prox));
    const s = sueltos(f), v = per ? viejos(f) : [], debeEmp = e && (e.desde || e.meDebe > 0 || e.leDebo > 0), sinFac = e ? e.movs.filter(m => m.empresa === "gasto" && !m.foto).length : 0;
    const sub = ({ p, z }) => faltos.includes(p) ? `<span class="falta">Falta poner cuánto debe hoy</span>` : z ? `${p.lleva ? `Lleva ${p.lleva} de ${cuotas(p.lleva + z.n)}` : `Faltan ${cuotas(z.n)}`} · termina en ${esc(mesAnio(z.mes))}` : p.cuota ? `<span class="falta">Con esa cuota la deuda no baja</span>` : "Sin cuota fija: abone cuando pueda";
    return `${faltos.length ? `<div class="aviso-cot fin-av">${ico("alerta", 15)}<span>${esc(faltos[0].nombre)}: ponga cuánto debe hoy y la fecha de la próxima cuota. <button class="chip-b" type="button" data-ed-prest="${faltos[0].id}">Poner</button></span></div>` : ""}
      ${s.length ? `<div class="aviso-cot fin-av">${ico("alerta", 15)}<span>${s.length === 1 ? "Hay 1 pago de préstamo que no le baja" : `Hay ${s.length} pagos de préstamos que no le bajan`} a ninguna deuda. <button class="chip-b" type="button" data-sueltos>Ligar</button></span></div>` : ""}
      ${v.length ? `<div class="aviso-cot fin-av">${ico("alerta", 15)}<span>${v.length === 1 ? "1 préstamo de la empresa está anotado" : `${v.length} préstamos de la empresa están anotados`} como ingreso. <button class="chip-b" type="button" data-viejos>Revisar</button></span></div>` : ""}
      ${per ? "" : `<div class="fila-b"><button class="s-btn suave-b chico" type="button" data-nuevo-prest>${ico("plus", 14)}Agregar préstamo</button></div>`}
      ${debo.length || meD.length ? `<div class="pr-dos">
      ${debo.length ? `<section class="caja pr-caminos"><div class="pr-gran"><span><small>${ult ? (con.every(d => d.p.clase === "banco") ? "Sin deudas del banco en" : "Termina sus cuotas en") : per ? "Usted debe" : "La empresa debe"}</small><b class="pr-n">${esc(ult ? mesAnio(ult.z.mes) : Q(total))}</b></span>${ult ? `<span class="der"><small>${per ? "Debe hoy" : "La empresa debe"}</small><b class="e-cifra">${esc(Q(total))}</b></span>` : ""}</div>
        <div class="pr-l">${debo.map(d => `<a class="pr-cam" href="${ruta}${d.p.id}" title="Ver ${esc(d.p.nombre)}"><span class="pr-cam-t"><b>${esc(d.p.nombre)}</b><b class="e-cifra">${esc(Q(d.p.saldo))}</b></span><i class="pr-via ${d.z ? "" : "sin"}"><i style="transform:scaleX(${d.z ? Math.max(0.02, Math.min(1, mesesA(act, d.z.mes) / tope)).toFixed(4) : 0.02})"></i></i><small>${sub(d)}</small></a>`).join("")}</div>
        ${ult ? `<div class="pr-eje" aria-hidden="true">${[0, .5, 1].map(k => `<span>${k ? mesMas(act, Math.round(tope * k)).slice(0, 4) : "Hoy"}</span>`).join("")}</div>` : ""}</section>` : ""}
      ${viene.length || meD.length ? `<div class="pr-col">${viene.length ? `<section class="caja"><div class="caja-cab"><h2>Cuotas que vienen</h2><span class="suave">${esc(Q(alMes))} al mes</span></div><div class="lista">${viene.map(d => `<div class="fila pr-viene" style="cursor:default"><span class="pr-dia ${faltanDias(d.prox) < 0 ? "tarde" : ""}"><b>${Number(d.prox.slice(8, 10))}</b><small>${MESES[Number(d.prox.slice(5, 7)) - 1]}</small></span><span><b>${esc(d.p.nombre)}</b><small>${esc(Q(d.p.cuota))} · <span class="${faltanDias(d.prox) < 0 ? "falta" : ""}">${esc(cuandoPaga(d.prox))}</span></small></span><span class="der"><button class="s-btn suave-b chico" type="button" aria-label="Pagar ${esc(d.p.nombre)}" data-abonar="${d.p.id}">${ico("dinero", 14)}Pagar</button></span></div>`).join("")}</div></section>` : ""}
      ${meD.length ? `<section class="caja"><div class="caja-cab"><h2>${per ? "Me deben" : "Le deben a la empresa"}</h2><span class="suave">${esc(Q(r2(meD.reduce((a, p) => a + p.saldo, 0))))}</span></div><div class="lista">${meD.map(p => `<a class="fila pr-me" href="${ruta}${p.id}"><span class="icono verde chico">${ico("persona", 15)}</span><span><b>${esc(p.nombre)}</b><small>${p.pagado_total ? `Ya le pagó ${esc(Q(p.pagado_total))}` : "Todavía no le ha pagado"}</small></span><span class="der"><b class="e-cifra">${esc(Q(p.saldo))}</b></span></a>`).join("")}</div></section>` : ""}</div>` : ""}</div>` : `<div class="vacio chico"><p>${per ? "No tiene préstamos anotados. Toque «Agregar préstamo»: son cuatro preguntas." : "La empresa no tiene préstamos anotados."}</p></div>`}
      ${e ? `<section class="caja"><div class="caja-cab"><h2>${e.desde ? "Entre la empresa y yo" : "Lo de la empresa en su cuenta"}</h2></div>${e.desde ? "" : `<div class="fin-debe"><span><small>Gastó la empresa este mes</small><b class="e-cifra">${esc(Q(e.salioMes))}</b></span><span class="der"><small>Entró de la empresa</small><b class="e-cifra">${esc(Q(e.entroMes))}</b></span></div>`}
        ${debeEmp ? `<div class="fin-debe"><span><small>La empresa le debe</small><b class="e-cifra ${e.meDebe ? "fin-mas" : ""}">${esc(Q(e.meDebe))}</b></span><span class="der"><small>Usted le debe a la empresa</small><b class="e-cifra">${esc(Q(e.leDebo))}</b></span></div>` : ""}
        <p class="suave tj-nota">${e.desde ? `Se lleva desde el ${esc(fCorta(e.desde))}: lo que usted paga por ella, los préstamos y las devoluciones.` : "La empresa usa su misma cuenta: esto se anota en Finanzas de la empresa, no cuenta en lo suyo y nadie le debe a nadie."}${sinFac ? ` ${sinFac === 1 ? "A 1 gasto le falta" : `A ${sinFac} gastos les falta`} la factura.` : ""}</p>
        <div class="fila-b"><button class="s-btn suave-b chico" type="button" data-emp-anotar>${ico("plus", 14)}Anotar</button>${e.movs.length ? `<button class="s-btn suave-b chico" type="button" data-emp-ver>${ico("lista", 14)}Detalle · ${e.movs.length}</button>` : ""}<button class="s-btn suave-b chico" type="button" data-emp-desde>${ico("building", 14)}${e.desde ? "Cambiar la fecha" : "Cuando exista la S.A."}</button></div></section>` : ""}
      ${fin.length ? `<details class="plegable-l"><summary>Terminados · ${fin.length}</summary><div class="lista">${fin.map(p => `<a class="fila pr-me" href="${ruta}${p.id}"><span class="icono verde chico">${ico("check", 15)}</span><span><b>${esc(p.nombre)}</b><small>${esc(p.acreedor || "")}</small></span><span class="der"><b class="e-cifra">${esc(Q(p.original || p.monto))}</b></span></a>`).join("")}</div></details>` : ""}`;
  }
  function resumenPrestamos(f) { const { Q } = A(), v = f.prestamos.filter(p => p.activo !== false && p.saldo > 0), d = v.filter(p => p.sentido === "debo"); return v.length ? `Debe ${Q(d.reduce((a, p) => a + p.saldo, 0))} · ${lista(v.length, "préstamo", "préstamos")}` : "Ninguno"; }

  function textoMas(p, ex) {
    const { Q, esc } = A(), a = D.finPlan(p.saldo, p.tasa, p.cuota), b = a && D.finPlan(p.saldo, p.tasa, p.cuota + ex); if (!a) return "";
    const en = n => mesAnio(mesMas(p.prox.slice(0, 7), n - 1));
    if (!ex) return `Con solo la cuota termina en <b>${esc(en(a.n))}</b>${a.i ? ` y paga ${esc(Q(a.i))} más de interés` : ""}.`;
    return `Termina <b>${esc(a.n > b.n ? tiempo(a.n - b.n) + " antes" : "casi igual")}</b>, en ${esc(en(b.n))}${a.i - b.i > 0.5 ? `, y se ahorra <b class="fin-mas">${esc(Q(a.i - b.i))}</b> de interés` : ""}.`;
  }

  function detalle(p, f, ambito) {
    const { esc, ico, Q } = A(), per = ambito === "personal", volver = `<a class="volver" href="#/${per ? "personal" : "finanzas"}">${ico("chev", 16, 2.2)}Préstamos</a>`;
    if (!p) return `<div class="cuerpo">${volver}<div class="vacio"><h2>No se encontró ese préstamo</h2><p>Puede que lo hayan quitado.</p></div></div>`;
    const por = Object.fromEntries(f.cuentas.map(c => [c.id, c.nombre])), me = p.sentido === "me_deben", vivo = p.activo !== false && p.saldo > 0, z = vivo ? termina(p, f) : null, prox = vivo ? proxDe(p, f) : null, legado = sinPoner(f).includes(p), aprox = p.interes_total || p.primera ? "≈ " : "";
    const pago = m => `<div class="fila fin-pr pr-pago ${m.baja ? "" : "fin-antes"}" style="cursor:default"><span><b>${esc(fCorta(m.fecha))}${por[m.cuenta_id] ? `<span class="suave"> · ${esc(por[m.cuenta_id])}</span>` : ""}</b><small>${!m.abona ? (me ? "Le prestó más" : "Le prestaron más") : !m.baja ? "De antes del saldo que puso: no se resta otra vez" : m.int > 0 ? `Bajó ${esc(Q(r2(m.q - m.int)))} · interés ${esc(Q(m.int))}` : "Todo bajó la deuda"}</small></span><span class="der"><b class="e-cifra">${m.abona ? "" : "+"}${esc(Q(m.q))}</b></span></div>`;
    const dato = (a, b) => `<div><dt>${a}</dt><dd>${b}</dd></div>`;
    const datos = [
      p.inicio ? dato("Empezó", esc(mesAnio(p.inicio))) : "",
      p.original != null && (p.inicio || p.original > p.saldo + 0.005) ? dato(me ? "Le prestó" : "Le prestaron", `${p.original_estimado ? "≈ " : ""}${esc(Q(p.original))}`) : "",
      p.pagado_total ? dato(me ? "Le ha pagado" : "Ya pagó", aprox + esc(Q(p.pagado_total))) : "",
      p.interes_total ? dato("De eso, interés", "≈ " + esc(Q(p.interes_total))) : "",
      p.tasa_anual != null ? dato("Interés al año", `${p.tasa_anual} %`) : "",
      p.acreedor ? dato("Banco", esc(p.acreedor)) : ""
    ].join("");
    return `<div class="cuerpo pr-uno">${volver}
      <div class="cab-v"><div><h1 class="t">${esc(p.nombre)}</h1></div><button class="s-ib" type="button" aria-label="Editar ${esc(p.nombre)}" title="Editar" data-ed-prest="${p.id}">${ico("pen", 16)}</button></div>
      <div class="pr-dos">
        <div class="pr-col">
          <section class="caja">
            <div class="pr-gran"><span><small>${vivo ? verbo(p) + " hoy" : "Terminado"}</small><b class="pr-n">${esc(Q(p.saldo))}</b></span>${p.avance > 0 ? `<span class="der"><small>${me ? "Pagado" : "Ya pagado"}</small><b>${Math.floor(p.avance * 100)} %</b></span>` : ""}</div>
            ${barra(p.avance, "lista")}
            ${legado ? `<p class="aviso-cot">${ico("alerta", 15)}<span>Le faltan datos: ponga cuánto debe hoy y la fecha de la próxima cuota.</span></p>` : ""}
            ${z ? `<div class="pr-tres"><div><small>Cuota</small><b>${esc(Q(p.cuota))}</b></div><div><small>${prox && faltanDias(prox) < 0 ? "Venció" : "Próxima"}</small><b class="${prox && faltanDias(prox) < 0 ? "falta" : ""}">${prox ? esc(fCorta(prox)) : "—"}</b></div><div><small>Termina</small><b>${esc(mesAnio(z.mes))}</b></div></div><p class="pr-lleva">${p.lleva ? `Lleva <b>${cuotas(p.lleva)}</b> de ${p.lleva + z.n}: ${z.n === 1 ? "falta 1" : `faltan ${z.n}`}.` : `Faltan <b>${cuotas(z.n)}</b>.`}</p>` : vivo && p.cuota ? `<p class="aviso-cot">${ico("alerta", 15)}<span>Con esa cuota la deuda no baja: el interés de cada mes es más grande. Revise la cuota o el interés con el lápiz.</span></p>` : ""}
            ${!vivo ? "" : legado ? `<button class="s-btn lleno" type="button" data-ed-prest="${p.id}">Poner cuánto debe hoy</button>` : `<button class="s-btn lleno" type="button" data-abonar="${p.id}">${ico("dinero", 16)}${me ? "Me pagó" : p.cuota ? "Pagar la cuota" : "Anotar un abono"}</button>`}
          </section>
          ${z && !me && !legado && prox ? `<section class="caja"><div class="caja-cab"><h2>¿Y si abono más cada mes?</h2></div><div class="pr-mas"><label for="pr-ex">Además de la cuota</label><b class="e-cifra" data-ex-v>${esc(Q(0))}</b></div><input id="pr-ex" type="range" min="0" max="${Math.max(500, Math.ceil(p.cuota * 1.5 / 100) * 100)}" step="${p.cuota < 1000 ? 25 : 100}" value="0" data-ex data-saldo="${p.saldo}" data-tasa="${p.tasa_anual || 0}" data-cuota="${p.cuota}" data-prox="${prox}"><p class="pr-ex-t" data-ex-t aria-live="polite">${textoMas({ saldo: p.saldo, tasa: p.tasa_anual || 0, cuota: p.cuota, prox }, 0)}</p></section>` : ""}
        </div>
        <div class="pr-col">
          ${datos || (vivo && !legado) ? `<section class="caja"><div class="caja-cab"><h2>Desde que empezó</h2></div>${datos ? `<dl class="pr-datos">${datos}</dl>` : ""}${!p.inicio && vivo && !legado ? `<p class="suave tj-nota">Ponga el mes en que empezó y le decimos cuántas cuotas lleva y cuánto ha pagado.</p><div class="fila-b"><button class="s-btn suave-b chico" type="button" data-inicio-prest="${p.id}">${ico("calendario", 14)}Poner cuándo empezó</button></div>` : ""}${p.no_cuadra ? `<p class="aviso-cot">${ico("alerta", 15)}<span>El mes, la cuota y lo que le prestaron no cuadran entre sí. Revíselos con el lápiz.</span></p>` : ""}</section>` : ""}
          <section class="caja"><div class="caja-cab"><h2>Pagos</h2><span class="suave">${p.movs.length ? lista(p.movs.length, "anotado aquí", "anotados aquí") : ""}</span></div>
            ${p.movs.length ? `<div class="lista">${p.movs.slice(0, 6).map(pago).join("")}</div>${p.movs.length > 6 ? `<details class="plegable-l"><summary>Ver ${p.movs.length - 6} más</summary><div class="lista">${p.movs.slice(6).map(pago).join("")}</div></details>` : ""}` : `<p class="suave tj-nota">Todavía no hay. Se anotan con el botón de pagar o solos, al subir el estado de cuenta.</p>`}</section>
        </div>
      </div></div>`;
  }

  function pedirInicio(ambito, p, f, recargar) {
    const { modal, campoMonto, formatoAlSalir, numero, cerrarCapas, aviso } = A(), me = p.sentido === "me_deben", comp = compDe(p, f), prox = proxDe(p, f) || p.primer_pago, sabido = p.original != null && p.original > p.saldo + 0.005 ? p.original : null;
    const leer = fm => ({ me, saldo: p.saldo, monto: numero(fm.monto.value), cuota: p.cuota, tasa: p.tasa_anual, inicio: fm.inicio.value, prox });
    modal({
      titulo: "¿Cuándo empezó?",
      cuerpo: `${campoMes(p.inicio)}${campoMonto("monto", me ? "Cuánto le prestó al principio" : "Cuánto le prestaron al principio", sabido)}<div class="pr-res" data-res aria-live="polite"></div>`,
      alAbrir: (fm, m) => { m.querySelector("#modal-t").dataset.sinIco = ""; const pintar = () => { try { fm.querySelector("[data-res]").innerHTML = resultado(leer(fm)); } catch (e) {} }; formatoAlSalir(fm); montarMontos(fm); montarMes(fm, pintar); fm.addEventListener("input", pintar); pintar(); },
      alGuardar: async fm => {
        const x = leer(fm); if (!x.inicio) throw new Error("Toque el mes en que empezó.");
        if (x.monto && x.monto < p.saldo) throw new Error(`Al principio no pudo ser menos de lo que ${me ? "le deben" : "debe"} hoy.`);
        const h = cuentasDe(x), otra = h.tasa !== p.tasa_anual || (p.cuota > 0 && prox !== p.proxima);
        await D.guardarPrestamo(ambito, { ...p, inicio: x.inicio, monto: x.monto || p.monto, tasa_anual: h.tasa, ...(otra ? { saldo_inicial: p.saldo, saldo_en: new Date().toISOString(), primer_pago: prox } : {}), cuenta_id: comp ? comp.cuenta_id : null, avisos: comp ? D.finAvisosDe(comp) : null });
        cerrarCapas(); aviso("Guardado."); await recargar();
      }
    });
  }

  function nuevoPrestamo(ambito, f, recargar) {
    const { modal, esc, campoMonto, formatoAlSalir, numero, montoTxt, cerrarCapas, aviso, ico } = A(), per = ambito === "personal";
    const cuentas = f.cuentas.filter(c => c.activo !== false && c.tipo !== "tarjeta" && c.tipo !== "socio" && c.moneda !== "USD");
    const CL = [["banco", "banco", "Con un banco", "Tiene cuota e interés"], ["persona", "persona", per ? "Le debo a una persona" : "La empresa le debe a una persona", "Familia, amigo o proveedor"], ["me_deben", "entra", per ? "Alguien me debe a mí" : "Le deben a la empresa", per ? "Usted prestó el dinero" : "La empresa prestó el dinero"]];
    const DE = per ? "usted" : "la empresa";
    let clase = "banco", paso = 1, ahora = false, sinCuota = false, tocada = false;
    const mm = modal({
      titulo: "¿Con quién es?", guardarTxt: "Seguir", soloUno: true,
      cuerpo: `<div class="pr-pasos" data-pasos></div>
        <div class="pr-paso" data-p="1">${CL.map(([k, i, a, b]) => `<button class="pr-op" type="button" data-cl="${k}"><span class="icono ${k === "me_deben" ? "verde" : k === "persona" ? "mezcla" : "azul"}">${ico(i, 18)}</span><span><b>${a}</b><small>${b}</small></span>${ico("chev", 16, 2.2)}</button>`).join("")}</div>
        <div class="pr-paso" data-p="2">${montoGrande("saldo", "Lo que falta hoy", null)}<label class="f-campo"><span data-t-nom></span><input name="nombre" autocomplete="off"></label></div>
        <div class="pr-paso" data-p="3"><div class="seg ancho" role="group" aria-label="Cuándo empezó"><button type="button" data-ah="" aria-pressed="true">Ya venía de antes</button><button type="button" data-ah="1" aria-pressed="false">Es nuevo</button></div>
          <div class="pr-paso" data-s-antes>${campoMes("")}${campoMonto("monto", `<span><span data-t-monto></span> <small class="suave">si se acuerda</small></span>`, null)}</div>
          <div class="pr-paso" data-s-ahora hidden><div class="f-fila"><label class="f-campo">Qué día fue<input type="date" name="fecha" value="${hoy()}" max="${hoy()}"></label><label class="f-campo"><span data-t-rec></span><select name="recibir"><option value="">No pasó por mis cuentas</option>${cuentas.map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join("")}</select></label></div></div></div>
        <div class="pr-paso" data-p="4"><div class="pr-paso" data-s-cuota>${montoGrande("cuota", "Cuota de cada mes", null)}<label class="f-campo"><span data-t-prox></span><input type="date" name="primer"></label></div>
          <div class="pr-res" data-res aria-live="polite"></div>
          <button class="s-btn suave-b" type="button" data-sin-cuota></button>
          <details class="mas-datos" data-s-mas><summary>Más datos</summary><div class="fin-mas-d">
            <label class="f-campo" data-s-banco>Banco<input name="acreedor" autocomplete="off"></label>
            <label class="f-campo" data-s-debo>Se paga de<select name="cuenta"><option value="">Escoger al pagar</option>${cuentas.map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join("")}</select></label>
            <div data-s-avisos>${campoAvisos([3, 0], "Recordarme la cuota")}</div>
            <div class="f-fila"><label class="f-campo">Interés al año <small class="suave">opcional</small><span class="f-pct"><input name="tasa" inputmode="decimal" placeholder="0" autocomplete="off"><span>%</span></span></label><label class="f-campo">Plazo en meses <small class="suave">si no sabe la cuota</small><input name="plazo" inputmode="numeric" autocomplete="off"></label></div>
            ${per ? `<label class="f-campo">Cómo sale en el estado de cuenta <small class="suave">opcional</small><input name="palabras" placeholder="Ej. prestamo 4455" autocomplete="off" autocapitalize="off"><small>Con esas palabras el pago se reconoce solo y baja la deuda.</small></label>` : ""}
          </div></details></div>`,
      alAbrir: (fm, m) => {
        formatoAlSalir(fm); montarAvisos(fm); montarMontos(fm);
        const at = document.createElement("button"); at.type = "button"; at.className = "s-ib"; at.dataset.atras = ""; at.setAttribute("aria-label", "Regresar a la pregunta anterior"); at.title = "Regresar"; at.innerHTML = ico("atras", 17);
        m.querySelector(".modal-cab").prepend(at); m.classList.add("modal-pasos"); m.querySelector("#modal-t").dataset.sinIco = "";
        const q = s => fm.querySelector(s), T = (k, v) => { q(`[data-${k}]`).textContent = v; };
        m._ver = n => {
          paso = n;
          const banco = clase === "banco", me = clase === "me_deben";
          m.querySelector("#modal-t").textContent = ["¿Con quién es?", me ? `¿Cuánto le deben hoy?` : `¿Cuánto debe hoy?`, "¿Cuándo empezó?", banco ? "¿Cuánto paga al mes?" : "¿Tiene cuota fija?"][n - 1];
          fm.querySelectorAll("[data-p]").forEach(z => { z.hidden = Number(z.dataset.p) !== n; });
          q("[data-pasos]").innerHTML = `<span class="sr">Pregunta ${n} de 4</span>${[1, 2, 3, 4].map(k => `<i class="${k <= n ? "on" : ""}"></i>`).join("")}`;
          at.hidden = n === 1; m.querySelector(".modal-pie").hidden = n === 1;
          const g = m.querySelector("[data-guardar]"); g.innerHTML = n === 4 ? `${ico("guardar", 16)}Guardar` : `Seguir${ico("sigue", 16)}`;
          T("t-nom", banco ? "Nombre del préstamo" : "Nombre de la persona"); fm.nombre.placeholder = banco ? "Ej. Préstamo del pickup" : "Ej. Persona Ejemplo 1";
          T("t-monto", me ? "Cuánto le prestó" : "Cuánto le prestaron"); T("t-rec", me ? "Salió de la cuenta" : "Entró a la cuenta"); T("t-prox", me ? "Cuándo le paga la próxima" : "Próxima cuota que le toca pagar");
          m.querySelectorAll("[data-ah]").forEach(b => b.setAttribute("aria-pressed", String(!!b.dataset.ah === ahora)));
          q("[data-s-antes]").hidden = ahora; q("[data-s-ahora]").hidden = !ahora;
          q("[data-s-banco]").hidden = !banco; q("[data-s-debo]").hidden = me; q("[data-s-avisos]").hidden = me || sinCuota; q("[data-s-cuota]").hidden = sinCuota;
          const sc = q("[data-sin-cuota]"); sc.hidden = banco; sc.textContent = sinCuota ? "Sí tiene cuota fija" : "No tiene cuota fija";
          m._res();
        };
        m._leer = () => ({ me: clase === "me_deben", saldo: numero(fm.saldo.value), monto: ahora ? numero(fm.saldo.value) : numero(fm.monto.value), cuota: sinCuota ? null : numero(fm.cuota.value), tasa: fm.tasa.value.trim() === "" ? null : numero(fm.tasa.value), inicio: ahora ? fm.fecha.value : fm.inicio.value, prox: sinCuota ? "" : fm.primer.value });
        m._res = () => { try { q("[data-res]").innerHTML = resultado(m._leer()); } catch (e) {} };
        montarMes(fm, () => {});
        fm.addEventListener("input", ev => {
          if (ev.target.name === "cuota") tocada = !!ev.target.value;
          else if (!tocada && (ev.target.name === "plazo" || ev.target.name === "tasa")) try { const c = D.finCuotaDe(numero(fm.monto.value) || numero(fm.saldo.value), numero(fm.tasa.value), Number(fm.plazo.value) || null); if (c) fm.cuota.value = montoTxt(c); } catch (e) {}
          m._res();
        });
        m.addEventListener("click", ev => {
          const c = ev.target.closest("[data-cl]"); if (c) { clase = c.dataset.cl; if (clase === "banco") sinCuota = false; m._ver(2); fm.saldo.focus({ preventScroll: true }); return; }
          const a = ev.target.closest("[data-ah]"); if (a) { ahora = !!a.dataset.ah; m._ver(3); return; }
          if (ev.target.closest("[data-sin-cuota]")) { sinCuota = !sinCuota; m._ver(4); if (!sinCuota) fm.cuota.focus({ preventScroll: true }); return; }
          if (ev.target.closest("[data-atras]")) m._ver(paso - 1);
        });
        m._ver(1);
      },
      alGuardar: async (fm, m) => {
        const me = clase === "me_deben", x = m._leer();
        if (paso === 1) return;
        if (paso === 2) {
          if (!(x.saldo > 0)) { fm.saldo.focus(); throw new Error(me ? "Escriba cuánto le deben hoy." : "Escriba cuánto debe hoy."); }
          if (!fm.nombre.value.trim()) { fm.nombre.focus(); throw new Error(clase === "banco" ? "Escriba el nombre del préstamo." : "Escriba el nombre de la persona."); }
          m._ver(3); return;
        }
        if (paso === 3) {
          if (!ahora && x.monto && x.monto < x.saldo) { fm.monto.focus(); throw new Error(`Al principio no pudo ser menos de lo que ${me ? "le deben" : "debe"} hoy.`); }
          if (ahora && !x.inicio) throw new Error("Escriba qué día fue.");
          m._ver(4); if (!sinCuota && !fm.cuota.value) fm.cuota.focus({ preventScroll: true }); return;
        }
        if (!sinCuota && !(x.cuota > 0)) { fm.cuota.focus(); throw new Error(clase === "banco" ? "Escriba la cuota de cada mes." : "Escriba la cuota o toque «No tiene cuota fija»."); }
        if (!sinCuota && !x.prox) { fm.primer.focus(); throw new Error("Escoja la fecha de la próxima cuota."); }
        const h = cuentasDe(x), f0 = ahora ? x.inicio : "";
        await D.guardarPrestamo(ambito, { clase: clase === "banco" ? "banco" : "persona", sentido: me ? "me_deben" : "debo", nombre: fm.nombre.value, acreedor: clase === "banco" ? fm.acreedor.value : null, monto: x.monto || x.saldo, tasa_anual: h.tasa, plazo_meses: fm.plazo.value, cuota: x.cuota, primer_pago: x.prox, saldo_inicial: x.saldo, saldo_en: f0 && f0 < hoy() ? new Date(f0 + "T23:59:59").toISOString() : new Date().toISOString(), palabras: fm.palabras ? fm.palabras.value.split(",") : [], cuenta_id: fm.cuenta.value, avisos: leerAvisos(fm), fecha: f0, ...(x.inicio ? { inicio: x.inicio } : {}) }, ahora ? fm.recibir.value : "");
        cerrarCapas(); aviso("Préstamo agregado."); await recargar();
      }
    });
  }

  function editarPrestamo(ambito, p0, f, recargar) {
    if (!p0) return nuevoPrestamo(ambito, f, recargar);
    const { modal, esc, campoMonto, formatoAlSalir, numero, cerrarCapas, aviso, ico } = A(), per = ambito === "personal";
    const cuentas = f.cuentas.filter(c => c.activo !== false && c.tipo !== "tarjeta" && c.tipo !== "socio" && c.moneda !== "USD"), comp = f.compromisos.find(c => c.id === p0.compromiso_id);
    const me = p0.sentido === "me_deben", banco = !me && p0.clase === "banco", prox = comp ? comp.proximo : p0.proxima || p0.primer_pago || "", inicio0 = p0.inicio || "";
    const leer = fm => ({ me, saldo: numero(fm.saldo.value), monto: numero(fm.monto.value), cuota: numero(fm.cuota.value), tasa: fm.tasa.value.trim() === "" ? null : numero(fm.tasa.value), inicio: fm.inicio.value, prox: fm.primer.value });
    modal({
      titulo: `Editar ${p0.nombre}`,
      extra: `<button class="s-btn suave-b" type="button" data-prest-fin>${ico("check", 15)}${p0.activo === false ? "Volver a activar" : "Ya se terminó"}</button>`,
      cuerpo: `${montoGrande("saldo", me ? "Cuánto le debe hoy" : "Cuánto debe hoy", p0.saldo)}
        <div class="f-fila"><label class="f-campo">${banco ? "Nombre del préstamo" : "Quién"}<input name="nombre" value="${esc(p0.nombre)}" autocomplete="off"></label>${banco ? `<label class="f-campo">Banco<input name="acreedor" value="${esc(p0.acreedor || "")}" autocomplete="off"></label>` : ""}</div>
        <div class="f-fila">${campoMonto("cuota", `<span>Cuota al mes ${banco ? "" : `<small class="suave">opcional</small>`}</span>`, p0.cuota)}<label class="f-campo">${banco ? "Próxima cuota" : me ? "Cuándo le paga" : "Próximo pago"}<input type="date" name="primer" value="${esc(prox)}"></label></div>
        <details class="mas-datos" ${inicio0 ? "" : "open"}><summary>Cuándo empezó${inicio0 ? " · " + esc(mesAnio(inicio0)) : ""}</summary><div class="fin-mas-d">${campoMes(inicio0)}<div class="f-fila">${campoMonto("monto", me ? "Cuánto le prestó" : "Cuánto le prestaron", p0.monto)}<label class="f-campo">Interés al año <small class="suave">vacío: se calcula solo</small><span class="f-pct"><input name="tasa" inputmode="decimal" value="${esc(p0.tasa_anual != null ? p0.tasa_anual : "")}" placeholder="0" autocomplete="off"><span>%</span></span></label></div></div></details>
        <div class="pr-res" data-res aria-live="polite"></div>
        ${me ? "" : `<details class="mas-datos"><summary>Cuenta y recordatorios</summary><div class="fin-mas-d"><label class="f-campo">Se paga de<select name="cuenta"><option value="">Escoger al pagar</option>${cuentas.map(c => `<option value="${c.id}" ${comp && comp.cuenta_id === c.id ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label>${campoAvisos(comp ? D.finAvisosDe(comp) : [3, 0], "Recordarme la cuota")}</div></details>`}
        ${per ? `<details class="mas-datos" ${p0.palabras.length ? "open" : ""}><summary>Cómo sale en el estado de cuenta</summary><div class="fin-mas-d"><label class="f-campo"><span class="sr">Palabras del estado de cuenta</span><input name="palabras" value="${esc(p0.palabras.join(", "))}" placeholder="Ej. prestamo 4455" autocomplete="off" autocapitalize="off"><small>Con esas palabras el pago se reconoce solo y baja la deuda.</small></label></div></details>` : ""}`,
      alAbrir: (fm, mm) => {
        const pintar = () => { try { fm.querySelector("[data-res]").innerHTML = resultado(leer(fm)); } catch (e) {} };
        formatoAlSalir(fm); montarAvisos(fm); montarMontos(fm); montarMes(fm, pintar); fm.addEventListener("input", pintar); pintar();
        mm.addEventListener("click", async ev => {
          if (!ev.target.closest("[data-prest-fin]")) return;
          try { await D.guardarPrestamo(ambito, { ...p0, cuenta_id: comp ? comp.cuenta_id : null, avisos: comp ? D.finAvisosDe(comp) : null, activo: p0.activo === false }); cerrarCapas(); aviso(p0.activo === false ? "Préstamo activado." : "Préstamo terminado: ya no pide la cuota."); await recargar(); } catch (err) { aviso(err.message, "mal"); }
        });
      },
      alGuardar: async fm => {
        const x = leer(fm), h = cuentasDe(x), tasa = h.tasa;
        if (x.saldo == null || x.saldo < 0) throw new Error(me ? "Escriba cuánto le deben hoy." : "Escriba cuánto debe hoy.");
        const cambia = !p0.al_dia || Math.abs(x.saldo - p0.saldo) > 0.005 || x.prox !== prox || tasa !== p0.tasa_anual || (p0.cuota > 0 && comp && prox !== p0.proxima);
        await D.guardarPrestamo(ambito, { ...p0, nombre: fm.nombre.value, acreedor: banco ? fm.acreedor.value : null, monto: x.monto || p0.monto, tasa_anual: tasa, cuota: x.cuota, primer_pago: cambia ? x.prox : p0.primer_pago, saldo_inicial: cambia ? x.saldo : p0.saldo_inicial, saldo_en: cambia ? new Date().toISOString() : p0.saldo_en, palabras: fm.palabras ? fm.palabras.value.split(",") : p0.palabras, cuenta_id: fm.cuenta ? fm.cuenta.value : null, avisos: leerAvisos(fm), ...(x.inicio || p0.inicio ? { inicio: x.inicio } : {}) });
        cerrarCapas(); aviso("Préstamo guardado."); await recargar();
      }
    });
  }

  function abonar(ambito, p, f, recargar) {
    const { modal, esc, Q, numero, montoTxt, cerrarCapas, aviso } = A();
    const me = p.sentido === "me_deben", comp = f.compromisos.find(c => c.id === p.compromiso_id && c.activo !== false);
    const cuentas = f.cuentas.filter(c => c.activo !== false && c.tipo !== "socio" && (!me || c.tipo !== "tarjeta"));
    if (!cuentas.length) { aviso("Primero agregue una cuenta.", "mal"); return; }
    const op = me ? [["abono", "Me pagó"], ["mas", "Le presté más"]] : comp ? [["cuota", "La cuota"], ["extra", "Abono extra"], ...(p.clase === "persona" ? [["mas", "Me prestó más"]] : [])] : [["abono", "Le pagué"], ["mas", "Me prestó más"]];
    let k = op[0][0];
    const sugerido = () => k === "cuota" ? Math.min(p.cuota, p.tasa_anual ? p.cuota : p.saldo) : null;
    modal({
      titulo: me ? p.nombre : `Pagar ${p.nombre}`, guardarTxt: "Anotar",
      cuerpo: `<div class="fin-debe solo"><span><small>${verbo(p)} hoy</small><b class="e-cifra">${esc(Q(p.saldo))}</b></span><span class="der"><small>Después queda</small><b class="e-cifra" data-queda>—</b></span></div>
        ${montoGrande("monto", "Monto", sugerido())}
        <div class="seg ancho" role="group" aria-label="Qué anota">${op.map(([q, n]) => `<button type="button" data-ab="${q}" aria-pressed="${q === k}">${n}</button>`).join("")}</div>
        <div class="f-fila"><label class="f-campo"><span data-et-c></span><select name="cuenta">${cuentas.map(c => `<option value="${c.id}" ${comp && comp.cuenta_id === c.id ? "selected" : ""}>${esc(c.nombre)}${c.moneda === "USD" ? " (US$)" : ""}</option>`).join("")}</select></label><label class="f-campo">Fecha<input type="date" name="fecha" value="${hoy()}" max="${hoy()}"></label></div>
        <label class="f-campo">Referencia <small class="suave">opcional</small><input name="ref" autocomplete="off" placeholder="No. de boleta o transferencia"></label>`,
      alAbrir: (fm, mm) => {
        montarMontos(fm);
        const pintar = () => {
          mm.querySelectorAll("[data-ab]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ab === k)));
          fm.querySelector("[data-et-c]").textContent = me === (k === "mas") ? "Sale de la cuenta" : "Entra a la cuenta";
          let n = 0; try { n = numero(fm.monto.value) || 0; } catch (e) {}
          const i = k === "mas" ? 0 : D.finInteres(p.saldo, p.tasa_anual, p.interes_desde, fm.fecha.value);
          fm.querySelector("[data-queda]").textContent = n ? (i ? "≈ " : "") + Q(Math.max(0, k === "mas" ? p.saldo + n : p.saldo - Math.max(0, n - i))) : "—";
        };
        pintar();
        fm.addEventListener("input", pintar);
        mm.addEventListener("click", ev => { const b = ev.target.closest("[data-ab]"); if (!b) return; k = b.dataset.ab; const s = sugerido(); fm.monto.value = s ? montoTxt(s) : ""; pintar(); if (!s) fm.monto.focus(); });
      },
      alGuardar: async fm => {
        const monto = numero(fm.monto.value); if (!(monto > 0)) throw new Error("Escriba el monto.");
        const d = { monto, fecha: fm.fecha.value, cuenta_id: fm.cuenta.value, referencia: fm.ref.value };
        if (k === "cuota" || k === "extra") await D.pagarCompromiso(ambito, comp, { ...d, extra: k === "extra" }, null);
        else { const entra = me === (k === "abono"); await D.guardarMovimientoFin(ambito, { ...d, tipo: entra ? "ingreso" : "gasto", categoria_id: !me && k === "abono" ? await D.finCategoriaCuotas(ambito) : null, prestamo_id: p.id, origen: k, origen_id: String(p.id), descripcion: `${{ abono: me ? "Me pagó" : "Abono a", mas: me ? "Le presté más a" : "Me prestó más" }[k]} ${me && k === "abono" ? "· " : ""}${!me && k === "mas" ? "· " : ""}${p.nombre}` }, null); }
        cerrarCapas(); aviso("Anotado. La deuda ya cambió."); await recargar();
      }
    });
  }

  function anotarEmpresa(f, recargar) {
    const { modal, esc, campoMonto, formatoAlSalir, numero, cerrarCapas, aviso } = A();
    const mias = f.cuentas.filter(c => c.activo !== false), E = D.FIN_EMPRESA;
    if (!mias.length) { aviso("Primero agregue una cuenta personal.", "mal"); return; }
    let signo = "gasto";
    modal({
      titulo: "Anotar algo de la empresa", guardarTxt: "Anotar",
      cuerpo: `<div class="seg ancho" role="group" aria-label="Salió o entró">${[["gasto", "Salió de mi cuenta"], ["ingreso", "Entró a mi cuenta"]].map(([k, n]) => `<button type="button" data-sg="${k}" aria-pressed="${k === signo}">${n}</button>`).join("")}</div>
        <div class="f-fila">${campoMonto("monto", "Monto", null)}<label class="f-campo">Fecha<input type="date" name="fecha" value="${hoy()}" max="${hoy()}"></label></div>
        <label class="f-campo">Mi cuenta<select name="mia">${mias.map(c => `<option value="${c.id}">${esc(c.nombre)}${c.moneda === "USD" ? " (US$)" : ""}</option>`).join("")}</select></label>
        <div data-caja-emp></div>`,
      alAbrir: (fm, mm) => {
        formatoAlSalir(fm);
        const c = fm.querySelector("[data-caja-emp]"), pintar = () => { c.innerHTML = campoEmp(signo, f, null, true); pintarEmp(c.firstElementChild); };
        pintar();
        fm.addEventListener("change", cambioEmp);
        mm.addEventListener("click", ev => { const b = ev.target.closest("[data-sg]"); if (!b) return; signo = b.dataset.sg; mm.querySelectorAll("[data-sg]").forEach(z => z.setAttribute("aria-pressed", String(z === b))); pintar(); });
      },
      alGuardar: async fm => {
        const z = leerEmp(fm.querySelector("[data-emp]")), fo = fm.querySelector("[data-emp-foto]");
        await D.guardarMovimientoFin("personal", { tipo: signo, monto: numero(fm.monto.value), fecha: fm.fecha.value, cuenta_id: fm.mia.value, empresa: z.e, motivo: z.jus, descripcion: E[z.e].sinCuenta ? z.jus : E[z.e].n + (z.jus ? " · " + z.jus : ""), emp: { cuenta_id: z.ec, categoria_id: z.ecat, sinEspejo: z.ya } }, E[z.e].sinCuenta && fo && fo.files[0] || null);
        cerrarCapas(); aviso("Anotado. Ya está en la empresa."); await recargar();
      }
    });
  }

  function fechaSA(f, recargar) {
    const { modal, esc, cerrarCapas, aviso, ico } = A(), e = f.conEmpresa;
    modal({
      titulo: "Cuando exista la S.A.",
      extra: e.desde ? `<button class="s-btn suave-b" type="button" data-sa-no>${ico("x", 15)}Todavía no existe</button>` : "",
      cuerpo: `<p class="suave" style="margin:0;font-size:14px">Ponga el día en que la empresa empieza con su propia cuenta de banco. Desde ese día, si usted paga algo de la empresa, ella se lo debe; y si entra dinero de ella a su cuenta, usted se lo debe. Lo de antes se queda sin deuda.</p><label class="f-campo">Desde el día<input type="date" name="desde" value="${esc(e.desde || "")}"></label>`,
      alAbrir: (fm, mm) => mm.addEventListener("click", async ev => { if (!ev.target.closest("[data-sa-no]")) return; try { await D.guardarDeudaDesde(null); cerrarCapas(); aviso("Listo: por ahora sin deuda con la empresa."); await recargar(); } catch (err) { aviso(err.message, "mal"); } }),
      alGuardar: async fm => { if (!fm.desde.value) throw new Error("Escoja el día."); await D.guardarDeudaDesde(fm.desde.value); cerrarCapas(); aviso("Guardado."); await recargar(); }
    });
  }

  function verEmpresa(f) {
    const { modal, esc, Q, ico, cerrarCapas } = A(), e = f.conEmpresa, E = D.FIN_EMPRESA;
    let q = "";
    const mm = modal({
      titulo: e.desde ? "Entre la empresa y yo" : "Lo de la empresa en su cuenta", guardarTxt: "Cerrar", soloUno: true,
      cuerpo: `<div class="fin-debe solo">${e.desde ? `<span><small>La empresa le debe</small><b class="e-cifra">${esc(Q(e.meDebe))}</b></span><span class="der"><small>Usted le debe</small><b class="e-cifra">${esc(Q(e.leDebo))}</b></span>` : `<span><small>Gastó la empresa</small><b class="e-cifra">${esc(Q(e.salio))}</b></span><span class="der"><small>Entró de la empresa</small><b class="e-cifra">${esc(Q(e.entro))}</b></span>`}</div>
        ${e.movs.length > 8 ? `<label class="busca-v"><span class="sr">Buscar</span>${ico("search", 16)}<input type="search" data-b placeholder="Buscar" autocomplete="off"></label>` : ""}<div data-l></div>`,
      alAbrir: fm => {
        const pintar = () => { const l = e.movs.filter(m => !q || D.finPlano([m.descripcion, m.motivo, m.monto, E[m.empresa].n].join(" ")).includes(D.finPlano(q))); fm.querySelector("[data-l]").innerHTML = l.length ? `<div class="lista">${l.map(m => `<div class="fila con-lapiz fin-pr2" style="cursor:default"><span><b>${esc(m.motivo || m.descripcion || E[m.empresa].n)}</b><small>${esc(fCorta(m.fecha))} · ${esc(E[m.empresa].n)}${m.empresa === "gasto" ? (m.foto ? " · con factura" : ` · <span class="falta">falta la factura</span>`) : ""}</small></span><span class="der"><span class="e-cifra ${m.tipo === "ingreso" ? "fin-mas" : ""}">${m.tipo === "ingreso" ? "+" : "−"}${esc(Q(m.q))}</span></span><button class="s-ib" type="button" aria-label="Abrir ${esc(m.descripcion || "")}" data-emp-mov="${m.id}">${ico("pen", 15)}</button></div>`).join("")}</div>` : `<p class="suave" style="margin:0">Nada con esa búsqueda.</p>`; };
        pintar();
        fm.addEventListener("input", ev => { if (ev.target.matches("[data-b]")) { q = ev.target.value; pintar(); } });
        fm.addEventListener("click", ev => { const b = ev.target.closest("[data-emp-mov]"); if (b) mm._abrir(Number(b.dataset.empMov)); });
      },
      alGuardar: async () => cerrarCapas()
    });
    mm.classList.add("modal-ancho");
    return mm;
  }

  function ligarSueltos(ambito, f, recargar) {
    const { modal, esc, Q, cerrarCapas, aviso } = A();
    const l = sueltos(f), ps = f.prestamos.filter(p => p.activo !== false && p.sentido === "debo"), por = Object.fromEntries(f.cuentas.map(c => [c.id, c.nombre]));
    if (!ps.length) { aviso("Primero agregue el préstamo.", "mal"); return; }
    const suger = m => ps.length === 1 ? ps[0].id : (ps.find(p => p.cuota && Math.abs(p.cuota - m.monto) < p.cuota * 0.02) || {}).id;
    const mm = modal({
      titulo: "Pagos de préstamos sin ligar", guardarTxt: "Ligar",
      cuerpo: `<p class="suave" style="margin:0;font-size:13.5px">Escoja de qué préstamo es cada pago. Los de antes del saldo que usted puso quedan en el historial y no se restan otra vez.</p><div class="lista">${l.map(m => `<div class="fila fin-suelto" style="cursor:default"><span><b>${esc(m.descripcion || "Pago")}</b><small>${esc(fCorta(m.fecha))} · ${esc(por[m.cuenta_id] || "")}${m.tipo === "transferencia" ? " · estaba como paso entre cuentas" : ""} · ${esc(Q(m.monto))}</small></span><label class="f-campo"><span class="sr">Préstamo</span><select data-su="${m.id}"><option value="">No es de un préstamo</option>${ps.map(p => `<option value="${p.id}" ${suger(m) === p.id ? "selected" : ""}>${esc(p.nombre)}</option>`).join("")}</select></label></div>`).join("")}</div>`,
      alGuardar: async fm => {
        let n = 0;
        for (const s of fm.querySelectorAll("[data-su]")) { if (!s.value) continue; await D.ligarPagoPrestamo(ambito, l.find(m => m.id === Number(s.dataset.su)), ps.find(p => p.id === Number(s.value))); n++; }
        cerrarCapas(); aviso(n ? lista(n, "pago ligado.", "pagos ligados.") : "No se ligó nada."); await recargar();
      }
    });
    mm.classList.add("modal-ancho");
  }

  function pasarViejos(f, recargar) {
    const { modal, esc, Q, cerrarCapas, aviso } = A(), l = viejos(f), mon = monDe(f);
    modal({
      titulo: "Préstamos de la empresa", guardarTxt: "Pasarlos a préstamo",
      cuerpo: `<p class="suave" style="margin:0;font-size:14px">Los anotó como préstamo, pero contaban como ingreso suyo y como gasto de la empresa. Si los pasa, quedan como dinero que usted le debe a la empresa. Quite la marca al que no sea préstamo.</p><div class="lista">${l.map(m => `<label class="fila fin-pr" style="cursor:pointer"><span><b>${esc(m.descripcion)}</b><small>${esc(fCorta(m.fecha))} · ${esc(Q(enQ(m, mon, f)))}</small></span><span class="der"><input type="checkbox" data-vi="${m.id}" checked></span></label>`).join("")}</div>`,
      alGuardar: async fm => { let n = 0; for (const c of fm.querySelectorAll("[data-vi]")) if (c.checked) { await D.pasarRetiroAPrestamo(l.find(m => m.id === Number(c.dataset.vi))); n++; } cerrarCapas(); aviso(n ? "Listo: ya cuentan como préstamo." : "No se cambió nada."); await recargar(); }
    });
  }

  async function datosEmpresa() {
    if (!D.puede(A().sesion().perfil, "verFinanzas")) return null;
    const [cuentas, cats] = await Promise.all([D.cuentasFin("empresa").catch(() => []), D.categoriasFin("empresa").catch(() => [])]);
    return { cuentas: cuentas.filter(c => c.tipo !== "tarjeta"), cats };
  }
  const hechosEmp = (signo, f, act) => { const e = f.conEmpresa || {}, ver = { gasto: true, ingreso: true, presto: e.desde, recibo: e.desde, pago: e.desde || e.leDebo > 0, cobro: e.desde || e.meDebe > 0 }; return Object.entries(D.FIN_EMPRESA).filter(([k, d]) => (!signo || d.tipo === signo) && (ver[k] || k === act)); };
  const prestDe = (signo, f, id) => f.prestamos.filter(p => p.id === id || (p.activo !== false && (p.saldo > 0 || signo === "ingreso")));
  function campoEmp(signo, f, v, arch) {
    const { esc, ico } = A(), e = f.emp || { cuentas: [], cats: [] }, h = hechosEmp(signo, f, v && v.e), k = v && v.e && h.some(z => z[0] === v.e) ? v.e : h[0][0];
    return `<div class="est-campos" data-emp ${f.conEmpresa && f.conEmpresa.desde ? "data-con-deuda" : ""}><label class="f-campo" ${h.length === 1 ? "hidden" : ""}>Qué pasó<select data-emp-e>${h.map(([q, d]) => `<option value="${q}" ${q === k ? "selected" : ""}>${esc(d.n)}</option>`).join("")}</select></label>
      <label class="f-campo"><span data-emp-tm>Para qué fue</span><input data-emp-jus value="${esc(v && v.jus || "")}" placeholder="Ej. Cable para la obra del centro" autocomplete="off"></label>
      <label class="f-campo" data-emp-sc><span data-emp-tc></span><select data-emp-ec><option value="">Escoja…</option>${e.cuentas.map(c => `<option value="${c.id}" ${(v && v.ec ? v.ec === c.id : e.cuentas.length === 1) ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select>${e.cuentas.length ? "" : "<small>Primero agregue una cuenta en Finanzas › Empresa.</small>"}</label>
      <label class="f-campo" data-emp-sg>Categoría en la empresa<select data-emp-ecat><option value="">Sin categoría</option>${e.cats.filter(c => c.tipo === signo).map(c => `<option value="${c.id}" ${v && (v.ecat === c.id || (v.ecn && v.ecn === c.nombre)) ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label>
      ${arch ? `<div class="f-campo" data-emp-sg><span>Factura o recibo <small class="suave">opcional</small></span><div class="ficha-fila"><span data-emp-foto-t><small>Sin foto</small></span><label class="s-btn suave-b chico">${ico("foto", 14)}Foto<input type="file" accept="image/*,application/pdf" hidden data-emp-foto></label></div></div>` : ""}
      ${signo === "ingreso" ? `<label class="f-check" data-emp-si><input type="checkbox" data-emp-ya ${v && v.ya ? "checked" : ""}><span>Ya lo anoté en Cobros: no repetirlo en la empresa</span></label>` : ""}
      <p class="suave fin-ex" data-emp-ex></p></div>`;
  }
  function pintarEmp(el) {
    const k = el.querySelector("[data-emp-e]").value, g = D.FIN_EMPRESA[k].sinCuenta, deuda = el.hasAttribute("data-con-deuda"), si = el.querySelector("[data-emp-si]"), sale = D.FIN_EMPRESA[k].tipo === "gasto";
    el.querySelector("[data-emp-tm]").innerHTML = g ? (k === "gasto" ? "Para qué fue" : "De quién o de qué es") : `Nota <small class="suave">opcional</small>`;
    el.querySelector("[data-emp-tc]").textContent = sale ? "Entró a la cuenta de la empresa" : "Salió de la cuenta de la empresa";
    el.querySelector("[data-emp-jus]").placeholder = k === "ingreso" ? "Ej. Anticipo de la obra del centro" : "Ej. Cable para la obra del centro"; if (si) si.hidden = !g;
    el.querySelector("[data-emp-sc]").hidden = g; el.querySelectorAll("[data-emp-sg]").forEach(z => { z.hidden = !g; });
    el.querySelector("[data-emp-ex]").textContent = { gasto: "No cuenta en sus gastos: queda como gasto de la empresa" + (deuda ? " y ella se lo debe." : "."), ingreso: "No cuenta como ingreso suyo: queda como ingreso de la empresa" + (deuda ? " y usted se lo debe." : "."), presto: "No cuenta en sus gastos: la empresa se lo debe.", pago: "Baja lo que usted le debe a la empresa.", cobro: "No es ingreso: baja lo que la empresa le debe.", recibo: "No es ingreso: usted se lo debe a la empresa." }[k];
  }
  function leerEmp(el) {
    const k = el.querySelector("[data-emp-e]").value, jus = el.querySelector("[data-emp-jus]").value.trim(), ec = Number(el.querySelector("[data-emp-ec]").value) || null, d = D.FIN_EMPRESA[k].sinCuenta, ya = el.querySelector("[data-emp-ya]");
    if (d && !jus) throw new Error(k === "gasto" ? "Escriba para qué fue el gasto de la empresa." : "Escriba de quién o de qué es el ingreso.");
    if (!d && !ec) throw new Error("Escoja la cuenta de la empresa.");
    return { e: k, jus, ec: d ? null : ec, ecat: d ? Number(el.querySelector("[data-emp-ecat]").value) || null : null, ya: k === "ingreso" && !!(ya && ya.checked) };
  }
  function cambioEmp(ev) {
    const el = ev.target.closest("[data-emp]"); if (!el) return false;
    if (ev.target.matches("[data-emp-e]")) pintarEmp(el);
    if (ev.target.matches("[data-emp-foto]") && ev.target.files[0]) el.querySelector("[data-emp-foto-t]").innerHTML = `${A().ico("file", 15)}<b>${A().esc(ev.target.files[0].name)}</b>`;
    return true;
  }
  const hacePrest = (signo, p) => signo === "gasto" ? (p.sentido === "me_deben" ? "Le presté más a" : "Pago de") : p.sentido === "me_deben" ? "Me pagó" : "Me prestaron más:";
  function campoPrest(signo, f, id) {
    const { esc, Q } = A(), l = prestDe(signo, f, id);
    return `<div class="est-campos" data-prs>${l.length ? `<label class="f-campo">De cuál préstamo<select data-prs-id><option value="">Escoja…</option>${l.map(p => `<option value="${p.id}" ${(id ? p.id === id : l.length === 1) ? "selected" : ""}>${esc(`${hacePrest(signo, p)} ${p.nombre} · ${verbo(p).toLowerCase()} ${Q(p.saldo)}`)}</option>`).join("")}</select><small>${signo === "gasto" ? "Baja la deuda y la próxima cuota pasa al otro mes." : "No cuenta como ingreso."}</small></label>` : `<p class="suave" style="margin:0;font-size:13.5px">No tiene préstamos anotados. Agréguelo en la pestaña Préstamos y vuelva a esta línea.</p>`}</div>`;
  }

  function clic(ev, ctx) {
    const { ambito, f, recargar, mes } = ctx, t = ev.target, b = (sel, k) => { const z = t.closest(sel); return z ? z.dataset[k] : null; };
    let v;
    if (clicMov(ev, ctx)) return true;
    if ((v = t.closest("[data-ag-dia]"))) { verDia(v, f, ctx.x); return true; }
    if ((v = b("[data-lim]", "lim"))) { verLimite(ambito, v, f, t.closest(".fin-toca") ? hoy().slice(0, 7) : mes, recargar); return true; }
    if ((v = t.closest("[data-regla-nueva]"))) { editarRegla(ambito, null, f, recargar, { palabra: v.dataset.reglaNueva, nombre: v.dataset.nom }); return true; }
    if ((v = b("[data-regla-ed]", "reglaEd"))) { editarRegla(ambito, f.reglas.find(r => r.id === Number(v)), f, recargar); return true; }
    if (t.closest("[data-notif]")) { if (f.notif === "instalar") { if (D.pedirInstalar) D.pedirInstalar(); return true; } window.EMT_PERFIL.activarAvisos().then(() => { A().aviso("Notificaciones activadas. Le llegará una de prueba."); return recargar(); }).catch(e => A().aviso(e.message, "mal")); return true; }
    if (t.closest("[data-emp-desde]")) { fechaSA(f, recargar); return true; }
    if (t.closest("[data-nuevo-prest]")) { editarPrestamo(ambito, null, f, recargar); return true; }
    if ((v = b("[data-ed-prest]", "edPrest"))) { editarPrestamo(ambito, f.prestamos.find(p => p.id === Number(v)), f, recargar); return true; }
    if ((v = b("[data-abonar]", "abonar"))) { abonar(ambito, f.prestamos.find(p => p.id === Number(v)), f, recargar); return true; }
    if ((v = b("[data-inicio-prest]", "inicioPrest"))) { pedirInicio(ambito, f.prestamos.find(p => p.id === Number(v)), f, recargar); return true; }
    if (t.closest("[data-emp-anotar]")) { if (f.emp) anotarEmpresa(f, recargar); else A().aviso("Para anotar en la empresa necesita permiso de sus finanzas.", "mal"); return true; }
    if (t.closest("[data-emp-ver]")) { const m = verEmpresa(f); m._abrir = id => ctx.abrirMov(id); return true; }
    if (t.closest("[data-sueltos]")) { ligarSueltos(ambito, f, recargar); return true; }
    if (t.closest("[data-viejos]")) { pasarViejos(f, recargar); return true; }
    return false;
  }
  function escribir(ev, v) {
    if (ev.target.matches("[data-ex]")) { const i = ev.target, d = i.dataset, ex = Number(i.value); i.style.setProperty("--p", ex / Number(i.max) * 100 + "%"); v.querySelector("[data-ex-v]").textContent = A().Q(ex); v.querySelector("[data-ex-t]").innerHTML = textoMas({ saldo: Number(d.saldo), tasa: Number(d.tasa), cuota: Number(d.cuota), prox: d.prox }, ex); return true; }
    if (!ev.target.matches("[data-busca-regla]")) return false;
    const q = D.finPlano(ev.target.value); v.querySelectorAll("[data-regla-t]").forEach(e => { e.hidden = !!q && !e.dataset.reglaT.includes(q); });
    return true;
  }

  return { PEST, pestanas, resumen, movimientos, diasMov, limites, prestamos, detalle, resumenPrestamos, clic, escribir, abonar, editarPrestamo, datosEmpresa, campoEmp, pintarEmp, leerEmp, cambioEmp, campoPrest, campoAvisos, montarAvisos, leerAvisos };
})();
