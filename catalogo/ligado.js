"use strict";
window.EMT_LIGADO = (() => {
  const D = window.EMT_CATALOGO, A = window.EMT_ALMACEN;
  const CLAVE = "emtecsa.catalogoSistema";
  const ORIG_L = D.lineas.slice(), ORIG_P = D.productos.slice();
  const normal = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();

  const MODELOS = [
    [/rebobin/, "estator"], [/transformador/, "transformador"], [/protector|pino|madera/, "cruceta-madera"], [/cruceta|crucero/, "cruceta-metal"], [/soporte/, "soporte"],
    [/tuerca/, "tuerca"], [/arandela/, "arandela"], [/alargadera/, "alargadera"], [/grillete/, "grillete"], [/tornillo/, "tornillo-ojo"], [/perno/, "perno"],
    [/grapa.*tierra|tierra.*grapa/, "grapa-tierra"], [/grapa.*(amarre|remate)/, "grapa-amarre"], [/grapa/, "grapa"], [/retencion|preformad/, "retencion"], [/cinta|hebilla/, "cinta"],
    [/aislador.*suspension|composite/, "aislador-suspension"], [/carrete/, "aislador-carrete"], [/aislador/, "aislador-poste"], [/cortacircuito/, "cortacircuitos"],
    [/portafusible/, "tubo-portafusible"], [/fusible/, "fusible"], [/triplex|duplex|cuadruplex|trenzado/, "triplex"], [/ampact/, "ampact"], [/terminal/, "terminal"],
    [/cuna/, "conector"], [/estribo|amovible|hammerlock|conector/, "conector-estribo"], [/pica|varilla/, "pica"], [/cobre|conductor|cable/, "conductor-tierra"],
    [/sistema solar/, "sistema-solar"], [/panel/, "panel-solar"], [/inversor/, "inversor"], [/lampara|luminaria/, "lampara-calle"],
    [/monofasico/, "motor-monofasico"], [/motor|bomba/, "motor"], [/filtro/, "filtro"], [/bateria/, "bateria"], [/regulador|avr/, "avr"], [/generador|planta/, "generador"], [/poste/, "poste-concreto"]
  ];
  const MEDIA = [[/transformador/, "transformadores"], [/cruceta|crucero|protector|soporte/, "cruceros"], [/aislador|cortacircuito|fusible/, "aislamiento"], [/perno|tornillo|tuerca|arandela|grillete|alargadera|grapa|retencion|cinta|hebilla/, "herrajes"]];
  const LINEAS = { "media tension": null, motores: "motores", "paneles solares": "solar", "lamparas solares": "lamparas", "repuestos de generador": "generadores" };
  const FOTOS = ["img/torre-trabajadores.webp", "img/poste-atardecer.webp", "img/linieros-poste.webp"];

  const modeloDe = (nombre, porLinea) => { const t = normal(nombre); const m = MODELOS.find(([r]) => r.test(t)); return m ? m[1] : porLinea || "caja"; };
  const SIGLAS = [[/\bkva\b/g, "kVA"], [/\bkv\b/g, "kV"], [/\bkw\b/g, "kW"], [/\bhp\b/g, "HP"], [/\brpm\b/g, "RPM"], [/\bawg\b/g, "AWG"], [/\bacsr\b/g, "ACSR"], [/\bmcm\b/g, "MCM"], [/\bavr\b/g, "AVR"], [/\bled\b/g, "LED"], [/(\d)\s*w\b/g, "$1 W"], [/(\d)\s*v\b/g, "$1 V"], [/(\d)\s*a\b/g, "$1 A"]];
  const bonito = t => { let s = String(t || "").replace(/_/g, " ").replace(/\s+/g, " ").trim(); const letras = s.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, ""); if (letras && letras === letras.toUpperCase()) { s = s.toLowerCase(); SIGLAS.forEach(([r, v]) => { s = s.replace(r, v); }); s = s.charAt(0).toUpperCase() + s.slice(1); } return s; };
  const slug = t => "l-" + normal(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  function lineaPara(x) {
    const n = normal(x.linea);
    if (n === "media tension") { const t = normal(x.nombre); const m = MEDIA.find(([r]) => r.test(t)); return m ? m[1] : "conexion"; }
    if (LINEAS[n]) return LINEAS[n];
    const igual = D.lineas.find(l => normal(l.nombre) === n);
    if (igual) return igual.id;
    const id = slug(x.linea);
    D.lineas.push({ id, n: String(D.lineas.length + 1).padStart(2, "0"), nombre: x.linea, corto: x.linea, texto: "", foto: FOTOS[D.lineas.length % FOTOS.length], modelo: null, nueva: true });
    return id;
  }

  function aplicar(s) {
    D.lineas.splice(0, D.lineas.length, ...ORIG_L);
    D.lineas.forEach(l => { l.oculto = false; });
    ORIG_P.forEach(p => { p.oculto = false; });
    const nuevos = [];
    if (s && Array.isArray(s.publicos) && Array.isArray(s.conocidos)) {
      const conocidos = new Set(s.conocidos), visibles = new Set(s.publicos.map(x => x.codigo));
      ORIG_P.forEach(p => { const c = p.codigos || []; p.oculto = c.some(k => conocidos.has(k)) && !c.some(k => visibles.has(k)); });
      const cubiertos = new Set(ORIG_P.flatMap(p => p.codigos || []));
      s.publicos.filter(x => !cubiertos.has(x.codigo)).forEach(x => {
        const linea = lineaPara(x), l = D.lineas.find(z => z.id === linea);
        const modelo = modeloDe(x.nombre, l && l.modelo);
        if (l && !l.modelo) l.modelo = modelo;
        nuevos.push({ id: "s-" + x.codigo, linea, nombre: bonito(x.nombre), detalle: x.servicio ? "Servicio de EMTECSA, a cotizar según su obra." : "A cotizar según su obra.", modelo, modo: "cotizar", codigos: [x.codigo], unidad: x.unidad || null, ficha: [["Código", x.codigo], ...(x.unidad ? [["Unidad", x.unidad]] : []), ...(x.servicio ? [["Tipo", "Servicio"]] : [])], sistema: true });
      });
    }
    D.productos.splice(0, D.productos.length, ...ORIG_P, ...nuevos);
    D.lineas.forEach(l => {
      const suyos = D.productos.filter(p => p.linea === l.id && !p.oculto);
      l.oculto = !suyos.length;
      if (l.nueva) { const n = suyos.slice(0, 3).map(p => p.nombre); l.texto = n.length ? n.join(", ") + (suyos.length > 3 ? " y más." : ".") : ""; l.corto = l.texto; }
    });
  }

  let ultimo = null;
  try { ultimo = localStorage.getItem(CLAVE); aplicar(ultimo ? JSON.parse(ultimo) : null); } catch (e) { aplicar(null); }

  const listo = (A && A.catalogoSistema ? A.catalogoSistema() : Promise.resolve(null)).then(s => {
    const txt = s ? JSON.stringify(s) : null;
    if (txt === ultimo) return false;
    try { if (txt) localStorage.setItem(CLAVE, txt); else localStorage.removeItem(CLAVE); } catch (e) {}
    ultimo = txt;
    aplicar(s);
    return true;
  }).catch(() => false);

  return { listo };
})();
