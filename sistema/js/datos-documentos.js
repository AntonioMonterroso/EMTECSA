"use strict";
(() => {
  const D = window.EMT_DATOS;
  const { nube, sb } = D;
  const CLAVE = "emtecsa.sistema.docsobra";
  const NUM = { contrato: "ct", ot: "ot", acta: "ae" };
  const NOMBRES = { contrato: "Contrato", ot: "Orden de trabajo", acta: "Acta de entrega" };
  const ESTADOS = { borrador: "Borrador", enviado: "Esperando firma", firmado: "Firmado", anulado: "Anulado" };
  const t = s => String(s == null ? "" : s).trim();
  const fechaO = s => /^\d{4}-\d{2}-\d{2}$/.test(t(s)) ? t(s) : null;
  const hoy = () => (d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10))(new Date());
  const Q = n => "Q " + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fLarga = f => { if (!f) return ""; const [y, m, d] = String(f).slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString("es-GT", { day: "numeric", month: "long", year: "numeric" }); };

  const PLANTILLA = `CONTRATO DE OBRA ELÉCTRICA {numero}

En la ciudad de {ciudad}, el {fecha}, NOSOTROS: por una parte, {empresa_representante}, quien se identifica con el Documento Personal de Identificación (DPI) con Código Único de Identificación (CUI) número {empresa_rep_dpi}, extendido por el Registro Nacional de las Personas de la República de Guatemala, y actúa en su calidad de {empresa_puesto} de la entidad {empresa}, con Número de Identificación Tributaria (NIT) {empresa_nit} y domicilio en {empresa_direccion}, calidad que acredita con el acta notarial de su nombramiento debidamente inscrita en el Registro Mercantil General de la República, entidad a la que en adelante se le denominará «EL CONTRATISTA»; y por la otra parte, {cliente_representante}, quien se identifica con el Documento Personal de Identificación (DPI) con Código Único de Identificación (CUI) número {cliente_rep_dpi}, extendido por el Registro Nacional de las Personas de la República de Guatemala, y actúa en su calidad de {cliente_puesto} de {cliente}, con Número de Identificación Tributaria (NIT) {cliente_nit} y domicilio en {cliente_direccion}, calidad que acredita con el documento que lo faculta para este acto, a quien en adelante se le denominará «EL CLIENTE». Los comparecientes aseguran ser de los datos de identificación personal indicados, hallarse en el libre ejercicio de sus derechos civiles, y que las representaciones que ejercitan son suficientes de conformidad con la ley y a su juicio para el otorgamiento del presente contrato. En tal virtud, por el presente acto celebran CONTRATO DE OBRA ELÉCTRICA, contenido en las cláusulas siguientes:

PRIMERA. Antecedentes. EL CLIENTE solicitó a EL CONTRATISTA una propuesta técnica y económica para la ejecución de trabajos eléctricos. EL CONTRATISTA presentó la propuesta {propuesta}, la cual fue revisada y aceptada por EL CLIENTE. Dicha propuesta, con su alcance, condiciones y anexos, forma parte integral de este contrato. Si existiera alguna diferencia entre la propuesta y este contrato, prevalecerá lo establecido en el presente documento.

SEGUNDA. Objeto. Por el presente contrato, EL CONTRATISTA se obliga a ejecutar la obra denominada «{trabajo}»{en_sitio}, suministrando la mano de obra calificada, la dirección técnica, las herramientas, el equipo y los materiales indicados en la propuesta, de acuerdo con las normas técnicas vigentes de la empresa distribuidora de energía eléctrica que corresponda y con las buenas prácticas de la ingeniería eléctrica.

TERCERA. Alcance de los trabajos. La obra comprende lo siguiente: {alcance}. No forman parte de este contrato, y corren por cuenta y bajo la responsabilidad de EL CLIENTE, los siguientes conceptos: {no_incluye}. Cualquier trabajo que no esté descrito expresamente en esta cláusula o en la propuesta se considerará trabajo adicional y se regirá por lo establecido en la cláusula décima tercera de este contrato.

CUARTA. Especificaciones técnicas. Los trabajos se ejecutarán conforme a los planos, cálculos y especificaciones de la propuesta, a las Normas Técnicas del Servicio de Distribución y demás disposiciones emitidas por la Comisión Nacional de Energía Eléctrica, y a las normas de construcción de la empresa distribuidora que corresponda. Cuando la distribuidora exija cambios a los planos o a los materiales durante su revisión, EL CONTRATISTA informará a EL CLIENTE el efecto que dichos cambios tengan en el precio y en el plazo, y se procederá conforme a lo establecido para los trabajos adicionales.

QUINTA. Materiales y equipos. Los materiales y equipos que EL CONTRATISTA suministre serán nuevos, de la calidad indicada en la propuesta y aptos para el uso al que se destinan. Cuando algún material no esté disponible en el mercado en el momento de la compra, EL CONTRATISTA podrá sustituirlo por otro de igual o mejor calidad, previo aviso a EL CLIENTE. Los materiales que se almacenen en el sitio de la obra quedarán bajo la custodia de EL CLIENTE a partir de su entrega en el sitio, por lo que éste deberá proporcionar un lugar seguro para su resguardo; los faltantes o daños que sufran por robo o hurto en el sitio, sin culpa de EL CONTRATISTA, serán cubiertos por EL CLIENTE.

SEXTA. Precio. El precio total y fijo de la obra es de {monto} ({monto_letras}){con_iva}. El precio comprende todos los costos directos e indirectos necesarios para ejecutar la obra dentro del alcance pactado, incluyendo mano de obra, materiales, transporte y equipo descritos en la propuesta. El precio no incluye trabajos adicionales, permisos, licencias, fianzas ni pagos que por ley o por disposición de la distribuidora correspondan a EL CLIENTE.

SÉPTIMA. Forma de pago. EL CLIENTE pagará el precio de la siguiente manera: {forma_pago} Para dar inicio a los trabajos, EL CLIENTE deberá cancelar un anticipo equivalente al setenta por ciento (70 %) del precio total{anticipo_txt}. Los pagos se harán por medio de transferencia bancaria, depósito o cheque a nombre de EL CONTRATISTA, quien emitirá el comprobante que corresponda por cada pago recibido. El anticipo se amortizará en su totalidad con el pago final.

OCTAVA. Plazo. EL CONTRATISTA ejecutará la obra en un plazo de {plazo}. El plazo empezará a correr a partir de la fecha en que EL CLIENTE haya cancelado el anticipo del setenta por ciento (70 %) y se cuente con la aprobación de los trámites ante la empresa distribuidora de energía eléctrica. La fecha estimada de inicio es el {inicio}. El plazo se ampliará automáticamente por el mismo tiempo que dure cualquier atraso que no sea imputable a EL CONTRATISTA, tales como demoras en los trámites o inspecciones de la distribuidora, falta de pago oportuno, falta de acceso al sitio, lluvia intensa u otras condiciones climáticas que impidan trabajar con seguridad, cambios solicitados por EL CLIENTE, o casos de fuerza mayor.

NOVENA. Obligaciones de EL CONTRATISTA. Además de las establecidas en otras cláusulas, EL CONTRATISTA se obliga a: a) ejecutar la obra con personal capacitado y bajo la dirección de un profesional de la ingeniería eléctrica; b) cumplir las normas técnicas de la distribuidora y las normas de seguridad industrial y salud ocupacional aplicables; c) proporcionar a su personal el equipo de protección necesario; d) mantener el área de trabajo en orden y retirar los desechos propios de la obra al terminarla; e) informar a EL CLIENTE sobre el avance de los trabajos cuando éste lo solicite; f) gestionar ante la distribuidora los trámites técnicos que le correspondan como empresa constructora, con la documentación que le proporcione EL CLIENTE; y g) responder por los daños que su personal cause en el sitio por negligencia comprobada.

DÉCIMA. Obligaciones de EL CLIENTE. EL CLIENTE se obliga a: a) pagar el precio en la forma y plazos convenidos; b) dar a EL CONTRATISTA acceso libre y seguro al sitio de la obra en los días y horarios acordados; c) obtener por su cuenta y a su costo los permisos de derecho de vía, las autorizaciones municipales y cualquier otra licencia que la ley o la distribuidora exijan al propietario o usuario del servicio; d) cubrir la fianza o el depósito que la distribuidora requiera para la contratación del contador o medidor; e) proporcionar en tiempo los documentos y datos que se necesiten para los trámites, incluyendo los de los propietarios de los terrenos por donde pase la línea; y f) designar a una persona como enlace para coordinar la ejecución de la obra. Estos trámites los debe realizar el cliente, y los atrasos que se deriven de su falta de cumplimiento no serán imputables a EL CONTRATISTA.

DÉCIMA PRIMERA. Representantes de las partes. Cada parte designará a una persona como su representante para la coordinación de la obra, quien estará facultada para recibir comunicaciones, coordinar los accesos y firmar las constancias de avance. EL CONTRATISTA designa como responsable técnico de la obra al profesional de la ingeniería eléctrica que indique en la propuesta o por escrito al iniciar los trabajos. El cambio de representante deberá comunicarse por escrito a la otra parte.

DÉCIMA SEGUNDA. Trámites ante la distribuidora. Las partes reconocen que la energización de la obra depende de la revisión, aprobación y conexión por parte de la empresa distribuidora de energía eléctrica, la cual es ajena a este contrato. EL CONTRATISTA preparará los planos y documentos técnicos que le correspondan y dará seguimiento a la gestión, pero no será responsable por los tiempos, requisitos adicionales o cobros que la distribuidora establezca. Los pagos que la distribuidora requiera serán cubiertos por EL CLIENTE.

DÉCIMA TERCERA. Trabajos adicionales y órdenes de cambio. Todo trabajo adicional, relacionado o no con la obra, así como cualquier modificación al alcance, se cotizará por separado y se cobrará aparte. Ningún trabajo adicional se ejecutará sin una orden de cambio firmada por ambas partes, en la que se indique la descripción del trabajo, su precio y el efecto en el plazo. Las órdenes de cambio firmadas forman parte de este contrato.

DÉCIMA CUARTA. Personal y relación laboral. El personal que EL CONTRATISTA emplee para la ejecución de la obra dependerá exclusivamente de éste, por lo que no existirá relación laboral alguna entre dicho personal y EL CLIENTE. EL CONTRATISTA será el único responsable del pago de salarios, prestaciones laborales, cuotas de seguridad social y demás obligaciones que la ley le imponga como patrono.

DÉCIMA QUINTA. Seguridad. Ambas partes cooperarán para que los trabajos se realicen en condiciones seguras. EL CLIENTE informará a EL CONTRATISTA sobre cualquier riesgo especial existente en el sitio. EL CONTRATISTA podrá suspender temporalmente los trabajos cuando las condiciones del sitio o del clima pongan en riesgo la vida o la salud de las personas, sin que ello constituya incumplimiento, y lo notificará a EL CLIENTE.

DÉCIMA SEXTA. Medio ambiente. EL CONTRATISTA procurará reducir el impacto ambiental de los trabajos, evitará la tala o poda innecesaria de árboles y retirará del sitio los empaques, cables y demás residuos que genere la obra. Cuando para la ejecución de la obra sea necesaria la poda o tala de árboles, la obtención de la licencia correspondiente ante la autoridad competente corresponderá a EL CLIENTE, salvo pacto en contrario.

DÉCIMA SÉPTIMA. Horario y orden en el sitio. Los trabajos se realizarán en días y horas hábiles, salvo que las partes acuerden trabajar en otros horarios por necesidades de la obra o por los cortes de energía que programe la distribuidora. EL CONTRATISTA respetará los reglamentos internos de EL CLIENTE que le sean comunicados por escrito antes del inicio de los trabajos. Los trabajos que por pedido de EL CLIENTE deban realizarse en horario nocturno, en días de descanso o en condiciones especiales de acceso podrán tener un costo adicional, que se acordará por escrito.

DÉCIMA OCTAVA. Supervisión. EL CLIENTE podrá supervisar la ejecución de la obra por sí o por medio de la persona que designe, siempre que no interfiera con el desarrollo normal de los trabajos ni con las normas de seguridad. Las observaciones se harán por escrito para que EL CONTRATISTA las atienda dentro de un tiempo razonable.

DÉCIMA NOVENA. Pruebas y puesta en servicio. Antes de solicitar la conexión a la distribuidora, EL CONTRATISTA realizará las pruebas y mediciones que correspondan al tipo de obra, tales como continuidad, aislamiento, resistencia de puesta a tierra y verificación de conexiones, y dejará constancia de sus resultados. EL CLIENTE o su representante podrán presenciar dichas pruebas. La puesta en servicio quedará sujeta a la inspección y aprobación de la distribuidora y a la instalación del equipo de medición por parte de ésta.

VIGÉSIMA. Documentos de entrega. Al terminar la obra, EL CONTRATISTA entregará a EL CLIENTE los planos finales de lo construido, los resultados de las pruebas realizadas, las garantías de los fabricantes de los equipos instalados y las recomendaciones básicas de operación y mantenimiento. A solicitud de EL CLIENTE, EL CONTRATISTA dará una explicación breve al personal que éste designe sobre el uso seguro de las instalaciones.

VIGÉSIMA PRIMERA. Recepción y entrega. Al concluir los trabajos, EL CONTRATISTA notificará a EL CLIENTE y ambas partes firmarán un acta de entrega en la que se hará constar el estado de la obra. EL CLIENTE contará con cinco días hábiles a partir de la notificación para formular observaciones por escrito; si no lo hiciere en ese plazo, la obra se tendrá por recibida a su entera satisfacción. Las observaciones que se formulen y que correspondan al alcance contratado serán atendidas por EL CONTRATISTA sin costo adicional.

VIGÉSIMA SEGUNDA. Garantía. {garantia} La garantía no cubre daños causados por mal uso, sobrecargas, descargas atmosféricas, variaciones de voltaje de la red, intervención de terceros, falta de mantenimiento o casos de fuerza mayor. Los equipos y materiales tendrán además la garantía que otorgue su fabricante.

VIGÉSIMA TERCERA. Seguros y responsabilidad. EL CONTRATISTA responderá por los daños que, por su culpa o negligencia o la de su personal, se causen a EL CLIENTE o a terceros durante la ejecución de la obra. EL CONTRATISTA no será responsable por daños indirectos, lucro cesante, pérdida de producción o interrupciones del servicio eléctrico que se deriven de maniobras de la distribuidora, de fallas de la red pública o de la operación de las instalaciones de EL CLIENTE. Si EL CLIENTE requiere que EL CONTRATISTA contrate un seguro específico para la obra, su costo se sumará al precio pactado.

VIGÉSIMA CUARTA. Fianzas. Cuando EL CLIENTE requiera que EL CONTRATISTA garantice el anticipo o el cumplimiento del contrato por medio de fianza emitida por una afianzadora autorizada para operar en Guatemala, las partes acordarán por escrito el monto y la vigencia de la fianza, y su costo será cubierto por EL CLIENTE, salvo que la propuesta indique lo contrario. Las fianzas que la distribuidora exija al usuario del servicio, incluida la fianza para la contratación del contador, corren por cuenta de EL CLIENTE.

VIGÉSIMA QUINTA. Caso fortuito y fuerza mayor. Ninguna de las partes será responsable por el incumplimiento de sus obligaciones cuando éste se deba a caso fortuito o fuerza mayor, debidamente comprobados, tales como desastres naturales, disturbios, disposiciones de autoridad competente o desabastecimiento general de materiales. La parte afectada lo notificará a la otra a la brevedad posible, y el plazo se ampliará por el tiempo que dure el impedimento.

VIGÉSIMA SEXTA. Mora en los pagos. Si EL CLIENTE no realiza los pagos en las fechas convenidas, EL CONTRATISTA podrá suspender los trabajos hasta que se le pague lo adeudado, sin responsabilidad de su parte, y el plazo se ampliará por el tiempo que dure la suspensión. Los materiales suministrados y la obra ejecutada seguirán siendo propiedad de EL CONTRATISTA mientras no hayan sido pagados en su totalidad.

VIGÉSIMA SÉPTIMA. Impuestos. Cada una de las partes cubrirá los impuestos que le correspondan conforme a la ley. Cuando EL CLIENTE sea agente de retención del Impuesto al Valor Agregado o del Impuesto Sobre la Renta, entregará a EL CONTRATISTA la constancia de retención correspondiente a cada pago, dentro del plazo que fija la ley; mientras no la entregue, el monto retenido se tendrá como saldo pendiente de pago.

VIGÉSIMA OCTAVA. Terminación anticipada. El presente contrato podrá darse por terminado de forma anticipada: a) por mutuo acuerdo de las partes, hecho constar por escrito; b) por incumplimiento grave de cualquiera de las partes, si dentro de los quince días siguientes a la notificación escrita del incumplimiento éste no ha sido corregido; o c) por caso fortuito o fuerza mayor que impida continuar la obra por más de sesenta días. En cualquier caso de terminación, EL CLIENTE pagará a EL CONTRATISTA el valor de los trabajos ejecutados y de los materiales adquiridos para la obra hasta la fecha de terminación, y EL CONTRATISTA devolverá la parte del anticipo que no haya sido amortizada con dichos trabajos y materiales.

VIGÉSIMA NOVENA. Confidencialidad. Las partes se obligan a guardar reserva sobre la información técnica, comercial y financiera que conozcan con motivo de este contrato, y a no divulgarla a terceros sin autorización de la otra parte, salvo que la ley o una autoridad competente lo requiera.

TRIGÉSIMA. Planos y documentos técnicos. Los planos, memorias de cálculo y demás documentos técnicos que EL CONTRATISTA elabore para la obra serán entregados a EL CLIENTE para su uso en la operación y el mantenimiento de sus instalaciones. EL CONTRATISTA conserva el derecho de utilizar dicha información como referencia de su experiencia, sin revelar datos confidenciales de EL CLIENTE.

TRIGÉSIMA PRIMERA. Cesión. Ninguna de las partes podrá ceder total ni parcialmente los derechos y obligaciones de este contrato sin el consentimiento previo y por escrito de la otra. EL CONTRATISTA podrá subcontratar trabajos especializados, manteniendo frente a EL CLIENTE la responsabilidad por la totalidad de la obra.

TRIGÉSIMA SEGUNDA. Notificaciones. Las partes señalan como lugar para recibir notificaciones las direcciones indicadas en la comparecencia de este contrato. Cualquier cambio de dirección deberá comunicarse por escrito; mientras no se haga, las notificaciones hechas en la dirección señalada se tendrán por válidas. También serán válidas las comunicaciones por correo electrónico o mensajería instantánea a los números y direcciones que las partes usen habitualmente para coordinar la obra.

TRIGÉSIMA TERCERA. Controversias. Las partes procurarán resolver de forma directa y amistosa cualquier diferencia que surja de la interpretación o ejecución de este contrato. De no lograrlo en un plazo de treinta días, se someterán a los tribunales de la ciudad de {ciudad}, para lo cual renuncian al fuero de su domicilio.

TRIGÉSIMA CUARTA. Documentos del contrato e integridad. Forman parte de este contrato la propuesta aceptada, los planos aprobados, las órdenes de cambio firmadas, las estimaciones o recibos de pago y el acta de entrega. Este contrato y sus anexos contienen la totalidad de lo convenido entre las partes y sustituyen cualquier acuerdo verbal o escrito anterior sobre el mismo objeto. Si alguna cláusula llegara a ser declarada inválida, las demás conservarán su validez. Cualquier modificación a este contrato deberá constar por escrito y estar firmada por ambas partes.

TRIGÉSIMA QUINTA. Aceptación. Los comparecientes, en las calidades con que actúan, manifiestan que aceptan el contenido íntegro del presente contrato. Leído lo escrito y enterados de su contenido, objeto, validez y efectos legales, lo ratifican, aceptan y firman en dos ejemplares de igual valor, uno para cada parte.`;
  const PLANTILLA_INFORMAL = `ACUERDO DE TRABAJO {numero}

En {ciudad}, el {fecha}, {empresa}, NIT {empresa_nit}, representada por {empresa_representante}, {empresa_puesto}, a quien en adelante se le llama «EL CONTRATISTA»; y {cliente}, NIT {cliente_nit}, representada por {cliente_representante}, {cliente_puesto}, a quien en adelante se le llama «EL CLIENTE», acordamos lo siguiente:

1. Trabajo. EL CONTRATISTA hará el trabajo «{trabajo}»{en_sitio}, según la propuesta {propuesta}, que forma parte de este acuerdo. El trabajo incluye: {alcance}.

2. Lo que no incluye. No están incluidos y corren por cuenta del cliente: {no_incluye}. Estos trámites los debe realizar el cliente.

3. Precio. El precio total es de {monto} ({monto_letras}){con_iva}.

4. Pago. Para empezar, EL CLIENTE paga un anticipo del setenta por ciento (70 %){anticipo_txt}. {forma_pago} Cada pago se hace por transferencia, depósito o cheque a nombre de EL CONTRATISTA.

5. Tiempo de entrega. El trabajo se entrega en {plazo}. Este tiempo empieza a correr desde que se recibe el anticipo del 70 % y se tienen aprobados los trámites con la distribuidora de energía. Si hay atrasos que no dependen de EL CONTRATISTA, como trámites de la distribuidora, lluvia, falta de pago o cambios que pida EL CLIENTE, el tiempo se corre por los mismos días.

6. Trabajos extra. Cualquier trabajo adicional o relacionado que no esté en la propuesta se cotiza aparte y se cobra aparte. No se hace ningún trabajo extra sin que EL CLIENTE lo apruebe por escrito.

7. Compromisos de EL CLIENTE. Dar acceso al lugar de trabajo, pagar a tiempo, entregar los documentos que se necesiten para los trámites y conseguir los permisos de derecho de vía y los permisos municipales.

8. Compromisos de EL CONTRATISTA. Hacer el trabajo con personal capacitado, con el equipo de seguridad necesario y conforme a las normas de la distribuidora, y dejar el lugar limpio al terminar.

9. Entrega y garantía. Al terminar se firma un acta de entrega. EL CLIENTE tiene cinco días hábiles para avisar por escrito cualquier observación. {garantia}

10. Si se suspende. Si EL CLIENTE no paga a tiempo, EL CONTRATISTA puede detener el trabajo hasta recibir el pago. Si el acuerdo se termina antes, EL CLIENTE paga lo trabajado y el material comprado hasta ese día, y EL CONTRATISTA devuelve lo que sobre del anticipo.

11. Diferencias. Las partes buscarán arreglar cualquier diferencia hablando directamente. Si no se logra, se someten a los tribunales de {ciudad}.

Leído este acuerdo, las partes lo aceptan y firman en dos ejemplares, uno para cada parte.`;
  const CAMPOS = ["numero", "ciudad", "fecha", "empresa", "empresa_nit", "empresa_representante", "empresa_puesto", "cliente", "cliente_nit", "cliente_representante", "cliente_puesto", "trabajo", "en_sitio", "propuesta", "monto", "monto_letras", "con_iva", "anticipo", "forma_pago", "inicio", "plazo", "garantia", "empresa_direccion", "empresa_rep_dpi", "cliente_direccion", "cliente_rep_dpi", "alcance", "no_incluye", "anticipo_txt"];
  const CONTRATOS_EN_REVISION = true;
  const MSG_REVISION = "Los contratos están en revisión legal. Por ahora solo se pueden ver.";
  const libre = tipo => { if (CONTRATOS_EN_REVISION && tipo === "contrato") throw new Error(MSG_REVISION); };
  const CLAVE_PL = { formal: "contrato_plantilla", informal: "contrato_plantilla_informal" };
  const BASE_PL = { formal: PLANTILLA, informal: PLANTILLA_INFORMAL };

  const vacio = () => ({ v: 1, sig: 1, docs: [] });
  function leer() { try { const d = JSON.parse(localStorage.getItem(CLAVE)); if (d && d.v === 1) return d; } catch (e) {} return vacio(); }
  function escribir(d) { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { throw new Error("No se pudo guardar en esta computadora. Revise el espacio del navegador."); } }
  async function ok(r, msg) { if (r.error) throw new Error(msg); return r.data; }

  async function plantillaContrato(tipo = "formal") {
    const cl = CLAVE_PL[tipo] || CLAVE_PL.formal, base = BASE_PL[tipo] || PLANTILLA;
    if (!nube) { try { const v = (JSON.parse(localStorage.getItem("emtecsa.sistema.cotizaciones")) || {}).ajustes; if (v && t(v[cl])) return v[cl]; } catch (e) {} return base; }
    const r = await sb.from("ajustes").select("valor").eq("clave", cl).maybeSingle();
    return (r.data && typeof r.data.valor === "string" && t(r.data.valor)) ? r.data.valor : base;
  }
  async function guardarPlantillaContrato(texto, tipo = "formal") {
    libre("contrato");
    const cl = CLAVE_PL[tipo] || CLAVE_PL.formal;
    const v = t(texto); if (v.length < 50) throw new Error("El contrato quedó muy corto.");
    if (!nube) { const k = "emtecsa.sistema.cotizaciones"; let d = {}; try { d = JSON.parse(localStorage.getItem(k)) || {}; } catch (e) {} d.ajustes = d.ajustes || {}; d.ajustes[cl] = v; localStorage.setItem(k, JSON.stringify(d)); return; }
    await ok(await sb.from("ajustes").upsert({ clave: cl, valor: v }), "No se pudo guardar el contrato.");
  }

  async function documentosObra(obraId) {
    if (!nube) return leer().docs.filter(x => x.obra_id === obraId).sort((a, b) => String(a.creado).localeCompare(String(b.creado)));
    return ok(await sb.from("obra_documentos").select("*").eq("obra_id", obraId).order("creado"), "No se pudieron leer los documentos de la obra.");
  }
  async function numerosDe(tipo) {
    if (!nube) return leer().docs.filter(x => x.tipo === tipo).map(x => x.numero);
    return (await ok(await sb.from("obra_documentos").select("numero").eq("tipo", tipo), "")).map(x => x.numero);
  }
  async function doc(id) {
    if (!nube) { const x = leer().docs.find(z => z.id === id); if (!x) throw new Error("Ese documento ya no existe."); return x; }
    const x = await ok(await sb.from("obra_documentos").select("*").eq("id", id).maybeSingle(), "No se pudo leer el documento.");
    if (!x) throw new Error("Ese documento ya no existe."); return x;
  }

  async function guardarDocumento(obra, x0) {
    const tipo = NOMBRES[x0.tipo] ? x0.tipo : null; if (!tipo) throw new Error("Ese documento no existe.");
    libre(tipo);
    const fila = { fecha: fechaO(x0.fecha) || hoy(), datos: x0.datos || {}, programacion_fecha: fechaO(x0.programacion_fecha), actualizado: new Date().toISOString() };
    if (x0.id) {
      const v = await doc(x0.id);
      if (v.estado === "firmado" || v.estado === "anulado") throw new Error("Un documento firmado no se cambia.");
      if (!nube) { const d = leer(); Object.assign(d.docs.find(z => z.id === x0.id), fila); escribir(d); return x0.id; }
      await ok(await sb.from("obra_documentos").update(fila).eq("id", x0.id), "No se pudo guardar el documento."); return x0.id;
    }
    const numero = await D.numeroDe(NUM[tipo], await numerosDe(tipo));
    fila.datos = { ...fila.datos, numero };
    if (!nube) { const d = leer(); const id = d.sig++; d.docs.push({ id, obra_id: obra.id, tipo, numero, estado: "borrador", firma: null, creado: new Date().toISOString(), ...fila }); escribir(d); return id; }
    return (await ok(await sb.from("obra_documentos").insert({ obra_id: obra.id, tipo, numero, estado: "borrador", ...fila }).select("id").single(), "No se pudo guardar el documento.")).id;
  }
  async function poner(id, cambios) {
    if (!nube) { const d = leer(); Object.assign(d.docs.find(z => z.id === id), cambios, { actualizado: new Date().toISOString() }); escribir(d); return; }
    await ok(await sb.from("obra_documentos").update({ ...cambios, actualizado: new Date().toISOString() }).eq("id", id), "No se pudo guardar el documento.");
  }
  async function mandarDocumento(id) { const x = await doc(id); libre(x.tipo); if (x.estado === "borrador") await poner(id, { estado: "enviado" }); }
  async function regresarDocumento(id) { const x = await doc(id); libre(x.tipo); if (x.estado !== "enviado") throw new Error("Solo se regresa un documento que espera firma."); await poner(id, { estado: "borrador" }); }
  async function firmarDocumento(id, f) {
    const x = await doc(id); libre(x.tipo); if (x.estado === "firmado") throw new Error("Ya está firmado.");
    const n = t(f.nombre).replace(/\s+/g, " "); if (n.length < 3) throw new Error("Escriba el nombre de quien firma.");
    if (f.firma && !/^data:image\/png;base64,/.test(f.firma)) throw new Error("Falta la firma.");
    await poner(id, { estado: "firmado", firma: { nombre: n, puesto: t(f.puesto) || null, firma: f.firma || null, fecha: new Date().toISOString(), en: f.en || "sistema", por: t(f.por) || null } });
  }
  async function anularDocumento(id, motivo) { libre((await doc(id)).tipo); if (!t(motivo)) throw new Error("Escriba por qué se anula."); await poner(id, { estado: "anulado", motivo_anulado: t(motivo) }); }
  async function quitarDocumento(id) {
    const x = await doc(id); libre(x.tipo); if (x.estado !== "borrador") throw new Error("Solo se quita un documento en borrador.");
    if (!nube) { const d = leer(); d.docs = d.docs.filter(z => z.id !== id); escribir(d); return; }
    await ok(await sb.from("obra_documentos").delete().eq("id", id), "No se pudo quitar el documento.");
  }

  async function datosContrato(obra, rep) {
    const [emp, cli, cot, cat, r] = await Promise.all([D.empresa(), D.cliente(obra.cliente_id).catch(() => null), obra.cotizacion_id ? D.cotizacion(obra.cotizacion_id).catch(() => null) : null, D.catalogo(), D.resumenCobros().catch(() => null)]);
    const k = cot ? D.calcularCotizacion(cot, cat) : null;
    const plan = r ? r.partes.filter(p => p.obra_id === obra.id && (p.orden || 0) < 100) : [];
    const ant = plan.find(p => /anticipo/i.test(p.descripcion));
    const total = k ? k.total : plan.reduce((a, p) => a + p.monto, 0);
    const sitio = cli && (cli.sitios || []).find(s => s.id === obra.sitio_id);
    const cs = (cli && cli.contactos) || [];
    const ct = (cot && cs.find(c => c.id === cot.contacto_id)) || cs.find(c => c.principal) || null;
    const cond = (cot && cot.condiciones) || {};
    const fin = (obra.etapas || []).map(e => e.fin).filter(Boolean).sort().pop();
    const dias = obra.fecha_inicio && fin ? D.habilesEntre(obra.fecha_inicio, fin) + 1 : null;
    const formaPlan = plan.length ? plan.map(p => `${p.descripcion}${p.porcentaje != null ? ` (${p.porcentaje} %)` : ""}: ${Q(p.monto)}`).join("; ") + "." : "";
    return {
      numero: "", ciudad: emp.ciudad || "Guatemala", fecha: fLarga(hoy()),
      empresa: emp.razon_social || emp.nombre || "EMTECSA", empresa_nit: emp.nit ? D.nitBonito(emp.nit) : "", empresa_representante: emp.rep_nombre || emp.firma_nombre || "", empresa_puesto: emp.rep_puesto || emp.firma_puesto || "", empresa_rep_dpi: emp.rep_dpi || "", empresa_direccion: emp.direccion || "",
      cliente: cli ? (cli.razon_social || cli.nombre) : "", cliente_nit: cli ? D.nitBonito(cli.nit || "CF") : "", cliente_representante: (rep && rep.nombre) || (ct && ct.nombre) || "", cliente_puesto: (rep && rep.puesto) || (ct && ct.puesto) || "", cliente_rep_dpi: (rep && rep.dpi) || "", cliente_direccion: cli ? cli.direccion || (sitio && [sitio.direccion, sitio.municipio, sitio.departamento].filter(Boolean).join(", ")) || "" : "",
      alcance: cot ? D.incluyeDe(cot, k).join("; ") : "", no_incluye: cot ? D.renglones(cot.alcance_excluye).join("; ") : "",
      anticipo_txt: ant ? `, es decir ${Q(ant.monto)}` : total ? `, es decir ${Q(Math.round(total * 70) / 100)}` : "",
      trabajo: obra.titulo || (cot && cot.titulo) || "", en_sitio: sitio ? `, en ${[sitio.nombre, sitio.direccion, sitio.municipio, sitio.departamento].filter(Boolean).join(", ")}` : "",
      propuesta: cot ? cot.numero + (Number(cot.version) > 1 ? ` versión ${cot.version}` : "") : "aceptada por EL CLIENTE",
      monto: Q(total), monto_letras: D.enLetras(total), con_iva: k && k.iva ? ", con IVA incluido" : "",
      anticipo: ant ? Q(ant.monto) : "", forma_pago: t(cond.forma_pago) || formaPlan || "Según el plan de pagos acordado.",
      inicio: obra.fecha_inicio ? fLarga(obra.fecha_inicio) : "la fecha que acuerden las partes", plazo: dias ? `${dias} días hábiles, hasta el ${fLarga(fin)}` : (t(cond.tiempo_entrega) || "el tiempo indicado en la propuesta"),
      garantia: t(cond.garantia) || "EL CONTRATISTA garantiza la mano de obra por doce meses desde la entrega. Los equipos tienen la garantía de su fabricante."
    };
  }
  function llenar(plantilla, v) { return plantilla.replace(/\{([a-z_]+)\}/g, (m, k) => k === "numero" && !t(v.numero) ? m : CAMPOS.includes(k) ? (t(v[k]) || (k === "en_sitio" || k === "con_iva" || k === "anticipo_txt" ? "" : "______")) : m); }

  async function datosOT(obra, fecha, recursosDia) {
    const [cli, pl, cat] = await Promise.all([D.cliente(obra.cliente_id).catch(() => null), D.plantillasCheck().catch(() => ({})), D.catalogo()]);
    const sitio = cli && (cli.sitios || []).find(s => s.id === obra.sitio_id);
    const et = (obra.etapas || []).slice().sort((a, b) => a.orden - b.orden);
    const delDia = et.filter(e => !e.hecha && e.inicio && e.fin && e.inicio <= fecha && e.fin >= fecha);
    const toca = delDia.length ? delDia : et.filter(e => !e.hecha).slice(0, 1);
    const porMat = Object.fromEntries(cat.materiales.map(m => [m.id, m]));
    const material = (obra.previstos || []).filter(p => Number(p.cantidad) > 0).map(p => { const m = porMat[p.material_id]; return { d: m ? m.descripcion : "Material", codigo: m ? m.codigo : "", unidad: m ? m.unidad || "" : "", c: Number(p.cantidad) }; });
    const sitioTxt = sitio ? [sitio.nombre, sitio.direccion, sitio.municipio, sitio.departamento].filter(Boolean).join(", ") : "";
    return {
      fecha, obra: { numero: obra.numero, titulo: obra.titulo || "", responsable: obra.responsable || "" },
      cliente: cli ? (cli.razon_social || cli.nombre) : "", contacto: cli ? (((cli.contactos || []).find(c => c.principal) || {}).nombre || "") : "", telefono: cli ? cli.telefono || "" : "",
      sitio: sitioTxt, mapa: sitio && sitio.lat != null && sitio.lng != null ? `https://maps.google.com/?q=${sitio.lat},${sitio.lng}` : "",
      recursos: recursosDia.map(x => ({ nombre: x.nombre, tipo: x.tipo, detalle: x.detalle || "", personas: x.personas || null, telefono: x.telefono || "", turno: x.turno, nota: x.nota || "" })),
      etapas: toca.map(e => ({ nombre: e.nombre, inicio: e.inicio, fin: e.fin })),
      material, seguridad: (pl.seguridad || []).slice(0, 20)
    };
  }

  async function datosActa(obra, extra) {
    const [cli, inst, cat, chk] = await Promise.all([D.cliente(obra.cliente_id).catch(() => null), D.instalacion ? D.instalacion(obra.id).catch(() => []) : [], D.catalogo(), D.checklist ? D.checklist(obra.id, "entrega").catch(() => []) : []]);
    const porMat = Object.fromEntries(cat.materiales.map(m => [m.id, m]));
    const sitio = cli && (cli.sitios || []).find(s => s.id === obra.sitio_id);
    const grupos = {};
    inst.forEach(x => { const g = grupos[x.grupo] = grupos[x.grupo] || []; const m = porMat[x.material_id]; g.push({ d: m ? m.descripcion : "Material", c: x.cantidad, unidad: m ? m.unidad || "" : "", instalado: !!x.instalado }); });
    const equipos = sitio ? (sitio.equipos || []).map(e => ({ tipo: e.tipo || "", d: [{ transformador: "Transformador", tablero: "Tablero", medidor: "Medidor" }[e.tipo] || "Equipo", e.kva ? `${e.kva} kVA` : "", e.marca].filter(Boolean).join(" · "), serie: e.serie || "", kva: e.kva || null })) : [];
    return {
      fecha: fechaO(extra.fecha) || hoy(), obra: { numero: obra.numero, titulo: obra.titulo || "" }, cliente: cli ? (cli.razon_social || cli.nombre) : "", sitio: sitio ? [sitio.nombre, sitio.municipio, sitio.departamento].filter(Boolean).join(", ") : "",
      instalado: Object.entries(grupos).map(([g, l]) => ({ g, l })), equipos,
      revision: chk.map(x => ({ texto: x.texto, hecho: !!x.hecho, nota: x.nota || "" })),
      pruebas: t(extra.pruebas), observaciones: t(extra.observaciones), recibe: { nombre: t(extra.nombre), puesto: t(extra.puesto) }, entrega: t(extra.entrega)
    };
  }

  Object.assign(D, { TIPOS_DOC_OBRA: NOMBRES, ESTADOS_DOC_OBRA: ESTADOS, CAMPOS_CONTRATO: CAMPOS, PLANTILLA_CONTRATO: PLANTILLA, PLANTILLAS_CONTRATO: BASE_PL, CONTRATOS_EN_REVISION, plantillaContrato, guardarPlantillaContrato, documentosObra, docObra: doc, guardarDocumento, mandarDocumento, regresarDocumento, firmarDocumento, anularDocumento, quitarDocumento, datosContrato, llenarContrato: llenar, datosOT, datosActa });
})();
