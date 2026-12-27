/* Página pública de SOMA: arma el contenido y el chat de agendamiento. */
(async () => {
  const D = window.SomaDatos, esc = D.esc, fmt = D.formatoPesos;
  const C = await D.cargar();
  const demo = D.modo === "local";
  const $ = s => document.querySelector(s);
  const obtener = ruta => ruta.split(".").reduce((o, k) => o?.[k], C);
  const waLink = txt => "https://wa.me/" + D.normalizarWhatsapp(C.contacto.whatsapp) + "?text=" + encodeURIComponent(txt);
  const servicios = C.servicios.items.filter(s => s.activo !== false && s.nombre);

  /* Textos simples */
  document.querySelectorAll("[data-t]").forEach(el => el.textContent = obtener(el.dataset.t) || "");
  $("#paola-t").innerHTML = esc(C.paola.nombre) + (C.paola.cargo ? `<span class="cargo">${esc(C.paola.cargo)}</span>` : "");
  $("#foto-paola").setAttribute("aria-label", "Retrato de " + C.paola.nombre);
  $("#anio").textContent = new Date().getFullYear();

  /* Fotos (si no hay, marco con isotipo; la nota de "foto pendiente" solo se ve en modo demostración) */
  const foto = (el, url, nota, alt = "") => el.innerHTML = url
    ? `<img src="${esc(url)}" alt="${esc(alt)}">`
    : `<div class="foto-pendiente"><div><img src="assets/isotipo.svg" alt="">${demo ? `<small>${nota}</small>` : ""}</div></div>`;
  foto($("#foto-inicio"), C.fotos.inicio, "Foto real: Paola llegando a casa de un paciente con sus equipos", "Fisioterapia a domicilio en Cúcuta");
  // Fotos generadas con IA que vienen con el sitio: se rotulan. Si Paola sube fotos reales desde el panel, el rótulo desaparece solo.
  const ILUSTRATIVAS = new Set(["assets/fotos/inicio.jpg", "assets/fotos/fisica.jpg", "assets/fotos/respiratoria.jpg", "assets/fotos/descarga.jpg", "assets/fotos/descarga-trabajo.jpg", "assets/fotos/descarga-deporte.jpg", "assets/fotos/descarga-gimnasio.jpg"]);
  const rotuloIA = url => ILUSTRATIVAS.has(url) ? `<span class="rotulo-ia" title="Imagen ilustrativa creada con inteligencia artificial. No muestra a pacientes reales ni a la fisioterapeuta de SOMA.">Imagen ilustrativa</span>` : "";
  $("#foto-inicio").insertAdjacentHTML("beforeend", rotuloIA(C.fotos.inicio));
  foto($("#foto-paola"), C.fotos.paola, "Retrato real de Paola, luz natural y uniforme de la marca", `${C.paola.nombre}, ${String(C.paola.cargo || "").toLowerCase().replace(/\bsoma\b/g, "SOMA")} en Cúcuta`);
  if (!C.fotos.paola && !demo) {
    $("#foto-paola").classList.add("marca");
    $("#foto-paola").innerHTML = '<div class="foto-pendiente"><span><img src="assets/isotipo.svg" alt=""></span></div>';   // versión simplificada del manual (pág. 5)
  }

  /* Video del inicio: se reproduce una sola vez sobre la foto y luego se funde de vuelta a ella.
     No se carga si la persona pidió menos movimiento o tiene activado el ahorro de datos. */
  const cx = navigator.connection || {};
  const ahorraDatos = cx.saveData || /(^|-)[23]g$/.test(cx.effectiveType || "");
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ponerVideo = () => {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, playsInline: true, autoplay: true, preload: "auto" });
    v.setAttribute("aria-hidden", "true");
    v.src = C.fotos.videoInicio;
    v.addEventListener("playing", () => v.classList.add("lista"), { once: true });
    // Al terminar, el video se desvanece y vuelve la foto completa (el último cuadro es muy cerrado)
    v.addEventListener("ended", () => { v.classList.remove("lista"); setTimeout(() => v.remove(), 900); }, { once: true });
    v.addEventListener("error", () => v.remove(), { once: true });
    $("#foto-inicio").appendChild(v);
    v.play().catch(() => {});   // si el navegador bloquea la reproducción, se queda la foto
  };
  // El video (casi 5 MB) se pide cuando el resto de la página ya cargó
  if (C.fotos.videoInicio && C.fotos.inicio && !ahorraDatos && !sinMovimiento)
    document.readyState === "complete" ? ponerVideo() : addEventListener("load", ponerVideo, { once: true });

  if (C.fotos.comoFunciona) {
    $("#foto-como").innerHTML = `<img src="${esc(C.fotos.comoFunciona)}" alt="" loading="lazy">`;
    $("#foto-como").hidden = false;
    $("#como-cont").classList.add("con-foto");
  }

  $("#sellos").innerHTML = C.inicio.sellos.filter(Boolean).map(s => `<li>${esc(s)}</li>`).join("");

  const ICONOS = {
    casa: '<path d="M6 22 24 8l18 14"/><path d="M11 19v21h26V19"/><path d="M20 40V28h8v12"/>',
    equipo: '<rect x="8" y="16" width="32" height="22" rx="4"/><path d="M18 16v-4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4M24 22v10M19 27h10"/>',
    reloj: '<circle cx="24" cy="24" r="16"/><path d="M24 15v10l6 4"/>',
    persona: '<circle cx="24" cy="16" r="7"/><path d="M10 40c1.5-8 7-12 14-12s12.5 4 14 12"/>',
    corazon: '<path d="M24 40S8 30 8 19a8 8 0 0 1 16-2 8 8 0 0 1 16 2c0 11-16 21-16 21z"/>',
    hoja: '<path d="M10 38C10 20 22 10 40 10c0 18-10 30-28 30"/><path d="M10 38 28 20"/>'
  };
  $("#valores").innerHTML = C.valores.items.map(v => `
    <article class="valor">
      <svg class="icono" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${ICONOS[v.icono] || ICONOS.hoja}</svg>
      <h3>${esc(v.titulo)}</h3><p>${esc(v.texto)}</p>
    </article>`).join("");

  /* Carrusel de la tarjeta: la foto del servicio y luego una lámina por beneficio. Sin avance automático. */
  const fotoServicio = s => s.foto ? `<div class="servicio-foto"><img src="${esc(s.foto)}" alt="${esc(s.nombre)} a domicilio en Cúcuta" loading="lazy" style="object-position:${esc(s.fotoEncuadre || "center")}">${rotuloIA(s.foto)}</div>` : "";
  const media = s => {
    const bs = (s.beneficios || []).filter(b => b.titulo || b.texto);
    if (!bs.length) return fotoServicio(s);
    const laminas = [
      ...(s.foto ? [`<div class="lamina">${fotoServicio(s)}<button type="button" class="car-ver" data-ir="1">Ver beneficios ›</button></div>`] : []),
      ...bs.map(b => `<div class="lamina beneficio${b.foto ? " con-foto" : ""}">${b.foto ? `<img src="${esc(b.foto)}" alt="" loading="lazy">${rotuloIA(b.foto)}` : ""}
        <div class="ben-texto"><img class="ben-marca" src="assets/isotipo.svg" alt=""><h4>${esc(b.titulo)}</h4><p>${esc(b.texto)}</p></div></div>`)
    ];
    return `<div class="carrusel" role="group" aria-roledescription="carrusel" aria-label="Beneficios de ${esc(s.nombre)}">
      <div class="pista" tabindex="0">${laminas.join("")}</div>
      <div class="car-barra">
        <button type="button" class="car-flecha" data-paso="-1" aria-label="Anterior">‹</button>
        <div class="car-puntos">${laminas.map((_, i) => `<button type="button" data-ir="${i}" aria-label="Lámina ${i + 1} de ${laminas.length}"></button>`).join("")}</div>
        <button type="button" class="car-flecha" data-paso="1" aria-label="Siguiente">›</button>
      </div></div>`;
  };
  // Los servicios que vienen con el sitio tienen página propia; los creados en el panel usan servicio.html
  const conPagina = new Set((window.SOMA_BASE.servicios.items || []).map(x => x.id));
  const enlaceDetalle = s => conPagina.has(s.id) ? `servicio-${encodeURIComponent(s.id)}.html` : `servicio.html?s=${encodeURIComponent(s.id)}`;
  $("#lista-servicios").innerHTML = servicios.map(s => `
    <article class="servicio">
      ${media(s)}
      <h3>${esc(s.nombre)}</h3>
      <p>${esc(s.descripcion)}</p>
      <ul>${(s.incluye || []).filter(Boolean).map(i => `<li>${esc(i)}</li>`).join("")}</ul>
      <div class="precios">${(s.precios || []).map(p => `<div class="precio"><span>${esc(p.etiqueta)}</span><b>${fmt(p.valor)}</b></div>`).join("")}</div>
      ${s.nota ? `<p class="nota-serv">${esc(s.nota)}</p>` : ""}
      <a class="ver-detalles" href="${enlaceDetalle(s)}">Ver detalles de ${esc(s.nombre.toLowerCase())} ›</a>
      <button class="btn btn-suave" data-abrir-chat="${esc(s.id)}">Agendar ${esc(s.nombre.toLowerCase())}</button>
    </article>`).join("");

  /* Franja de confianza y «¿Qué necesitas?» (lleva a la página del servicio; no pide ni guarda datos) */
  const pago = (C.legal || {}).mediosPago;
  $("#confianza").innerHTML = [...(C.confianza || []).filter(x => x.titulo), ...(pago ? [{ titulo: "Pago fácil", texto: pago }] : [])]
    .map(x => `<li><b>${esc(x.titulo)}</b>${esc(x.texto)}</li>`).join("");
  const nec = ((C.necesidades || {}).items || []).map(n => ({ n, s: servicios.find(x => x.id === n.servicio) })).filter(x => x.s && x.n.texto);
  $("#necesidades").innerHTML = nec.map(({ n, s }) => `<li><a href="${enlaceDetalle(s)}"><span>${esc(n.texto)}</span><small>${esc(s.nombre)} ›</small></a></li>`).join("");
  if (nec.length) $("#necesidades").insertAdjacentHTML("beforeend", '<li class="dudo"><button type="button" data-abrir-chat><span>No sé cuál necesito</span><small>Escríbenos ›</small></button></li>');
  $("#necesitas").hidden = !nec.length;

  const zonasSin = C.cobertura.zonas.filter(z => z.recargo === 0);
  const zonasCon = C.cobertura.zonas.filter(z => z.recargo !== 0);
  const conNombres = zonasCon.map(z => z.nombre).filter(n => !/^otro/i.test(n));
  $("#nota-recargo").textContent = zonasCon.length
    ? `Fuera de ${zonasSin.map(z => z.nombre).join(", ") || "la zona principal"}${conNombres.length ? " (por ejemplo, " + conNombres.join(" o ") + ")" : ""} se suma un recargo por movilidad. Te lo confirmamos antes de la cita.`
    : "";
  $("#nota-recargo").hidden = !zonasCon.length;

  document.querySelectorAll(".carrusel").forEach(c => {
    const pista = c.querySelector(".pista"), puntos = [...c.querySelectorAll(".car-puntos button")], flechas = c.querySelectorAll(".car-flecha");
    const actual = () => Math.round(pista.scrollLeft / (pista.clientWidth || 1));
    let destino = 0;   // lámina a la que se va: así dos toques seguidos avanzan dos
    const marcar = i => {
      destino = i;
      puntos.forEach((p, j) => p.setAttribute("aria-current", j === i ? "true" : "false"));
      flechas[0].disabled = i <= 0; flechas[1].disabled = i >= puntos.length - 1;
    };
    const ir = i => {
      i = Math.max(0, Math.min(puntos.length - 1, i));
      marcar(i);
      pista.scrollTo({ left: i * pista.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    };
    c.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.paso) ir(destino + Number(b.dataset.paso)); else if (b.dataset.ir) ir(Number(b.dataset.ir));
    });
    let espera;
    pista.addEventListener("scroll", () => { clearTimeout(espera); espera = setTimeout(() => marcar(actual()), 150); }, { passive: true });
    marcar(0);
  });

  $("#edades").innerHTML = C.edades.items.map(e => `<li><b>${esc(e.titulo)}</b><span>${esc(e.texto)}</span></li>`).join("");
  $("#pasos").innerHTML = C.pasos.map((p, i) => `<li><div class="piedra"><span>${i + 1}</span></div><h3>${esc(p.titulo)}</h3><p>${esc(p.texto)}</p></li>`).join("");

  const cred = C.paola.credenciales.filter(Boolean);
  if (cred.length && C.paola.tituloCredenciales) { $("#titulo-cred").textContent = C.paola.tituloCredenciales; $("#titulo-cred").hidden = false; }
  $("#credenciales").innerHTML = cred.length
    ? cred.map(c => `<li><span>${esc(c)}</span></li>`).join("")
    : demo ? ["Título profesional y universidad", "Especializaciones o cursos", "Registro profesional (ReTHUS)", "Años de experiencia"].map(c => `<li><span class="pendiente">${c}</span></li>`).join("") : "";

  const listaZonas = zs => `<ul>${zs.map(z => `<li><span>${esc(z.nombre)}</span><span>${z.recargo ? (typeof z.recargo === "number" ? "+ " + fmt(z.recargo) : "") : ""}${z.recargo == null ? "A confirmar" : ""}</span></li>`).join("")}</ul>`;
  $("#lista-zonas").innerHTML =
    (zonasSin.length ? `<div class="zona"><span class="etiqueta">Sin recargo</span><h3>${esc(zonasSin.map(z => z.nombre).join(", "))}</h3><p style="margin:0;font-size:16px">Atención al valor publicado.</p></div>` : "") +
    (zonasCon.length ? `<div class="zona"><span class="etiqueta">Con recargo por movilidad</span><h3>Municipios cercanos</h3>${listaZonas(zonasCon)}</div>` : "");

  const resenas = C.resenas.filter(r => r.texto);
  if (resenas.length) {
    $("#resenas").innerHTML = resenas.map(r => `<figure class="resena"><blockquote>“${esc(r.texto)}”</blockquote><figcaption><b>${esc(r.nombre)}</b>${r.detalle ? `<span>${esc(r.detalle)}</span>` : ""}</figcaption></figure>`).join("");
  } else if (demo) {
    $("#resenas").innerHTML = '<div class="resena vacia">Agrega reseñas reales desde el panel. Esta sección no aparece en la página publicada mientras esté vacía.</div>';
  } else $("#testimonios").hidden = true;

  $("#lista-faq").innerHTML = C.faq.filter(f => f.pregunta).map(f => `<details><summary>${esc(f.pregunta)}</summary><p>${esc(f.respuesta)}</p></details>`).join("");

  // Enlaces del panel: solo https:// o una página de este sitio (nunca javascript: ni http:), aunque alguien los escriba directo en la base
  const enlaceSeguro = (u, soloHttps) => { u = String(u || "").trim(); return /^https:\/\//i.test(u) || (!soloHttps && /^[\w./-]+(\.html?)?(#[\w-]*)?$/.test(u)) ? u : ""; };
  const ct = { ...C.contacto }, wa = D.normalizarWhatsapp(ct.whatsapp);
  ct.politicaDatosUrl = enlaceSeguro(ct.politicaDatosUrl); ct.instagram = enlaceSeguro(ct.instagram, true);
  const pend = t => demo ? `<li><span class="pendiente">${t} pendiente</span></li>` : "";
  $("#contacto").innerHTML =
    `<li><button type="button" class="enlace-chat" data-abrir-chat>Agendar por el chat</button></li>` +
    (wa ? `<li><a data-wa href="#">WhatsApp +${wa.replace(/^(57)(\d{3})(\d{3})(\d{4})$/, "$1 $2 $3 $4")}</a></li>` : pend("WhatsApp")) +
    (ct.correo ? `<li><a href="mailto:${esc(ct.correo)}">${esc(ct.correo)}</a></li>` : pend("Correo")) +
    (ct.horario ? `<li>Horario: ${esc(ct.horario)}</li>` : pend("Horario"));
  $("#enlaces").innerHTML = `<li><a href="#servicios">Servicios</a></li><li><a href="#cobertura">Cobertura</a></li><li><a href="empresas.html">Para empresas</a></li><li><a href="cultura.html">Cultura de servicio</a></li><li><a href="valores.html">Nuestros valores</a></li>` +
    `<li><a href="terminos.html">Términos y Condiciones</a></li>` +
    (ct.politicaDatosUrl ? `<li><a href="${esc(ct.politicaDatosUrl)}">Política de tratamiento de datos</a></li>` : "") +
    `<li><a href="https://www.sic.gov.co" target="_blank" rel="noopener">Superintendencia de Industria y Comercio</a></li>` +
    (ct.instagram ? `<li><a href="${esc(ct.instagram)}" target="_blank" rel="noopener">Instagram</a></li>` : "");

  /* Identificación y aviso de privacidad (Ley 1480 art. 50; Decreto 1377 arts. 14-15) */
  const lg = C.legal || {}, responsable = lg.nombreCompleto || C.paola.nombre;
  $("#identidad").textContent = responsable + (C.paola.cargo ? ", " + C.paola.cargo.toLowerCase().replace(/\bsoma\b/g, "SOMA") : "");
  const enlacePolitica = ct.politicaDatosUrl ? `<a href="${esc(ct.politicaDatosUrl)}">Política de tratamiento de datos</a>` : "Política de tratamiento de datos";
  $("#aviso-privacidad").innerHTML = `<b>Aviso de privacidad.</b> Esta página solo sirve para dar a conocer nuestros servicios y agendar; no guarda ni pide datos de salud. Si nos escribes por WhatsApp, tus datos los trata ${esc(responsable)} (SOMA), solo para agendar y prestar tu terapia; WhatsApp procesa los mensajes en servidores fuera de Colombia. Conoce tus derechos en la ${enlacePolitica}${ct.correo ? " · " + esc(ct.correo) : ""}.`;
  if (ct.horario) $("#chat-pie").textContent = `Este chat no reemplaza una valoración profesional ni es un servicio de urgencias. Horario de WhatsApp: ${ct.horario.replace(/\.?$/, ".")} En una emergencia llama a la línea 123.`;
  // Sin número configurado, wa.me abre WhatsApp sin destinatario: se ocultan esos botones (queda el chat)
  document.querySelectorAll("[data-wa]").forEach(a => {
    if (!wa) { a.hidden = true; return; }
    a.href = waLink("Hola, quiero información sobre las terapias a domicilio de SOMA."); a.target = "_blank"; a.rel = "noopener";
  });

  if (demo) document.body.insertAdjacentHTML("beforeend", '<div class="aviso-demo">Modo demostración: el contenido viene de este navegador. <a href="admin.html">Abrir panel</a></div>');

  /* ---------- Menú en celular y tableta ---------- */
  const menuBtn = $("#menu-boton"), menuMovil = $("#menu-movil");
  const ponerMenu = abierto => { menuMovil.hidden = !abierto; menuBtn.setAttribute("aria-expanded", String(abierto)); menuBtn.textContent = abierto ? "Cerrar" : "Menú"; };
  menuBtn.addEventListener("click", () => ponerMenu(menuMovil.hidden));
  menuMovil.addEventListener("click", e => { if (e.target.closest("a")) ponerMenu(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !menuMovil.hidden) { ponerMenu(false); menuBtn.focus(); } });
  // «Nosotros»: sus opciones salen en un panel (computador) o se despliegan dentro del menú (celular)
  const grupos = [...document.querySelectorAll(".menu-grupo")];
  const panelDe = b => document.getElementById(b.getAttribute("aria-controls"));
  const ponerGrupo = (b, abierto) => { b.setAttribute("aria-expanded", String(abierto)); panelDe(b).hidden = !abierto; };
  grupos.forEach(b => b.addEventListener("click", () => ponerGrupo(b, panelDe(b).hidden)));
  document.addEventListener("click", e => grupos.forEach(b => { if (!b.contains(e.target) && (!panelDe(b).contains(e.target) || e.target.closest("a"))) ponerGrupo(b, false); }));
  document.addEventListener("keydown", e => { if (e.key === "Escape") grupos.forEach(b => { if (!panelDe(b).hidden) { ponerGrupo(b, false); b.focus(); } }); });

  /* ---------- Chat guiado ---------- */
  const chat = $("#chat"), cuerpo = $("#chat-cuerpo"), lanzador = $("#lanzador");
  let estado = {};
  let abridor = null;   // botón que abrió el chat: recibe el foco al cerrarlo
  function abrirChat(id) {
    abridor = document.activeElement;
    chat.classList.add("abierto"); lanzador.setAttribute("aria-expanded", "true"); lanzador.style.display = "none";
    if (!cuerpo.children.length || id) iniciar(id);
  }
  function cerrarChat() {
    chat.classList.remove("abierto"); lanzador.setAttribute("aria-expanded", "false"); lanzador.style.display = "";
    (abridor && abridor !== document.body && abridor.offsetParent ? abridor : lanzador).focus();
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-abrir-chat]"); if (b) abrirChat(b.dataset.abrirChat || null); });
  lanzador.addEventListener("click", () => abrirChat());
  $("#cerrar-chat").addEventListener("click", cerrarChat);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && chat.classList.contains("abierto")) cerrarChat(); });

  const bajar = () => cuerpo.scrollTop = cuerpo.scrollHeight;
  function msj(texto, quien = "bot", clase = "") { const d = document.createElement("div"); d.className = `msj ${quien} ${clase}`; d.textContent = texto; cuerpo.appendChild(d); bajar(); return d; }
  function opciones(lista, alElegir) {
    const w = document.createElement("div"); w.className = "opciones";
    lista.forEach(o => { const b = document.createElement("button"); b.type = "button"; b.textContent = o.t ?? o;
      b.onclick = () => { w.remove(); msj(o.t ?? o, "yo"); setTimeout(() => alElegir(o.v !== undefined ? o.v : o), 280); }; w.appendChild(b); });
    cuerpo.appendChild(w); bajar(); setTimeout(() => w.querySelector("button")?.focus({ preventScroll: true }), 50);
  }
  /* El chat informa (servicios, precios, preguntas) y agenda solo con zona y horario.
     NO envía datos de salud: ni el servicio ni para quién es. Los detalles del caso se hablan
     directamente con Paola por WhatsApp, donde ella pide la autorización (ver docs/legal/Mensajes-WhatsApp-Paola.md). */
  function iniciar(id) {
    cuerpo.innerHTML = ""; estado = {};
    msj(C.chat.saludo);
    const s = id && servicios.find(x => x.id === id);
    if (s) { msj(s.nombre, "yo"); return verServicio(s); }
    menu();
  }
  function menu() {
    msj("¿En qué te ayudo?");
    opciones([{ t: "Agendar una sesión", v: "agendar" }, { t: "Ver servicios y precios", v: "servicios" }, { t: "Tengo una pregunta", v: "faq" }], v => {
      if (v === "agendar") return preguntarZona();
      if (v === "servicios") return elegirServicio();
      preguntas();
    });
  }
  function elegirServicio() {
    msj("¿Qué servicio quieres conocer?");
    opciones(servicios.map(s => ({ t: s.nombre, v: s })), s => verServicio(s));
  }
  function verServicio(s) {
    msj(`${s.nombre}: ${s.descripcion} ${s.precios.map(p => `${p.etiqueta}: ${fmt(p.valor)}`).join(" · ")}.`);
    if (s.nota) msj(s.nota);
    if (s.avisoEmergencia) msj("Si el paciente presenta dificultad respiratoria grave en este momento, llama de inmediato a la línea 123. SOMA no atiende urgencias y no responde WhatsApp las 24 horas.", "bot", "aviso");
    msj("¿Agendamos? Solo te pediré la zona y el horario. Los detalles de tu caso los hablamos directamente por WhatsApp.");
    opciones([{ t: "Sí, agendar", v: 1 }, { t: "Ver otro servicio", v: 2 }, { t: "Tengo una pregunta", v: 3 }], v => v === 1 ? preguntarZona() : v === 2 ? elegirServicio() : preguntas());
  }
  function preguntarZona() {
    msj("¿Dónde sería la atención?");
    opciones(C.cobertura.zonas.map(z => ({ t: z.nombre, v: z })), z => {
      estado.zona = z;
      if (z.recargo == null) msj("Para esa zona se suma un recargo por movilidad. Te confirmamos el valor exacto.");
      else if (z.recargo > 0) msj(`Para esa zona se suma un recargo por movilidad de ${fmt(z.recargo)}.`);
      C.agenda?.activa ? preguntarDia() : preguntarFranja();
    });
  }
  function preguntarFranja() {
    delete estado.horario;
    msj("¿Qué horario te queda mejor?");
    opciones(C.chat.franjas.filter(Boolean), v => { estado.franja = v; resumen(); });
  }
  /* Mejora 1: días y horas libres según el horario que Paola configuró en el panel */
  const capital = t => t.charAt(0).toUpperCase() + t.slice(1);
  async function preguntarDia() {
    delete estado.horario;
    const espera = msj("Buscando horarios disponibles…");
    let dias;
    try {
      const desde = new Date(), hasta = new Date(Date.now() + ((+C.agenda.diasVista || 7) + 1) * 864e5);
      dias = D.horariosLibres(C.agenda, await D.horariosOcupados(desde.toISOString(), hasta.toISOString(), C.agenda));
    } catch (e) {
      console.warn("SOMA: no se pudo consultar la agenda", e);
      espera.textContent = "No pude consultar la agenda en este momento. Dime qué horario prefieres y te proponemos el día.";
      return preguntarFranja();
    }
    if (!dias.length) {
      espera.textContent = "No hay horarios libres en los próximos días. Dime qué horario prefieres y te proponemos el día más cercano.";
      return preguntarFranja();
    }
    espera.textContent = "¿Qué día te queda mejor?";
    opciones([...dias.map(d => ({ t: capital(d.etiqueta), v: d })), { t: "Ninguno me sirve", v: "ninguno" }],
      d => d === "ninguno" ? preguntarFranja() : preguntarHora(d));
  }
  function preguntarHora(d) {
    msj(`Horas libres el ${d.etiquetaLarga}:`);
    opciones([...d.horas.map(h => ({ t: h.etiqueta, v: h })), { t: "Ver otro día", v: "otro" }], h => {
      if (h === "otro") return preguntarDia();
      estado.horario = { iso: h.iso, texto: `${d.etiquetaLarga}, ${h.etiqueta}` };
      estado.franja = `${d.etiqueta}, ${h.etiqueta}`.slice(0, 40);   // texto corto para el panel
      resumen();
    });
  }
  function resumen() {
    const { zona, franja, horario } = estado;
    const lg = C.legal || {}, responsable = lg.nombreCompleto || C.paola.nombre;
    const politica = ct.politicaDatosUrl ? `<a href="${esc(ct.politicaDatosUrl)}" target="_blank" rel="noopener">Política de datos</a>` : "Política de datos";
    const movilidad = zona.recargo > 0 ? `Recargo de ${fmt(zona.recargo)}` : zona.recargo == null ? "Recargo a confirmar" : "Sin recargo";
    // Zona genérica («Otro municipio»): se pregunta cuál
    const otraZona = /^otr[oa]s?\b/i.test(String(zona.nombre).trim());
    if (!wa) { msj("Pronto podrás escribirnos por WhatsApp. Mientras tanto, vuelve a intentarlo más tarde."); return; }
    msj(horario
      ? "Déjanos tu nombre y tu celular para reservar ese horario. Te confirmamos la cita y el valor."
      : "Listo. Déjanos tu nombre y tu celular, y envía la solicitud por WhatsApp. Te confirmamos día, hora y valor.");
    const r = document.createElement("div"); r.className = "resumen";
    r.innerHTML = `<dl><dt>Zona</dt><dd>${esc(zona.nombre)}</dd>${horario ? `<dt>Día y hora</dt><dd>${esc(capital(horario.texto))}</dd>` : `<dt>Horario</dt><dd>${esc(franja)}</dd>`}<dt>Movilidad</dt><dd>${esc(movilidad)}</dd>${lg.anticipo ? `<dt>Anticipo</dt><dd>${esc(lg.anticipo)} % para confirmar la cita</dd>` : ""}</dl>
      ${otraZona ? `<label class="campo-chat"><span>¿En qué municipio?</span><input type="text" name="municipio" maxlength="40" autocomplete="address-level2" required></label>` : ""}
      <label class="campo-chat"><span>Tu nombre</span><input type="text" name="nombre" autocomplete="name" maxlength="80" required></label>
      <label class="campo-chat"><span>Tu celular</span><input type="tel" name="telefono" autocomplete="tel" inputmode="tel" maxlength="20" placeholder="300 123 4567" required></label>
      <label class="trampa" aria-hidden="true">No llenar<input type="text" name="sitio" tabindex="-1" autocomplete="off"></label>
      <label class="consent-corto"><input type="checkbox" name="acepto"> <span>Acepto los <a href="terminos.html" target="_blank" rel="noopener">Términos y Condiciones</a> y que ${esc(responsable)} (SOMA) use estos datos para agendar mi cita. ${politica}.</span></label>
      ${horario ? `<button type="button" class="btn btn-oscuro reservar" aria-disabled="true">Reservar este horario</button>` : ""}
      <a class="btn btn-oscuro" aria-disabled="true" target="_blank" rel="noopener"${horario ? " hidden" : ""}>${horario ? "Confirma también tu cita por WhatsApp" : "Enviar por WhatsApp"}</a>
      <small class="ayuda-envio" aria-live="polite"></small>
      <div class="opciones" style="margin-top:8px"><button type="button">Empezar de nuevo</button></div>`;
    cuerpo.appendChild(r); bajar();
    const municipio = r.querySelector("[name=municipio]");
    const nombre = r.querySelector("[name=nombre]"), tel = r.querySelector("[name=telefono]"), acepto = r.querySelector("[name=acepto]");
    const trampa = r.querySelector("[name=sitio]"), enviar = r.querySelector("a.btn"), reservar = r.querySelector(".reservar"), ayuda = r.querySelector(".ayuda-envio");
    const telDigitos = () => tel.value.replace(/\D/g, "");
    const zonaFinal = () => otraZona ? `${zona.nombre}: ${municipio.value.trim()}` : zona.nombre;
    // Lo primero que falta, con un mensaje concreto y el campo al que hay que ir
    const falta = () => {
      if (municipio && municipio.value.trim().length < 2) return [municipio, "Escribe el municipio donde sería la atención."];
      if (nombre.value.trim().length < 2) return [nombre, "Escribe tu nombre."];
      const d = telDigitos().length;
      if (!d) return [tel, "Escribe tu celular."];
      if (d < 7) return [tel, "El celular está incompleto."];
      if (d > 15) return [tel, "El celular tiene demasiados dígitos."];
      if (!acepto.checked) return [acepto, `Marca la casilla de autorización para ${horario ? "reservar" : "enviar"}.`];
      return null;
    };
    let intentado = false, enviada = false, reservada = false;
    const mensajeWa = () => horario
      ? `Hola, soy ${nombre.value.trim() || "…"}. Reservé una sesión a domicilio desde la página y quiero confirmarla.\n• Día y hora: ${capital(horario.texto)}\n• Zona: ${zonaFinal()}`
      : `Hola, soy ${nombre.value.trim() || "…"}. Quiero agendar una sesión a domicilio.\n• Zona: ${zonaFinal()}\n• Horario preferido: ${franja}`;
    const actualizar = () => {
      const f = reservada ? null : falta();
      (reservar || enviar).setAttribute("aria-disabled", f ? "true" : "false");
      if (reservada) enviar.setAttribute("aria-disabled", "false");
      ayuda.hidden = !f; ayuda.textContent = f ? f[1] : "";
      [municipio, nombre, tel].forEach(el => el && el.removeAttribute("aria-invalid"));
      if (f && intentado && f[0] !== acepto) f[0].setAttribute("aria-invalid", "true");
      enviar.href = waLink(mensajeWa());
    };
    [municipio, nombre, tel, acepto].forEach(el => el && el.addEventListener("input", actualizar));
    acepto.addEventListener("change", actualizar); actualizar();
    // Reserva en firme: la base revisa que el horario siga libre antes de confirmarlo
    reservar?.addEventListener("click", async () => {
      if (reservada || reservar.disabled) return;
      const f = falta();
      if (f) { intentado = true; actualizar(); f[0].focus(); return; }
      reservar.disabled = true; reservar.textContent = "Reservando…";
      const res = trampa.value ? { ok: true }   // robot: no se guarda nada
        : await D.reservarHorario({ nombre: nombre.value.trim(), telefono: telDigitos(), zona: zonaFinal(), franja, inicio: horario.iso, agenda: C.agenda });
      if (!res.ok) {
        reservar.textContent = "Horario no disponible";   // queda desactivado: se elige otro horario abajo
        msj(res.mensaje, "bot", "aviso");
        opciones([{ t: "Elegir otro horario", v: 1 }, { t: "Prefiero que me propongan un horario", v: 2 }], v => v === 1 ? preguntarDia() : preguntarFranja());
        return;
      }
      reservada = true;
      [municipio, nombre, tel, acepto].forEach(el => el && (el.disabled = true));
      reservar.hidden = true; r.querySelector(".opciones").hidden = true; actualizar();
      msj(`¡Listo! Tu reserva del ${horario.texto} quedó registrada y pendiente de confirmación. En breve nos comunicamos contigo${lg.anticipo ? ` para el anticipo del ${lg.anticipo} % que la deja en firme` : ""}. Confirma también tu cita por WhatsApp:`);
      const confirmar = enviar.cloneNode(true);   // el botón va justo debajo del mensaje, donde se ve
      confirmar.hidden = false; confirmar.classList.add("confirmar-wa"); confirmar.removeAttribute("aria-disabled");
      confirmar.href = waLink(mensajeWa());
      cuerpo.appendChild(confirmar);
      opciones([{ t: "Empezar de nuevo", v: 1 }], () => iniciar());
      confirmar.focus({ preventScroll: true });
    });
    enviar.addEventListener("click", e => {
      if (horario) { if (!reservada) e.preventDefault(); return; }   // con reserva, WhatsApp es solo para avisar
      const f = falta();
      if (f) { e.preventDefault(); intentado = true; actualizar(); f[0].focus(); return; }
      if (enviada) return;   // ya quedó registrada: solo se vuelve a abrir WhatsApp
      enviada = true;
      // Si un robot llenó el campo oculto, no se guarda nada en el panel (WhatsApp se abre igual)
      if (!trampa.value) D.enviarSolicitud({ nombre: nombre.value.trim(), telefono: telDigitos(), zona: zonaFinal(), franja });
      setTimeout(() => msj("¡Gracias! Tu solicitud quedó registrada. Envía el mensaje en WhatsApp y te respondemos para confirmar. Si WhatsApp no se abrió, pulsa el botón otra vez."), 300);
    });
    r.querySelector(".opciones button").onclick = () => iniciar();
    (municipio || nombre).focus({ preventScroll: true });
  }
  /* Duda que no está en la lista: nombre y celular quedan en el panel y la persona escribe su duda en WhatsApp.
     La pregunta NO se escribe en la página (podría tener datos de salud). */
  function otraDuda() {
    if (!wa) { msj("Pronto podrás escribirnos por WhatsApp."); return; }
    const lg = C.legal || {}, responsable = lg.nombreCompleto || C.paola.nombre;
    const politica = ct.politicaDatosUrl ? `<a href="${esc(ct.politicaDatosUrl)}" target="_blank" rel="noopener">Política de datos</a>` : "Política de datos";
    msj("Claro. Déjanos tu nombre y tu celular, y cuéntanos tu duda por WhatsApp.");
    const r = document.createElement("div"); r.className = "resumen";
    r.innerHTML = `<label class="campo-chat"><span>Tu nombre</span><input type="text" name="nombre" autocomplete="name" maxlength="80" required></label>
      <label class="campo-chat"><span>Tu celular</span><input type="tel" name="telefono" autocomplete="tel" inputmode="tel" maxlength="20" placeholder="300 123 4567" required></label>
      <label class="trampa" aria-hidden="true">No llenar<input type="text" name="sitio" tabindex="-1" autocomplete="off"></label>
      <label class="consent-corto"><input type="checkbox" name="acepto"> <span>Acepto que ${esc(responsable)} (SOMA) use estos datos para responder mi duda. ${politica}.</span></label>
      <a class="btn btn-oscuro" aria-disabled="true" target="_blank" rel="noopener">Enviar por WhatsApp</a>
      <small class="ayuda-envio" aria-live="polite"></small>
      <div class="opciones" style="margin-top:8px"><button type="button">Volver al inicio</button></div>`;
    cuerpo.appendChild(r); bajar();
    const nombre = r.querySelector("[name=nombre]"), tel = r.querySelector("[name=telefono]"), acepto = r.querySelector("[name=acepto]");
    const trampa = r.querySelector("[name=sitio]"), enviar = r.querySelector("a.btn"), ayuda = r.querySelector(".ayuda-envio");
    const telDigitos = () => tel.value.replace(/\D/g, "");
    const falta = () => {
      if (nombre.value.trim().length < 2) return [nombre, "Escribe tu nombre."];
      const d = telDigitos().length;
      if (!d) return [tel, "Escribe tu celular."];
      if (d < 7) return [tel, "El celular está incompleto."];
      if (d > 15) return [tel, "El celular tiene demasiados dígitos."];
      if (!acepto.checked) return [acepto, "Marca la casilla de autorización para enviar."];
      return null;
    };
    let intentado = false, enviada = false;
    const actualizar = () => {
      const f = falta();
      enviar.setAttribute("aria-disabled", f ? "true" : "false");
      ayuda.hidden = !f; ayuda.textContent = f ? f[1] : "";
      [nombre, tel].forEach(el => el.removeAttribute("aria-invalid"));
      if (f && intentado && f[0] !== acepto) f[0].setAttribute("aria-invalid", "true");
      enviar.href = waLink(`Hola, soy ${nombre.value.trim() || "…"}. Tengo una duda sobre SOMA: `);
    };
    [nombre, tel, acepto].forEach(el => el.addEventListener("input", actualizar));
    acepto.addEventListener("change", actualizar); actualizar();
    enviar.addEventListener("click", e => {
      const f = falta();
      if (f) { e.preventDefault(); intentado = true; actualizar(); f[0].focus(); return; }
      if (enviada) return;
      enviada = true;
      if (!trampa.value) D.enviarSolicitud({ nombre: nombre.value.trim(), telefono: telDigitos(), zona: "Sin definir", franja: "Duda" });
      setTimeout(() => msj("¡Gracias! Escribe tu duda en WhatsApp y envíala. En breve nos comunicamos contigo."), 300);
    });
    r.querySelector(".opciones button").onclick = () => iniciar();
    nombre.focus({ preventScroll: true });
  }
  function preguntas() {
    msj("Claro, ¿sobre qué tema?");
    opciones([...C.faq.filter(f => f.pregunta).map(f => ({ t: f.pregunta, v: f.respuesta })), { t: "Tengo otra duda", v: "__duda" }, { t: "Volver al inicio", v: "__menu" }], v => {
      if (v === "__menu") return menu();
      if (v === "__duda") return otraDuda();
      msj(v); setTimeout(despues, 400);
    });
  }
  function despues() {
    msj("¿Te ayudo con algo más?");
    opciones([{ t: "Agendar una sesión", v: 1 }, { t: "Otra pregunta", v: 2 }, { t: "Tengo otra duda", v: 3 }], v => {
      if (v === 1) preguntarZona(); else if (v === 2) preguntas(); else otraDuda();
    });
  }
  // Llegó desde la página de un servicio con «Agendar este servicio»: se abre el chat listo para reservar
  const pedido = new URLSearchParams(location.search).get("agendar");
  const agendar = servicios.find(x => x.id === pedido);
  if (pedido && !agendar) { history.replaceState(null, "", location.pathname); abrirChat(); }   // «Agendar sesión» desde otras páginas
  if (agendar) {
    history.replaceState(null, "", location.pathname);
    abrirChat();
    cuerpo.innerHTML = ""; estado = {};
    msj(C.chat.saludo); msj("Quiero agendar " + agendar.nombre.toLowerCase(), "yo");
    preguntarZona();
  }
})();
