/* Panel de gestión de SOMA: Resumen, Solicitudes, Agenda y Pacientes (cartera).
   Datos administrativos (contacto, citas y pagos). La historia clínica NO se lleva aquí.
   Lo usa admin.js: SomaGestion.montar(seccion, elemento, contexto). */
window.SomaGestion = (() => {
  const D = window.SomaDatos, esc = D.esc, fmt = D.formatoPesos;
  const TZ = "America/Bogota";
  let G = { solicitudes: [], pacientes: [], citas: [] };
  let ctx = null;          // { contenido(), toast(), irA(), raiz, seccion }
  const EST_EMP = { nueva: "Nueva", contactada: "Contactada", propuesta: "Propuesta enviada", cliente: "Cliente", descartada: "Descartada" };
  const TIPOS_EMP = ["Hogar geriátrico", "Empresa u oficina", "Comercio", "Gimnasio o club", "Otro"];
  const vista = { sub: "pacientes", filtroEmp: "activas", semana: 0, filtroPac: "activos", busca: "", pacienteId: null, filtroSol: "nueva", verCanceladas: false };

  const ESTADOS = { programada: "Programada", confirmada: "Confirmada", realizada: "Realizada", cancelada: "Cancelada", no_asistio: "No asistió" };
  const EST_SOL = { nueva: "Nueva", contactada: "Contactada", agendada: "Agendada", descartada: "Descartada" };
  const MEDIOS = ["Efectivo", "Nequi", "Daviplata", "Transferencia", "Tarjeta", "Otro"];

  /* ---------- Fechas (siempre en hora de Colombia) ---------- */
  const diaLocal = d => new Date(d).toLocaleDateString("en-CA", { timeZone: TZ });                       // AAAA-MM-DD
  const horaLocal = d => new Date(d).toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
  const hoy = () => diaLocal(new Date());
  const aISO = (dia, hora) => new Date(`${dia}T${hora}:00-05:00`).toISOString();
  const mediodia = dia => new Date(dia + "T12:00:00-05:00");
  const sumarDias = (dia, n) => { const d = mediodia(dia); d.setUTCDate(d.getUTCDate() + n); return diaLocal(d); };
  const lunesDe = dia => sumarDias(dia, -((mediodia(dia).getUTCDay() + 6) % 7));
  const fDia = dia => mediodia(dia).toLocaleDateString("es-CO", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
  const aFecha = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? mediodia(v) : new Date(v);   // "AAAA-MM-DD" solo, sin correrse un día
  const fCorta = v => aFecha(v).toLocaleDateString("es-CO", { timeZone: TZ, day: "numeric", month: "short" });
  const fHora = iso => new Date(iso).toLocaleTimeString("es-CO", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
  const nombreMes = () => mediodia(hoy()).toLocaleDateString("es-CO", { timeZone: TZ, month: "long" });
  const hace = iso => { const m = Math.round((Date.now() - new Date(iso)) / 60000); if (m < 1) return "ahora"; if (m < 60) return `hace ${m} min`; const h = Math.round(m / 60); return h < 24 ? `hace ${h} h` : fCorta(iso); };

  /* ---------- Utilidades ---------- */
  const waNum = t => { let d = String(t || "").replace(/\D/g, "").replace(/^00/, "").replace(/^0(?=57)/, ""); if (d.length === 10 && d.startsWith("3")) d = "57" + d; return d; };
  const sinTildes = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const waUrl = (t, texto) => `https://wa.me/${waNum(t)}?text=${encodeURIComponent(texto)}`;
  const primerNombre = n => String(n || "").trim().split(/\s+/)[0] || "";
  const paciente = id => G.pacientes.find(p => p.id === id);
  const total = c => (Number(c.valor) || 0) + (Number(c.recargo) || 0);
  const pendiente = c => c.estado === "programada" || c.estado === "confirmada";
  const contenido = () => ctx.contenido();

  function statsPaciente(p) {
    const cs = G.citas.filter(c => c.paciente_id === p.id).sort((a, b) => b.inicio.localeCompare(a.inicio));
    const realizadas = cs.filter(c => c.estado === "realizada");
    const proxima = cs.filter(c => pendiente(c) && new Date(c.inicio) >= Date.now() - 3600e3).map(c => c.inicio).sort()[0];
    return {
      citas: cs, sesiones: realizadas.length,
      ultima: realizadas.map(c => c.inicio).sort().pop(), proxima,
      pagado: realizadas.filter(c => c.pagado).reduce((s, c) => s + total(c), 0),
      saldo: realizadas.filter(c => !c.pagado).reduce((s, c) => s + total(c), 0)
    };
  }

  async function cargar() {
    const [s, p, c] = await Promise.all(["solicitudes", "pacientes", "citas"].map(t => D.crmListar(t)));
    const b = await D.crmListar("registro_borrados").catch(() => null);   // si falla, no bloquea el panel
    const e = await D.crmListar("empresas").catch(() => []);
    G = { solicitudes: s, pacientes: p, citas: c, borrados: b, empresas: e };
    actualizarInsignia();
  }
  const nuevas = () => G.solicitudes.filter(s => s.estado === "nueva").length;
  function actualizarInsignia() {
    const pendientes = nuevas();
    document.title = pendientes ? `(${pendientes}) Panel SOMA` : "Panel SOMA";
    const cli = document.querySelector('#nav [data-sec="pacientes"]');
    if (cli) { cli.querySelector(".insignia")?.remove(); const m = empresasNuevas().length; if (m) cli.insertAdjacentHTML("beforeend", `<span class="insignia" aria-label="${m} empresas nuevas">${m}</span>`); }
    const b = document.querySelector('#nav [data-sec="solicitudes"]'); if (!b) return;
    b.querySelector(".insignia")?.remove();
    const n = nuevas(); if (n) b.insertAdjacentHTML("beforeend", `<span class="insignia" aria-label="${n} nuevas">${n}</span>`);
  }
  async function refrescar() { await cargar(); render(); }

  /* ---------- Piezas ---------- */
  const chip = (e, mapa = ESTADOS) => `<span class="g-estado g-${e}">${mapa[e] || e}</span>`;
  const boton = (texto, acc, extra = "", clase = "btn-suave") => `<button type="button" class="btn ${clase} btn-mini" data-g-acc="${acc}" ${extra}>${texto}</button>`;

  function tarjetaCita(c, { conFecha = false } = {}) {
    const p = paciente(c.paciente_id) || { nombre: "Paciente eliminado" };
    const recordatorio = `Hola ${primerNombre(p.nombre)}, te recordamos tu cita de fisioterapia con SOMA el ${fDia(diaLocal(c.inicio))} (${fHora(c.inicio)}). Si necesitas cambiarla, escríbenos por aquí.`;
    const cobro = c.estado === "realizada" ? (c.pagado ? ` · Pagada${c.medio_pago ? " (" + esc(c.medio_pago) + ")" : ""}` : " · <b>Por cobrar</b>") : "";
    return `<article class="g-cita ${c.estado}">
      <div class="g-cita-hora"><b>${fHora(c.inicio)}</b>${conFecha ? `<span>${fCorta(c.inicio)}</span>` : ""}</div>
      <div class="g-cita-info">
        ${p.id ? `<button type="button" class="g-enlace" data-g-acc="ver-paciente" data-id="${p.id}">${esc(p.nombre)}</button>` : `<b>${esc(p.nombre)}</b>`}
        <span>${esc(c.servicio || "Sesión")}${c.zona ? " · " + esc(c.zona) : ""}</span>
        <span>${fmt(total(c))}${cobro}</span>
        ${chip(c.estado)}
      </div>
      <div class="g-cita-acc">
        ${c.estado === "programada" ? boton("Confirmar", "estado", `data-id="${c.id}" data-v="confirmada"`) : ""}
        ${pendiente(c) ? boton("Realizada", "estado", `data-id="${c.id}" data-v="realizada"`) : ""}
        ${c.estado === "realizada" && !c.pagado ? boton("Marcar pagada", "pagar", `data-id="${c.id}"`, "btn-oscuro") : ""}
        ${p.telefono && pendiente(c) ? `<a class="btn btn-suave btn-mini" href="${esc(waUrl(p.telefono, recordatorio))}" target="_blank" rel="noopener">Recordar por WhatsApp</a>` : ""}
        ${boton("Editar", "editar-cita", `data-id="${c.id}"`)}
      </div>
    </article>`;
  }

  const reservaPendiente = s => !!s.inicio && (s.estado === "nueva" || s.estado === "contactada");
  const esDuda = s => s.franja === "Duda";   // llegó por «Tengo otra duda» del chat
  const saludoSolicitud = s => esDuda(s)
    ? `Hola ${primerNombre(s.nombre)}, soy Paola de SOMA. Vi que tienes una duda, ¿en qué te puedo ayudar?`
    : s.inicio
    ? `Hola ${primerNombre(s.nombre)}, soy Paola de SOMA. Recibí tu reserva para el ${fDia(diaLocal(s.inicio))} (${fHora(s.inicio)}) en ${s.zona}. ¿Te confirmo la cita?`
    : `Hola ${primerNombre(s.nombre)}, soy Paola de SOMA. Recibí tu solicitud para una sesión a domicilio en ${s.zona} (${String(s.franja).toLowerCase()}). ¿Qué día te queda mejor?`;
  function tarjetaSolicitud(s) {
    const pac = s.paciente_id && paciente(s.paciente_id);
    return `<article class="g-tarjeta">
      <div class="g-tarjeta-cab"><b>${esc(s.nombre)}</b>${chip(s.estado, EST_SOL)}<span class="g-cuando">${hace(s.creado)}</span></div>
      <div class="g-datos"><span>Cel. ${esc(s.telefono)}</span>${esDuda(s) ? "<span><b>Tiene una duda</b></span>" : `<span>${esc(s.zona)}</span>${s.inicio
        ? `<span><b>Reservó: ${esc(fDia(diaLocal(s.inicio)))}, ${esc(fHora(s.inicio))}</b></span>` : `<span>${esc(s.franja)}</span>`}`}</div>
      <div class="g-cita-acc">
        <a class="btn btn-oscuro btn-mini" href="${esc(waUrl(s.telefono, saludoSolicitud(s)))}" target="_blank" rel="noopener">Escribir por WhatsApp</a>
        ${s.estado !== "agendada" ? boton(s.inicio ? "Confirmar cita" : "Agendar cita", "agendar-sol", `data-id="${s.id}"`) : ""}
        ${s.estado === "nueva" ? boton("Ya la contacté", "sol-estado", `data-id="${s.id}" data-v="contactada"`) : ""}
        ${s.estado !== "descartada" && s.estado !== "agendada" ? boton("Descartar", "sol-estado", `data-id="${s.id}" data-v="descartada"`) : ""}
        ${pac ? boton("Ver paciente", "ver-paciente", `data-id="${pac.id}"`) : ""}
      </div>
    </article>`;
  }

  // Reserva hecha desde el chat que Paola aún no confirma: ocupa el horario en la página hasta que se agenda o se descarta
  function tarjetaReserva(s, { conFecha = false } = {}) {
    return `<article class="g-cita reserva">
      <div class="g-cita-hora"><b>${fHora(s.inicio)}</b>${conFecha ? `<span>${fCorta(s.inicio)}</span>` : ""}</div>
      <div class="g-cita-info">
        <b>${esc(s.nombre)}</b>
        <span>${esc(s.zona)} · Cel. ${esc(s.telefono)}</span>
        <span class="g-estado g-por-confirmar">Por confirmar · reservó en la página</span>
      </div>
      <div class="g-cita-acc">
        ${boton("Confirmar cita", "agendar-sol", `data-id="${s.id}"`, "btn-oscuro")}
        <a class="btn btn-suave btn-mini" href="${esc(waUrl(s.telefono, saludoSolicitud(s)))}" target="_blank" rel="noopener">Escribir por WhatsApp</a>
        ${boton("Descartar", "sol-estado", `data-id="${s.id}" data-v="descartada"`)}
      </div>
    </article>`;
  }
  const mezclar = (citas, reservas, opciones = {}) => [
    ...citas.map(c => [c.inicio, tarjetaCita(c, opciones)]), ...reservas.map(r => [r.inicio, tarjetaReserva(r, opciones)])
  ].sort((a, b) => a[0].localeCompare(b[0])).map(x => x[1]).join("");

  // Recordatorio mensual: los chats de WhatsApp no se borran solos (política de datos, plazo de conservación)
  function recordatorioBorrado() {
    if (!G.borrados) return "";
    const ultimo = G.borrados.find(x => x.tipo === "whatsapp");
    if (ultimo && Date.now() - new Date(ultimo.creado) < 30 * 864e5) return "";
    const meses = parseInt(contenido().legal?.plazoChats, 10) || 6;
    const corte = mediodia(hoy()); corte.setUTCMonth(corte.getUTCMonth() - meses);
    const fecha = corte.toLocaleDateString("es-CO", { timeZone: TZ, day: "numeric", month: "long", year: "numeric" });
    return `<div class="g-vacio g-borrado"><span><b>Limpieza mensual de WhatsApp:</b> borra los chats anteriores al ${fecha} de quienes no son tus pacientes.</span>${boton("Ya lo hice", "borrado-wa")}</div>`;
  }

  /* ---------- Vistas ---------- */
  function vResumen() {
    const h = hoy(), fin7 = sumarDias(h, 7), mes = h.slice(0, 7);
    const deHoy = G.citas.filter(c => diaLocal(c.inicio) === h && c.estado !== "cancelada");
    const proximas = G.citas.filter(c => { const d = diaLocal(c.inicio); return d > h && d <= fin7 && pendiente(c); });
    const reservas = G.solicitudes.filter(reservaPendiente);
    const resHoy = reservas.filter(s => diaLocal(s.inicio) === h), resProx = reservas.filter(s => { const d = diaLocal(s.inicio); return d > h && d <= fin7; });
    const ingresos = G.citas.filter(c => c.estado === "realizada" && c.pagado && diaLocal(c.inicio).startsWith(mes)).reduce((s, c) => s + total(c), 0);
    const porCobrar = G.citas.filter(c => c.estado === "realizada" && !c.pagado).reduce((s, c) => s + total(c), 0);
    const sinConf = l => l.filter(c => c.estado === "programada").length;
    const sinHoy = sinConf(deHoy), sinProx = sinConf(proximas);
    const conAviso = (n, txt) => txt + (n ? ` · ${n} sin confirmar` : "");
    const sols = G.solicitudes.filter(s => s.estado === "nueva");
    const nombre = primerNombre(contenido().paola?.nombre) || "Paola";
    const kpi = (valor, texto, ir, alerta = false) => `<button type="button" class="g-kpi ${alerta ? "alerta" : ""}" data-g-acc="ir" data-v="${ir}"><b>${valor}</b><span>${texto}</span></button>`;
    return `<div class="g-cab"><div><h1>Hola, ${esc(nombre)}</h1><p>${fDia(h)}</p></div>
        <div class="g-acciones">${boton("+ Nueva cita", "nueva-cita", "", "btn-oscuro")}${boton("+ Nuevo paciente", "nuevo-paciente")}</div></div>
      ${window.SomaAvisos?.invitacion() || ""}
      ${recordatorioBorrado()}
      <div class="g-kpis">
        ${kpi(deHoy.length, conAviso(sinHoy, deHoy.length === 1 ? "cita hoy" : "citas hoy"), "agenda", sinHoy > 0)}
        ${kpi(proximas.length, conAviso(sinProx, "próximos 7 días") + (resProx.length ? ` · ${resProx.length} por confirmar` : ""), "agenda", sinProx > 0 || resProx.length > 0)}
        ${kpi(sols.length, sols.length === 1 ? "solicitud nueva" : "solicitudes nuevas", "solicitudes", sols.length > 0)}
        ${kpi(fmt(ingresos), "cobrado en " + nombreMes(), "pacientes")}
        ${kpi(fmt(porCobrar), "por cobrar", "pacientes", porCobrar > 0)}
        ${kpi(G.pacientes.filter(p => p.activo !== false).length, "pacientes activos", "pacientes")}
      </div>
      <section class="g-bloque"><h2>Hoy</h2>
        ${deHoy.length || resHoy.length ? `<div class="g-lista">${mezclar(deHoy, resHoy)}</div>`
                       : `<div class="g-vacio">No tienes citas para hoy.${boton("+ Agendar", "nueva-cita")}</div>`}
      </section>
      <section class="g-bloque"><h2>Solicitudes nuevas ${sols.length > 3 ? `<button type="button" class="g-enlace g-ver" data-g-acc="ir" data-v="solicitudes">Ver todas (${sols.length})</button>` : ""}</h2>
        ${sols.length ? `<div class="g-lista">${sols.slice(0, 3).map(tarjetaSolicitud).join("")}</div>` : `<div class="g-vacio">Cuando alguien pida una cita desde el chat de la página, aparecerá aquí.</div>`}
      </section>
      <section class="g-bloque"><h2>Próximos 7 días</h2>
        ${proximas.length || resProx.length ? `<div class="g-lista">${mezclar(proximas, resProx, { conFecha: true })}</div>`
                          : `<div class="g-vacio">Sin citas programadas para los próximos días.</div>`}
      </section>`;
  }

  function vSolicitudes() {
    const filtros = [["nueva", "Nuevas"], ["contactada", "Contactadas"], ["agendada", "Agendadas"], ["descartada", "Descartadas"], ["todas", "Todas"]];
    const lista = G.solicitudes.filter(s => vista.filtroSol === "todas" || s.estado === vista.filtroSol);
    return `<div class="g-cab"><div><h1>Solicitudes</h1><p>Pedidos de cita que llegan desde el chat de la página. También te llegan por WhatsApp.</p></div></div>
      <div class="g-filtros">${filtros.map(([v, t]) => `<button type="button" class="g-chip" data-g-acc="filtro-sol" data-v="${v}" aria-pressed="${vista.filtroSol === v}">${t}${v === "nueva" && nuevas() ? ` (${nuevas()})` : ""}</button>`).join("")}</div>
      ${lista.length ? `<div class="g-lista">${lista.map(tarjetaSolicitud).join("")}</div>` : `<div class="g-vacio">No hay solicitudes en esta lista.</div>`}`;
  }

  function vAgenda() {
    const lunes = sumarDias(lunesDe(hoy()), vista.semana * 7), dias = [...Array(7)].map((_, i) => sumarDias(lunes, i));
    const enSemana = G.citas.filter(c => { const d = diaLocal(c.inicio); return d >= dias[0] && d <= dias[6] && (vista.verCanceladas || c.estado !== "cancelada"); });
    const esperado = enSemana.filter(c => c.estado !== "cancelada" && c.estado !== "no_asistio").reduce((s, c) => s + total(c), 0);
    const resSemana = G.solicitudes.filter(s => reservaPendiente(s) && diaLocal(s.inicio) >= dias[0] && diaLocal(s.inicio) <= dias[6]);
    return `<div class="g-cab"><div><h1>Agenda</h1><p>${enSemana.length} ${enSemana.length === 1 ? "cita" : "citas"} esta semana · ${fmt(esperado)}${resSemana.length ? ` · <b>${resSemana.length} por confirmar</b>` : ""}</p></div>
        <div class="g-acciones">${boton("+ Nueva cita", "nueva-cita", "", "btn-oscuro")}${boton("Horario de citas", "ir", 'data-v="a-horario"')}</div></div>
      <div class="g-filtros g-semana">
        <button type="button" class="g-chip" data-g-acc="semana" data-v="-1" aria-label="Semana anterior">‹</button>
        <b>${fCorta(dias[0])} – ${fCorta(dias[6])}</b>
        <button type="button" class="g-chip" data-g-acc="semana" data-v="1" aria-label="Semana siguiente">›</button>
        ${vista.semana !== 0 ? `<button type="button" class="g-chip" data-g-acc="semana" data-v="0">Esta semana</button>` : ""}
        <button type="button" class="g-chip" data-g-acc="ver-canceladas" aria-pressed="${vista.verCanceladas}">Mostrar canceladas</button>
      </div>
      ${dias.map(d => { const cs = enSemana.filter(c => diaLocal(c.inicio) === d), rs = resSemana.filter(s => diaLocal(s.inicio) === d);
        return `<section class="g-dia"><h3>${fDia(d)}${d === hoy() ? '<span class="g-hoy">Hoy</span>' : ""}</h3>
          ${cs.length || rs.length ? `<div class="g-lista">${mezclar(cs, rs)}</div>` : `<p class="g-sin">Sin citas.</p>`}</section>`; }).join("")}`;
  }

  function listaPacientes() {
    const q = sinTildes(vista.busca.trim()), qd = q.replace(/\D/g, "");
    const lista = G.pacientes.map(p => ({ p, s: statsPaciente(p) })).filter(({ p, s }) => {
      if (vista.filtroPac === "activos" && p.activo === false) return false;
      if (vista.filtroPac === "saldo" && !s.saldo) return false;
      if (vista.filtroPac === "inactivos" && p.activo !== false) return false;
      if (!q) return true;
      return sinTildes(p.nombre).includes(q) || (qd && String(p.telefono || "").replace(/\D/g, "").includes(qd));
    });
    if (!lista.length) return `<div class="g-vacio">${G.pacientes.length ? "Ningún paciente coincide." : "Aún no tienes pacientes. Créalos aquí o desde una solicitud."}</div>`;
    return `<div class="g-lista">${lista.map(({ p, s }) => `<article class="g-tarjeta">
      <div class="g-tarjeta-cab"><button type="button" class="g-enlace" data-g-acc="ver-paciente" data-id="${p.id}">${esc(p.nombre)}</button>
        ${p.activo === false ? chip("inactivo", { inactivo: "Inactivo" }) : ""}${s.saldo ? `<span class="g-cuando g-saldo">Debe ${fmt(s.saldo)}</span>` : ""}</div>
      <div class="g-datos">${p.telefono ? `<span>Cel. ${esc(p.telefono)}</span>` : ""}${p.zona ? `<span>${esc(p.zona)}</span>` : ""}
        <span>${s.sesiones} ${s.sesiones === 1 ? "sesión" : "sesiones"}</span>
        ${s.ultima ? `<span>Última: ${fCorta(s.ultima)}</span>` : ""}${s.proxima ? `<span>Próxima: ${fCorta(s.proxima)} ${fHora(s.proxima)}</span>` : ""}</div>
    </article>`).join("")}</div>`;
  }

  const empresasNuevas = () => (G.empresas || []).filter(x => x.estado === "nueva" && x.origen === "pagina");
  const subPestanas = () => `<div class="pestanas">${[["pacientes", "Pacientes"], ["empresas", "Empresas"]].map(([v, t]) =>
    `<button type="button" class="pestana" data-g-acc="sub" data-v="${v}" aria-selected="${vista.sub === v}">${t}${v === "empresas" && empresasNuevas().length ? ` (${empresasNuevas().length})` : ""}</button>`).join("")}</div>`;

  // Seguimiento de negocios: contactada → propuesta → cliente
  function vEmpresas() {
    const filtros = [["activas", "En curso"], ["cliente", "Clientes"], ["descartada", "Descartadas"], ["todas", "Todas"]];
    const todas = G.empresas || [];
    const lista = todas.filter(x => vista.filtroEmp === "todas" || (vista.filtroEmp === "activas" ? !["cliente", "descartada"].includes(x.estado) : x.estado === vista.filtroEmp));
    const enlace = location.href.split("#")[0].replace(/[^/]*$/, "") + "empresas.html";
    const tarjetas = lista.map(x => {
      const saludo = `Hola ${primerNombre(x.contacto) || ""}, te escribe SOMA, fisioterapia a domicilio.`.replace("  ", " ").replace("Hola ,", "Hola,");
      return `<article class="g-tarjeta">
        <div class="g-tarjeta-cab"><b>${esc(x.empresa)}</b>${chip(x.estado, EST_EMP)}<span class="g-cuando">${hace(x.creado)}</span></div>
        <div class="g-datos">${x.tipo ? `<span>${esc(x.tipo)}</span>` : ""}${x.contacto ? `<span>${esc(x.contacto)}</span>` : ""}${x.telefono ? `<span>Cel. ${esc(x.telefono)}</span>` : ""}${x.interes ? `<span>Le interesa: ${esc(x.interes)}</span>` : ""}</div>
        ${x.notas ? `<span class="g-notas">${esc(x.notas)}</span>` : ""}
        <div class="g-cita-acc">
          ${x.telefono ? `<a class="btn btn-oscuro btn-mini" href="${esc(waUrl(x.telefono, saludo))}" target="_blank" rel="noopener">Escribir por WhatsApp</a>
          <a class="btn btn-suave btn-mini" href="${esc(waUrl(x.telefono, saludo + " Aquí puedes ver lo que ofrecemos para negocios: " + enlace))}" target="_blank" rel="noopener">Enviar presentación</a>` : ""}
          ${boton("Editar", "editar-empresa", `data-id="${x.id}"`)}
        </div></article>`;
    }).join("");
    return `<div class="g-cab"><div><h1>Clientes</h1><p>${todas.filter(x => x.estado === "cliente").length} empresas cliente · ${todas.filter(x => !["cliente", "descartada"].includes(x.estado)).length} en curso</p></div>
        <div class="g-acciones">${boton("+ Nueva empresa", "nueva-empresa", "", "btn-oscuro")}<a class="btn btn-suave btn-mini" href="empresas.html" target="_blank" rel="noopener">Ver presentación</a></div></div>
      ${subPestanas()}
      <div class="g-filtros">${filtros.map(([v, t]) => `<button type="button" class="g-chip" data-g-acc="filtro-emp" data-v="${v}" aria-pressed="${vista.filtroEmp === v}">${t}</button>`).join("")}</div>
      ${lista.length ? `<div class="g-lista">${tarjetas}</div>` : `<div class="g-vacio">${todas.length ? "No hay empresas en esta lista." : "Aún no hay empresas. Anota aquí los negocios que vas a visitar; las que escriban desde la página aparecen solas."}</div>`}`;
  }

  function formEmpresa(x = {}) {
    abrirDialogo(x.id ? "Editar empresa" : "Nueva empresa", `
      ${campo("Nombre de la empresa o negocio", "empresa", x.empresa, { req: true, attrs: 'maxlength="100"' })}
      <div class="fila">${campo("Persona de contacto", "contacto", x.contacto, { attrs: 'maxlength="80"' })}${campo("Celular", "telefono", x.telefono, { tipo: "tel", attrs: 'maxlength="20"' })}</div>
      <div class="fila">${selector("Tipo de negocio", "tipo", ["", ...TIPOS_EMP], x.tipo)}${selector("Estado", "estado", Object.entries(EST_EMP), x.estado || "nueva")}</div>
      ${campo("Le interesa", "interes", x.interes, { attrs: 'maxlength="80"' })}
      ${area("Notas", "notas", x.notas, { ph: "Ej.: hablar con la administradora los martes; enviar precios." })}`,
      async datos => {
        datos.empresa = String(datos.empresa || "").trim();
        if (datos.empresa.length < 2) throw new Error("Escribe el nombre de la empresa.");
        datos.telefono = String(datos.telefono || "").replace(/[^\d+ ]/g, "").trim();
        const d = datos.telefono.replace(/\D/g, "").length;
        if (datos.telefono && (d < 7 || d > 15)) throw new Error("El celular debe tener entre 7 y 15 dígitos.");
        await D.crmGuardar("empresas", { ...(x.id ? { id: x.id } : { origen: "manual" }), ...datos });
        await refrescar(); ctx.toast(x.id ? "Empresa actualizada." : "Empresa anotada.");
      },
      x.id ? { borrar: { pregunta: `¿Eliminar a ${x.empresa}? No se puede deshacer.`, accion: async () => { await D.crmBorrar("empresas", x.id); await refrescar(); ctx.toast("Empresa eliminada."); } } } : {});
  }

  function vPacientes() {
    const filtros = [["activos", "Activos"], ["saldo", "Con saldo por cobrar"], ["inactivos", "Inactivos"], ["todos", "Todos"]];
    const saldoTotal = G.pacientes.reduce((s, p) => s + statsPaciente(p).saldo, 0);
    return `${subPestanas()}<div class="g-cab"><div><h1>Pacientes y cartera</h1><p>${G.pacientes.length} ${G.pacientes.length === 1 ? "paciente" : "pacientes"} · por cobrar ${fmt(saldoTotal)}</p></div>
        <div class="g-acciones">${boton("+ Nuevo paciente", "nuevo-paciente", "", "btn-oscuro")}${G.pacientes.length ? boton("Descargar cartera (Excel)", "exportar") : ""}</div></div>
      <div class="g-filtros">
        <input type="search" class="g-busca" data-g-busca placeholder="Buscar por nombre o celular" value="${esc(vista.busca)}" aria-label="Buscar paciente">
        ${filtros.map(([v, t]) => `<button type="button" class="g-chip" data-g-acc="filtro-pac" data-v="${v}" aria-pressed="${vista.filtroPac === v}">${t}</button>`).join("")}
      </div>
      <div id="g-lista-pac">${listaPacientes()}</div>`;
  }

  function vPaciente() {
    const p = paciente(vista.pacienteId);
    if (!p) { vista.pacienteId = null; return vPacientes(); }
    const s = statsPaciente(p);
    const fila = (t, v) => v ? `<dt>${t}</dt><dd>${v}</dd>` : "";
    const edad = p.fecha_nacimiento ? Math.floor((Date.now() - new Date(p.fecha_nacimiento + "T12:00:00-05:00")) / 31557600000) : null;
    return `<div class="g-cab"><div><button type="button" class="g-enlace" data-g-acc="volver">‹ Pacientes</button><h1>${esc(p.nombre)}</h1>
        <p>${s.sesiones} ${s.sesiones === 1 ? "sesión realizada" : "sesiones realizadas"} · pagado ${fmt(s.pagado)}${s.saldo ? ` · <b>debe ${fmt(s.saldo)}</b>` : ""}</p></div>
        <div class="g-acciones">${boton("+ Nueva cita", "nueva-cita", `data-id="${p.id}"`, "btn-oscuro")}
          ${p.telefono ? `<a class="btn btn-suave btn-mini" href="${esc(waUrl(p.telefono, `Hola ${primerNombre(p.nombre)}, te escribe Paola de SOMA.`))}" target="_blank" rel="noopener">WhatsApp</a><a class="btn btn-suave btn-mini" href="tel:${esc(String(p.telefono).replace(/[^\d+]/g, ""))}">Llamar</a>` : ""}
          ${boton("Editar datos", "editar-paciente", `data-id="${p.id}"`)}</div></div>
      <div class="g-ficha">
        <section class="tarjeta"><div class="tarjeta-cab"><h2>Datos</h2></div><dl>
          ${fila("Celular", esc(p.telefono))}${fila("Correo", esc(p.correo))}${fila("Documento", esc(p.documento))}
          ${fila("Nacimiento", p.fecha_nacimiento ? `${esc(p.fecha_nacimiento)}${edad !== null ? ` (${edad} años)` : ""}` : "")}
          ${fila("Zona", esc(p.zona))}${fila("Dirección", esc(p.direccion))}
          ${fila("Acudiente", [p.acudiente_nombre, p.acudiente_parentesco, p.acudiente_telefono].filter(Boolean).map(esc).join(" · "))}
          ${fila("Llegó por", esc({ chat: "Chat de la página", whatsapp: "WhatsApp", referido: "Referido", otro: "Otro" }[p.origen] || p.origen))}
          ${fila("Notas", p.notas ? `<span class="g-notas">${esc(p.notas)}</span>` : "")}
        </dl></section>
        <section class="g-bloque"><h2>Citas</h2>
          ${s.citas.length ? `<div class="g-lista">${s.citas.map(c => tarjetaCita(c, { conFecha: true })).join("")}</div>` : `<div class="g-vacio">Sin citas todavía.${boton("+ Agendar", "nueva-cita", `data-id="${p.id}"`)}</div>`}
        </section>
      </div>`;
  }

  function render() {
    if (!ctx) return;
    const v = { resumen: vResumen, solicitudes: vSolicitudes, agenda: vAgenda, pacientes: () => vista.sub === "empresas" ? vEmpresas() : vista.pacienteId ? vPaciente() : vPacientes() }[ctx.seccion];
    ctx.raiz.innerHTML = v();
  }

  /* ---------- Formularios ---------- */
  const campo = (etq, name, v, { tipo = "text", req = false, ph = "", ayuda = "", attrs = "" } = {}) =>
    `<label class="campo"><span>${etq}${req ? " *" : ""}</span><input type="${tipo}" name="${name}" value="${esc(v ?? "")}" placeholder="${esc(ph)}" ${req ? "required" : ""} ${attrs}>${ayuda ? `<small>${ayuda}</small>` : ""}</label>`;
  const area = (etq, name, v, { ph = "", ayuda = "" } = {}) =>
    `<label class="campo"><span>${etq}</span><textarea name="${name}" rows="3" maxlength="1000" placeholder="${esc(ph)}">${esc(v ?? "")}</textarea>${ayuda ? `<small>${ayuda}</small>` : ""}</label>`;
  const selector = (etq, name, opciones, v, { req = false, attrs = "" } = {}) =>
    `<label class="campo"><span>${etq}${req ? " *" : ""}</span><select name="${name}" ${req ? "required" : ""} ${attrs}>${opciones.map(o => {
      const [val, txt, data = ""] = Array.isArray(o) ? o : [o, o];
      return `<option value="${esc(val)}" ${String(val) === String(v ?? "") ? "selected" : ""} ${data}>${esc(txt)}</option>`; }).join("")}</select></label>`;

  function abrirDialogo(titulo, cuerpo, alGuardar, { borrar } = {}) {
    let dlg = document.getElementById("g-dialogo");
    if (!dlg) { dlg = document.createElement("dialog"); dlg.id = "g-dialogo"; dlg.className = "g-dialogo"; document.body.appendChild(dlg); }
    dlg.innerHTML = `<form class="g-form" novalidate>
      <div class="g-form-cab"><h2>${titulo}</h2><button type="button" class="g-cerrar" aria-label="Cerrar">×</button></div>
      <div class="g-form-cuerpo">${cuerpo}</div>
      <div class="aviso error" role="alert" hidden></div>
      <div class="g-form-pie">${borrar ? '<button type="button" class="btn btn-suave btn-mini g-borrar">Eliminar</button>' : ""}<span></span>
        <button type="button" class="btn btn-suave g-cancelar">Cancelar</button><button type="submit" class="btn btn-oscuro">Guardar</button></div></form>`;
    const form = dlg.querySelector("form"), err = dlg.querySelector(".aviso"), enviar = form.querySelector("[type=submit]");
    const cerrar = () => dlg.close();
    const fallo = e => { err.textContent = e.message || String(e); err.hidden = false; err.scrollIntoView({ block: "nearest" }); };
    dlg.querySelector(".g-cerrar").onclick = cerrar; dlg.querySelector(".g-cancelar").onclick = cerrar;
    if (borrar) dlg.querySelector(".g-borrar").onclick = async () => {
      if (!confirm(borrar.pregunta)) return;
      try { await borrar.accion(); cerrar(); } catch (e) { fallo(e); }
    };
    form.onsubmit = async ev => {
      ev.preventDefault(); err.hidden = true;
      const datos = Object.fromEntries(new FormData(form));
      form.querySelectorAll("input[type=checkbox]").forEach(cb => datos[cb.name] = cb.checked);
      // Confirmación antes de guardar (si falta un dato obligatorio, primero se muestra ese aviso)
      if (!form.querySelector(":invalid")) {
        const quien = form.elements.paciente_id?.selectedOptions[0]?.textContent || form.elements.nombre?.value || form.elements.empresa?.value || "";
        const cuando = form.elements.fecha?.value ? `\n${fDia(form.elements.fecha.value)}, ${form.elements.hora.value}` : "";
        if (!confirm(`¿Guardar los datos?\n\n${titulo}${quien ? ": " + quien : ""}${cuando}`)) return;
      }
      enviar.disabled = true; enviar.textContent = "Guardando…";
      try { const despues = await alGuardar(datos, form); cerrar(); if (typeof despues === "function") despues(); }
      catch (e) { fallo(e); }
      finally { enviar.disabled = false; enviar.textContent = "Guardar"; }
    };
    dlg.showModal();
    form.querySelector("input:not([type=hidden]),select,textarea")?.focus();
    return form;
  }

  function formPaciente(p = {}, despues, opciones = {}) {
    const zonas = (contenido().cobertura?.zonas || []).map(z => z.nombre);
    if (p.zona && !zonas.includes(p.zona)) zonas.push(p.zona);
    abrirDialogo(p.id ? "Editar paciente" : "Nuevo paciente", `
      ${campo("Nombre completo", "nombre", p.nombre, { req: true, attrs: 'maxlength="120" autocomplete="off"' })}
      <div class="fila">${campo("Celular", "telefono", p.telefono, { tipo: "tel", ph: "300 123 4567", attrs: 'maxlength="30"' })}${campo("Correo", "correo", p.correo, { tipo: "email", attrs: 'maxlength="120"' })}</div>
      <div class="fila">${campo("Documento", "documento", p.documento, { attrs: 'maxlength="30"' })}${campo("Fecha de nacimiento", "fecha_nacimiento", p.fecha_nacimiento, { tipo: "date" })}</div>
      <div class="fila">${selector("Zona", "zona", [["", "—"], ...zonas], p.zona)}${campo("Dirección", "direccion", p.direccion, { attrs: 'maxlength="200"' })}</div>
      <fieldset class="g-grupo"><legend>Acudiente (si es menor de edad o necesita apoyo)</legend>
        <div class="fila">${campo("Nombre", "acudiente_nombre", p.acudiente_nombre, { attrs: 'maxlength="120"' })}${campo("Parentesco", "acudiente_parentesco", p.acudiente_parentesco, { attrs: 'maxlength="40"' })}</div>
        ${campo("Celular del acudiente", "acudiente_telefono", p.acudiente_telefono, { tipo: "tel", attrs: 'maxlength="30"' })}</fieldset>
      <div class="fila">${selector("¿Cómo llegó?", "origen", [["whatsapp", "WhatsApp"], ["chat", "Chat de la página"], ["referido", "Referido"], ["otro", "Otro"]], p.origen || "whatsapp")}
        <label class="interruptor g-activo"><input type="checkbox" name="activo" ${p.activo !== false ? "checked" : ""}> Paciente activo</label></div>
      ${area("Notas administrativas", "notas", p.notas, { ph: "Ej.: timbre dañado, llamar al llegar; prefiere las mañanas.", ayuda: "Solo datos prácticos. No escribas aquí diagnósticos ni la historia clínica." })}`,
      async datos => {
        datos.nombre = String(datos.nombre || "").trim();
        if (datos.nombre.length < 2) throw new Error("Escribe el nombre del paciente.");
        datos.telefono = String(datos.telefono || "").replace(/[^\d+ ]/g, "").trim();
        const digitos = datos.telefono.replace(/\D/g, "").length;
        if (datos.telefono && (digitos < 7 || digitos > 15)) throw new Error("El celular debe tener entre 7 y 15 dígitos (ej. 300 123 4567).");
        if (datos.telefono && !opciones.sinDuplicado) {
          const dup = G.pacientes.find(x => x.id !== p.id && x.telefono && waNum(x.telefono) === waNum(datos.telefono));
          if (dup && !confirm(`${dup.nombre} ya tiene ese celular en tu cartera. ¿Crear otro paciente de todos modos?`)) throw new Error("No se creó el paciente.");
        }
        const guardado = await D.crmGuardar("pacientes", { ...(p.id ? { id: p.id } : {}), ...datos });
        await refrescar(); ctx.toast(p.id ? "Paciente actualizado." : "Paciente creado.");
        return despues ? () => despues(guardado) : null;
      },
      p.id ? { borrar: { pregunta: `¿Eliminar a ${p.nombre}? Se borran también todas sus citas y su historial de pagos, y no se puede deshacer.\n\nSi ya no la atiendes, mejor cancela y desmarca «Paciente activo»: así conservas su historial.`,
        accion: async () => { await D.crmBorrar("pacientes", p.id); vista.pacienteId = null; await refrescar(); ctx.toast("Paciente eliminado."); } } } : {});
  }

  function formCita(c = {}, { pacienteId, alGuardar, solicitudId } = {}) {
    const ct = contenido();
    if (!G.pacientes.length && !c.id) { ctx.toast("Primero crea el paciente."); return formPaciente({}, g => formCita({}, { pacienteId: g.id })); }
    const pid = c.paciente_id || pacienteId || "";
    const p0 = paciente(pid);
    const opcionesServ = [["", "—", 'data-valor=""']];
    (ct.servicios?.items || []).filter(s => s.activo !== false).forEach(s => (s.precios || []).forEach(pr => {
      const nombre = s.nombre + (s.precios.length > 1 ? " — " + pr.etiqueta : "");
      opcionesServ.push([nombre, `${nombre} (${fmt(pr.valor)})`, `data-valor="${Number(pr.valor) || 0}"`]);
    }));
    if (c.servicio && !opcionesServ.some(o => o[0] === c.servicio)) opcionesServ.push([c.servicio, c.servicio, 'data-valor=""']);
    const zonas = (ct.cobertura?.zonas || []);
    const opcionesZona = [["", "—", 'data-recargo=""'], ...zonas.map(z => [z.nombre, z.nombre, `data-recargo="${typeof z.recargo === "number" ? z.recargo : ""}"`])];
    const zonaIni = c.zona || p0?.zona || "";
    if (zonaIni && !zonas.some(z => z.nombre === zonaIni)) opcionesZona.push([zonaIni, zonaIni, 'data-recargo=""']);
    const zIni = zonas.find(z => z.nombre === zonaIni);
    const recargoIni = c.id ? c.recargo : (typeof zIni?.recargo === "number" ? zIni.recargo : 0);
    const pacientesOrden = [...G.pacientes].sort((a, b) => (a.activo === false) - (b.activo === false) || a.nombre.localeCompare(b.nombre));
    const form = abrirDialogo(c.id ? "Editar cita" : "Nueva cita", `
      <div class="fila">${selector("Paciente", "paciente_id", [["", "Elige un paciente"], ...pacientesOrden.map(p => [p.id, p.nombre + (p.activo === false ? " (inactivo)" : "")])], pid, { req: true })}
        <div class="campo g-alinea"><button type="button" class="btn btn-suave btn-mini g-nuevo-pac">+ Paciente nuevo</button></div></div>
      <div class="fila">${campo("Fecha", "fecha", c.inicio ? diaLocal(c.inicio) : hoy(), { tipo: "date", req: true })}${campo("Hora", "hora", c.inicio ? horaLocal(c.inicio) : "08:00", { tipo: "time", req: true, attrs: 'step="900"' })}</div>
      <div class="fila">${selector("Servicio", "servicio", opcionesServ, c.servicio)}${campo("Duración (minutos)", "duracion_min", c.duracion_min ?? 60, { tipo: "number", attrs: 'min="15" max="480" step="15"' })}</div>
      <div class="fila">${selector("Zona", "zona", opcionesZona, zonaIni)}${campo("Dirección", "direccion", c.direccion ?? p0?.direccion ?? "", { attrs: 'maxlength="200"' })}</div>
      <div class="fila">${campo("Valor de la sesión", "valor", c.valor ?? "", { tipo: "number", attrs: 'min="0" step="1000" inputmode="numeric"' })}${campo("Recargo por movilidad", "recargo", recargoIni ?? 0, { tipo: "number", attrs: 'min="0" step="1000" inputmode="numeric"' })}</div>
      <div class="fila">${selector("Estado", "estado", Object.entries(ESTADOS), c.estado || "programada")}${selector("Medio de pago", "medio_pago", [["", "—"], ...MEDIOS], c.medio_pago)}</div>
      <label class="interruptor" style="margin:0 0 16px"><input type="checkbox" name="pagado" ${c.pagado ? "checked" : ""}> Ya está pagada</label>
      ${area("Notas", "notas", c.notas, { ph: "Ej.: llevar camilla; el portero pide documento.", ayuda: "Solo datos prácticos de la visita. No escribas aquí diagnósticos ni la historia clínica." })}`,
      async datos => {
        if (!datos.paciente_id) throw new Error("Elige el paciente.");
        if (!datos.fecha || !datos.hora) throw new Error("Escribe la fecha y la hora.");
        const fila = {
          ...(c.id ? { id: c.id } : {}),
          paciente_id: datos.paciente_id, inicio: aISO(datos.fecha, datos.hora),
          duracion_min: Math.min(480, Math.max(15, parseInt(datos.duracion_min, 10) || 60)),
          servicio: datos.servicio, zona: datos.zona, direccion: datos.direccion,
          valor: Math.max(0, parseInt(datos.valor, 10) || 0), recargo: Math.max(0, parseInt(datos.recargo, 10) || 0),
          estado: datos.estado, pagado: !!datos.pagado, medio_pago: datos.medio_pago, notas: datos.notas
        };
        // Aviso de cruce: otra cita activa que se solapa con esta
        const ini = new Date(fila.inicio).getTime(), fin = ini + fila.duracion_min * 60000;
        const cruce = G.citas.find(x => x.id !== c.id && x.estado !== "cancelada" && x.estado !== "no_asistio" &&
          new Date(x.inicio).getTime() < fin && new Date(x.inicio).getTime() + (x.duracion_min || 60) * 60000 > ini);
        const durRes = (+contenido().agenda?.duracionMin || 60) * 60000;
        const cruceRes = !cruce && G.solicitudes.find(x => x.id !== solicitudId && reservaPendiente(x) &&
          new Date(x.inicio).getTime() < fin && new Date(x.inicio).getTime() + durRes > ini);
        if (cruceRes && !confirm(`Se cruza con la reserva por confirmar de ${cruceRes.nombre} (${fHora(cruceRes.inicio)}). ¿Guardar de todos modos?`)) throw new Error("No se guardó la cita.");
        if (cruce && !confirm(`Se cruza con la cita de ${paciente(cruce.paciente_id)?.nombre || "otro paciente"} (${fHora(cruce.inicio)}). ¿Guardar de todos modos?`)) throw new Error("No se guardó la cita.");
        await D.crmGuardar("citas", fila);
        if (alGuardar) await alGuardar(fila);
        await refrescar(); ctx.toast(c.id ? "Cita actualizada." : "Cita agendada.");
      },
      c.id ? { borrar: { pregunta: "¿Eliminar esta cita? Si solo se canceló, mejor cambia el estado a «Cancelada».",
        accion: async () => { await D.crmBorrar("citas", c.id); await refrescar(); ctx.toast("Cita eliminada."); } } } : {});
    // Autocompletar: precio según servicio, recargo según zona, zona y dirección según paciente
    const $f = n => form.querySelector(`[name="${n}"]`);
    $f("servicio").addEventListener("change", e => { const v = e.target.selectedOptions[0]?.dataset.valor; if (v) $f("valor").value = v; });
    $f("zona").addEventListener("change", e => { const v = e.target.selectedOptions[0]?.dataset.recargo; $f("recargo").value = v === "" || v === undefined ? 0 : v; });
    $f("paciente_id").addEventListener("change", e => {
      const p = paciente(e.target.value); if (!p) return;
      if (p.zona && !$f("zona").value) { $f("zona").value = p.zona; $f("zona").dispatchEvent(new Event("change")); }
      if (p.direccion && !$f("direccion").value) $f("direccion").value = p.direccion;
    });
    form.querySelector(".g-nuevo-pac").onclick = () => { document.getElementById("g-dialogo").close(); formPaciente({}, g => formCita({ ...c, paciente_id: g.id }, { alGuardar, solicitudId })); };
  }

  async function agendarSolicitud(s) {
    const existente = G.pacientes.find(p => p.telefono && waNum(p.telefono) === waNum(s.telefono));
    // La solicitud pasa a «Agendada» solo cuando la cita queda guardada; si se cancela, sigue pendiente
    const zonaSol = esDuda(s) ? "" : s.zona;
    const seguir = pac => formCita({ zona: zonaSol, ...(s.inicio ? { inicio: s.inicio, duracion_min: +contenido().agenda?.duracionMin || 60 } : {}) }, { pacienteId: pac.id, solicitudId: s.id,
      alGuardar: () => D.crmGuardar("solicitudes", { id: s.id, estado: "agendada", paciente_id: pac.id }) });
    if (existente && confirm(`${existente.nombre} ya está en tu cartera con ese celular. ¿Agendar para esa persona?`)) return seguir(existente);
    // Si eligió no usar el paciente existente, no se vuelve a preguntar por el celular repetido
    formPaciente({ nombre: s.nombre, telefono: s.telefono, zona: zonaSol, origen: "chat" }, seguir, { sinDuplicado: !!existente });
  }

  function exportar() {
    const seguro = v => { const t = String(v ?? ""); return /^[=+\-@]/.test(t) ? "'" + t : t; };   // evita fórmulas en Excel
    const filas = [["Nombre", "Celular", "Zona", "Sesiones realizadas", "Última sesión", "Próxima cita", "Total pagado", "Saldo por cobrar", "Activo"]];
    G.pacientes.forEach(p => { const s = statsPaciente(p);
      filas.push([p.nombre, p.telefono, p.zona, s.sesiones, s.ultima ? diaLocal(s.ultima) : "", s.proxima ? `${diaLocal(s.proxima)} ${horaLocal(s.proxima)}` : "", s.pagado, s.saldo, p.activo !== false ? "Sí" : "No"]); });
    const csv = "﻿" + filas.map(f => f.map(v => `"${seguro(v).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `cartera-soma-${hoy()}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  /* ---------- Eventos ---------- */
  // Texto del aviso para los botones que cambian datos con un solo toque
  function preguntaAccion(acc, id, v) {
    if (acc === "estado" || acc === "pagar") {
      const c = G.citas.find(x => x.id === id), quien = paciente(c?.paciente_id)?.nombre || "este paciente";
      const cita = `${quien}, ${fCorta(c.inicio)} a las ${fHora(c.inicio)}`;
      if (acc === "pagar") return `¿Marcar como PAGADA la cita?\n\n${cita}\nValor: ${fmt(total(c))}`;
      return `¿${v === "realizada" ? "Marcar como REALIZADA" : "CONFIRMAR"} la cita?\n\n${cita}`;
    }
    if (acc === "sol-estado") {
      const s = G.solicitudes.find(x => x.id === id);
      return v === "descartada"
        ? `¿DESCARTAR la solicitud de ${s?.nombre}?${s?.inicio ? "\nEl horario vuelve a quedar libre en la página." : ""}`
        : `¿Marcar como CONTACTADA la solicitud de ${s?.nombre}?`;
    }
    if (acc === "borrado-wa") return "¿Ya borraste los chats antiguos de WhatsApp?\nQuedará anotado con la fecha de hoy.";
    return "";
  }

  async function accion(b) {
    const acc = b.dataset.gAcc, id = b.dataset.id, v = b.dataset.v;
    const cita = () => G.citas.find(c => c.id === id);
    try {
      const pregunta = preguntaAccion(acc, id, v);
      if (pregunta && !confirm(pregunta)) return;
      switch (acc) {
        case "ir": vista.pacienteId = null; return ctx.irA(v);
        case "nueva-cita": return formCita({}, { pacienteId: id });
        case "nuevo-paciente": return formPaciente({}, g => { vista.pacienteId = g.id; ctx.seccion === "pacientes" ? render() : ctx.irA("pacientes"); });
        case "ver-paciente": vista.sub = "pacientes"; vista.pacienteId = id; return ctx.seccion === "pacientes" ? render() : ctx.irA("pacientes");
        case "volver": vista.pacienteId = null; return render();
        case "editar-paciente": return formPaciente(paciente(id));
        case "editar-cita": return formCita(cita());
        case "estado": await D.crmGuardar("citas", { id, estado: v }); await refrescar(); return ctx.toast(v === "realizada" ? "Cita marcada como realizada." : "Cita confirmada.");
        case "pagar": await D.crmGuardar("citas", { id, pagado: true }); await refrescar(); return ctx.toast("Pago registrado. Puedes anotar el medio de pago en «Editar».");
        case "agendar-sol": return agendarSolicitud(G.solicitudes.find(s => s.id === id));
        case "sol-estado": await D.crmGuardar("solicitudes", { id, estado: v }); await refrescar(); return ctx.toast(v === "descartada" ? "Solicitud descartada." : "Solicitud marcada como contactada.");
        case "filtro-sol": vista.filtroSol = v; return render();
        case "filtro-pac": vista.filtroPac = v; return render();
        case "semana": vista.semana = v === "0" ? 0 : vista.semana + Number(v); return render();
        case "ver-canceladas": vista.verCanceladas = !vista.verCanceladas; return render();
        case "sub": vista.sub = v; vista.pacienteId = null; history.replaceState(null, "", "#" + (v === "empresas" ? "empresas" : "pacientes")); return render();
        case "filtro-emp": vista.filtroEmp = v; return render();
        case "nueva-empresa": return formEmpresa();
        case "editar-empresa": return formEmpresa((G.empresas || []).find(x => x.id === id));
        case "exportar": return exportar();
        case "borrado-wa": await D.crmGuardar("registro_borrados", { tipo: "whatsapp" }); await refrescar(); return ctx.toast("Anotado. Te lo recordaré en un mes.");
      }
    } catch (e) { ctx.toast("No se pudo completar: " + e.message); }
  }

  async function montar(seccion, raiz, contexto) {
    ctx = { ...contexto, seccion, raiz };
    if (seccion !== "pacientes") vista.pacienteId = null;
    raiz.innerHTML = `<p class="g-cargando">Cargando…</p>`;
    if (!raiz.dataset.gestion) {          // los eventos se registran una sola vez
      raiz.dataset.gestion = "1";
      raiz.addEventListener("click", e => { const b = e.target.closest("[data-g-acc]"); if (b && raiz.contains(b) && ctx?.activo()) accion(b); });
      raiz.addEventListener("input", e => {
        if (!e.target.matches("[data-g-busca]")) return;
        vista.busca = e.target.value; const l = raiz.querySelector("#g-lista-pac"); if (l) l.innerHTML = listaPacientes();
      });
    }
    try { await cargar(); render(); }
    catch (e) { raiz.innerHTML = `<div class="aviso error"><b>No se pudieron cargar tus datos.</b> ${esc(e.message)}</div>`; }
  }

  // Para los avisos en vivo: relee los datos y repinta, sin interrumpir un formulario abierto ni una búsqueda
  async function actualizar() {
    try { await cargar(); } catch { return; }
    if (ctx?.activo() && !document.getElementById("g-dialogo")?.open && !document.activeElement?.matches("[data-g-busca]")) render();
  }
  const solicitudesNuevas = () => G.solicitudes.filter(s => s.estado === "nueva");

  return { montar, actualizar, solicitudesNuevas, empresasNuevas, subvista: v => { vista.sub = v; vista.pacienteId = null; }, cargar: () => cargar().catch(() => {}), nuevas, actualizarInsignia, verPaciente: id => { vista.pacienteId = id; } };
})();
