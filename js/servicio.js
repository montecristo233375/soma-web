/* Página de detalle de un servicio: la llena con lo guardado en el panel (o el contenido base). */
(async () => {
  const D = window.SomaDatos, esc = D.esc, fmt = D.formatoPesos;
  const C = await D.cargar();
  const $ = s => document.querySelector(s);
  const id = document.body.dataset.id || new URLSearchParams(location.search).get("s");
  const s = C.servicios.items.find(x => x.id === id && x.activo !== false);
  if (!s) {
    $("main").innerHTML = '<h1>Este servicio no está disponible</h1><p><a class="btn btn-oscuro" href="index.html#servicios">Ver los servicios</a></p>';
    return;
  }
  const d = s.detalle || {}, lg = C.legal || {};
  const ilustrativa = u => /^assets\/fotos\/(detalle-|fisica|respiratoria|descarga|inicio)/.test(u || "");
  const foto = (el, url, alt) => {
    el.hidden = !url;
    if (url) el.innerHTML = `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy">${ilustrativa(url) ? '<span class="rotulo-ia" title="Imagen creada con inteligencia artificial. No muestra pacientes reales.">Imagen ilustrativa</span>' : ""}`;
  };
  const lista = (sec, ul, items) => {
    const v = (items || []).filter(Boolean);
    $(sec).hidden = !v.length;
    $(ul).innerHTML = v.map(t => `<li>${esc(t)}</li>`).join("");
  };

  document.title = `${s.nombre} a domicilio en Cúcuta | SOMA`;
  $("h1").textContent = s.nombre;
  $(".resumen-serv").textContent = s.descripcion || "";
  foto($(".foto-serv"), s.foto, `${s.nombre} a domicilio en Cúcuta`);

  const zonasSin = C.cobertura.zonas.filter(z => z.recargo === 0).map(z => z.nombre);
  const filas = [];
  if (d.duracion) filas.push(["Duración", esc(d.duracion)]);
  filas.push(["Valor", (s.precios || []).map(p => `${esc(p.etiqueta)}: <b>${fmt(p.valor)}</b>`).join("<br>")]);
  filas.push(["Dónde", `En tu casa. Fuera de ${esc(zonasSin.join(", ") || "la zona principal")} hay recargo por movilidad.`]);
  if (lg.anticipo) filas.push(["Anticipo", `${esc(lg.anticipo)} % para confirmar la cita`]);
  $(".datos").innerHTML = filas.map(([t, v]) => `<dt>${t}</dt><dd>${v}</dd>`).join("");
  document.querySelectorAll("[data-agendar]").forEach(a => a.href = "index.html?agendar=" + encodeURIComponent(s.id));
  const wa = D.normalizarWhatsapp(C.contacto.whatsapp);
  document.querySelectorAll("[data-wa]").forEach(a => {
    a.hidden = !wa;
    a.href = "https://wa.me/" + wa + "?text=" + encodeURIComponent("Hola, quiero información sobre " + s.nombre.toLowerCase() + " a domicilio.");
  });
  $(".aviso-urgencia").hidden = !s.avisoEmergencia;

  lista("#sec-urgencias", "#urgencias", d.urgencias);
  lista("#sec-para", "#para", d.paraQuien);
  $("#sec-sesion").hidden = !d.sesion && !d.fotoSesion;
  $("#sesion").textContent = d.sesion || "";
  foto($("#foto-sesion"), d.fotoSesion, `Cómo es una sesión de ${s.nombre.toLowerCase()} en casa`);
  lista("#sec-incluye", "#incluye", s.incluye);
  lista("#no-incluye", "#excluye", d.noIncluye);
  $("#nota-serv").hidden = !s.nota; $("#nota-serv").textContent = s.nota || "";
  // Los beneficios que tienen foto se muestran también como tarjetas bajo «¿Para quién es?»
  $("#perfiles").innerHTML = (s.beneficios || []).filter(b => b.foto && b.titulo).map(b =>
    `<li><figure class="foto-bloque"><img src="${esc(b.foto)}" alt="${esc(b.titulo)}" loading="lazy">${ilustrativa(b.foto) ? '<span class="rotulo-ia" title="Imagen creada con inteligencia artificial. No muestra pacientes reales.">Imagen ilustrativa</span>' : ""}</figure><h3>${esc(b.titulo)}</h3><p>${esc(b.texto)}</p></li>`).join("");
  lista("#sec-preparar", "#preparar", d.preparar);
  foto($("#foto-preparar"), d.fotoPreparar, `Espacio preparado en casa para ${s.nombre.toLowerCase()}`);
  const q = (d.preguntas || []).filter(x => x.pregunta);
  $("#sec-preguntas").hidden = !q.length;
  $("#preguntas").innerHTML = q.map(x => `<details><summary>${esc(x.pregunta)}</summary><p>${esc(x.respuesta)}</p></details>`).join("");
})();
