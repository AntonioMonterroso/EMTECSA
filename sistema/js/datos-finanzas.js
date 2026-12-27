"use strict";
(() => {
  const D = window.EMT_DATOS;
  const { nube, sb } = D;
  const CLAVE = "emtecsa.sistema.finanzas";
  const TIPOS_CUENTA = { banco: "Banco", caja: "Caja chica", efectivo: "Efectivo", tarjeta: "Tarjeta de crédito" };
  const MONEDAS = { GTQ: "Quetzales", USD: "Dólares" };
  const CAT_FABRICA = {
    empresa: {
      gasto: ["Planilla y sueldos", "Alquiler", "Luz y agua", "Teléfono e internet", "Combustible", "Materiales y compras", "Herramienta y equipo", "Vehículos y mantenimiento", "Impuestos", "Comisiones del banco", "Viáticos", "Retiros del dueño", "Otros gastos"],
      ingreso: ["Cobros de obras", "Ventas de la tienda", "Préstamos recibidos", "Otros ingresos"]
    },
    personal: {
      gasto: ["Comida y supermercado", "Casa", "Luz y agua", "Teléfono e internet", "Transporte y gasolina", "Colegio y estudios", "Salud", "Ropa", "Diversión", "Ahorro", "Pagos de tarjeta", "Otros gastos"],
      ingreso: ["Sueldo", "Retiro de la empresa", "Otros ingresos"]
    }
  };
  const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
  const t = s => String(s == null ? "" : s).trim();
  const o = s => t(s) || null;
  const hoy = () => (d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10))(new Date());
  const fechaO = s => /^\d{4}-\d{2}-\d{2}$/.test(t(s)) ? t(s) : null;
  const yo = () => { const s = window.EMT_APP && window.EMT_APP.sesion(); return s ? s.perfil : null; };
  const yoId = () => { const p = yo(); return p ? String(p.id) : "local"; };

  const vacio = () => ({ v: 1, sig: 1, cuentas: [], categorias: [], movimientos: [], compromisos: [], presupuestos: [], metas: [], prestamos: [], proyectos: [], estados: [], cuotas: [], reglas: [], cambio: 7.75 });
  function leer() { try { const d = JSON.parse(localStorage.getItem(CLAVE)); if (d && d.v === 1) { d.compromisos = d.compromisos || []; d.presupuestos = d.presupuestos || []; d.metas = d.metas || []; d.prestamos = d.prestamos || []; d.proyectos = d.proyectos || []; d.estados = d.estados || []; d.cuotas = d.cuotas || []; d.reglas = d.reglas || []; return d; } } catch (e) {} return vacio(); }
  const FRECUENCIAS = { semanal: "Cada semana", quincenal: "Cada 15 días", mensual: "Cada mes", bimestral: "Cada 2 meses", trimestral: "Cada 3 meses", semestral: "Cada 6 meses", anual: "Cada año" };
  const avisosDe = c => { const l = Array.isArray(c.avisos) ? c.avisos : c.avisos ? String(c.avisos).split(",") : [c.aviso_dias == null ? 3 : c.aviso_dias]; return [...new Set(l.map(Number).filter(n => n >= 0 && n <= 60))].sort((a, b) => b - a); };
  const conAvisos = (datos, avisos) => { if (!Array.isArray(avisos)) return datos; const l = avisosDe({ avisos }); return { ...datos, avisos: l, aviso_dias: l.length ? l[0] : 0 }; };
  function siguiente(f, frec, veces) {
    const [y, m, d] = f.split("-").map(Number);
    if (frec === "semanal" || frec === "quincenal") { const x = new Date(Date.UTC(y, m - 1, d + (frec === "semanal" ? 7 : 15))); return x.toISOString().slice(0, 10); }
    const meses = ({ mensual: 1, bimestral: 2, trimestral: 3, semestral: 6, anual: 12 }[frec] || 1) * (veces || 1);
    const ult = new Date(Date.UTC(y, m - 1 + meses + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m - 1 + meses, Math.min(d, ult))).toISOString().slice(0, 10);
  }
  function escribir(d) { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { throw new Error("No se pudo guardar en este equipo. Revise el espacio libre."); } }
  async function ok(r, msg) { if (r.error) throw new Error(msg); return r.data; }
  const delAmbito = (l, ambito) => l.filter(x => x.ambito === ambito && (ambito === "empresa" || String(x.dueno) === yoId()));

  const idb = (() => {
    let a;
    const abrir = () => a || (a = new Promise((bien, mal) => { const r = indexedDB.open("emtecsa-finanzas", 1); r.onupgradeneeded = () => r.result.createObjectStore("archivos"); r.onsuccess = () => bien(r.result); r.onerror = () => mal(r.error); }));
    const tx = (modo, fn) => abrir().then(db => new Promise((bien, mal) => { const x = db.transaction("archivos", modo); const r = fn(x.objectStore("archivos")); x.oncomplete = () => bien(r && r.result); x.onerror = () => mal(x.error); }));
    return { poner: (k, v) => tx("readwrite", s => s.put(v, k)), leer: k => tx("readonly", s => s.get(k)) };
  })();

  async function achicar(file) {
    if (!/^image\/(jpeg|png|webp|heic)/.test(file.type) || !("createImageBitmap" in window)) return file;
    try {
      const img = await createImageBitmap(file);
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const b = await new Promise(ok2 => c.toBlob(ok2, "image/jpeg", 0.8));
      return b || file;
    } catch (e) { return file; }
  }

  async function sembrar(ambito) {
    const fab = CAT_FABRICA[ambito];
    const filas = [...fab.gasto.map((n, i) => ({ nombre: n, tipo: "gasto", orden: i })), ...fab.ingreso.map((n, i) => ({ nombre: n, tipo: "ingreso", orden: i }))];
    if (!nube) { const d = leer(); filas.forEach(f => d.categorias.push({ id: d.sig++, ambito, dueno: yoId(), activo: true, ...f })); escribir(d); return; }
    await ok(await sb.from("fin_categorias").insert(filas.map(f => ({ ...f, ambito }))), "No se pudieron preparar las categorías.");
  }

  function saldos(cuentas, movs) {
    const s = Object.fromEntries(cuentas.map(c => [c.id, Number(c.saldo_inicial) || 0]));
    movs.filter(m => !m.anulado).forEach(m => {
      const n = Number(m.monto) || 0;
      if (m.tipo === "ingreso") s[m.cuenta_id] = (s[m.cuenta_id] || 0) + n;
      else if (m.tipo === "gasto") s[m.cuenta_id] = (s[m.cuenta_id] || 0) - n;
      else { s[m.cuenta_id] = (s[m.cuenta_id] || 0) - n; s[m.cuenta_destino_id] = (s[m.cuenta_destino_id] || 0) + (Number(m.monto_destino) || n); }
    });
    return cuentas.map(c => ({ ...c, saldo: r2(s[c.id]) }));
  }

  const plano = s => t(s).toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  const textoBanco = m => m.origen === "estado" && m.origen_id ? String(m.origen_id).split("|").slice(2).join("|").split("#")[0] : "";
  function reglaDe(textos, reglas, tipo) {
    const ts = [].concat(textos).map(plano).filter(Boolean);
    let mejor = null, largo = 0;
    reglas.forEach(r => {
      if (r.activo === false || (tipo && r.tipo !== tipo)) return;
      (r.palabras || []).forEach(p => { const k = plano(p); if (k.length >= 3 && k.length > largo && ts.some(x => x.includes(k))) { mejor = r; largo = k.length; } });
    });
    return mejor;
  }
  function cuentaComo(m, prestPor, catNom) {
    if (m.anulado || m.tipo === "transferencia") return null;
    if (m.tipo === "gasto") {
      if (m.empresa) return m.empresa === "pago" ? "gasto" : null;
      const p = m.prestamo_id && prestPor[m.prestamo_id];
      return p && p.sentido === "me_deben" ? null : "gasto";
    }
    return m.empresa || m.prestamo_id || m.origen === "prestamo" || catNom[m.categoria_id] === "Préstamos recibidos" ? null : "ingreso";
  }
  const fechaLocal = iso => { const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const entreDias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const mesAntes = f => { const [y, m, d] = f.split("-").map(Number), ult = new Date(Date.UTC(y, m - 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 2, Math.min(d, ult))).toISOString().slice(0, 10); };
  const esDelPrestamo = (m, p) => m.prestamo_id === p.id || (m.origen === "compromiso" && p.compromiso_id && String(m.origen_id).startsWith(p.compromiso_id + ":"));
  const esCuotaDe = (m, cuota) => m.origen === "compromiso" || (m.origen !== "abono" && cuota > 0 && m.monto >= cuota * 0.9 && m.monto <= cuota * 1.5);
  const entreMeses = (a, b) => { const [y, m] = String(a).split("-").map(Number), [z, n] = String(b).split("-").map(Number); return (z - y) * 12 + n - m; };
  const saldoTras = (monto, tasa, cuota, n) => { const r = tasa / 1200; return r ? monto * Math.pow(1 + r, n) - cuota * (Math.pow(1 + r, n) - 1) / r : monto - cuota * n; };
  function tasaDe(monto, saldo, cuota, n) {
    if (saldoTras(monto, 0, cuota, n) > saldo + cuota * 0.5) return null;
    let a = 0, b = 100;
    if (saldoTras(monto, 0, cuota, n) >= saldo) return 0;
    if (saldoTras(monto, b, cuota, n) < saldo) return null;
    for (let k = 0; k < 60; k++) { const c = (a + b) / 2; if (saldoTras(monto, c, cuota, n) < saldo) a = c; else b = c; }
    return r2(b);
  }
  function planPrestamo(saldo, tasa, cuota) {
    const r = (tasa || 0) / 1200; if (!(saldo > 0) || !(cuota > saldo * r)) return null;
    let s = saldo, n = 0, i = 0;
    while (s > cuota * 0.001 && n < 900) { const x = s * r; i += x; s += x - cuota; n++; }
    return { n, i: r2(i) };
  }
  function historiaPrestamo({ monto, saldo, cuota, tasa, inicio, proxima }) {
    const ini = fechaO(inicio), prox = fechaO(proxima), c = Number(cuota) || 0, t0 = tasa == null || tasa === "" ? null : Number(tasa);
    const antes = ini && prox && c > 0 ? Math.max(0, entreMeses(ini, prox) - 1) : 0, sabe = monto > saldo + 0.005;
    const x = { antes, sabe, primera: antes ? siguiente(prox, "mensual", -antes) : null, tasa: t0, calculada: false, noCuadra: false, monto: sabe ? Number(monto) : null, estimado: false };
    if (antes && sabe && t0 == null) { x.tasa = tasaDe(Number(monto), saldo, c, antes); x.calculada = x.tasa != null; x.noCuadra = x.tasa == null; }
    if (antes && !sabe && t0 != null) { const r = t0 / 1200, z = Math.pow(1 + r, antes); x.monto = r2(r ? (saldo + c * (z - 1) / r) / z : saldo + c * antes); x.estimado = true; }
    x.pagado = r2(c * antes);
    x.interes = antes && x.monto != null && !x.noCuadra ? r2(Math.max(0, x.pagado - (x.monto - saldo))) : null;
    return x;
  }
  function interesA(saldo, tasa, desde, fecha) {
    if (!(tasa > 0) || !desde || !fecha) return 0;
    const d = Math.max(0, entreDias(desde, fecha));
    return r2(saldo * tasa / 1200 * (d >= 26 && d <= 35 ? 1 : d / 30.4167));
  }
  function calcPrestamo(p, movs, monDe, cambio) {
    const debo = p.sentido !== "me_deben", monto = Number(p.monto), cuota = p.cuota == null ? null : Number(p.cuota), tasa = p.tasa_anual == null ? null : Number(p.tasa_anual);
    const base = p.saldo_en ? Number(p.saldo_inicial) : monto, desde = p.saldo_en ? fechaLocal(p.saldo_en) : null, seg = p.saldo_en ? Date.parse(p.saldo_en) : 0;
    const l = movs.filter(m => !m.anulado && m.tipo !== "transferencia" && esDelPrestamo(m, p)).map(m => ({ ...m, q: enQ(Number(m.monto), monDe[m.cuenta_id], cambio), abona: m.tipo === (debo ? "gasto" : "ingreso") })).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)) || a.id - b.id);
    l.forEach(m => { m.baja = m.origen !== "prestamo" && (!desde || m.fecha > desde || (m.fecha === desde && (m.abona || m.origen === "mas") && Date.parse(m.creado) >= seg)); });
    const prox0 = fechaO(p.primer_pago);
    let ult = prox0 ? mesAntes(prox0) : desde;
    if (desde && (!ult || desde < ult)) ult = desde;
    let saldo = base, interes = 0, n = 0;
    l.filter(m => m.baja).forEach(m => {
      if (!m.abona) { saldo += m.q; return; }
      const i = Math.min(interesA(saldo, tasa, ult, m.fecha), m.q); m.int = r2(i); interes += i; saldo -= m.q - i; ult = m.fecha;
      if (esCuotaDe({ ...m, monto: m.q }, cuota)) n++;
    });
    saldo = r2(Math.max(0, saldo)); if (saldo < 0.02) saldo = 0;
    let proxima = prox0; for (let k = 0; k < n && proxima; k++) proxima = siguiente(prox0, "mensual", k + 1);
    const r = (tasa || 0) / 1200;
    let faltan = null;
    if (cuota > 0 && saldo > 0) { if (!r) faltan = Math.ceil(saldo / cuota - 0.001); else if (cuota > saldo * r) faltan = Math.ceil(-Math.log(1 - saldo * r / cuota) / Math.log(1 + r) - 0.001); }
    const abonos = l.filter(m => m.abona && m.origen !== "prestamo");
    const tope = Math.max(monto, base), h = historiaPrestamo({ monto, saldo: base, cuota, tasa, inicio: p.inicio, proxima: p.primer_pago });
    const lleva = p.inicio && cuota > 0 && p.primer_pago ? h.antes + n : null, original = h.monto != null ? h.monto : h.antes ? null : tope;
    const bajados = r2(l.filter(m => m.baja && m.abona).reduce((s, m) => s + m.q, 0));
    const hist = { inicio: fechaO(p.inicio), lleva, primera: h.primera, original, original_estimado: h.estimado, tasa_calculada: h.calculada ? h.tasa : null, no_cuadra: h.noCuadra, pagado_total: h.antes ? r2(h.pagado + bajados) : original != null ? r2(Math.max(0, original - saldo) + interes) : null, interes_total: h.antes ? h.interes == null ? null : r2(h.interes + interes) : r2(interes) };
    const avance = original > 0 ? 1 - saldo / original : lleva && faltan ? lleva / (lleva + faltan) : 0;
    return { ...p, ...hist, clase: p.clase || "banco", sentido: p.sentido || "debo", palabras: p.palabras || [], monto, cuota, tasa_anual: tasa, saldo, interes: r2(interes), pagado: r2(abonos.reduce((s, m) => s + m.q, 0)), cuotas_pagadas: n, faltan, proxima: saldo > 0 ? proxima : null, movs: l.filter(m => m.origen !== "prestamo").reverse(), avance: Math.max(0, Math.min(1, avance)), al_dia: !!p.saldo_en, interes_desde: ult };
  }
  function cuentaConEmpresa(movs, monDe, cambio, desde) {
    const l = movs.filter(m => !m.anulado && m.empresa).map(m => ({ ...m, q: enQ(Number(m.monto), monDe[m.cuenta_id], cambio) }));
    const s = k => l.filter(m => k.includes(m.empresa)).reduce((a, m) => a + m.q, 0);
    const conDeuda = k => l.filter(m => m.empresa === k && desde && m.fecha >= desde).reduce((a, m) => a + m.q, 0), mes = hoy().slice(0, 7), delMes = k => r2(l.filter(m => m.empresa === k && String(m.fecha).slice(0, 7) === mes).reduce((a, m) => a + m.q, 0));
    let meDebe = r2(conDeuda("gasto") + s(["presto"]) - s(["cobro"])), leDebo = r2(conDeuda("ingreso") + s(["recibo"]) - s(["pago"]));
    const neto = r2(meDebe - leDebo); meDebe = Math.max(0, neto); leDebo = Math.max(0, -neto);
    return { meDebe, leDebo, movs: l, desde: desde || null, entroMes: delMes("ingreso"), salioMes: delMes("gasto"), entro: r2(s(["ingreso"])), salio: r2(s(["gasto"])) };
  }

  async function finanzas(ambito) {
    let cuentas, categorias, movimientos, cambio, compromisos, presupuestos, metas, prestamos, reglas = [], socio = null;
    if (!nube) {
      let d = leer();
      if (!delAmbito(d.categorias, ambito).length) { await sembrar(ambito); d = leer(); }
      cuentas = delAmbito(d.cuentas, ambito); categorias = delAmbito(d.categorias, ambito); movimientos = delAmbito(d.movimientos, ambito); cambio = Number(d.cambio) || 7.75; compromisos = delAmbito(d.compromisos, ambito); presupuestos = delAmbito(d.presupuestos, ambito); metas = delAmbito(d.metas, ambito); prestamos = delAmbito(d.prestamos, ambito); reglas = delAmbito(d.reglas, ambito);
    } else {
      const uid = await D.miId();
      const filtro = q => ambito === "personal" ? q.eq("ambito", "personal").eq("dueno", uid) : q.eq("ambito", "empresa");
      const leerCat = () => filtro(sb.from("fin_categorias").select("*")).order("orden").then(r => ok(r, "No se pudieron leer las categorías."));
      const [cat0, soc, cu, mv, aj, cm, pr, mt, pt, rg] = await Promise.all([
        leerCat(),
        ambito === "personal" ? socioMio() : null,
        filtro(sb.from("fin_cuentas").select("*")).order("orden").order("id").then(r => ok(r, "No se pudieron leer las cuentas.")),
        filtro(sb.from("fin_movimientos").select("*")).order("fecha", { ascending: false }).order("id", { ascending: false }).limit(5000).then(r => ok(r, "No se pudieron leer los movimientos.")),
        sb.from("ajustes").select("valor").eq("clave", "tipo_cambio").maybeSingle(),
        filtro(sb.from("fin_compromisos").select("*")).order("proximo"),
        filtro(sb.from("fin_presupuestos").select("*")),
        filtro(sb.from("fin_metas").select("*")).order("id"),
        filtro(sb.from("fin_prestamos").select("*")).order("id"),
        ambito === "personal" ? filtro(sb.from("fin_reglas").select("*")).order("id") : { data: [] }
      ]);
      let cat = cat0;
      if (!cat.length) { await sembrar(ambito); cat = await leerCat(); }
      socio = soc;
      reglas = rg.error ? [] : rg.data;
      presupuestos = pr.error ? [] : pr.data; metas = mt.error ? [] : mt.data; prestamos = pt.error ? [] : pt.data;
      cuentas = cu; categorias = cat; movimientos = mv; cambio = Number(aj.data && aj.data.valor && aj.data.valor.usd) || 7.75; compromisos = cm.error ? [] : cm.data;
    }
    const num = m => ({ ...m, monto: Number(m.monto), monto_destino: m.monto_destino == null ? null : Number(m.monto_destino) });
    movimientos = movimientos.map(num).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || b.id - a.id);
    cuentas = saldos(cuentas.map(c => ({ ...c, saldo_inicial: Number(c.saldo_inicial) })), movimientos);
    compromisos = compromisos.map(c => ({ ...c, monto: c.monto == null ? null : Number(c.monto) })).sort((a, b) => String(a.proximo).localeCompare(String(b.proximo)));
    presupuestos = presupuestos.map(p => ({ ...p, monto: Number(p.monto) }));
    metas = metas.map(m => { const ap = (m.aportes || []).map(a => ({ ...a, monto: Number(a.monto) })); return { ...m, objetivo: Number(m.objetivo), aportes: ap, ahorrado: r2(ap.reduce((s, a) => s + a.monto, 0)) }; });
    const monDe = Object.fromEntries(cuentas.map(c => [c.id, c.moneda])), catNom = Object.fromEntries(categorias.map(c => [c.id, c.nombre]));
    prestamos = prestamos.map(p => calcPrestamo(p, movimientos, monDe, cambio));
    reglas = reglas.map(r => ({ ...r, limite: r.limite == null ? null : Number(r.limite), palabras: r.palabras || [] }));
    const prestPor = Object.fromEntries(prestamos.map(p => [p.id, p]));
    movimientos.forEach(m => {
      m.cuenta = cuentaComo(m, prestPor, catNom);
      const rg = m.cuenta === "gasto" && reglas.length ? reglaDe([m.descripcion, textoBanco(m)], reglas, "gasto") : null;
      m.regla_id = rg ? rg.id : null;
    });
    const conEmpresa = ambito === "personal" ? cuentaConEmpresa(movimientos, monDe, cambio, fechaO(((nube ? socio : await socioMio()) || {}).deuda_desde)) : null;
    return { reglas, conEmpresa, prestamos, presupuestos, metas, compromisos, cuentas, categorias: categorias.sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, "es")), movimientos, cambio };
  }

  const enQ = (monto, moneda, cambio) => moneda === "USD" ? r2(monto * cambio) : r2(monto);

  async function guardarCuentaFin(ambito, c) {
    const datos = { nombre: t(c.nombre), tipo: TIPOS_CUENTA[c.tipo] ? c.tipo : "banco", banco: o(c.banco), numero: o(c.numero), moneda: MONEDAS[c.moneda] ? c.moneda : "GTQ", saldo_inicial: r2(c.saldo_inicial), fecha_inicial: fechaO(c.fecha_inicial) || hoy(), activo: c.activo !== false };
    if (c.limite !== undefined) datos.limite = c.limite == null || c.limite === "" ? null : r2(c.limite);
    if (c.dia_corte !== undefined) datos.dia_corte = Number(c.dia_corte) >= 1 && Number(c.dia_corte) <= 31 ? Number(c.dia_corte) : null;
    if (c.dia_pago !== undefined) datos.dia_pago = Number(c.dia_pago) >= 1 && Number(c.dia_pago) <= 31 ? Number(c.dia_pago) : null;
    if (!datos.nombre) throw new Error("Escriba el nombre de la cuenta.");
    if (!nube) {
      const d = leer();
      if (c.id) Object.assign(d.cuentas.find(x => x.id === c.id), datos);
      else { const mismas = delAmbito(d.cuentas, ambito); d.cuentas.push({ id: d.sig++, ambito, dueno: yoId(), orden: mismas.length, creado: new Date().toISOString(), ...datos }); }
      escribir(d); return;
    }
    if (c.id) await ok(await sb.from("fin_cuentas").update(datos).eq("id", c.id), "No se pudo guardar la cuenta.");
    else await ok(await sb.from("fin_cuentas").insert({ ...datos, ambito }), "No se pudo guardar la cuenta.");
  }

  async function guardarCategoriaFin(ambito, c) {
    const datos = { nombre: t(c.nombre), tipo: c.tipo === "ingreso" ? "ingreso" : "gasto", activo: c.activo !== false };
    if (!datos.nombre) throw new Error("Escriba el nombre de la categoría.");
    if (!nube) {
      const d = leer();
      if (delAmbito(d.categorias, ambito).some(x => x.id !== c.id && x.tipo === datos.tipo && x.nombre.toLowerCase() === datos.nombre.toLowerCase())) throw new Error("Ya hay una categoría con ese nombre.");
      if (c.id) { Object.assign(d.categorias.find(x => x.id === c.id), datos); escribir(d); return c.id; }
      const id = d.sig++; d.categorias.push({ id, ambito, dueno: yoId(), orden: 99, ...datos }); escribir(d); return id;
    }
    if (c.id) { await ok(await sb.from("fin_categorias").update(datos).eq("id", c.id), "No se pudo guardar la categoría."); return c.id; }
    const r = await ok(await sb.from("fin_categorias").insert({ ...datos, ambito, orden: 99 }).select("id").single(), "No se pudo guardar la categoría.");
    return r.id;
  }

  async function subirFoto(ambito, file) {
    if (!file) return null;
    if (file.size > 12e6) throw new Error("La foto pesa mucho. Use una de menos de 12 MB.");
    const b = await achicar(file);
    const ext = /pdf/.test(b.type) ? "pdf" : "jpg";
    const ref = `${ambito}/${ambito === "personal" ? yoId() : "emtecsa"}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    if (!nube) { await idb.poner(ref, b); return ref; }
    await ok(await sb.storage.from("finanzas").upload(ref, b, { contentType: b.type || "image/jpeg" }), "No se pudo subir la foto del recibo.");
    return ref;
  }
  const urls = {};
  async function fotoFin(ref) {
    if (!ref) return null;
    if (urls[ref]) return urls[ref];
    let b = null;
    if (!nube) b = await idb.leer(ref).catch(() => null);
    else { const r = await sb.storage.from("finanzas").download(ref); b = r.error ? null : r.data; }
    if (!b) return null;
    return (urls[ref] = URL.createObjectURL(b));
  }

  async function guardarMovimientoFin(ambito, m, archivo) {
    const tipo = ["ingreso", "gasto", "transferencia"].includes(m.tipo) ? m.tipo : "gasto";
    const datos = { tipo, fecha: fechaO(m.fecha) || hoy(), monto: r2(m.monto), cuenta_id: Number(m.cuenta_id) || null, cuenta_destino_id: tipo === "transferencia" ? Number(m.cuenta_destino_id) || null : null, monto_destino: tipo === "transferencia" && m.monto_destino ? r2(m.monto_destino) : null, categoria_id: tipo === "transferencia" ? null : Number(m.categoria_id) || null, proyecto_id: Number(m.proyecto_id) || null, descripcion: o(m.descripcion), referencia: o(m.referencia), origen: m.origen || null, origen_id: m.origen_id == null ? null : String(m.origen_id) };
    if (!(datos.monto > 0)) throw new Error("Escriba el monto.");
    if (!datos.cuenta_id) throw new Error("Escoja la cuenta.");
    if (tipo === "transferencia" && !datos.cuenta_destino_id) throw new Error("Escoja a qué cuenta pasa el dinero.");
    if (tipo === "transferencia" && datos.cuenta_destino_id === datos.cuenta_id) throw new Error("La cuenta de destino tiene que ser otra.");
    const antes = m.id ? await movPorId(m.id) : null;
    const extras = { prestamo_id: tipo === "transferencia" ? null : Number(m.prestamo_id) || null, empresa: tipo !== "transferencia" && ambito === "personal" && EMPRESA[m.empresa] ? m.empresa : null, motivo: o(m.motivo) };
    if (extras.empresa && EMPRESA[extras.empresa].tipo !== tipo) throw new Error("Revise si el dinero entró o salió.");
    if (extras.empresa && EMPRESA[extras.empresa].sinCuenta && !extras.motivo) throw new Error(extras.empresa === "gasto" ? "Escriba para qué fue el gasto de la empresa." : "Escriba de quién o de qué es el ingreso de la empresa.");
    Object.keys(extras).forEach(k => { if (extras[k] != null || (antes && antes[k] != null)) datos[k] = extras[k]; });
    const vincula = ambito === "personal" && datos.origen !== "retiro" && (extras.empresa || (antes && antes.empresa));
    if (vincula && extras.empresa && !EMPRESA[extras.empresa].sinCuenta && !(m.emp && m.emp.cuenta_id) && !(antes && antes.empresa === extras.empresa)) throw new Error("Escoja la cuenta de la empresa.");
    const foto = archivo ? await subirFoto(extras.empresa && EMPRESA[extras.empresa].sinCuenta ? "empresa" : ambito, archivo) : (m.foto || null);
    datos.foto = foto;
    const id = await escribirMov(ambito, m, datos);
    if (vincula) {
      try { await espejo({ ...datos, id, empresa: extras.empresa }, { ...(m.emp || {}), nuevo: !antes || antes.empresa !== extras.empresa }); }
      catch (err) { if (!m.id) await anularMovimientoFin(id, "No se pudo anotar en la empresa").catch(() => {}); throw err; }
    }
    const toca = [...new Set([datos.prestamo_id, antes && antes.prestamo_id].filter(Boolean))];
    for (const pid of toca) await sincPrestamo(ambito, pid, !m.id ? { ...datos, id } : null);
    return id;
  }

  async function escribirMov(ambito, m, datos) {
    if (!nube) {
      const d = leer();
      if (m.id) Object.assign(d.movimientos.find(x => x.id === m.id), datos);
      else { const id = d.sig++; d.movimientos.push({ id, ambito, dueno: yoId(), anulado: false, motivo_anulado: null, creado: new Date().toISOString(), ...datos }); escribir(d); return id; }
      escribir(d); return m.id;
    }
    if (m.id) { await ok(await sb.from("fin_movimientos").update(datos).eq("id", m.id), "No se pudo guardar el movimiento."); return m.id; }
    const r = await ok(await sb.from("fin_movimientos").insert({ ...datos, ambito }).select("id").single(), "No se pudo guardar el movimiento.");
    return r.id;
  }

  async function anularMovimientoFin(id, motivo) {
    const cambios = { anulado: true, motivo_anulado: o(motivo) || "Sin motivo" }, m = await movPorId(id);
    if (!nube) { const d = leer(); Object.assign(d.movimientos.find(x => x.id === id), cambios); escribir(d); }
    else await ok(await sb.from("fin_movimientos").update(cambios).eq("id", id), "No se pudo anular el movimiento.");
    if (m && m.empresa && m.origen !== "retiro") await anularPorOrigen("socio", "P-" + id, cambios.motivo_anulado);
    if (m && m.prestamo_id) await sincPrestamo(m.ambito, m.prestamo_id, null);
  }

  const EMPRESA = {
    gasto: { tipo: "gasto", n: "Gasto o compra de la empresa", sinCuenta: true },
    ingreso: { tipo: "ingreso", n: "Cobro o ingreso de la empresa", sinCuenta: true },
    presto: { tipo: "gasto", n: "Le presté a la empresa" },
    pago: { tipo: "gasto", n: "Le pagué a la empresa lo que me prestó" },
    cobro: { tipo: "ingreso", n: "La empresa me devolvió" },
    recibo: { tipo: "ingreso", n: "La empresa me prestó" }
  };
  async function movPorId(id) {
    if (!nube) { const m = leer().movimientos.find(x => x.id === Number(id)); return m ? { ...m } : null; }
    const r = await sb.from("fin_movimientos").select("*").eq("id", id).maybeSingle();
    return r.error ? null : r.data;
  }
  async function cuentasTodas(ambito) {
    if (!nube) return delAmbito(leer().cuentas, ambito);
    const r = await filtroA(sb.from("fin_cuentas").select("*"), ambito, await uidActual());
    return r.error ? [] : r.data;
  }
  async function tipoCambio() {
    if (!nube) return Number(leer().cambio) || 7.75;
    const r = await sb.from("ajustes").select("valor").eq("clave", "tipo_cambio").maybeSingle();
    return Number(r.data && r.data.valor && r.data.valor.usd) || 7.75;
  }
  async function socioMio() {
    const uid = await uidActual();
    if (!nube) return leer().cuentas.find(c => c.ambito === "empresa" && c.tipo === "socio" && String(c.dueno) === String(uid)) || null;
    const r = await sb.from("fin_cuentas").select("*").eq("ambito", "empresa").eq("tipo", "socio").eq("dueno", uid).limit(1);
    return r.error ? null : r.data[0] || null;
  }
  async function guardarDeudaDesde(fecha) {
    const c = await cuentaSocio(), deuda_desde = fechaO(fecha);
    if (!nube) { const d = leer(); d.cuentas.find(x => x.id === c.id).deuda_desde = deuda_desde; escribir(d); return; }
    await ok(await sb.from("fin_cuentas").update({ deuda_desde }).eq("id", c.id), "No se pudo guardar la fecha.");
  }
  async function cuentaSocio() {
    const p = yo();
    if (!D.puede(p, "verFinanzas")) throw new Error("Para anotarlo en la empresa necesita permiso de Finanzas de la empresa.");
    const ya = await socioMio();
    if (ya) return ya;
    const datos = { nombre: "Cuenta personal de " + (t(p && p.nombre) || "el dueño").slice(0, 55), tipo: "socio", banco: null, numero: null, moneda: "GTQ", saldo_inicial: 0, fecha_inicial: hoy(), activo: true };
    if (!nube) { const d = leer(), c = { id: d.sig++, ambito: "empresa", dueno: yoId(), orden: 99, creado: new Date().toISOString(), ...datos }; d.cuentas.push(c); escribir(d); return c; }
    return ok(await sb.from("fin_cuentas").insert({ ...datos, ambito: "empresa", orden: 99 }).select("*").single(), "No se pudo abrir la cuenta entre la empresa y usted.");
  }
  const convertir = (n, de, a, cambio) => de === a ? r2(n) : de === "USD" ? r2(n * cambio) : r2(n / cambio);
  async function espejo(m, emp) {
    const oid = "P-" + m.id, ya = (await porOrigen("socio", oid))[0] || null;
    if (m.empresa === "ingreso" && (emp.sinEspejo || (emp.sinEspejo === undefined && !emp.nuevo && !ya))) { if (ya) await anularMovimientoFin(ya.id, "Ya estaba anotado en Cobros"); return; }
    if (!m.empresa) { if (ya) await anularMovimientoFin(ya.id, "Ya no es de la empresa"); return; }
    const [socio, propias, deEmp, cambio] = [await cuentaSocio(), await cuentasTodas("personal"), await cuentasTodas("empresa"), await tipoCambio()];
    const mon = (propias.find(c => c.id === m.cuenta_id) || {}).moneda || "GTQ", q = convertir(m.monto, mon, "GTQ", cambio), def = EMPRESA[m.empresa];
    const nombre = t((yo() || {}).nombre);
    let datos;
    if (def.sinCuenta) datos = { tipo: def.tipo, cuenta_id: socio.id, monto: q, categoria_id: emp.categoria_id !== undefined ? emp.categoria_id : ya && ya.categoria_id, descripcion: `${m.motivo}${nombre ? (def.tipo === "gasto" ? " · lo pagó " : " · entró a la cuenta de ") + nombre : ""}`.slice(0, 300), foto: m.foto && String(m.foto).startsWith("personal/") ? (ya && ya.foto) || await copiarFoto(m.foto) : m.foto };
    else {
      const sale = def.tipo === "ingreso", otraId = Number(emp.cuenta_id) || (ya && (ya.cuenta_id === socio.id ? ya.cuenta_destino_id : ya.cuenta_id)), otra = deEmp.find(c => c.id === otraId);
      if (!otra) throw new Error("Escoja la cuenta de la empresa.");
      const enOtra = convertir(q, "GTQ", otra.moneda, cambio), dist = otra.moneda !== "GTQ";
      const d2 = { presto: "Préstamo del dueño a la empresa", pago: "El dueño pagó lo que debía", cobro: "Se le devolvió al dueño", recibo: "Préstamo de la empresa al dueño" }[m.empresa] + (m.motivo ? " · " + m.motivo : "");
      datos = sale ? { tipo: "transferencia", cuenta_id: otra.id, cuenta_destino_id: socio.id, monto: enOtra, monto_destino: dist ? q : null, descripcion: d2.slice(0, 300) } : { tipo: "transferencia", cuenta_id: socio.id, cuenta_destino_id: otra.id, monto: q, monto_destino: dist ? enOtra : null, descripcion: d2.slice(0, 300) };
    }
    await guardarMovimientoFin("empresa", { ...datos, id: ya ? ya.id : undefined, fecha: m.fecha, referencia: m.referencia, origen: "socio", origen_id: oid }, null);
  }
  async function copiarFoto(ref) {
    let b = null;
    if (!nube) b = await idb.leer(ref).catch(() => null);
    else { const r = await sb.storage.from("finanzas").download(ref); b = r.error ? null : r.data; }
    return b ? subirFoto("empresa", b).catch(() => null) : null;
  }
  async function pasarRetiroAPrestamo(m) {
    const socio = await cuentaSocio(), otro = (await porOrigen("retiro", m.origen_id)).find(x => x.ambito === "empresa");
    if (otro && otro.tipo === "gasto") {
      const [deEmp, cambio] = [await cuentasTodas("empresa"), await tipoCambio()], c = deEmp.find(z => z.id === otro.cuenta_id) || {};
      await escribirMov("empresa", { id: otro.id }, { tipo: "transferencia", categoria_id: null, cuenta_destino_id: socio.id, monto_destino: c.moneda === "USD" ? convertir(Number(otro.monto), "USD", "GTQ", cambio) : null });
    }
    await escribirMov("personal", { id: m.id }, { empresa: "recibo", categoria_id: null });
  }
  async function prestarDeEmpresa(p) {
    const socio = await cuentaSocio(), cambio = await tipoCambio(), oid = "R-" + Date.now().toString(36), nota = t(p.nota) ? " · " + t(p.nota) : "";
    await guardarMovimientoFin("empresa", { tipo: "transferencia", cuenta_id: p.de.id, cuenta_destino_id: socio.id, monto: p.monto, monto_destino: p.de.moneda === "USD" ? convertir(p.monto, "USD", "GTQ", cambio) : null, fecha: p.fecha, descripcion: "Préstamo de la empresa al dueño" + nota, origen: "retiro", origen_id: oid }, null);
    try { await guardarMovimientoFin("personal", { tipo: "ingreso", cuenta_id: p.a.id, monto: p.monto_a, fecha: p.fecha, empresa: "recibo", descripcion: "Préstamo de la empresa" + nota, origen: "retiro", origen_id: oid }, null); }
    catch (err) { await anularPorOrigen("retiro", oid, "No se pudo anotar en lo personal").catch(() => {}); throw err; }
  }

  async function sincPrestamo(ambito, pid, nuevo) {
    let p, comp, movs, cuentas;
    if (!nube) {
      const d = leer(); p = d.prestamos.find(x => x.id === Number(pid)); if (!p || !p.compromiso_id) return;
      comp = d.compromisos.find(x => x.id === p.compromiso_id); movs = d.movimientos.filter(m => esDelPrestamo(m, p)); cuentas = d.cuentas;
    } else {
      const r = await sb.from("fin_prestamos").select("*").eq("id", pid).maybeSingle(); p = r.data; if (!p || !p.compromiso_id) return;
      const [c, a, b, cu] = await Promise.all([sb.from("fin_compromisos").select("*").eq("id", p.compromiso_id).maybeSingle(), sb.from("fin_movimientos").select("*").eq("prestamo_id", p.id).eq("anulado", false), sb.from("fin_movimientos").select("*").eq("origen", "compromiso").like("origen_id", p.compromiso_id + ":%").eq("anulado", false), sb.from("fin_cuentas").select("id, moneda").eq("ambito", ambito)]);
      if (c.error || a.error || b.error) return;
      comp = c.data; movs = Object.values(Object.fromEntries([...(a.data || []), ...(b.data || [])].map(m => [m.id, m]))); cuentas = cu.data || [];
    }
    if (!comp) return;
    const x = calcPrestamo(p, movs, Object.fromEntries(cuentas.map(c => [c.id, c.moneda])), await tipoCambio());
    const cambios = { activo: p.activo !== false && x.saldo > 0 };
    if (p.saldo_en) { if (x.proxima) cambios.proximo = x.proxima; }
    else if (nuevo && esCuotaDe(nuevo, x.cuota)) cambios.proximo = siguiente(comp.proximo, "mensual");
    if (!nube) { const d = leer(); Object.assign(d.compromisos.find(z => z.id === comp.id), cambios); escribir(d); return; }
    await ok(await sb.from("fin_compromisos").update(cambios).eq("id", comp.id), "Se anotó, pero no se pudo mover la fecha de la próxima cuota.");
  }
  async function prestamoDeCompromiso(cid) {
    if (!nube) return leer().prestamos.find(x => x.compromiso_id === cid) || null;
    const r = await sb.from("fin_prestamos").select("*").eq("compromiso_id", cid).maybeSingle();
    return r.error ? null : r.data;
  }
  async function ligarPagoPrestamo(ambito, m, prestamo) {
    const cat = prestamo.sentido === "me_deben" ? null : await categoriaCuotas(ambito);
    await guardarMovimientoFin(ambito, { ...m, tipo: m.tipo === "transferencia" ? "gasto" : m.tipo, categoria_id: m.tipo === "ingreso" ? null : cat, prestamo_id: prestamo.id }, null);
  }

  async function guardarRegla(ambito, r) {
    const palabras = [...new Set([].concat(r.palabras || []).map(t).filter(Boolean))].slice(0, 20);
    const datos = { nombre: t(r.nombre), tipo: ["gasto", "ingreso", "empresa"].includes(r.tipo) ? r.tipo : "gasto", palabras, categoria_id: r.tipo === "empresa" ? null : Number(r.categoria_id) || null, categoria_empresa: r.tipo === "empresa" ? o(r.categoria_empresa) : null, limite: r.tipo === "gasto" && r.limite > 0 ? r2(r.limite) : null, activo: r.activo !== false };
    if (!datos.nombre) throw new Error("Escriba el nombre. Por ejemplo: PedidosYa.");
    if (!palabras.length) throw new Error("Escriba al menos una palabra clave.");
    if (palabras.some(p => plano(p).length < 3)) throw new Error("Cada palabra clave necesita por lo menos 3 letras o números.");
    if (!nube) { const d = leer(); if (r.id) { Object.assign(d.reglas.find(x => x.id === r.id), datos); escribir(d); return r.id; } const id = d.sig++; d.reglas.push({ id, ambito, dueno: yoId(), creado: new Date().toISOString(), ...datos }); escribir(d); return id; }
    if (r.id) { await ok(await sb.from("fin_reglas").update(datos).eq("id", r.id), "No se pudieron guardar las palabras clave."); return r.id; }
    return (await ok(await sb.from("fin_reglas").insert({ ...datos, ambito }).select("id").single(), "No se pudieron guardar las palabras clave.")).id;
  }
  async function quitarRegla(id) {
    if (!nube) { const d = leer(); d.reglas = d.reglas.filter(x => x.id !== id); escribir(d); return; }
    await ok(await sb.from("fin_reglas").delete().eq("id", id), "No se pudieron quitar las palabras clave.");
  }
  async function guardarCategoriaDe(ids, categoria_id) {
    if (!ids.length) return;
    if (!nube) { const d = leer(); d.movimientos.forEach(m => { if (ids.includes(m.id)) m.categoria_id = categoria_id; }); escribir(d); return; }
    await ok(await sb.from("fin_movimientos").update({ categoria_id }).in("id", ids), "No se pudo poner la categoría.");
  }
  async function categoriasFin(ambito) {
    if (!nube) { if (!delAmbito(leer().categorias, ambito).length) await sembrar(ambito); return delAmbito(leer().categorias, ambito).filter(c => c.activo !== false); }
    const r = await filtroA(sb.from("fin_categorias").select("*"), ambito, await uidActual()).order("orden");
    return r.error ? [] : r.data.filter(c => c.activo !== false);
  }

  async function guardarTipoCambio(n) {
    const v = r2(n);
    if (!(v > 0 && v < 100)) throw new Error("Revise el tipo de cambio.");
    if (!nube) { const d = leer(); d.cambio = v; escribir(d); return; }
    await ok(await sb.from("ajustes").upsert({ clave: "tipo_cambio", valor: { usd: v } }, { onConflict: "clave" }), "No se pudo guardar el tipo de cambio. Solo lo cambia quien edita los datos de la empresa.");
  }

  async function guardarPresupuestos(ambito, lista) {
    const limpia = lista.map(x => ({ categoria_id: Number(x.categoria_id), monto: x.monto == null || x.monto === "" ? null : r2(x.monto) }));
    if (limpia.some(x => x.monto != null && x.monto < 0)) throw new Error("El presupuesto no puede ser negativo.");
    if (!nube) {
      const d = leer();
      limpia.forEach(x => { const i = d.presupuestos.findIndex(p => p.categoria_id === x.categoria_id); if (!(x.monto > 0)) { if (i >= 0) d.presupuestos.splice(i, 1); } else if (i >= 0) d.presupuestos[i].monto = x.monto; else d.presupuestos.push({ id: d.sig++, ambito, dueno: yoId(), ...x }); });
      escribir(d); return;
    }
    const quitar = limpia.filter(x => !(x.monto > 0)).map(x => x.categoria_id), poner = limpia.filter(x => x.monto > 0);
    if (quitar.length) await ok(await sb.from("fin_presupuestos").delete().in("categoria_id", quitar), "No se pudo guardar el presupuesto.");
    if (poner.length) await ok(await sb.from("fin_presupuestos").upsert(poner.map(x => ({ ...x, ambito })), { onConflict: "categoria_id" }), "No se pudo guardar el presupuesto.");
  }

  async function guardarMeta(ambito, m) {
    const datos = { nombre: t(m.nombre), objetivo: r2(m.objetivo), para: fechaO(m.para), activo: m.activo !== false, aportes: m.aportes || [] };
    if (!datos.nombre) throw new Error("Escriba el nombre de la meta.");
    if (!(datos.objetivo > 0)) throw new Error("Escriba cuánto quiere juntar.");
    if (!nube) { const d = leer(); if (m.id) Object.assign(d.metas.find(x => x.id === m.id), datos); else d.metas.push({ id: d.sig++, ambito, dueno: yoId(), creado: new Date().toISOString(), ...datos }); escribir(d); return; }
    if (m.id) await ok(await sb.from("fin_metas").update(datos).eq("id", m.id), "No se pudo guardar la meta.");
    else await ok(await sb.from("fin_metas").insert({ ...datos, ambito }), "No se pudo guardar la meta.");
  }
  async function aportarMeta(m, a) {
    const monto = r2(a.monto);
    if (!monto) throw new Error("Escriba el monto.");
    if (monto < 0 && -monto > m.ahorrado + 0.001) throw new Error("No puede sacar más de lo que lleva ahorrado.");
    const aportes = [...(m.aportes || []).map(x => ({ fecha: x.fecha, monto: x.monto, nota: x.nota || null })), { fecha: fechaO(a.fecha) || hoy(), monto, nota: o(a.nota) }];
    await guardarMeta(m.ambito, { ...m, aportes });
  }

  const cuotaDe = (monto, tasa, plazo) => { if (!(monto > 0) || !(plazo > 0)) return null; const r = (Number(tasa) || 0) / 1200; return r2(r ? monto * r / (1 - Math.pow(1 + r, -plazo)) : monto / plazo); };
  const categoriaCuotas = async ambito => await categoriaPorNombre(ambito, "Cuotas de préstamos", "gasto") || await guardarCategoriaFin(ambito, { nombre: "Cuotas de préstamos", tipo: "gasto" });
  async function guardarPrestamo(ambito, p, recibir) {
    const sentido = p.sentido === "me_deben" ? "me_deben" : "debo", clase = p.clase === "persona" || sentido === "me_deben" ? "persona" : "banco";
    const datos = { nombre: t(p.nombre), clase, sentido, acreedor: o(p.acreedor), monto: r2(p.monto), tasa_anual: p.tasa_anual === "" || p.tasa_anual == null ? null : Number(p.tasa_anual), plazo_meses: Number(p.plazo_meses) || null, cuota: r2(p.cuota) || cuotaDe(r2(p.monto), p.tasa_anual, Number(p.plazo_meses)), primer_pago: fechaO(p.primer_pago), palabras: [...new Set([].concat(p.palabras || []).map(t).filter(Boolean))], saldo_inicial: p.saldo_inicial == null ? null : r2(p.saldo_inicial), saldo_en: p.saldo_en || null, activo: p.activo !== false };
    if (p.inicio !== undefined) datos.inicio = fechaO(p.inicio);
    if (datos.inicio && datos.inicio > hoy()) throw new Error("La fecha en que empezó no puede ser después de hoy.");
    if (!datos.nombre) throw new Error(clase === "persona" ? "Escriba el nombre de la persona." : "Escriba el nombre del préstamo.");
    if (!(datos.monto > 0)) throw new Error("Escriba el monto del préstamo.");
    if (datos.saldo_inicial != null && datos.saldo_inicial < 0) throw new Error("Lo que se debe no puede ser negativo.");
    if (clase === "banco" && !(datos.cuota > 0)) throw new Error("Escriba la cuota de cada mes.");
    if (clase === "banco" && !datos.primer_pago) throw new Error("Escriba la fecha de la próxima cuota.");
    if (!(datos.cuota > 0)) datos.cuota = null;
    if (sentido === "debo" && datos.cuota && !datos.primer_pago) throw new Error("Escriba la fecha de la próxima cuota, o deje vacía la cuota.");
    const conCuota = sentido === "debo" && datos.cuota > 0;
    let compId = p.compromiso_id || null;
    if (conCuota) {
      const comp = conAvisos({ nombre: "Cuota: " + datos.nombre, a_quien: datos.acreedor, monto: datos.cuota, cuenta_id: Number(p.cuenta_id) || null, activo: datos.activo }, p.avisos);
      const nuevo = { tipo: "fijo", categoria_id: await categoriaCuotas(ambito), variable: false, frecuencia: "mensual", proximo: datos.primer_pago, aviso_dias: 3 };
      if (compId) { if (!nube) { const d = leer(), c = d.compromisos.find(x => x.id === compId); if (c) Object.assign(c, comp); escribir(d); } else await ok(await sb.from("fin_compromisos").update(comp).eq("id", compId), "No se pudo actualizar la cuota."); }
      else if (!nube) { const d = leer(); compId = d.sig++; d.compromisos.push({ id: compId, ambito, dueno: yoId(), creado: new Date().toISOString(), pagado_en: null, notas: null, ...nuevo, ...comp }); escribir(d); }
      else compId = (await ok(await sb.from("fin_compromisos").insert({ ...nuevo, ...comp, ambito }).select("id").single(), "No se pudo crear la cuota.")).id;
    } else if (compId) { if (!nube) { const d = leer(), c = d.compromisos.find(x => x.id === compId); if (c) c.activo = false; escribir(d); } else await ok(await sb.from("fin_compromisos").update({ activo: false }).eq("id", compId), "No se pudo quitar la cuota."); }
    datos.compromiso_id = compId;
    let id = p.id;
    if (!nube) { const d = leer(); if (id) Object.assign(d.prestamos.find(x => x.id === id), datos); else { id = d.sig++; d.prestamos.push({ id, ambito, dueno: yoId(), creado: new Date().toISOString(), ...datos }); } escribir(d); }
    else if (id) await ok(await sb.from("fin_prestamos").update(datos).eq("id", id), "No se pudo guardar el préstamo.");
    else id = (await ok(await sb.from("fin_prestamos").insert({ ...datos, ambito }).select("id").single(), "No se pudo guardar el préstamo.")).id;
    if (recibir) await ligarMovimiento({ ambito, tipo: sentido === "debo" ? "ingreso" : "gasto", cuenta_id: Number(recibir), monto: datos.monto, fecha: fechaO(p.fecha) || hoy(), categoria: ambito === "empresa" && sentido === "debo" ? "Préstamos recibidos" : null, descripcion: `${sentido === "debo" ? "Préstamo recibido" : "Le presté"} · ${datos.nombre}`, prestamo_id: id, origen: "prestamo", origen_id: String(id) });
    if (conCuota) await sincPrestamo(ambito, id, null);
    return id;
  }

  async function marcarConciliado(ids, valor) {
    if (!ids.length) return;
    if (!nube) { const d = leer(); d.movimientos.forEach(m => { if (ids.includes(m.id)) m.conciliado = !!valor; }); escribir(d); return; }
    await ok(await sb.from("fin_movimientos").update({ conciliado: !!valor }).in("id", ids), "No se pudo marcar.");
  }
  async function guardarCuadre(cuentaId, cuadre) {
    if (!nube) { const d = leer(); Object.assign(d.cuentas.find(x => x.id === cuentaId), { cuadre }); escribir(d); return; }
    await ok(await sb.from("fin_cuentas").update({ cuadre }).eq("id", cuentaId), "No se pudo guardar el cuadre.");
  }

  async function guardarCompromiso(ambito, c) {
    const datos = conAvisos({ nombre: t(c.nombre), tipo: c.tipo === "unico" ? "unico" : "fijo", a_quien: o(c.a_quien), categoria_id: Number(c.categoria_id) || null, cuenta_id: Number(c.cuenta_id) || null, monto: c.monto == null || c.monto === "" ? null : r2(c.monto), variable: !!c.variable, frecuencia: FRECUENCIAS[c.frecuencia] ? c.frecuencia : "mensual", proximo: fechaO(c.proximo), aviso_dias: Math.max(0, Math.min(60, Number(c.aviso_dias) || 0)), activo: c.activo !== false, pagado_en: c.pagado_en || null, notas: o(c.notas) }, c.avisos);
    if (!datos.nombre) throw new Error("Escriba qué se paga.");
    if (!datos.proximo) throw new Error(datos.tipo === "unico" ? "Escriba la fecha en que vence." : "Escriba la fecha del próximo pago.");
    if (!datos.variable && !(datos.monto > 0)) throw new Error("Escriba el monto, o marque que cambia cada vez.");
    if (!nube) {
      const d = leer();
      if (c.id) Object.assign(d.compromisos.find(x => x.id === c.id), datos);
      else d.compromisos.push({ id: d.sig++, ambito, dueno: yoId(), creado: new Date().toISOString(), ...datos });
      escribir(d); return;
    }
    if (c.id) await ok(await sb.from("fin_compromisos").update(datos).eq("id", c.id), "No se pudo guardar.");
    else await ok(await sb.from("fin_compromisos").insert({ ...datos, ambito }), "No se pudo guardar.");
  }

  async function pagarCompromiso(ambito, c, p, archivo) {
    const pre = c.tarjeta_id ? null : await prestamoDeCompromiso(c.id);
    if (pre) { await guardarMovimientoFin(ambito, { tipo: "gasto", monto: p.monto, fecha: p.fecha, cuenta_id: p.cuenta_id, categoria_id: c.categoria_id, prestamo_id: pre.id, descripcion: (p.extra ? "Abono extra: " + pre.nombre : c.nombre) + (c.a_quien ? " · " + c.a_quien : ""), referencia: p.referencia, origen: p.extra ? "abono" : "compromiso", origen_id: p.extra ? String(pre.id) : `${c.id}:${c.proximo}` }, archivo); return; }
    if (c.tarjeta_id) {
      if (Number(p.cuenta_id) === Number(c.tarjeta_id)) throw new Error("Escoja de qué cuenta sale el pago.");
      await guardarMovimientoFin(ambito, { tipo: "transferencia", monto: p.monto, fecha: p.fecha, cuenta_id: p.cuenta_id, cuenta_destino_id: c.tarjeta_id, descripcion: c.nombre, referencia: p.referencia, origen: "compromiso", origen_id: `${c.id}:${c.proximo}` }, archivo);
    } else await guardarMovimientoFin(ambito, { tipo: "gasto", monto: p.monto, fecha: p.fecha, cuenta_id: p.cuenta_id, categoria_id: c.categoria_id, descripcion: c.nombre + (c.a_quien ? " · " + c.a_quien : ""), referencia: p.referencia, origen: "compromiso", origen_id: `${c.id}:${c.proximo}` }, archivo);
    const cambios = c.tipo === "unico" ? { activo: false, pagado_en: fechaO(p.fecha) || hoy() } : { proximo: siguiente(c.proximo, c.frecuencia), ...(c.tarjeta_id ? { monto: null } : {}) };
    if (!nube) { const d = leer(); Object.assign(d.compromisos.find(x => x.id === c.id), cambios); escribir(d); return; }
    await ok(await sb.from("fin_compromisos").update(cambios).eq("id", c.id), "Se anotó el pago, pero no se pudo mover la fecha del próximo.");
  }

  async function revertirCompromiso(origen_id) {
    const [id, vence] = String(origen_id || "").split(":"); if (!id || !vence) return;
    const cid = Number(id);
    let c;
    if (!nube) c = leer().compromisos.find(x => x.id === cid);
    else { const r = await sb.from("fin_compromisos").select("*").eq("id", cid).maybeSingle(); c = r.data; }
    if (!c) return;
    const pre = await prestamoDeCompromiso(cid); if (pre && pre.saldo_en) return;
    const cambios = c.tipo === "unico" ? { activo: true, pagado_en: null } : (String(c.proximo) > vence ? { proximo: vence } : null);
    if (!cambios) return;
    if (!nube) { const d = leer(); Object.assign(d.compromisos.find(x => x.id === cid), cambios); escribir(d); return; }
    await sb.from("fin_compromisos").update(cambios).eq("id", cid);
  }

  async function presupuestosAlLimite() {
    const p = yo(); if (!p) return [];
    const ambs = [D.puede(p, "verFinanzas") ? "empresa" : null, D.puede(p, "finanzasPersonales") ? "personal" : null].filter(Boolean);
    const mes = hoy().slice(0, 7), out = [];
    for (const a of ambs) {
      let pres, movs, cuentas, cats, cambio, regl, prest;
      if (!nube) { const d = leer(); pres = delAmbito(d.presupuestos, a); regl = delAmbito(d.reglas, a); if (!pres.length && !regl.some(r => r.limite > 0)) continue; movs = delAmbito(d.movimientos, a).filter(m => m.tipo === "gasto" && !m.anulado && String(m.fecha).slice(0, 7) === mes); cuentas = delAmbito(d.cuentas, a); cats = delAmbito(d.categorias, a); prest = delAmbito(d.prestamos, a); cambio = Number(d.cambio) || 7.75; }
      else {
        const uid = await uidActual(), fl = q => filtroA(q, a, uid);
        const [pr, rg] = await Promise.all([fl(sb.from("fin_presupuestos").select("categoria_id, monto")), a === "personal" ? fl(sb.from("fin_reglas").select("*")) : { data: [] }]);
        pres = pr.error ? [] : pr.data; regl = rg.error ? [] : rg.data; if (!pres.length && !regl.some(r => r.limite > 0)) continue;
        const [mv, cu, ct, pt, cb] = await Promise.all([fl(sb.from("fin_movimientos").select("*").eq("tipo", "gasto").eq("anulado", false).gte("fecha", mes + "-01")), fl(sb.from("fin_cuentas").select("id, moneda")), fl(sb.from("fin_categorias").select("id, nombre")), fl(sb.from("fin_prestamos").select("*")), tipoCambio()]);
        movs = (mv.data || []).filter(m => String(m.fecha).slice(0, 7) === mes); cuentas = cu.data || []; cats = ct.data || []; prest = pt.data || []; cambio = cb;
      }
      const mon = Object.fromEntries(cuentas.map(c => [c.id, c.moneda])), nom = Object.fromEntries(cats.map(c => [c.id, c.nombre])), pp = Object.fromEntries(prest.map(x => [x.id, x])), g = {}, gr = {};
      movs.filter(m => cuentaComo(m, pp, nom) === "gasto").forEach(m => { const q = enQ(Number(m.monto), mon[m.cuenta_id], cambio); if (m.categoria_id) g[m.categoria_id] = (g[m.categoria_id] || 0) + q; const r = reglaDe([m.descripcion, textoBanco(m)], regl, "gasto"); if (r) gr[r.id] = (gr[r.id] || 0) + q; });
      const poner = (nombre, gas, mo) => { if (mo > 0 && gas >= mo * 0.9 && nombre) out.push({ ambito: a, nombre, gastado: r2(gas), monto: mo, pasa: gas > mo }); };
      regl.filter(r => r.activo !== false).forEach(r => poner(r.nombre, gr[r.id] || 0, Number(r.limite)));
      pres.forEach(x => poner(nom[x.categoria_id], g[x.categoria_id] || 0, Number(x.monto)));
    }
    return out;
  }

  async function porPagarPronto() {
    const p = yo(); if (!p) return [];
    const ambs = [D.puede(p, "verFinanzas") ? "empresa" : null, D.puede(p, "finanzasPersonales") ? "personal" : null].filter(Boolean);
    if (!ambs.length) return [];
    let l;
    if (!nube) l = ambs.flatMap(a => delAmbito(leer().compromisos, a));
    else { const uid = await D.miId(); const r = await sb.from("fin_compromisos").select("*").eq("activo", true).lte("proximo", siguiente(hoy(), "bimestral")); l = r.error ? [] : r.data.filter(c => ambs.includes(c.ambito) && (c.ambito === "empresa" || c.dueno === uid)); }
    const h = hoy();
    return l.filter(c => c.activo !== false).filter(c => { const lim = new Date(Date.UTC(...c.proximo.split("-").map((n, i) => i === 1 ? n - 1 : Number(n)))); lim.setUTCDate(lim.getUTCDate() - (Number(c.aviso_dias) || 0)); return lim.toISOString().slice(0, 10) <= h; }).map(c => ({ ...c, monto: c.monto == null ? null : Number(c.monto), vencido: c.proximo < h }));
  }

  async function cuentasFin(ambito) {
    const p = yo();
    if (!p || (ambito === "personal" ? !D.puede(p, "finanzasPersonales") : !D.puede(p, "verFinanzas"))) return [];
    if (!nube) return delAmbito(leer().cuentas, ambito).filter(c => c.activo !== false && c.tipo !== "socio");
    const uid = await D.miId();
    let q = sb.from("fin_cuentas").select("id, nombre, tipo, moneda, activo, ambito, dueno").eq("ambito", ambito).eq("activo", true).neq("tipo", "socio");
    if (ambito === "personal") q = q.eq("dueno", uid);
    const r = await q.order("orden").order("id");
    return r.error ? [] : r.data;
  }

  async function categoriaPorNombre(ambito, nombre, tipo) {
    if (!nombre) return null;
    let l;
    if (!nube) l = delAmbito(leer().categorias, ambito);
    else { const uid = await D.miId(); let q = sb.from("fin_categorias").select("id, nombre, tipo").eq("ambito", ambito); if (ambito === "personal") q = q.eq("dueno", uid); const r = await q; l = r.error ? [] : r.data; }
    const x = l.find(c => c.tipo === tipo && c.nombre.toLowerCase() === nombre.toLowerCase());
    return x ? x.id : null;
  }

  async function ligarMovimiento(m) {
    const categoria_id = m.categoria_id || await categoriaPorNombre(m.ambito, m.categoria, m.tipo);
    return guardarMovimientoFin(m.ambito, { ...m, categoria_id }, null);
  }

  async function porOrigen(origen, origen_id) {
    if (!nube) return leer().movimientos.filter(x => x.origen === origen && String(x.origen_id) === String(origen_id) && !x.anulado);
    const r = await sb.from("fin_movimientos").select("*").eq("origen", origen).eq("origen_id", String(origen_id)).eq("anulado", false);
    return r.error ? [] : r.data;
  }
  async function anularPorOrigen(origen, origen_id, motivo) {
    for (const x of await porOrigen(origen, origen_id)) await anularMovimientoFin(x.id, motivo);
  }
  async function actualizarPorOrigen(origen, origen_id, cambios) {
    const l = await porOrigen(origen, origen_id);
    const datos = {}; if (cambios.monto != null) datos.monto = r2(cambios.monto); if (cambios.fecha) datos.fecha = fechaO(cambios.fecha) || hoy(); if (cambios.descripcion != null) datos.descripcion = o(cambios.descripcion);
    for (const x of l) {
      if (!nube) { const d = leer(); Object.assign(d.movimientos.find(z => z.id === x.id), datos); escribir(d); }
      else await ok(await sb.from("fin_movimientos").update(datos).eq("id", x.id), "No se pudo actualizar el movimiento en Finanzas.");
    }
    return l.length;
  }


  const uidActual = async () => nube ? await D.miId() : yoId();
  const filtroA = (q, ambito, uid) => ambito === "personal" ? q.eq("ambito", "personal").eq("dueno", uid) : q.eq("ambito", "empresa");
  const COLS_ESTADO = "id, ambito, dueno, cuenta_id, mes, desde, hasta, archivo, nombre_archivo, banco, saldo_anterior, saldo_final, datos, pendientes, total, subido";
  const numE = e => ({ ...e, saldo_anterior: e.saldo_anterior == null ? null : Number(e.saldo_anterior), saldo_final: e.saldo_final == null ? null : Number(e.saldo_final), datos: e.datos || {} });

  async function finExtra(ambito) {
    if (!nube) {
      const d = leer();
      return { proyectos: delAmbito(d.proyectos, ambito), estados: delAmbito(d.estados, ambito).map(({ lineas, ...e }) => numE(e)), cuotas: delAmbito(d.cuotas, ambito).map(c => ({ ...c, monto: Number(c.monto), cuota: Number(c.cuota) })) };
    }
    const uid = await uidActual();
    const [pr, es, cu] = await Promise.all([
      filtroA(sb.from("fin_proyectos").select("*"), ambito, uid).order("orden").order("id"),
      filtroA(sb.from("fin_estados").select(COLS_ESTADO), ambito, uid).order("mes", { ascending: false }),
      filtroA(sb.from("fin_cuotas").select("*"), ambito, uid).order("primera")
    ]);
    return { proyectos: pr.error ? [] : pr.data.map(p => ({ ...p, presupuesto: p.presupuesto == null ? null : Number(p.presupuesto) })), estados: es.error ? [] : es.data.map(numE), cuotas: cu.error ? [] : cu.data.map(c => ({ ...c, monto: Number(c.monto), cuota: Number(c.cuota) })) };
  }

  async function estadoFin(id) {
    if (!nube) { const e = leer().estados.find(x => x.id === id); return e ? numE(JSON.parse(JSON.stringify(e))) : null; }
    const r = await sb.from("fin_estados").select("*").eq("id", id).maybeSingle();
    if (r.error) throw new Error("No se pudo abrir el estado de cuenta.");
    return r.data ? numE(r.data) : null;
  }

  const cuentaPend = l => l.filter(x => x.st === "pend").length;
  async function guardarEstadoFin(ambito, e, archivo) {
    const uid = await uidActual();
    const datos = { cuenta_id: Number(e.cuenta_id), mes: e.mes, desde: fechaO(e.desde), hasta: fechaO(e.hasta), banco: o(e.banco), saldo_anterior: e.saldo_anterior == null ? null : r2(e.saldo_anterior), saldo_final: e.saldo_final == null ? null : r2(e.saldo_final), datos: e.datos || {}, lineas: e.lineas || [], pendientes: cuentaPend(e.lineas || []), total: (e.lineas || []).length, subido: new Date().toISOString() };
    if (!/^\d{4}-\d{2}$/.test(datos.mes || "")) throw new Error("Escoja el mes del estado de cuenta.");
    if (!datos.cuenta_id) throw new Error("Escoja la cuenta del estado de cuenta.");
    let ref = null;
    if (archivo) {
      const ext = /\.pdf$/i.test(archivo.name) || /pdf/.test(archivo.type) ? "pdf" : (String(archivo.name).match(/\.(xlsx|xls|csv|txt)$/i) || [, "xlsx"])[1].toLowerCase();
      ref = `${ambito}/${ambito === "personal" ? uid : "emtecsa"}/estados/${datos.cuenta_id}-${datos.mes}-${Date.now().toString(36)}.${ext}`;
      datos.nombre_archivo = String(archivo.name || "estado." + ext).slice(0, 200);
      if (!nube) await idb.poner(ref, archivo);
      else await ok(await sb.storage.from("finanzas").upload(ref, archivo, { contentType: archivo.type || (ext === "pdf" ? "application/pdf" : "application/octet-stream") }), "No se pudo subir el archivo del estado de cuenta.");
      datos.archivo = ref;
    }
    if (!nube) {
      const d = leer();
      const ant = d.estados.find(x => x.cuenta_id === datos.cuenta_id && x.mes === datos.mes);
      if (ant) { Object.assign(ant, datos); escribir(d); return ant.id; }
      const id = d.sig++; d.estados.push({ id, ambito, dueno: yoId(), ...datos }); escribir(d); return id;
    }
    const ant = await sb.from("fin_estados").select("id, archivo").eq("cuenta_id", datos.cuenta_id).eq("mes", datos.mes).maybeSingle();
    let id;
    if (ant.data) { await ok(await sb.from("fin_estados").update(datos).eq("id", ant.data.id), "No se pudo guardar el estado de cuenta."); id = ant.data.id; }
    else { const r = await ok(await sb.from("fin_estados").insert({ ...datos, ambito }).select("id").single(), "No se pudo guardar el estado de cuenta."); id = r.id; }
    if (ref && ant.data && ant.data.archivo && ant.data.archivo !== ref) await sb.storage.from("finanzas").remove([ant.data.archivo]).catch(() => {});
    return id;
  }

  async function quitarEstadoFin(id) {
    if (!nube) { const d = leer(); d.estados = d.estados.filter(x => x.id !== id); escribir(d); return; }
    const r = await sb.from("fin_estados").select("archivo").eq("id", id).maybeSingle();
    await ok(await sb.from("fin_estados").delete().eq("id", id), "No se pudo quitar el estado de cuenta.");
    if (r.data && r.data.archivo) await sb.storage.from("finanzas").remove([r.data.archivo]).catch(() => {});
  }

  async function guardarLineasEstado(id, lineas, extra) {
    const cambios = { lineas, pendientes: cuentaPend(lineas), total: lineas.length, ...(extra || {}) };
    if (!nube) { const d = leer(); Object.assign(d.estados.find(x => x.id === id), cambios); escribir(d); return; }
    await ok(await sb.from("fin_estados").update(cambios).eq("id", id), "No se pudo guardar lo clasificado.");
  }

  async function lineasDeCuenta(cuentaId) {
    if (!nube) return leer().estados.filter(x => x.cuenta_id === Number(cuentaId)).map(x => ({ id: x.id, mes: x.mes, lineas: x.lineas || [] }));
    const r = await sb.from("fin_estados").select("id, mes, lineas").eq("cuenta_id", Number(cuentaId));
    return r.error ? [] : r.data;
  }

  async function archivoEstadoFin(ref) {
    if (!ref) return null;
    if (!nube) return await idb.leer(ref).catch(() => null);
    const r = await sb.storage.from("finanzas").download(ref);
    return r.error ? null : r.data;
  }

  async function guardarProyecto(ambito, p) {
    const datos = { nombre: t(p.nombre), presupuesto: p.presupuesto == null || p.presupuesto === "" ? null : r2(p.presupuesto), activo: p.activo !== false };
    if (!datos.nombre) throw new Error("Escriba el nombre del proyecto.");
    if (datos.presupuesto != null && !(datos.presupuesto > 0)) datos.presupuesto = null;
    if (!nube) {
      const d = leer();
      if (delAmbito(d.proyectos, ambito).some(x => x.id !== p.id && x.nombre.toLowerCase() === datos.nombre.toLowerCase())) throw new Error("Ya hay un proyecto con ese nombre.");
      if (p.id) { Object.assign(d.proyectos.find(x => x.id === p.id), datos); escribir(d); return p.id; }
      const id = d.sig++; d.proyectos.push({ id, ambito, dueno: yoId(), orden: delAmbito(d.proyectos, ambito).length, creado: new Date().toISOString(), ...datos }); escribir(d); return id;
    }
    if (p.id) { await ok(await sb.from("fin_proyectos").update(datos).eq("id", p.id), "No se pudo guardar el proyecto."); return p.id; }
    const r = await ok(await sb.from("fin_proyectos").insert({ ...datos, ambito }).select("id").single(), "No se pudo guardar el proyecto.");
    return r.id;
  }

  async function guardarCuota(ambito, c) {
    const datos = { cuenta_id: Number(c.cuenta_id), nombre: t(c.nombre), tipo: c.tipo === "extra" ? "extra" : "cuotas", monto: r2(c.monto), cuotas: Math.round(Number(c.cuotas) || 0), cuota: r2(c.cuota), primera: fechaO(c.primera), activo: c.activo !== false };
    if (!datos.nombre) throw new Error("Escriba qué compró o para qué fue.");
    if (!(datos.monto > 0)) throw new Error("Escriba el monto total.");
    if (!(datos.cuotas >= 1 && datos.cuotas <= 120)) throw new Error("Escriba el número de cuotas.");
    if (!(datos.cuota > 0)) datos.cuota = r2(datos.monto / datos.cuotas);
    if (!datos.primera) throw new Error("Escriba la fecha de la primera cuota.");
    if (!nube) { const d = leer(); if (c.id) Object.assign(d.cuotas.find(x => x.id === c.id), datos); else d.cuotas.push({ id: d.sig++, ambito, dueno: yoId(), creado: new Date().toISOString(), ...datos }); escribir(d); return; }
    if (c.id) await ok(await sb.from("fin_cuotas").update(datos).eq("id", c.id), "No se pudo guardar.");
    else await ok(await sb.from("fin_cuotas").insert({ ...datos, ambito }), "No se pudo guardar.");
  }

  async function asegurarPagoTarjeta(ambito, cuenta, p) {
    const datos = conAvisos({ nombre: "Pago de " + t(cuenta.nombre), tipo: "fijo", a_quien: o(cuenta.banco), categoria_id: null, monto: p.monto > 0 ? r2(p.monto) : null, variable: true, frecuencia: "mensual", proximo: fechaO(p.proximo), aviso_dias: p.aviso_dias == null ? 3 : Math.max(0, Math.min(60, Number(p.aviso_dias) || 0)), activo: p.activo !== false, tarjeta_id: Number(cuenta.id) }, p.avisos);
    if (!datos.proximo) return;
    if (!nube) {
      const d = leer(); const c = d.compromisos.find(x => x.tarjeta_id === datos.tarjeta_id);
      if (c) { const { tipo, frecuencia, categoria_id, ...resto } = datos; Object.assign(c, resto); }
      else d.compromisos.push({ id: d.sig++, ambito, dueno: yoId(), creado: new Date().toISOString(), cuenta_id: null, pagado_en: null, notas: null, ...datos });
      escribir(d); return;
    }
    const ex = await sb.from("fin_compromisos").select("id").eq("tarjeta_id", datos.tarjeta_id).maybeSingle();
    if (ex.data) { const { tipo, frecuencia, categoria_id, ...resto } = datos; await ok(await sb.from("fin_compromisos").update(resto).eq("id", ex.data.id), "No se pudo poner el aviso del pago de la tarjeta."); }
    else await ok(await sb.from("fin_compromisos").insert({ ...datos, ambito }), "No se pudo poner el aviso del pago de la tarjeta.");
  }

  Object.assign(D, { finAvisosDe: avisosDe, FIN_EMPRESA: EMPRESA, finReglaDe: reglaDe, finTextoBanco: textoBanco, finPlano: plano, guardarRegla, quitarRegla, guardarCategoriaDe, categoriasFin, ligarPagoPrestamo, guardarDeudaDesde, pasarRetiroAPrestamo, prestarDeEmpresa, finCategoriaCuotas: categoriaCuotas, espejoFin: async id => (await porOrigen("socio", "P-" + id))[0] || null });
  Object.assign(D, { finExtra, estadoFin, quitarEstadoFin, guardarEstadoFin, guardarLineasEstado, lineasDeCuenta, archivoEstadoFin, guardarProyecto, guardarCuota, asegurarPagoTarjeta });
  Object.assign(D, { finCuotaDe: cuotaDe, finPlan: planPrestamo, finHistoria: historiaPrestamo, finInteres: interesA, guardarPrestamo, marcarConciliado, guardarCuadre, presupuestosAlLimite, finSiguiente: siguiente, guardarPresupuestos, guardarMeta, aportarMeta, FIN_FRECUENCIAS: FRECUENCIAS, guardarCompromiso, pagarCompromiso, revertirCompromiso, porPagarPronto, cuentasFin, ligarMovimiento, anularPorOrigen, actualizarPorOrigen, FIN_TIPOS_CUENTA: TIPOS_CUENTA, FIN_MONEDAS: MONEDAS, finanzas, enQ, guardarCuentaFin, guardarCategoriaFin, guardarMovimientoFin, anularMovimientoFin, guardarTipoCambio, fotoFin });
})();
