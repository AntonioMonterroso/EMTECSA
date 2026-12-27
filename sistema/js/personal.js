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
    const pend = x ? x.estados.reduce((a, e) => a + (e.pendientes || 0), 0) : 0, z = medir(f, mes), pas = z.l.filter(l => l.est === "pasa").length, pr = prestVivos(f);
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
      ...f.reglas.filter(r => r.activo !== false && r.limite > 0).map(r => ({ k: "r" + r.id, tipo: "regla", id: r.id, nombre: r.nombre, sub: [(cat[r.categoria_id] || {}).nombre ? "Dentro de " + cat[r.categoria_id].nombre : "", r.palabras.join(", ")].filter(Boolean).join(" · "), limite: r.limite, fn: z => z.regla_id === r.id })),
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
    f.compromisos.filter(c => c.activo !== false && !legado.some(p => p.compromiso_id === c.id) && faltanDias(c.proximo) <= (Number(c.aviso_dias) || 0)).forEach(c => { const n = faltanDias(c.proximo); it.push({ i: "clock", c: n < 0 ? "ambar" : "laton", t: `Pagar ${c.nombre.replace(/^Cuota: /, "la cuota de ").replace(/^Pago de /, "")}`, d: `${c.monto != null ? Q(c.monto) + " · " : ""}${n < 0 ? "venció el " : n === 0 ? "vence hoy, " : "vence el "}${fCorta(c.proximo)}`, b: "Pagar", a: `data-pagar="${c.id}"` }); });
    const s = sueltos(f); if (s.length) it.push({ i: "layers", c: "azul", t: `Ligar ${lista(s.length, "pago de préstamo", "pagos de préstamos")}`, d: "Todavía no le bajan a ninguna deuda", b: "Ligar", a: "data-sueltos" });
    const v = viejos(f); if (v.length) it.push({ i: "building", c: "azul", t: `Pasar ${lista(v.length, "retiro", "retiros")} a préstamo`, d: "Se anotaron como «Préstamo de la empresa», pero contaban como ingreso", b: "Revisar", a: "data-viejos" });
    medir(f, hoy().slice(0, 7)).l.filter(z => z.est === "pasa" || z.est === "casi").forEach(z => it.push({ i: "medidor", c: z.est === "pasa" ? "ambar" : "laton", t: z.est === "pasa" ? `${z.nombre}: se pasó del límite` : `${z.nombre}: ${z.queda <= 0 ? "llegó al límite" : "ya casi llega al límite"}`, d: `Lleva ${Q(z.g)} de ${Q(z.limite)}`, b: "Ver", a: `data-lim="${z.k}"` }));
    if ((f.notif === "apagado" || f.notif === "instalar") && f.compromisos.some(c => c.activo !== false && D.finAvisosDe(c).length)) it.push({ i: "bell", c: "laton", t: f.notif === "instalar" ? "Instalar la app para recibir recordatorios" : "Activar las notificaciones", d: "Para recordarle sus pagos antes de que venzan", b: f.notif === "instalar" ? "Ver cómo" : "Activar", a: "data-notif" });
    if (!it.length && !x.estados.length) it.push({ i: "file", c: "azul", t: "Subir su estado de cuenta", d: "El PDF o el Excel del banco: el sistema anota los movimientos", b: "Subir", a: 'data-pest-p="movimientos"' });
    const fila = z => `<div class="fila fin-toca" style="cursor:default"><span class="icono ${z.c} chico">${ico(z.i, 15)}</span><span><b>${esc(z.t)}</b><small>${esc(z.d)}</small></span><span class="der"><button class="s-btn suave-b chico" type="button" ${z.a}>${z.b}</button></span></div>`;
    return `<section class="caja"><div class="caja-cab"><h2>Lo que toca</h2>${it.length ? `<span class="suave">${lista(it.length, "paso", "pasos")}</span>` : ""}</div>${it.length ? `<div class="lista">${it.slice(0, 5).map(fila).join("")}</div>${it.length > 5 ? `<details class="plegable-l"><summary>Ver ${it.length - 5} más</summary><div class="lista">${it.slice(5).map(fila).join("")}</div></details>` : ""}` : `<p class="suave fin-bien">${ico("check", 16)}Todo al día. No tiene nada pendiente.</p>`}</section>`;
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
    const fila = l => `<button class="fin-limite ${l.est}" type="button" data-lim="${l.k}"><span class="fl-n con-i"><span class="icono gris chico">${EMT_ICONOS.svg(EMT_ICONOS.de([l.nombre, l.sub].join(" ").replace("Toda la categoría", ""), "gasto"), 15)}</span><span><b>${esc(l.nombre)}</b><small>${esc(l.sub)}</small></span></span><span class="fl-v"><b class="e-cifra">${esc(Q(l.g))}</b><small>de ${esc(Q(l.limite))}</small></span>${barra(l.p, l.est === "ritmo" ? "casi" : l.est)}<span class="fl-q">${l.est === "pasa" ? `<b class="falta">Se pasó por ${esc(Q(-l.queda))}</b>` : l.queda <= 0 ? `<b class="falta">Llegó al límite</b>` : `<b>Le quedan ${esc(Q(l.queda))}</b>`}<small>${l.porDia != null ? `${esc(Q(l.porDia))} por día${l.est === "ritmo" ? ` · a este paso llega a ${esc(Q(l.ritmo))}` : ""}` : l.queda <= 0 && z.act ? "Ya no gaste más aquí este mes" : `${Math.round(l.p * 100)} % usado`}</small></span></button>`;
    const porCat = {}; z.gastos.filter(m => String(m.fecha).slice(0, 7) === mes).forEach(m => { const k = m.categoria_id || 0; porCat[k] = (porCat[k] || 0) + enQ(m, z.mon, f); });
    const top = Object.entries(porCat).map(([k, v]) => ({ k: Number(k), n: (z.cat[k] || {}).nombre || "Sin categoría", v: r2(v), a: z.de(m => (m.categoria_id || 0) === Number(k), ant) })).sort((a, b) => b.v - a.v);
    const filaTop = t2 => { const dif = r2(t2.v - t2.a); return `<div class="fila fin-top" style="cursor:default"><span class="icono gris chico">${EMT_ICONOS.svg(EMT_ICONOS.de(t2.n, "gasto"), 15)}</span><span><b>${esc(t2.n)}</b><small>${!t2.a ? `Nada en ${esc(mesSolo(ant))}` : Math.abs(dif) < 1 ? `Igual que en ${esc(mesSolo(ant))}` : `${esc(Q(Math.abs(dif)))} ${dif > 0 ? "más" : "menos"} que en ${esc(mesSolo(ant))}`}</small>${barra(tot ? t2.v / tot : 0)}</span><span class="der"><b class="e-cifra">${esc(Q(t2.v))}</b><small>${tot ? Math.round(t2.v / tot * 100) : 0} %</small></span></div>`; };
    return `<section class="caja"><div class="caja-cab fin-lim-c"><h2>Límites de ${esc(mesSolo(mes))}</h2><label class="f-campo fin-sel"><span class="sr">Mes</span><input type="month" data-f-mes value="${mes}" max="${hoy().slice(0, 7)}"></label></div>
        ${z.l.length ? `<div class="fin-limites">${z.l.map(fila).join("")}</div>` : `<div class="vacio chico"><p>Ponga un límite al mes y aquí verá cuánto lleva, cuánto le queda y cuánto puede gastar por día.</p></div>`}
        <div class="fila-b"><button class="s-btn lleno chico" type="button" data-regla-nueva="">${ico("plus", 14)}Límite por nombre</button><button class="s-btn suave-b chico" type="button" data-presu>${ico("medidor", 14)}Límites por categoría</button></div>
        ${sug.length || !f.reglas.length ? `<p class="suave fin-sugs"><span>${sug.length ? "Se repiten mucho:" : "Por ejemplo:"}</span>${(sug.length ? sug : [{ k: "pedidosya", n: "PedidosYa" }]).map(s => `<button class="chip-b" type="button" data-regla-nueva="${esc(s.k)}" data-nom="${esc(s.n)}">${ico("plus", 12)}${esc(s.n)}</button>`).join("")}</p>` : ""}
      </section>
      <section class="caja"><div class="caja-cab"><h2>Lo que ha gastado</h2><span class="suave">Últimos 6 meses</span></div>${columnas(ultimos(z.de, () => true, mes, 6))}
        <p class="suave" style="margin:0;font-size:13.5px">En ${esc(mesSolo(mes))} lleva ${esc(Q(tot))}${totA ? `. En ${esc(mesSolo(ant))} gastó ${esc(Q(totA))}` : ""}. No cuenta lo de la empresa ni lo que pasó entre sus cuentas.</p></section>
      ${top.length ? `<section class="caja"><div class="caja-cab"><h2>En qué se fue</h2></div><div class="lista">${top.slice(0, 6).map(filaTop).join("")}</div>${top.length > 6 ? `<details class="plegable-l"><summary>Ver ${top.length - 6} más</summary><div class="lista">${top.slice(6).map(filaTop).join("")}</div></details>` : ""}</section>` : ""}
      <details class="caja plegable fin-pl"><summary><span class="pl-t"><h2>Palabras clave</h2><span class="suave">${f.reglas.length ? lista(f.reglas.length, "nombre", "nombres") + " que se reconocen solos" : "Para que se clasifique solo"}</span></span><span class="chev">${ico("chev", 16, 2.2)}</span></summary><div class="pl-cuerpo">
        <p class="suave" style="margin:0;font-size:14px">Cuando el estado de cuenta trae una de estas palabras, la línea ya sale clasificada y marcada: usted solo confirma.</p>
        ${f.reglas.length > 6 ? `<label class="busca-v"><span class="sr">Buscar</span>${ico("search", 16)}<input type="search" data-busca-regla placeholder="Buscar un nombre o palabra" autocomplete="off"></label>` : ""}
        <button class="s-btn suave-b chico" type="button" data-regla-nueva="">${ico("plus", 14)}Agregar</button>
        ${f.reglas.length ? `<div class="lista">${f.reglas.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map(r => `<div class="fila con-lapiz fin-regla" data-regla-t="${esc(D.finPlano(r.nombre + r.palabras.join("")))}" style="cursor:default"><span><b>${esc(r.nombre)}</b><small>${esc([r.palabras.join(", "), r.tipo === "empresa" ? "Gasto de la empresa" : (z.cat[r.categoria_id] || {}).nombre || "Sin categoría", r.limite ? "límite " + Q(r.limite) : ""].filter(Boolean).join(" · "))}</small></span><span></span><button class="s-ib" type="button" aria-label="Editar ${esc(r.nombre)}" data-regla-ed="${r.id}">${ico("pen", 15)}</button></div>`).join("")}</div>` : ""}
      </div></details>`;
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
  function tarjetaPrestamo(p, f) {
    const { esc, ico, Q } = A();
    const comp = f.compromisos.find(c => c.id === p.compromiso_id && c.activo !== false), prox = comp ? comp.proximo : p.proxima, n = prox ? faltanDias(prox) : null, legado = sinPoner(f).includes(p);
    const fin = p.faltan && prox ? mesMas(prox.slice(0, 7), p.faltan - 1) : null;
    return `<div class="tj fin-prest"><div class="tj-cab"><span class="icono ${p.sentido === "me_deben" ? "verde" : p.clase === "persona" ? "mezcla" : "azul"} chico">${ico(p.clase === "persona" ? "persona" : "banco", 15)}</span><span><b>${esc(p.nombre)}</b><small>${esc([p.acreedor, p.cuota ? `${Q(p.cuota)} al mes` : "Sin cuota fija", p.tasa_anual ? `${p.tasa_anual} % al año` : ""].filter(Boolean).join(" · "))}</small></span><button class="s-ib" type="button" aria-label="Editar ${esc(p.nombre)}" data-ed-prest="${p.id}">${ico("pen", 15)}</button></div>
      <div class="fin-debe"><span><small>${verbo(p)} hoy</small><b class="e-cifra">${esc(Q(p.saldo))}</b></span><span class="der"><small>${p.sentido === "me_deben" ? "Ya le devolvió" : "Ya pagó"}</small><b class="e-cifra">${esc(Q(p.pagado))}</b></span></div>
      ${barra(p.avance, "lista")}
      ${legado ? `<p class="aviso-cot">${ico("alerta", 15)}<span>Le faltan datos: ponga cuánto debe hoy y la fecha de la próxima cuota.</span></p>` : prox || p.faltan ? `<p class="suave tj-nota">${prox ? `<span class="${n < 0 ? "falta" : ""}">${n < 0 ? "Venció el" : p.sentido === "me_deben" ? "Le paga el" : "Próxima cuota el"} ${esc(fCorta(prox))}</span>` : ""}${p.faltan ? ` · ${p.faltan === 1 ? "falta 1 cuota" : `faltan ${p.faltan} cuotas`}${fin ? `, termina en ${esc(mesTxt(fin))}` : ""}` : ""}</p>` : ""}
      <div class="fila-b">${legado ? `<button class="s-btn lleno chico" type="button" data-ed-prest="${p.id}">Poner cuánto debe hoy</button>` : `<button class="s-btn suave-b chico" type="button" data-abonar="${p.id}">${ico("dinero", 14)}${p.sentido === "me_deben" ? "Me pagó" : p.cuota ? "Pagar" : "Anotar abono"}</button>`}<button class="s-btn suave-b chico" type="button" data-ver-prest="${p.id}">${ico("lista", 14)}Pagos · ${p.movs.length}</button></div></div>`;
  }

  function prestamos(f, ambito) {
    const { esc, ico, Q } = A();
    const vivos = f.prestamos.filter(p => p.activo !== false && p.saldo > 0), fin = f.prestamos.filter(p => p.activo === false || !(p.saldo > 0)), e = f.conEmpresa, per = ambito === "personal";
    const debo = r2(vivos.filter(p => p.sentido === "debo").reduce((a, p) => a + p.saldo, 0) + (e ? e.leDebo : 0)), meDeben = r2(vivos.filter(p => p.sentido === "me_deben").reduce((a, p) => a + p.saldo, 0) + (e ? e.meDebe : 0)), alMes = r2(vivos.filter(p => p.sentido === "debo").reduce((a, p) => a + (p.cuota || 0), 0));
    const s = sueltos(f), v = per ? viejos(f) : [];
    const grupo = (tit, l) => l.length ? `<h3 class="fin-sub">${tit}</h3><div class="tj-l dos">${l.map(p => tarjetaPrestamo(p, f)).join("")}</div>` : "";
    const debeEmp = e && (e.desde || e.meDebe > 0 || e.leDebo > 0);
    const sinFac = e ? e.movs.filter(m => m.empresa === "gasto" && !m.foto).length : 0;
    return `<div class="fin-flujo tres"><div><small>${per ? "Usted debe" : "La empresa debe"}</small><b class="e-cifra">${esc(Q(debo))}</b></div><div><small>${per ? "Le deben" : "Le deben a la empresa"}</small><b class="e-cifra">${esc(Q(meDeben))}</b></div><div><small>Cuotas de cada mes</small><b class="e-cifra">${esc(Q(alMes))}</b></div></div>
      ${s.length ? `<div class="aviso-cot fin-av">${ico("alerta", 15)}<span>${s.length === 1 ? "Hay 1 pago de préstamo que no le baja" : `Hay ${s.length} pagos de préstamos que no le bajan`} a ninguna deuda. <button class="chip-b" type="button" data-sueltos>Ligar</button></span></div>` : ""}
      ${v.length ? `<div class="aviso-cot fin-av">${ico("alerta", 15)}<span>${v.length === 1 ? "1 préstamo de la empresa está anotado" : `${v.length} préstamos de la empresa están anotados`} como ingreso. <button class="chip-b" type="button" data-viejos>Revisar</button></span></div>` : ""}
      <div class="fila-b"><button class="s-btn ${per ? "lleno" : "suave-b"} chico" type="button" data-nuevo-prest>${ico("plus", 14)}Agregar préstamo</button></div>
      ${grupo("Del banco", vivos.filter(p => p.clase === "banco"))}
      ${e ? `<h3 class="fin-sub">${e.desde ? "Entre la empresa y yo" : "Lo de la empresa en su cuenta"}</h3><div class="tj fin-prest">${e.desde ? "" : `<div class="fin-debe"><span><small>Gastó la empresa este mes</small><b class="e-cifra">${esc(Q(e.salioMes))}</b></span><span class="der"><small>Entró de la empresa</small><b class="e-cifra">${esc(Q(e.entroMes))}</b></span></div>`}
        ${debeEmp ? `<div class="fin-debe"><span><small>La empresa le debe</small><b class="e-cifra ${e.meDebe ? "fin-mas" : ""}">${esc(Q(e.meDebe))}</b></span><span class="der"><small>Usted le debe a la empresa</small><b class="e-cifra">${esc(Q(e.leDebo))}</b></span></div>` : ""}
        <p class="suave tj-nota">${e.desde ? `Se lleva desde el ${esc(fCorta(e.desde))}: lo que usted paga por ella, los préstamos y las devoluciones.` : "La empresa usa su misma cuenta: esto se anota en Finanzas de la empresa, no cuenta en lo suyo y nadie le debe a nadie."}${sinFac ? ` ${sinFac === 1 ? "A 1 gasto le falta" : `A ${sinFac} gastos les falta`} la factura.` : ""}</p>
        <div class="fila-b"><button class="s-btn suave-b chico" type="button" data-emp-anotar>${ico("plus", 14)}Anotar</button>${e.movs.length ? `<button class="s-btn suave-b chico" type="button" data-emp-ver>${ico("lista", 14)}Detalle · ${e.movs.length}</button>` : ""}<button class="s-btn suave-b chico" type="button" data-emp-desde>${ico("building", 14)}${e.desde ? "Cambiar la fecha" : "Cuando exista la S.A."}</button></div></div>` : ""}
      ${grupo(per ? "Yo le debo a una persona" : "A personas", vivos.filter(p => p.clase === "persona" && p.sentido === "debo"))}
      ${grupo(per ? "Me deben a mí" : "Le deben a la empresa", vivos.filter(p => p.sentido === "me_deben"))}
      ${!vivos.length && !e ? `<p class="suave" style="margin:0;font-size:14px">Ninguno todavía.</p>` : ""}
      ${fin.length ? `<details class="plegable-l"><summary>Terminados · ${fin.length}</summary><div class="lista">${fin.map(p => `<div class="fila con-lapiz" style="cursor:default"><span class="icono verde chico">${ico("check", 15)}</span><span><b>${esc(p.nombre)}</b><small>${esc(p.acreedor || "")}</small></span><span class="der"><b class="e-cifra">${esc(Q(p.monto))}</b></span><button class="s-ib" type="button" aria-label="Editar ${esc(p.nombre)}" data-ed-prest="${p.id}">${ico("pen", 15)}</button></div>`).join("")}</div></details>` : ""}`;
  }
  function resumenPrestamos(f) { const { Q } = A(), v = f.prestamos.filter(p => p.activo !== false && p.saldo > 0), d = v.filter(p => p.sentido === "debo"); return v.length ? `Debe ${Q(d.reduce((a, p) => a + p.saldo, 0))} · ${lista(v.length, "préstamo", "préstamos")}` : "Ninguno"; }

  function editarPrestamo(ambito, p0, f, recargar) {
    const { modal, esc, campoMonto, formatoAlSalir, numero, montoTxt, cerrarCapas, aviso, ico } = A();
    const cuentas = f.cuentas.filter(c => c.activo !== false && c.tipo !== "tarjeta" && c.tipo !== "socio" && c.moneda !== "USD"), comp = p0 && f.compromisos.find(c => c.id === p0.compromiso_id), per = ambito === "personal";
    let clase = p0 ? (p0.sentido === "me_deben" ? "me_deben" : p0.clase) : "banco";
    const prox = comp ? comp.proximo : p0 ? p0.proxima || p0.primer_pago : "";
    const CL = [["banco", "Del banco"], ["persona", per ? "Le debo a alguien" : "A una persona"], ["me_deben", per ? "Me deben a mí" : "Nos deben"]];
    modal({
      titulo: p0 ? `Editar ${p0.nombre}` : "Préstamo nuevo",
      extra: p0 ? `<button class="s-btn suave-b" type="button" data-prest-fin>${ico("check", 15)}${p0.activo === false ? "Volver a activar" : "Ya se terminó"}</button>` : "",
      cuerpo: `${p0 ? "" : `<div class="seg ancho" role="group" aria-label="Qué préstamo es">${CL.map(([k, n]) => `<button type="button" data-cl="${k}" aria-pressed="${clase === k}">${n}</button>`).join("")}</div>`}
        <div class="f-fila"><label class="f-campo"><span data-t-nom></span><input name="nombre" value="${esc(p0 ? p0.nombre : "")}" autocomplete="off"></label><label class="f-campo" data-s-banco>Banco<input name="acreedor" value="${esc(p0 && p0.acreedor || "")}" autocomplete="off"></label></div>
        ${campoMonto("saldo", "<span data-t-saldo></span>", p0 ? p0.saldo : null, "Lo que falta hoy, no lo que se prestó al principio.")}
        <div class="f-fila">${campoMonto("cuota", "<span>Cuota al mes <small class=\"suave\" data-opc></small></span>", p0 ? p0.cuota : null)}<label class="f-campo"><span data-t-prox></span><input type="date" name="primer" value="${esc(prox || "")}"></label></div>
        <label class="f-campo" data-s-debo>Se paga de<select name="cuenta"><option value="">Escoger al pagar</option>${cuentas.map(c => `<option value="${c.id}" ${comp && comp.cuenta_id === c.id ? "selected" : ""}>${esc(c.nombre)}</option>`).join("")}</select></label>
        <div data-s-avisos>${campoAvisos(comp ? D.finAvisosDe(comp) : [3, 0], "Recordarme la cuota")}</div>
        ${p0 ? "" : `<label class="f-campo"><span data-t-rec></span><select name="recibir"><option value="">No: ya venía de antes</option>${cuentas.map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join("")}</select></label><label class="f-campo" data-s-fecha hidden>Qué día fue<input type="date" name="fecha" value="${hoy()}" max="${hoy()}"></label>`}
        <details class="mas-datos" ${p0 && (p0.palabras.length || p0.tasa_anual) ? "open" : ""}><summary>Más datos</summary><div class="fin-mas-d">
          ${per ? `<label class="f-campo">Cómo sale en el estado de cuenta <small class="suave">opcional</small><input name="palabras" value="${esc(p0 ? p0.palabras.join(", ") : "")}" placeholder="Ej. prestamo 4455" autocomplete="off" autocapitalize="off"><small>Con esas palabras el pago se reconoce solo y baja la deuda.</small></label>` : ""}
          <div class="f-fila"><label class="f-campo">Interés al año <small class="suave">opcional</small><span class="f-pct"><input name="tasa" inputmode="decimal" value="${esc(p0 && p0.tasa_anual != null ? p0.tasa_anual : "")}" placeholder="0" autocomplete="off"><span>%</span></span></label>${campoMonto("monto", "Prestado al principio", p0 ? p0.monto : null)}</div>
          ${p0 ? "" : `<label class="f-campo">Plazo en meses <small class="suave">opcional</small><input name="plazo" inputmode="numeric" autocomplete="off"><small>Si no sabe la cuota, con el plazo se calcula sola.</small></label>`}
        </div></details>`,
      alAbrir: (fm, mm) => {
        formatoAlSalir(fm); montarAvisos(fm);
        let tocada = !!p0;
        const pintar = () => {
          mm.querySelectorAll("[data-cl]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.cl === clase)));
          const banco = clase === "banco", me = clase === "me_deben", T = (k, v) => { const e = fm.querySelector(`[data-${k}]`); if (e) e.textContent = v; };
          T("t-nom", banco ? "Nombre del préstamo" : "Quién"); fm.nombre.placeholder = banco ? "Ej. Préstamo del pickup" : "Nombre de la persona";
          T("t-saldo", me ? "Cuánto le debe hoy" : "Cuánto debe hoy"); T("opc", banco ? "" : "opcional"); T("t-prox", banco ? "Próxima cuota" : me ? "Cuándo le paga" : "Próximo pago"); T("t-rec", me ? "¿Lo prestó ahora? Salió de" : "¿Se lo dieron ahora? Entró a");
          fm.querySelector("[data-s-banco]").hidden = !banco; fm.querySelector("[data-s-debo]").hidden = me; fm.querySelector("[data-s-avisos]").hidden = me;
        };
        pintar();
        fm.addEventListener("change", ev => { if (ev.target.name === "recibir") fm.querySelector("[data-s-fecha]").hidden = !ev.target.value; });
        fm.addEventListener("input", ev => { if (ev.target.name === "cuota") { tocada = true; return; } if (tocada || !fm.plazo) return; try { const c = D.finCuotaDe(numero(fm.saldo.value), numero(fm.tasa.value), Number(fm.plazo.value) || null); if (c) fm.cuota.value = montoTxt(c); } catch (e) {} });
        mm.addEventListener("click", async ev => {
          const b = ev.target.closest("[data-cl]"); if (b) { clase = b.dataset.cl; pintar(); return; }
          if (!ev.target.closest("[data-prest-fin]")) return;
          try { await D.guardarPrestamo(ambito, { ...p0, cuenta_id: comp ? comp.cuenta_id : null, activo: p0.activo === false }); cerrarCapas(); aviso(p0.activo === false ? "Préstamo activado." : "Préstamo terminado: ya no pide la cuota."); await recargar(); } catch (err) { aviso(err.message, "mal"); }
        });
      },
      alGuardar: async fm => {
        const saldo = numero(fm.saldo.value), rec = fm.recibir ? fm.recibir.value : "", f0 = rec ? fm.fecha.value : "", primer = fm.primer.value, tasa = fm.tasa.value.trim() === "" ? null : numero(fm.tasa.value);
        if (saldo == null || saldo < 0 || (!p0 && !saldo)) throw new Error(clase === "me_deben" ? "Escriba cuánto le deben hoy." : "Escriba cuánto debe hoy.");
        const cambia = !p0 || !p0.al_dia || Math.abs(saldo - p0.saldo) > 0.005 || primer !== (prox || "") || tasa !== p0.tasa_anual;
        const en = f0 && f0 < hoy() ? new Date(f0 + "T23:59:59").toISOString() : new Date().toISOString();
        await D.guardarPrestamo(ambito, { ...(p0 || {}), clase: clase === "banco" ? "banco" : "persona", sentido: clase === "me_deben" ? "me_deben" : "debo", nombre: fm.nombre.value, acreedor: clase === "banco" ? fm.acreedor.value : null, monto: numero(fm.monto.value) || (p0 ? p0.monto : saldo), tasa_anual: tasa, plazo_meses: fm.plazo ? fm.plazo.value : p0.plazo_meses, cuota: numero(fm.cuota.value), primer_pago: cambia ? primer : p0.primer_pago, saldo_inicial: cambia ? saldo : p0.saldo_inicial, saldo_en: cambia ? en : p0.saldo_en, palabras: fm.palabras ? fm.palabras.value.split(",") : p0 ? p0.palabras : [], cuenta_id: fm.cuenta.value, avisos: leerAvisos(fm), fecha: f0 }, rec);
        cerrarCapas(); aviso(p0 ? "Préstamo guardado." : "Préstamo agregado."); await recargar();
      }
    });
  }

  function abonar(ambito, p, f, recargar) {
    const { modal, esc, Q, campoMonto, formatoAlSalir, numero, montoTxt, cerrarCapas, aviso } = A();
    const me = p.sentido === "me_deben", comp = f.compromisos.find(c => c.id === p.compromiso_id && c.activo !== false);
    const cuentas = f.cuentas.filter(c => c.activo !== false && c.tipo !== "socio" && (!me || c.tipo !== "tarjeta"));
    if (!cuentas.length) { aviso("Primero agregue una cuenta.", "mal"); return; }
    const op = me ? [["abono", "Me pagó"], ["mas", "Le presté más"]] : comp ? [["cuota", "La cuota"], ["extra", "Abono extra"], ...(p.clase === "persona" ? [["mas", "Me prestó más"]] : [])] : [["abono", "Le pagué"], ["mas", "Me prestó más"]];
    let k = op[0][0];
    const sugerido = () => k === "cuota" ? Math.min(p.cuota, p.tasa_anual ? p.cuota : p.saldo) : null;
    modal({
      titulo: me ? p.nombre : `Pagar ${p.nombre}`, guardarTxt: "Anotar",
      cuerpo: `<div class="fin-debe solo"><span><small>${verbo(p)} hoy</small><b class="e-cifra">${esc(Q(p.saldo))}</b></span><span class="der"><small>Después queda</small><b class="e-cifra" data-queda>—</b></span></div>
        <div class="seg ancho" role="group" aria-label="Qué anota">${op.map(([q, n]) => `<button type="button" data-ab="${q}" aria-pressed="${q === k}">${n}</button>`).join("")}</div>
        <div class="f-fila">${campoMonto("monto", "Monto", sugerido())}<label class="f-campo">Fecha<input type="date" name="fecha" value="${hoy()}" max="${hoy()}"></label></div>
        <label class="f-campo"><span data-et-c></span><select name="cuenta">${cuentas.map(c => `<option value="${c.id}" ${comp && comp.cuenta_id === c.id ? "selected" : ""}>${esc(c.nombre)}${c.moneda === "USD" ? " (US$)" : ""}</option>`).join("")}</select></label>
        <label class="f-campo">Referencia <small class="suave">opcional</small><input name="ref" autocomplete="off" placeholder="No. de boleta o transferencia"></label>`,
      alAbrir: (fm, mm) => {
        formatoAlSalir(fm);
        const pintar = () => {
          mm.querySelectorAll("[data-ab]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ab === k)));
          fm.querySelector("[data-et-c]").textContent = me === (k === "mas") ? "Sale de la cuenta" : "Entra a la cuenta";
          let n = 0; try { n = numero(fm.monto.value) || 0; } catch (e) {}
          const i = k === "cuota" && p.tasa_anual ? r2(p.saldo * p.tasa_anual / 1200) : 0;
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

  function verPrestamo(p, f) {
    const { modal, esc, Q, cerrarCapas } = A(), por = Object.fromEntries(f.cuentas.map(c => [c.id, c.nombre]));
    const antes = p.movs.filter(m => !m.baja).length;
    const mm = modal({
      titulo: p.nombre, guardarTxt: "Cerrar", soloUno: true,
      cuerpo: `<div class="fin-flujo"><div><small>${verbo(p)} hoy</small><b class="e-cifra">${esc(Q(p.saldo))}</b></div><div><small>Prestado al principio</small><b class="e-cifra">${esc(Q(p.monto))}</b></div><div><small>Pagado aquí</small><b class="e-cifra">${esc(Q(p.pagado))}</b></div><div><small>${p.interes ? "De eso, intereses (aprox.)" : "Cuota al mes"}</small><b class="e-cifra">${p.interes ? esc(Q(p.interes)) : p.cuota ? esc(Q(p.cuota)) : "—"}</b></div></div>
        ${p.movs.length ? `<div class="lista">${p.movs.map(m => `<div class="fila fin-pr ${m.baja ? "" : "fin-antes"}" style="cursor:default"><span><b>${esc(m.descripcion || "Pago")}</b><small>${esc(fCorta(m.fecha))} · ${esc(por[m.cuenta_id] || "")}${m.origen === "estado" ? " · del estado de cuenta" : ""}${m.baja ? "" : " · de antes del saldo que puso"}</small></span><span class="der"><span class="e-cifra">${m.abona ? "−" : "+"}${esc(Q(m.q))}</span></span></div>`).join("")}</div>` : `<p class="suave" style="margin:0">Todavía no hay pagos. Se anotan con «Pagar» o al clasificar el estado de cuenta.</p>`}
        ${antes ? `<p class="suave" style="margin:0;font-size:13px">Los de antes del saldo que puso no se restan otra vez.</p>` : ""}${p.interes ? `<p class="suave" style="margin:0;font-size:13px">El interés se calcula con la tasa que puso. Si el banco dice otro saldo, corríjalo con el lápiz.</p>` : ""}`,
      alGuardar: async () => cerrarCapas()
    });
    mm.classList.add("modal-ancho");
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
    if ((v = b("[data-lim]", "lim"))) { verLimite(ambito, v, f, t.closest(".fin-toca") ? hoy().slice(0, 7) : mes, recargar); return true; }
    if ((v = t.closest("[data-regla-nueva]"))) { editarRegla(ambito, null, f, recargar, { palabra: v.dataset.reglaNueva, nombre: v.dataset.nom }); return true; }
    if ((v = b("[data-regla-ed]", "reglaEd"))) { editarRegla(ambito, f.reglas.find(r => r.id === Number(v)), f, recargar); return true; }
    if (t.closest("[data-notif]")) { if (f.notif === "instalar") { if (D.pedirInstalar) D.pedirInstalar(); return true; } window.EMT_PERFIL.activarAvisos().then(() => { A().aviso("Notificaciones activadas. Le llegará una de prueba."); return recargar(); }).catch(e => A().aviso(e.message, "mal")); return true; }
    if (t.closest("[data-emp-desde]")) { fechaSA(f, recargar); return true; }
    if (t.closest("[data-nuevo-prest]")) { editarPrestamo(ambito, null, f, recargar); return true; }
    if ((v = b("[data-ed-prest]", "edPrest"))) { editarPrestamo(ambito, f.prestamos.find(p => p.id === Number(v)), f, recargar); return true; }
    if ((v = b("[data-abonar]", "abonar"))) { abonar(ambito, f.prestamos.find(p => p.id === Number(v)), f, recargar); return true; }
    if ((v = b("[data-ver-prest]", "verPrest"))) { verPrestamo(f.prestamos.find(p => p.id === Number(v)), f); return true; }
    if (t.closest("[data-emp-anotar]")) { if (f.emp) anotarEmpresa(f, recargar); else A().aviso("Para anotar en la empresa necesita permiso de sus finanzas.", "mal"); return true; }
    if (t.closest("[data-emp-ver]")) { const m = verEmpresa(f); m._abrir = id => ctx.abrirMov(id); return true; }
    if (t.closest("[data-sueltos]")) { ligarSueltos(ambito, f, recargar); return true; }
    if (t.closest("[data-viejos]")) { pasarViejos(f, recargar); return true; }
    return false;
  }
  function escribir(ev, v) {
    if (!ev.target.matches("[data-busca-regla]")) return false;
    const q = D.finPlano(ev.target.value); v.querySelectorAll("[data-regla-t]").forEach(e => { e.hidden = !!q && !e.dataset.reglaT.includes(q); });
    return true;
  }

  return { PEST, pestanas, loQueToca, limites, prestamos, resumenPrestamos, clic, escribir, abonar, editarPrestamo, datosEmpresa, campoEmp, pintarEmp, leerEmp, cambioEmp, campoPrest, campoAvisos, montarAvisos, leerAvisos };
})();
