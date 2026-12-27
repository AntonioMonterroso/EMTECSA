"use strict";
(() => {
  const D = window.EMT_DATOS;
  if (!D.nube) return;
  const VIGENCIA = 45000;
  const REPASO = 600000;
  const LECTURAS = ["catalogo", "clientes", "cliente", "cotizaciones", "cotizacion", "obras", "obra", "empresa", "plantillas", "resumenCobros", "pedidosTienda", "pedidoTienda", "usuarios", "permisos", "historial", "resumenEnlaces", "pendientesEnlace", "enlaceDe", "jornadas", "contactosCotizacion", "filasCompras", "compras", "proveedores", "aumentoDefecto", "plantillasCheck", "checklist", "instalacion", "estadoCuenta", "miFirma",
    "finanzas", "finExtra", "cuentasFin", "categoriasFin", "porPagarPronto", "presupuestosAlLimite", "visitas", "oportunidades", "licitaciones", "documentosEmpresa", "programacion", "recursos", "pendientesSeguimiento", "resumenCostos", "obraDeCotizacion"];
  const DE_VISTA = new Set(["clientes", "cotizaciones", "obras", "usuarios", "resumenEnlaces", "pendientesEnlace", "pedidosTienda", "finanzas", "finExtra", "cuentasFin", "categoriasFin", "porPagarPronto", "presupuestosAlLimite", "visitas", "oportunidades", "licitaciones", "documentosEmpresa", "programacion", "recursos", "pendientesSeguimiento", "resumenCostos", "obraDeCotizacion"]);
  const ESCRITURA = /^(guardar|quitar|registrar|crear|cambiar|anular|marcar|agregar|ligar|aplicar|publicar|atender|subir|copiar|borrar|aprobar|importar|mover|salir|entrar|registrarse|congelar|recuperar)/;
  const memoria = new Map();
  let epoca = 0, avisar = 0;
  const copiar = v => { if (v == null || typeof v !== "object") return v; try { return structuredClone(v); } catch (e) { return JSON.parse(JSON.stringify(v)); } };
  const olvidar = () => { memoria.clear(); epoca++; };
  const avisarCambio = () => { clearTimeout(avisar); avisar = setTimeout(() => dispatchEvent(new CustomEvent("emt-datos-nuevos")), 250); };

  LECTURAS.forEach(nombre => {
    const orig = D[nombre];
    if (typeof orig !== "function") return;
    const pedir = (k, args) => {
      const miEpoca = epoca, p = orig(...args), g = { t: Date.now(), p };
      memoria.set(k, g);
      p.then(() => { if (miEpoca !== epoca && memoria.get(k) === g) memoria.delete(k); }, () => { if (memoria.get(k) === g) memoria.delete(k); });
      return p;
    };
    const repasar = (k, args, g) => {
      if (g.repasando) return;
      g.repasando = true;
      const miEpoca = epoca;
      orig(...args).then(async n => {
        if (miEpoca !== epoca || memoria.get(k) !== g) return;
        const cambio = JSON.stringify(await g.p) !== JSON.stringify(n);
        memoria.set(k, { t: Date.now(), p: Promise.resolve(n) });
        if (cambio) avisarCambio();
      }).catch(() => { g.repasando = false; });
    };
    D[nombre] = (...args) => {
      let k;
      try { k = nombre + ":" + JSON.stringify(args); } catch (e) { return orig(...args); }
      const g = memoria.get(k), edad = g ? Date.now() - g.t : Infinity;
      if (edad < VIGENCIA) return g.p.then(copiar);
      if (edad < REPASO && DE_VISTA.has(nombre)) { repasar(k, args, g); return g.p.then(copiar); }
      return pedir(k, args).then(copiar);
    };
  });

  const ppc = D.catalogoParaCotizacion;
  if (typeof ppc === "function") {
    D.catalogoParaCotizacion = (cat, cotId) => {
      if (!cat || !cat.costosOcultos) return ppc(cat, cotId);
      const k = "ppc:" + (cotId == null ? "nueva" : cotId) + ":" + (cat.materiales || []).length;
      const g = memoria.get(k);
      if (g && Date.now() - g.t < VIGENCIA) return g.p.then(r => { const pv = Object.fromEntries(r.materiales.map(m => [m.id, m.pv])); return { ...cat, materiales: cat.materiales.map(m => ({ ...m, pv: pv[m.id] })) }; });
      const p = ppc(cat, cotId);
      memoria.set(k, { t: Date.now(), p });
      p.catch(() => memoria.delete(k));
      return p.then(copiar);
    };
  }

  Object.keys(D).forEach(nombre => {
    const f = D[nombre];
    if (typeof f !== "function" || !ESCRITURA.test(nombre)) return;
    D[nombre] = function (...args) {
      olvidar();
      let r;
      try { r = f.apply(this, args); } catch (e) { olvidar(); throw e; }
      if (r && typeof r.then === "function") return r.finally(olvidar);
      olvidar();
      return r;
    };
  });

  if (D.alEscribir) D.alEscribir.push(olvidar);
  if (typeof D.alPedido === "function") D.alPedido(olvidar);
  if (typeof D.alEnlace === "function") { try { D.alEnlace(olvidar); } catch (e) {} }
  D.olvidarLecturas = olvidar;
})();
