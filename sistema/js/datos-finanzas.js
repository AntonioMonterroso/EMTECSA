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

  const vacio = () => ({ v: 1, sig: 1, cuentas: [], categorias: [], movimientos: [], compromisos: [], presupuestos: [], metas: [], prestamos: [], proyectos: [], estados: [], cuotas: [], cambio: 7.75 });
  function leer() { try { const d = JSON.parse(localStorage.getItem(CLAVE)); if (d && d.v === 1) { d.compromisos = d.compromisos || []; d.presupuestos = d.presupuestos || []; d.metas = d.metas || []; d.prestamos = d.prestamos || []; d.proyectos = d.proyectos || []; d.estados = d.estados || []; d.cuotas = d.cuotas || []; return d; } } catch (e) {} return vacio(); }
  const FRECUENCIAS = { semanal: "Cada semana", quincenal: "Cada 15 días", mensual: "Cada mes", bimestral: "Cada 2 meses", trimestral: "Cada 3 meses", semestral: "Cada 6 meses", anual: "Cada año" };
  function siguiente(f, frec) {
    const [y, m, d] = f.split("-").map(Number);
    if (frec === "semanal" || frec === "quincenal") { const x = new Date(Date.UTC(y, m - 1, d + (frec === "semanal" ? 7 : 15))); return x.toISOString().slice(0, 10); }
    const meses = { mensual: 1, bimestral: 2, trimestral: 3, semestral: 6, anual: 12 }[frec] || 1;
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

  async function finanzas(ambito) {
    let cuentas, categorias, movimientos, cambio, compromisos, presupuestos, metas, prestamos;
    if (!nube) {
      let d = leer();
      if (!delAmbito(d.categorias, ambito).length) { await sembrar(ambito); d = leer(); }
      cuentas = delAmbito(d.cuentas, ambito); categorias = delAmbito(d.categorias, ambito); movimientos = delAmbito(d.movimientos, ambito); cambio = Number(d.cambio) || 7.75; compromisos = delAmbito(d.compromisos, ambito); presupuestos = delAmbito(d.presupuestos, ambito); metas = delAmbito(d.metas, ambito); prestamos = delAmbito(d.prestamos, ambito);
    } else {
      const uid = (await sb.auth.getUser()).data.user?.id;
      const filtro = q => ambito === "personal" ? q.eq("ambito", "personal").eq("dueno", uid) : q.eq("ambito", "empresa");
      let cat = await ok(await filtro(sb.from("fin_categorias").select("*")).order("orden"), "No se pudieron leer las categorías.");
      if (!cat.length) { await sembrar(ambito); cat = await ok(await filtro(sb.from("fin_categorias").select("*")).order("orden"), "No se pudieron leer las categorías."); }
      const [cu, mv, aj, cm, pr, mt, pt] = await Promise.all([
        ok(await filtro(sb.from("fin_cuentas").select("*")).order("orden").order("id"), "No se pudieron leer las cuentas."),
        ok(await filtro(sb.from("fin_movimientos").select("*")).order("fecha", { ascending: false }).order("id", { ascending: false }).limit(5000), "No se pudieron leer los movimientos."),
        sb.from("ajustes").select("valor").eq("clave", "tipo_cambio").maybeSingle(),
        filtro(sb.from("fin_compromisos").select("*")).order("proximo"),
        filtro(sb.from("fin_presupuestos").select("*")),
        filtro(sb.from("fin_metas").select("*")).order("id"),
        filtro(sb.from("fin_prestamos").select("*")).order("id")
      ]);
      presupuestos = pr.error ? [] : pr.data; metas = mt.error ? [] : mt.data; prestamos = pt.error ? [] : pt.data;
      cuentas = cu; categorias = cat; movimientos = mv; cambio = Number(aj.data && aj.data.valor && aj.data.valor.usd) || 7.75; compromisos = cm.error ? [] : cm.data;
    }
    const num = m => ({ ...m, monto: Number(m.monto), monto_destino: m.monto_destino == null ? null : Number(m.monto_destino) });
    movimientos = movimientos.map(num).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || b.id - a.id);
    cuentas = saldos(cuentas.map(c => ({ ...c, saldo_inicial: Number(c.saldo_inicial) })), movimientos);
    compromisos = compromisos.map(c => ({ ...c, monto: c.monto == null ? null : Number(c.monto) })).sort((a, b) => String(a.proximo).localeCompare(String(b.proximo)));
    presupuestos = presupuestos.map(p => ({ ...p, monto: Number(p.monto) }));
    metas = metas.map(m => { const ap = (m.aportes || []).map(a => ({ ...a, monto: Number(a.monto) })); return { ...m, objetivo: Number(m.objetivo), aportes: ap, ahorrado: r2(ap.reduce((s, a) => s + a.monto, 0)) }; });
    prestamos = prestamos.map(p => {
      const pagos = movimientos.filter(m => !m.anulado && m.origen === "compromiso" && p.compromiso_id && String(m.origen_id).startsWith(p.compromiso_id + ":"));
      const pagado = r2(pagos.reduce((s, m) => s + m.monto, 0)), n = pagos.length, monto = Number(p.monto), cuota = Number(p.cuota), tasa = p.tasa_anual == null ? null : Number(p.tasa_anual);
      const r = tasa ? tasa / 1200 : 0;
      const saldo = r ? r2(Math.max(0, monto * Math.pow(1 + r, n) - cuota * (Math.pow(1 + r, n) - 1) / r)) : r2(Math.max(0, monto - pagado));
      return { ...p, monto, cuota, tasa_anual: tasa, pagado, cuotas_pagadas: n, saldo };
    });
    return { prestamos, presupuestos, metas, compromisos, cuentas, categorias: categorias.sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, "es")), movimientos, cambio };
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
    const foto = archivo ? await subirFoto(ambito, archivo) : (m.foto || null);
    datos.foto = foto;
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
    const cambios = { anulado: true, motivo_anulado: o(motivo) || "Sin motivo" };
    if (!nube) { const d = leer(); Object.assign(d.movimientos.find(x => x.id === id), cambios); escribir(d); return; }
    await ok(await sb.from("fin_movimientos").update(cambios).eq("id", id), "No se pudo anular el movimiento.");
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
  async function guardarPrestamo(ambito, p, recibir) {
    const datos = { nombre: t(p.nombre), acreedor: o(p.acreedor), monto: r2(p.monto), tasa_anual: p.tasa_anual === "" || p.tasa_anual == null ? null : Number(p.tasa_anual), plazo_meses: Number(p.plazo_meses) || null, cuota: r2(p.cuota) || cuotaDe(r2(p.monto), p.tasa_anual, Number(p.plazo_meses)), primer_pago: fechaO(p.primer_pago), activo: p.activo !== false };
    if (!datos.nombre) throw new Error("Escriba el nombre del préstamo.");
    if (!(datos.monto > 0)) throw new Error("Escriba el monto del préstamo.");
    if (!(datos.cuota > 0)) throw new Error("Escriba la cuota, o el plazo para calcularla.");
    if (!datos.primer_pago) throw new Error("Escriba la fecha de la primera cuota.");
    const cat = await categoriaPorNombre(ambito, "Cuotas de préstamos", "gasto") || await guardarCategoriaFin(ambito, { nombre: "Cuotas de préstamos", tipo: "gasto" });
    const comp = { nombre: "Cuota: " + datos.nombre, tipo: "fijo", a_quien: datos.acreedor, categoria_id: cat, cuenta_id: Number(p.cuenta_id) || null, monto: datos.cuota, variable: false, frecuencia: "mensual", proximo: datos.primer_pago, aviso_dias: 3, activo: datos.activo };
    if (p.id) {
      if (!nube) { const d = leer(); Object.assign(d.prestamos.find(x => x.id === p.id), datos); const c = d.compromisos.find(x => x.id === p.compromiso_id); if (c) Object.assign(c, { nombre: comp.nombre, a_quien: comp.a_quien, monto: comp.monto, cuenta_id: comp.cuenta_id, activo: comp.activo }); escribir(d); return; }
      await ok(await sb.from("fin_prestamos").update(datos).eq("id", p.id), "No se pudo guardar el préstamo.");
      if (p.compromiso_id) await ok(await sb.from("fin_compromisos").update({ nombre: comp.nombre, a_quien: comp.a_quien, monto: comp.monto, cuenta_id: comp.cuenta_id, activo: comp.activo }).eq("id", p.compromiso_id), "No se pudo actualizar la cuota.");
      return;
    }
    let compId;
    if (!nube) { const d = leer(); compId = d.sig++; d.compromisos.push({ id: compId, ambito, dueno: yoId(), creado: new Date().toISOString(), pagado_en: null, notas: null, ...comp }); d.prestamos.push({ id: d.sig++, ambito, dueno: yoId(), creado: new Date().toISOString(), compromiso_id: compId, ...datos }); escribir(d); }
    else { const c = await ok(await sb.from("fin_compromisos").insert({ ...comp, ambito }).select("id").single(), "No se pudo crear la cuota."); compId = c.id; await ok(await sb.from("fin_prestamos").insert({ ...datos, ambito, compromiso_id: compId }), "No se pudo guardar el préstamo."); }
    if (recibir) await ligarMovimiento({ ambito, tipo: "ingreso", cuenta_id: Number(recibir), monto: datos.monto, fecha: hoy(), categoria: ambito === "empresa" ? "Préstamos recibidos" : "Otros ingresos", descripcion: `Préstamo recibido · ${datos.nombre}`, origen: "prestamo", origen_id: String(compId) });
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
    const datos = { nombre: t(c.nombre), tipo: c.tipo === "unico" ? "unico" : "fijo", a_quien: o(c.a_quien), categoria_id: Number(c.categoria_id) || null, cuenta_id: Number(c.cuenta_id) || null, monto: c.monto == null || c.monto === "" ? null : r2(c.monto), variable: !!c.variable, frecuencia: FRECUENCIAS[c.frecuencia] ? c.frecuencia : "mensual", proximo: fechaO(c.proximo), aviso_dias: Math.max(0, Math.min(60, Number(c.aviso_dias) || 0)), activo: c.activo !== false, pagado_en: c.pagado_en || null, notas: o(c.notas) };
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
      let pres, movs, cuentas, cats, cambio;
      if (!nube) { const d = leer(); pres = delAmbito(d.presupuestos, a); if (!pres.length) continue; movs = delAmbito(d.movimientos, a).filter(m => m.tipo === "gasto" && !m.anulado && String(m.fecha).slice(0, 7) === mes); cuentas = delAmbito(d.cuentas, a); cats = delAmbito(d.categorias, a); cambio = Number(d.cambio) || 7.75; }
      else {
        const uid = (await sb.auth.getUser()).data.user?.id; const fl = q => a === "personal" ? q.eq("ambito", a).eq("dueno", uid) : q.eq("ambito", a);
        const pr = await fl(sb.from("fin_presupuestos").select("categoria_id, monto")); pres = pr.error ? [] : pr.data; if (!pres.length) continue;
        const [mv, cu, ct, aj] = await Promise.all([fl(sb.from("fin_movimientos").select("monto, cuenta_id, categoria_id").eq("tipo", "gasto").eq("anulado", false).gte("fecha", mes + "-01")), fl(sb.from("fin_cuentas").select("id, moneda")), fl(sb.from("fin_categorias").select("id, nombre")), sb.from("ajustes").select("valor").eq("clave", "tipo_cambio").maybeSingle()]);
        movs = mv.data || []; cuentas = cu.data || []; cats = ct.data || []; cambio = Number(aj.data && aj.data.valor && aj.data.valor.usd) || 7.75;
      }
      const mon = Object.fromEntries(cuentas.map(c => [c.id, c.moneda])), nom = Object.fromEntries(cats.map(c => [c.id, c.nombre])), g = {};
      movs.forEach(m => { if (m.categoria_id) g[m.categoria_id] = (g[m.categoria_id] || 0) + enQ(Number(m.monto), mon[m.cuenta_id], cambio); });
      pres.forEach(x => { const gas = r2(g[x.categoria_id] || 0), mo = Number(x.monto); if (mo > 0 && gas >= mo * 0.9 && nom[x.categoria_id]) out.push({ ambito: a, nombre: nom[x.categoria_id], gastado: gas, monto: mo, pasa: gas > mo }); });
    }
    return out;
  }

  async function porPagarPronto() {
    const p = yo(); if (!p) return [];
    const ambs = [D.puede(p, "verFinanzas") ? "empresa" : null, D.puede(p, "finanzasPersonales") ? "personal" : null].filter(Boolean);
    if (!ambs.length) return [];
    let l;
    if (!nube) l = ambs.flatMap(a => delAmbito(leer().compromisos, a));
    else { const uid = (await sb.auth.getUser()).data.user?.id; const r = await sb.from("fin_compromisos").select("*").eq("activo", true).lte("proximo", siguiente(hoy(), "bimestral")); l = r.error ? [] : r.data.filter(c => ambs.includes(c.ambito) && (c.ambito === "empresa" || c.dueno === uid)); }
    const h = hoy();
    return l.filter(c => c.activo !== false).filter(c => { const lim = new Date(Date.UTC(...c.proximo.split("-").map((n, i) => i === 1 ? n - 1 : Number(n)))); lim.setUTCDate(lim.getUTCDate() - (Number(c.aviso_dias) || 0)); return lim.toISOString().slice(0, 10) <= h; }).map(c => ({ ...c, monto: c.monto == null ? null : Number(c.monto), vencido: c.proximo < h }));
  }

  async function cuentasFin(ambito) {
    const p = yo();
    if (!p || (ambito === "personal" ? !D.puede(p, "finanzasPersonales") : !D.puede(p, "verFinanzas"))) return [];
    if (!nube) return delAmbito(leer().cuentas, ambito).filter(c => c.activo !== false);
    const uid = (await sb.auth.getUser()).data.user?.id;
    let q = sb.from("fin_cuentas").select("id, nombre, tipo, moneda, activo, ambito, dueno").eq("ambito", ambito).eq("activo", true);
    if (ambito === "personal") q = q.eq("dueno", uid);
    const r = await q.order("orden").order("id");
    return r.error ? [] : r.data;
  }

  async function categoriaPorNombre(ambito, nombre, tipo) {
    if (!nombre) return null;
    let l;
    if (!nube) l = delAmbito(leer().categorias, ambito);
    else { const uid = (await sb.auth.getUser()).data.user?.id; let q = sb.from("fin_categorias").select("id, nombre, tipo").eq("ambito", ambito); if (ambito === "personal") q = q.eq("dueno", uid); const r = await q; l = r.error ? [] : r.data; }
    const x = l.find(c => c.tipo === tipo && c.nombre.toLowerCase() === nombre.toLowerCase());
    return x ? x.id : null;
  }

  async function ligarMovimiento(m) {
    const categoria_id = m.categoria_id || await categoriaPorNombre(m.ambito, m.categoria, m.tipo);
    return guardarMovimientoFin(m.ambito, { ...m, categoria_id }, null);
  }

  async function porOrigen(origen, origen_id) {
    if (!nube) return leer().movimientos.filter(x => x.origen === origen && String(x.origen_id) === String(origen_id) && !x.anulado);
    const r = await sb.from("fin_movimientos").select("id, ambito, monto, fecha, descripcion, cuenta_id").eq("origen", origen).eq("origen_id", String(origen_id)).eq("anulado", false);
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


  const uidActual = async () => nube ? (await sb.auth.getUser()).data.user?.id : yoId();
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
    const datos = { nombre: "Pago de " + t(cuenta.nombre), tipo: "fijo", a_quien: o(cuenta.banco), categoria_id: null, monto: p.monto > 0 ? r2(p.monto) : null, variable: true, frecuencia: "mensual", proximo: fechaO(p.proximo), aviso_dias: p.aviso_dias == null ? 3 : Math.max(0, Math.min(60, Number(p.aviso_dias) || 0)), activo: p.activo !== false, tarjeta_id: Number(cuenta.id) };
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

  Object.assign(D, { finExtra, estadoFin, quitarEstadoFin, guardarEstadoFin, guardarLineasEstado, lineasDeCuenta, archivoEstadoFin, guardarProyecto, guardarCuota, asegurarPagoTarjeta });
  Object.assign(D, { finCuotaDe: cuotaDe, guardarPrestamo, marcarConciliado, guardarCuadre, presupuestosAlLimite, finSiguiente: siguiente, guardarPresupuestos, guardarMeta, aportarMeta, FIN_FRECUENCIAS: FRECUENCIAS, guardarCompromiso, pagarCompromiso, revertirCompromiso, porPagarPronto, cuentasFin, ligarMovimiento, anularPorOrigen, actualizarPorOrigen, FIN_TIPOS_CUENTA: TIPOS_CUENTA, FIN_MONEDAS: MONEDAS, finanzas, enQ, guardarCuentaFin, guardarCategoriaFin, guardarMovimientoFin, anularMovimientoFin, guardarTipoCambio, fotoFin });
})();
