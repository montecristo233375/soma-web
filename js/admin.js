/* Panel de administración de SOMA.
   Edita una copia del contenido (C) y la guarda con SomaDatos.guardar(). */
/* CN-005: el panel solo funciona en su propia ventana. Si otro sitio lo mete en un iframe para engañar
   con clics (clickjacking), no se muestra nada y se ofrece abrirlo aparte. */
if (window.top !== window.self) {
  document.body.innerHTML = '<p style="padding:24px;font:16px/1.5 sans-serif">Por seguridad, el panel de SOMA solo se abre en su propia ventana. <a href="admin.html" target="_top" rel="noopener">Abrir el panel</a></p>';
  throw new Error("SOMA: panel dentro de un iframe, bloqueado.");
}
(async () => {
  const D = window.SomaDatos, esc = D.esc, fmt = D.formatoPesos;
  const $ = s => document.querySelector(s);
  const principal = $("#principal");
  history.scrollRestoration = "manual";   // el panel decide dónde queda el scroll al abrir una sección
  let C = null, guardado = "", seccion = "resumen";

  // Menú corto: 4 herramientas del día a día + 2 categorías con pestañas
  const GESTION = ["resumen", "solicitudes", "agenda", "pacientes"];
  const MENU = [
    ["resumen", "Resumen"],
    ["solicitudes", "Solicitudes"],
    ["agenda", "Agenda"],
    ["pacientes", "Clientes"],
    ["#", ""],
    ["pagina", "Mi página"],
    ["ajustes", "Ajustes"]
  ];
  // Cada pestaña agrupa secciones del editor (VISTAS) que se muestran una debajo de otra
  const CATEGORIAS = {
    pagina: { titulo: "Mi página", ayuda: "Lo que cambies aquí se ve en la página web cuando pulses «Guardar cambios».", pestanas: [
      ["p-servicios", "Servicios y zonas", ["servicios", "zonas"]],
      ["p-sobre", "Sobre mí y fotos", ["paola", "fotos"]],
      ["p-textos", "Textos y preguntas", ["textos", "necesidades", "faq", "resenas"]],
      ["p-contacto", "Contacto y chat", ["contacto", "chat"]],
      ["p-empresas", "Empresas", ["paraEmpresas"]],
      ["p-nosotros", "Cultura y valores", ["pagCultura", "pagValores"]]
    ] },
    ajustes: { titulo: "Ajustes", ayuda: "Horario de citas, avisos, datos para la política de privacidad y copias de seguridad.", pestanas: [
      ["a-horario", "Horario de citas", ["horario"]],
      ["a-avisos", "Avisos", ["avisos"]],
      ["a-legal", "Datos legales", ["legal"]],
      ["a-copia", "Copia de seguridad", ["avanzado"]]
    ] }
  };
  const PESTANAS = {};   // id de pestaña -> { cat, titulo, secs }
  for (const [cat, c] of Object.entries(CATEGORIAS)) for (const [id, t, secs] of c.pestanas) PESTANAS[id] = { cat, titulo: t, secs };
  const pestanaDe = sec => Object.keys(PESTANAS).find(id => PESTANAS[id].secs.includes(sec));

  const detalleVacio = () => ({ duracion: "", paraQuien: [], noIncluye: [], sesion: "", preparar: [], preguntas: [], urgencias: [], fotoSesion: "", fotoPreparar: "" });
  const NUEVOS = {
    texto: () => "",
    precio: () => ({ etiqueta: "", valor: 0 }),
    servicio: () => ({ id: "s" + Date.now().toString(36), activo: true, nombre: "Nuevo servicio", descripcion: "", nota: "", incluye: [], beneficios: [], detalle: detalleVacio(), precios: [{ etiqueta: "Por sesión", valor: 0 }], foto: "" }),
    zona: () => ({ nombre: "", recargo: null }),
    faq: () => ({ pregunta: "", respuesta: "" }),
    resena: () => ({ nombre: "", detalle: "", texto: "" }),
    valor: () => ({ icono: "hoja", titulo: "", texto: "" }),
    edad: () => ({ titulo: "", texto: "" }),
    bloqueo: () => ({ desde: "", hasta: "", motivo: "" }),
    beneficio: () => ({ titulo: "", texto: "", foto: "" }),
    necesidad: () => ({ texto: "", servicio: C.servicios.items[0]?.id || "" }),
    confianza: () => ({ titulo: "", texto: "" }),
    bloque: () => ({ titulo: "", texto: "", foto: "" }),
    momento: () => ({ titulo: "", texto: "" }),
    valorSoma: () => ({ titulo: "", icono: "trato", texto: "", ejemplo: "" })
  };
  const ICONOS = [["casa", "Casa"], ["equipo", "Maletín / equipos"], ["reloj", "Reloj"], ["persona", "Persona"], ["corazon", "Corazón"], ["hoja", "Hoja"]];

  /* ---------- Rutas tipo "servicios.items.0.nombre" ---------- */
  const partes = p => p.split(".").map(k => /^\d+$/.test(k) ? +k : k);
  const leer = p => partes(p).reduce((o, k) => o?.[k], C);
  function escribir(p, v) { const ks = partes(p), ult = ks.pop(); ks.reduce((o, k) => o[k], C)[ult] = v; }

  /* ---------- Constructores de campos ---------- */
  function campo(etq, p, { tipo = "text", ayuda = "", ph = "", filas = 3, cab = false, max = 0 } = {}) {
    const v = leer(p) ?? "";
    const extra = `data-p="${p}"${cab ? " data-cab" : ""}${max ? ` maxlength="${max}"` : ""} placeholder="${esc(ph)}"`;
    const ctrl = tipo === "textarea" ? `<textarea ${extra} rows="${filas}">${esc(v)}</textarea>` : `<input type="${tipo}" ${extra} value="${esc(v)}">`;
    return `<label class="campo"><span>${etq}</span>${ctrl}${ayuda ? `<small>${ayuda}</small>` : ""}</label>`;
  }
  function campoPesos(etq, p, { vacio = "cero", ph = "0", ayuda = "" } = {}) {
    const v = leer(p);
    return `<label class="campo"><span>${etq}</span><span class="pesos"><input inputmode="numeric" data-p="${p}" data-tipo="pesos" data-vacio="${vacio}" value="${v == null || v === 0 && vacio === "nulo" ? "" : v}" placeholder="${esc(ph)}"></span>${ayuda ? `<small>${ayuda}</small>` : ""}</label>`;
  }
  function ctrls(p, i, n) {
    return `<div class="ctrl">
      <button type="button" class="btn btn-suave btn-icono" data-acc="subir" data-p="${p}" data-i="${i}" ${i === 0 ? "disabled" : ""} aria-label="Subir" title="Subir">↑</button>
      <button type="button" class="btn btn-suave btn-icono" data-acc="bajar" data-p="${p}" data-i="${i}" ${i === n - 1 ? "disabled" : ""} aria-label="Bajar" title="Bajar">↓</button>
      <button type="button" class="btn btn-suave btn-icono" data-acc="quitar" data-p="${p}" data-i="${i}" aria-label="Quitar" title="Quitar">×</button></div>`;
  }
  const agregar = (p, nuevo, txt, clase = "btn-suave btn-mini") => `<div><button type="button" class="btn ${clase}" data-acc="agregar" data-p="${p}" data-nuevo="${nuevo}">+ ${txt}</button></div>`;
  function listaTextos(etq, p, { ph = "", txt = "Agregar", ayuda = "" } = {}) {
    const arr = leer(p) || [];
    return `<div class="campo"><span>${etq}</span>${ayuda ? `<small>${ayuda}</small>` : ""}<div class="lista">${arr.map((t, i) => `
      <div class="item"><div class="crece"><input type="text" data-p="${p}.${i}" value="${esc(t)}" placeholder="${esc(ph)}" aria-label="${esc(etq)} ${i + 1}"></div>${ctrls(p, i, arr.length)}</div>`).join("")}</div>
      ${agregar(p, "texto", txt)}</div>`;
  }
  function listaObjetos(p, nuevo, txt, campos) {
    const arr = leer(p) || [];
    return `<div class="lista">${arr.map((_, i) => `<div class="item sub"><div class="crece">${campos(`${p}.${i}`, i)}</div>${ctrls(p, i, arr.length)}</div>`).join("")}</div>${agregar(p, nuevo, txt)}`;
  }
  /* Casilla de foto ligada a una ruta del contenido (ej. "fotos.inicio" o "servicios.items.0.foto") */
  function slotFoto(p, titulo, ayuda, forma = "arco") {
    const url = leer(p);
    return `<div class="foto"><div class="marco ${forma}">${url ? `<img src="${esc(url)}" alt="${esc(titulo)}">` : `<img class="vacia" src="assets/isotipo.svg" alt="">`}</div>
      <b>${titulo}</b><p style="margin:4px 0 12px;font-size:13px">${ayuda}</p>
      <div class="acciones">
        <label class="btn btn-oscuro btn-mini">${url ? "Cambiar foto" : "Subir foto"}<input type="file" accept="image/jpeg,image/png,image/webp" data-foto="${p}"></label>
        ${url ? `<button type="button" class="btn btn-suave btn-mini" data-acc="quitar-foto" data-p="${p}">Quitar</button>` : ""}
      </div><p data-estado="${p}" style="font-size:13px;margin:8px 0 0" role="status"></p></div>`;
  }
  const cab = (t, ayuda) => `<h1>${t}</h1><p class="ayuda">${ayuda}</p>`;
  const tarjeta = (titulo, html) => `<section class="tarjeta"><div class="tarjeta-cab"><h2>${titulo}</h2></div>${html}</section>`;

  // Contenidos guardados antes del carrusel no traen la lista de beneficios
  const conBeneficios = c => c.servicios.items.forEach(s => { s.beneficios = s.beneficios || []; s.detalle = { ...detalleVacio(), ...(s.detalle || {}) }; });

  /* ---------- Vistas ---------- */
  const VISTAS = {
    servicios() {
      const it = C.servicios.items;
      return cab("Servicios y precios", "Lo que cambies aquí se actualiza en la página y en las opciones del chat. Apaga «Visible» para ocultar un servicio sin borrarlo.") +
        it.map((s, i) => {
          const p = `servicios.items.${i}`;
          return `<section class="tarjeta ${s.activo === false ? "apagada" : ""}">
            <div class="tarjeta-cab"><h2>${esc(s.nombre || "Sin nombre")}</h2>
              <label class="interruptor"><input type="checkbox" data-p="${p}.activo" data-rerender ${s.activo !== false ? "checked" : ""}> Visible</label>
              ${ctrls("servicios.items", i, it.length)}</div>
            ${campo("Nombre", p + ".nombre", { cab: true, ph: "Ej. Terapia física" })}
            ${campo("Descripción corta", p + ".descripcion", { tipo: "textarea", filas: 2 })}
            ${listaTextos("Qué incluye", p + ".incluye", { txt: "Agregar punto", ph: "Ej. Ejercicio terapéutico" })}
            ${listaTextos("No incluye (se ve en la página de detalle)", p + ".detalle.noIncluye", { txt: "Agregar", ph: "Ej. Medicamentos" })}
            ${campo("Nota bajo el precio (opcional)", p + ".nota", { tipo: "textarea", filas: 2, max: 160, ayuda: "Ej. casos que se valoran antes de dar el precio." })}
            <div class="campo"><span>Beneficios (carrusel de la tarjeta)</span><small>Cada beneficio es una lámina que la persona desliza después de la foto. Frases cortas y sin prometer resultados («cura», «elimina el dolor»): la publicidad en salud tiene límites.</small>
              ${listaObjetos(p + ".beneficios", "beneficio", "Agregar beneficio", q => campo("Título", q + ".titulo", { ph: "Ej. En tu casa", max: 40 }) + campo("Texto corto", q + ".texto", { tipo: "textarea", filas: 2, max: 110 }) +
                `<div class="fotos" style="grid-template-columns:minmax(0,260px)">${slotFoto(q + ".foto", "Foto (opcional)", "Sin foto, la lámina usa los colores de la marca. Con foto, también aparece en la página de detalle.", "horizontal")}</div>`)}
            </div>
            <details class="detalle-serv" data-detalle="${i}"><summary>Página de detalle («Ver detalles»)</summary>
              ${campo("Duración", p + ".detalle.duracion", { ph: "Ej. 60 minutos aproximadamente" })}
              ${listaTextos("¿Para quién es?", p + ".detalle.paraQuien", { txt: "Agregar", ph: "Ej. Adultos mayores que quieren mantener su movilidad" })}
              ${campo("¿Cómo es una sesión?", p + ".detalle.sesion", { tipo: "textarea", filas: 4, ayuda: "Sin prometer resultados." })}
              ${listaTextos("Señales para llamar al 123 (vacío = no se muestra)", p + ".detalle.urgencias", { txt: "Agregar señal", ph: "Ej. Labios o uñas azulados" })}
              ${listaTextos("Cómo prepararse en casa", p + ".detalle.preparar", { txt: "Agregar", ph: "Ej. Ropa cómoda" })}
              <div class="campo"><span>Preguntas sobre este servicio</span>${listaObjetos(p + ".detalle.preguntas", "faq", "Agregar pregunta", q => campo("Pregunta", q + ".pregunta") + campo("Respuesta", q + ".respuesta", { tipo: "textarea", filas: 2 }))}</div>
              <div class="fotos">${slotFoto(p + ".detalle.fotoSesion", "Foto de la sesión", "Aparece junto a «¿Cómo es una sesión?».", "horizontal")}${slotFoto(p + ".detalle.fotoPreparar", "Foto de la preparación", "Aparece junto a «Cómo prepararte».", "horizontal")}</div>
              <p style="margin:12px 0 0;font-size:13px"><a href="${"servicio.html?s=" + encodeURIComponent(s.id)}" target="_blank" rel="noopener">Ver la página (con lo ya guardado)</a></p>
            </details>
            <div class="campo"><span>Precios</span><small>Puede tener varias opciones, por ejemplo «Piernas» y «Cuerpo completo».</small>
              ${listaObjetos(p + ".precios", "precio", "Agregar opción de precio", q => `<div class="fila">${campo("Opción", q + ".etiqueta", { ph: "Por sesión" })}${campoPesos("Valor", q + ".valor", { ph: "60000" })}</div>`)}
            </div>
            <label class="interruptor"><input type="checkbox" data-p="${p}.avisoEmergencia" ${s.avisoEmergencia ? "checked" : ""}> Mostrar en el chat el aviso de emergencias (línea 123)</label>
            <div class="campo" style="margin-top:18px"><span>Foto del servicio</span>
              <div class="fotos" style="grid-template-columns:minmax(0,320px)">${slotFoto(p + ".foto", "Foto de la tarjeta", "Se muestra arriba de la tarjeta, recortada en formato horizontal.", "horizontal")}</div></div>
          </section>`;
        }).join("") + agregar("servicios.items", "servicio", "Agregar servicio", "btn-oscuro");
    },

    zonas() {
      const zs = C.cobertura.zonas;
      return cab("Zonas y recargos", "Las zonas aparecen en la sección «Cobertura» y como opciones en el chat. Si el recargo queda vacío, la página dice que se confirma al agendar.") +
        `<div class="lista">${zs.map((z, i) => {
          const p = `cobertura.zonas.${i}`, sin = z.recargo === 0;
          return `<div class="item tarjeta" style="margin:0"><div class="crece"><div class="fila">
              ${campo("Zona", p + ".nombre", { ph: "Ej. Villa del Rosario" })}
              <div>${sin ? `<label class="campo"><span>Recargo por movilidad</span><input type="text" value="Sin recargo" disabled></label>`
                         : campoPesos("Recargo por movilidad", p + ".recargo", { vacio: "nulo", ph: "Vacío = se confirma al agendar" })}
                <label class="interruptor"><input type="checkbox" data-zona-sin="${i}" ${sin ? "checked" : ""}> Sin recargo</label></div>
            </div><small>En la página: <span class="etiqueta">${esc(D.textoRecargo(z))}</span></small></div>${ctrls("cobertura.zonas", i, zs.length)}</div>`;
        }).join("")}</div>` + agregar("cobertura.zonas", "zona", "Agregar zona", "btn-oscuro");
    },

    contacto() {
      const wa = D.normalizarWhatsapp(C.contacto.whatsapp);
      return cab("Contacto", "Estos datos se usan en el pie de página, en los botones de WhatsApp y al final del chat.") +
        tarjeta("Datos de contacto",
          campo("WhatsApp", "contacto.whatsapp", { tipo: "tel", ph: "300 123 4567", ayuda: `Celular de 10 dígitos; el indicativo 57 se agrega solo.${wa ? ` <a href="https://wa.me/${wa}" target="_blank" rel="noopener">Probar enlace</a>` : ""}` }) +
          campo("Correo", "contacto.correo", { tipo: "email", ph: "contacto@…" }) +
          campo("Horario de atención", "contacto.horario", { ph: "Lunes a sábado, 7:00 a. m. a 7:00 p. m." }) +
          campo("Instagram", "contacto.instagram", { tipo: "url", ph: "https://instagram.com/…" }) +
          campo("Política de tratamiento de datos", "contacto.politicaDatosUrl", { tipo: "url", ph: "https://…", ayuda: "Enlace a la política (Ley 1581 de 2012). El texto debe revisarlo un abogado." }));
    },

    paola() {
      return cab("Fundadora", "Presentación profesional. Las credenciales son lo que más confianza genera: usa solo datos verificables.") +
        tarjeta("Presentación",
          `<div class="fila">${campo("Nombre", "paola.nombre")}${campo("Cargo y profesión", "paola.cargo")}</div>` +
          campo("Texto de presentación", "paola.bio", { tipo: "textarea", filas: 5 }) +
          campo("Título de la lista", "paola.tituloCredenciales", { ph: "Áreas de experiencia" }) +
          listaTextos("Lista de experiencia y credenciales", "paola.credenciales", { txt: "Agregar punto", ph: "Ej. Cuidados intensivos", ayuda: "Áreas de experiencia, título, universidad, especializaciones y registro profesional (ReTHUS)." }));
    },

    fotos() {
      const vBase = window.SOMA_BASE.fotos.videoInicio, v = C.fotos.videoInicio;
      return cab("Fotos", "Luz cálida y natural, como en el manual de marca. Las fotos se reducen automáticamente antes de guardarse. Las fotos de cada servicio se cambian en «Servicios y precios».") +
        `<div class="aviso">Las fotos iniciales son <b>imágenes generadas con IA</b> para ambientar. Cámbialas por fotos reales cuando las tengas; el retrato de Paola debe ser siempre real.</div>` +
        (D.modo === "local" ? `<div class="aviso">En modo demostración las fotos se guardan en este navegador y ocupan espacio: usa una o dos como prueba.</div>` : "") +
        `<div class="fotos">
          ${slotFoto("fotos.inicio", "Foto principal (inicio)", "Atención a domicilio, formato vertical. Si hay video, la foto se ve mientras carga.")}
          ${slotFoto("fotos.paola", "Retrato de Paola", "Foto real, luz natural y uniforme de la marca. Formato vertical.")}
          ${slotFoto("fotos.comoFunciona", "Foto de «Cómo funciona»", "Se muestra junto a los 3 pasos. Formato cuadrado.", "cuadrado")}
          <div class="foto"><div class="marco">${v ? `<video src="${esc(v)}" muted playsinline loop autoplay style="width:100%;height:100%;object-fit:cover"></video>` : `<img class="vacia" src="assets/isotipo.svg" alt="">`}</div>
            <b>Video del inicio</b><p style="margin:4px 0 12px;font-size:13px">Se reproduce una vez sobre la foto principal. No se carga si el visitante tiene el ahorro de datos activado.</p>
            <div class="acciones">
              ${v ? `<button type="button" class="btn btn-suave btn-mini" data-acc="quitar-foto" data-p="fotos.videoInicio">Quitar video</button>`
                  : vBase ? `<button type="button" class="btn btn-oscuro btn-mini" data-acc="video-original">Usar el video original</button>` : ""}
            </div></div>
        </div>`;
    },

    textos() {
      return cab("Textos de la página", "Títulos y textos de cada sección, en el orden en que aparecen.") +
        tarjeta("Inicio", campo("Texto pequeño superior", "inicio.rotulo") + campo("Título principal", "inicio.titulo") +
          campo("Texto bajo el título", "inicio.subtitulo", { tipo: "textarea", filas: 3 }) +
          listaTextos("Sellos bajo los botones", "inicio.sellos", { txt: "Agregar sello", ph: "Ej. Todas las edades" })) +
        tarjeta("Por qué SOMA", campo("Título", "valores.titulo") + campo("Introducción", "valores.intro", { tipo: "textarea", filas: 2 }) +
          listaObjetos("valores.items", "valor", "Agregar razón", q => `<div class="fila"><label class="campo"><span>Ícono</span><select data-p="${q}.icono">${ICONOS.map(([v, t]) => `<option value="${v}" ${leer(q + ".icono") === v ? "selected" : ""}>${t}</option>`).join("")}</select></label>${campo("Título", q + ".titulo")}</div>${campo("Texto", q + ".texto", { tipo: "textarea", filas: 2 })}`)) +
        tarjeta("Servicios", campo("Título", "servicios.titulo") + campo("Introducción", "servicios.intro")) +
        tarjeta("Para quién", campo("Título", "edades.titulo") + campo("Introducción", "edades.intro", { tipo: "textarea", filas: 2 }) +
          listaObjetos("edades.items", "edad", "Agregar grupo", q => campo("Grupo", q + ".titulo") + campo("Texto", q + ".texto"))) +
        tarjeta("Cómo funciona (3 pasos)", C.pasos.map((_, i) => `<div class="sub">${campo(`Paso ${i + 1}`, `pasos.${i}.titulo`)}${campo("Texto", `pasos.${i}.texto`, { tipo: "textarea", filas: 2 })}</div>`).join("")) +
        tarjeta("Cobertura", campo("Título", "cobertura.titulo") + campo("Introducción", "cobertura.intro", { tipo: "textarea", filas: 2 })) +
        tarjeta("Cierre", campo("Título", "cierre.titulo") + campo("Texto", "cierre.texto", { tipo: "textarea", filas: 2 }));
    },

    chat() {
      return cab("Chat", "El chat muestra servicios, precios y preguntas frecuentes. Para agendar pide zona, horario, nombre y celular: la solicitud llega a «Solicitudes» y a tu WhatsApp. No pide datos de salud.") +
        tarjeta("Mensajes y opciones",
          campo("Saludo", "chat.saludo", { tipo: "textarea", filas: 2 }) +
          listaTextos("Opciones de horario", "chat.franjas", { txt: "Agregar opción", ph: "Ej. Mañana" }));
    },

    necesidades() {
      const opciones = v => C.servicios.items.map(s => `<option value="${esc(s.id)}" ${s.id === v ? "selected" : ""}>${esc(s.nombre)}${s.activo === false ? " (oculto)" : ""}</option>`).join("");
      return cab("Qué necesitas", "La franja de datos bajo el inicio y las tarjetas que llevan a cada servicio.") +
        tarjeta("Franja de confianza", `<small style="display:block;margin:0 0 10px">Solo datos ciertos y que puedas demostrar. Las formas de pago se agregan solas (Ajustes → Datos legales).</small>` +
          listaObjetos("confianza", "confianza", "Agregar dato", q => `<div class="fila">${campo("Destacado", q + ".titulo", { ph: "Ej. 12 años", max: 24 })}${campo("Explicación", q + ".texto", { max: 60 })}</div>`)) +
        tarjeta("Tarjetas «¿Qué necesitas?»", campo("Título", "necesidades.titulo") + campo("Texto de introducción", "necesidades.intro", { tipo: "textarea", filas: 2 }) +
          listaObjetos("necesidades.items", "necesidad", "Agregar tarjeta", q => `<div class="fila">${campo("Lo que dice la persona", q + ".texto", { ph: "Ej. Me operaron o me lesioné", max: 70 })}
            <label class="campo"><span>Lleva al servicio</span><select data-p="${q}.servicio">${opciones(leer(q + ".servicio"))}</select></label></div>`));
    },

    paraEmpresas() {
      const bloques = (p, txt) => listaObjetos(p, "bloque", txt, q => campo("Título", q + ".titulo", { max: 60 }) + campo("Texto", q + ".texto", { tipo: "textarea", filas: 2, max: 160 }) +
        `<div class="fotos" style="grid-template-columns:minmax(0,260px)">${slotFoto(q + ".foto", "Foto (opcional)", "Se recorta en formato horizontal.", "horizontal")}</div>`);
      return cab("SOMA para empresas", `La página para negocios y hogares geriátricos. No ofrezcas programas de seguridad y salud en el trabajo sin licencia. <a href="empresas.html" target="_blank" rel="noopener">Ver la página</a>`) +
        tarjeta("Encabezado", campo("Título", "empresas.titulo") + campo("Introducción", "empresas.intro", { tipo: "textarea", filas: 2 }) +
          `<div class="fotos" style="grid-template-columns:minmax(0,320px)">${slotFoto("empresas.foto", "Foto principal", "Aparece arriba de la página.", "horizontal")}</div>`) +
        tarjeta("¿Para quién?", bloques("empresas.publicos", "Agregar tipo de cliente")) +
        tarjeta("Cómo trabajamos juntos", bloques("empresas.paquetes", "Agregar paquete")) +
        tarjeta("Pasos y aclaración", listaTextos("Así empezamos", "empresas.pasos", { txt: "Agregar paso" }) + campo("Aclaración al final", "empresas.nota", { tipo: "textarea", filas: 2 }));
    },

    pagCultura() {
      return cab("Cultura de servicio", `Cada frase es una promesa: deja solo lo que se cumpla en todas las visitas. <a href="cultura.html" target="_blank" rel="noopener">Ver la página</a>`) +
        tarjeta("Encabezado", campo("Título", "cultura.titulo") + campo("Frase principal", "cultura.lema") + campo("Introducción", "cultura.intro", { tipo: "textarea", filas: 3 }) +
          `<div class="fotos" style="grid-template-columns:minmax(0,320px)">${slotFoto("cultura.foto", "Foto", "Aparece arriba de la página.", "horizontal")}</div>`) +
        tarjeta("Así es una visita", listaObjetos("cultura.momentos", "momento", "Agregar momento", q => campo("Momento", q + ".titulo", { max: 40 }) + campo("Qué hacemos", q + ".texto", { tipo: "textarea", filas: 2, max: 200 }))) +
        tarjeta("Familia y cierre", campo("Título", "cultura.familiaTitulo") + campo("Texto", "cultura.familia", { tipo: "textarea", filas: 2 }) + campo("Frase de cierre", "cultura.cierre"));
    },

    pagValores() {
      const ICONOS = [["trato", "Corazón"], ["familia", "Casa"], ["calidad", "Medalla"], ["integridad", "Escudo"], ["inclusion", "Personas"], ["comunidad", "Brote"], ["", "Sin ícono"]];
      const elegir = q => `<label class="campo"><span>Ícono</span><select data-p="${q}.icono">${ICONOS.map(([v, t]) => `<option value="${v}" ${(leer(q + ".icono") || "") === v ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
      const bloque = (titulo, p) => tarjeta(titulo, campo("Texto", "nuestrosValores." + p, { tipo: "textarea", filas: 4 }) +
        `<div class="fotos" style="grid-template-columns:minmax(0,320px)">${slotFoto(`nuestrosValores.${p}Foto`, "Foto", "Va al lado del texto.", "horizontal")}</div>`);
      return cab("Nuestros valores", `Misión, visión y valores de SOMA. No anuncies servicios que aún no se prestan. <a href="valores.html" target="_blank" rel="noopener">Ver la página</a>`) +
        tarjeta("Encabezado", campo("Título", "nuestrosValores.titulo")) + bloque("Misión", "mision") + bloque("Visión", "vision") +
        tarjeta("Valores", listaObjetos("nuestrosValores.items", "valorSoma", "Agregar valor", q => `<div class="fila">${campo("Valor", q + ".titulo", { max: 40 })}${elegir(q)}</div>` + campo("Lo que significa", q + ".texto", { tipo: "textarea", filas: 2, max: 140 }) + campo("Así se ve en tu casa", q + ".ejemplo", { tipo: "textarea", filas: 2, max: 140 }))) +
        tarjeta("Cierre", campo("Frase de cierre", "nuestrosValores.cierre"));
    },

    faq() {
      return cab("Preguntas frecuentes", "Aparecen en la página y en el chat, en la opción «Tengo una pregunta».") +
        listaObjetos("faq", "faq", "Agregar pregunta", q => campo("Pregunta", q + ".pregunta") + campo("Respuesta", q + ".respuesta", { tipo: "textarea", filas: 3 }));
    },

    resenas() {
      return cab("Reseñas", "Mientras no haya reseñas, la sección no aparece en la página publicada.") +
        `<div class="aviso">Solo reseñas reales y con permiso del paciente. Lo ideal es copiarlas de Google con su nombre como aparece allí. No incluyas diagnósticos ni datos de salud que el paciente no haya autorizado publicar.</div>` +
        listaObjetos("resenas", "resena", "Agregar reseña", q => `<div class="fila">${campo("Nombre", q + ".nombre", { ph: "Ej. Marta G." })}${campo("Detalle (opcional)", q + ".detalle", { ph: "Ej. Fisioterapia respiratoria · Cúcuta" })}</div>${campo("Reseña", q + ".texto", { tipo: "textarea", filas: 3 })}`);
    },

    horario() {
      const ag = C.agenda, DIAS = ["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
      // Vista previa con el mismo cálculo del chat (sin citas: muestra el máximo de horarios por día)
      const previa = D.horariosLibres(ag, [], Date.now()).slice(0, 2);
      const filaDia = (d, i) => {
        const q = `agenda.semana.${i}`;
        return `<div class="item sub dia-horario${d.abre ? "" : " apagado"}"><div class="crece">
          <label class="interruptor"><input type="checkbox" data-p="${q}.abre" data-rerender ${d.abre ? "checked" : ""}> <b>${DIAS[d.dia]}</b>${d.abre ? "" : " · no atiende"}</label>
          ${d.abre ? `<div class="fila fila-4">${campo("Desde", q + ".desde", { tipo: "time" })}${campo("Hasta", q + ".hasta", { tipo: "time" })}
            ${campo("Descanso desde", q + ".descansoDesde", { tipo: "time", ayuda: "Opcional" })}${campo("Descanso hasta", q + ".descansoHasta", { tipo: "time" })}</div>` : ""}
        </div></div>`;
      };
      return cab("Horario de citas", "Con este horario, el chat de la página muestra solo los días y horas libres. Las reservas llegan a «Solicitudes» y a la Agenda como «por confirmar»: tú las confirmas creando la cita.") +
        tarjeta("Reservas desde el chat",
          `<label class="interruptor"><input type="checkbox" data-p="agenda.activa" data-rerender ${ag.activa ? "checked" : ""}> Permitir que los pacientes elijan día y hora en el chat</label>
           <small style="display:block;margin:6px 0 0">Si lo apagas, el chat vuelve a preguntar solo «Mañana», «Tarde»… (las opciones de la pestaña Contacto y chat).</small>`) +
        (ag.activa ? tarjeta("Duración y tiempos",
          `<div class="fila">${campo("Duración de la sesión (min)", "agenda.duracionMin", { tipo: "number" })}${campo("Desplazamiento entre visitas (min)", "agenda.desplazamientoMin", { tipo: "number", ayuda: "Tiempo libre que se deja entre una visita y la siguiente." })}</div>
           <div class="fila">${campo("Anticipación mínima (horas)", "agenda.anticipacionHoras", { tipo: "number", ayuda: "Ej. 12: nadie puede reservar para dentro de menos de 12 horas." })}${campo("Días hacia adelante", "agenda.diasVista", { tipo: "number", ayuda: "Entre 1 y 30." })}</div>`) +
        tarjeta("Días y horas de atención", `<div class="lista">${ag.semana.map(filaDia).join("")}</div>`) +
        tarjeta("Días sin atención", `<small style="display:block;margin:0 0 10px">Vacaciones, incapacidad, festivos o compromisos: esos días el chat no ofrece horarios.</small>` +
          listaObjetos("agenda.bloqueos", "bloqueo", "Agregar días sin atención", q => `<div class="fila fila-3">${campo("Desde", q + ".desde", { tipo: "date" })}${campo("Hasta (opcional)", q + ".hasta", { tipo: "date" })}${campo("Motivo (solo lo ves tú)", q + ".motivo", { ph: "Ej. Vacaciones" })}</div>`)) +
        tarjeta("Así lo verán los pacientes", previa.length
          ? previa.map(d => `<p style="margin:0 0 6px"><b>${esc(d.etiquetaLarga)}:</b> ${d.horas.map(h => esc(h.etiqueta)).join(" · ")}</p>`).join("") + `<small>Ejemplo con la agenda vacía. Las horas ocupadas por citas o reservas no aparecen. Guarda los cambios para que el chat los use.</small>`
          : `<p style="margin:0">Con este horario no hay horas disponibles en los próximos días. Revisa los días de atención, la anticipación y los bloqueos.</p>`)
        : "");
    },

    legal() {
      return cab("Datos legales", "Estos datos completan la Política de tratamiento de datos y el aviso de privacidad del pie (Ley 1581 de 2012). Mientras falten, la política los muestra resaltados.") +
        `<div class="aviso">La política es un <b>borrador</b> preparado con ayuda de IA: debe revisarlo un abogado antes del lanzamiento. Cuando esté aprobada, desmarca «Mostrar aviso de borrador». <a href="politica-datos.html" target="_blank" rel="noopener">Ver la política</a></div>` +
        tarjeta("Responsable de los datos",
          campo("Nombre completo", "legal.nombreCompleto", { ph: C.paola.nombre, ayuda: "Como aparece en la cédula. Si queda vacío se usa el nombre de la fundadora." }) +
          `<small>Como contacto, la política muestra solo el correo y el teléfono de la sección Contacto.</small>`) +
        tarjeta("Condiciones del servicio",
          `<div class="fila">${campo("Horas de aviso para cancelar", "legal.horasCancelacion", { ph: "12" })}${campo("Anticipo para confirmar (%)", "legal.anticipo", { ph: "50" })}</div>${campo("Formas de pago", "legal.mediosPago", { ph: "transferencia interbancaria o pago con tarjeta" })}
           <small>Se muestran en los <a href="terminos.html" target="_blank" rel="noopener">Términos y Condiciones</a>.</small>`) +
        tarjeta("Política",
          `<div class="fila">${campo("Fecha de entrada en vigencia", "legal.fechaVigencia", { ph: "Ej. 15 de enero de 2027" })}${campo("Versión", "legal.version", { ph: "1" })}</div>` +
          campo("Meses que se guardan los datos de quien no llega a ser paciente", "legal.plazoChats", { ph: "6", ayuda: "La política muestra este número y la base borra las solicitudes cada noche al cumplirlo. Los WhatsApp se borran a mano: el Resumen te lo recuerda cada mes." }) +
          `<label class="interruptor"><input type="checkbox" data-p="legal.borrador" ${C.legal.borrador !== false ? "checked" : ""}> Mostrar aviso de «Borrador pendiente de revisión por un abogado» en la política</label>`);
    },

    avisos() {
      return cab("Avisos", "Entérate apenas alguien pida una cita desde la página.") +
        tarjeta("Notificaciones en el celular",
          `<p style="margin:0 0 12px">Llegan aunque el panel esté cerrado. Solo dicen el día y la hora: no muestran el nombre del paciente.</p>${window.SomaAvisos.vista()}`) +
        tarjeta("Con el panel abierto",
          `<p style="margin:0 0 12px">Aparece un aviso arriba y el número de solicitudes en el menú y en la pestaña.</p>
           <label class="interruptor"><input type="checkbox" data-av-sonido> Sonar cuando llegue una solicitud</label>`);
    },

    avanzado() {
      return cab("Copia de seguridad", "Descarga una copia de todo el contenido o recupérala más tarde.") +
        tarjeta("Copia",
          `<p style="margin:0 0 14px">La copia es un archivo con todos los textos, precios y zonas${D.modo === "local" ? " (y las fotos del modo demostración)" : ""}.</p>
           <div style="display:flex;gap:10px;flex-wrap:wrap">
             <button type="button" class="btn btn-oscuro btn-mini" data-acc="descargar">Descargar copia</button>
             <label class="btn btn-suave btn-mini" style="position:relative">Cargar copia<input type="file" accept="application/json,.json" data-copia style="position:absolute;opacity:0;width:1px;height:1px"></label>
           </div>`) +
        tarjeta("Volver al contenido inicial",
          `<p style="margin:0 0 14px">Reemplaza todo por el contenido con el que se entregó la página. Descarga una copia antes.</p>
           <button type="button" class="btn btn-suave btn-mini" data-acc="restablecer">Restablecer contenido</button>`);
    }
  };

  /* ---------- Render ---------- */
  function renderNav() {
    const actual = enGestion() ? seccion : PESTANAS[seccion]?.cat;
    $("#nav").innerHTML = MENU.map(([k, t]) => k === "#" ? `<hr class="sep-nav">`
      : `<button type="button" data-sec="${k}" ${k === actual ? 'aria-current="true"' : ""}>${t}</button>`).join("");
    window.SomaGestion.actualizarInsignia();
  }
  const enGestion = () => GESTION.includes(seccion);
  const ctxGestion = { contenido: () => C, toast: m => toast(m), irA: k => irA(k), activo: () => enGestion() };
  function render() {
    if (enGestion()) return window.SomaGestion.montar(seccion, principal, ctxGestion);
    const pe = PESTANAS[seccion], cat = CATEGORIAS[pe.cat];
    const sinWa = pe.cat === "pagina" && !D.normalizarWhatsapp(C.contacto.whatsapp)
      ? `<div class="aviso alerta" role="status"><b>Falta el número de WhatsApp.</b> Sin él, los botones de WhatsApp no aparecen en la página y el chat no puede enviar solicitudes. ${pe.secs.includes("contacto") ? "Agrégalo abajo." : `<button type="button" class="enlace" data-sec-ir="contacto" style="display:inline;margin:0;padding:0">Agregarlo en Contacto</button>`}</div>`
      : "";
    const pestanas = `<div class="pestanas" role="tablist" aria-label="${cat.titulo}">${cat.pestanas.map(([id, t]) =>
      `<button type="button" role="tab" class="pestana" data-sec-ir="${id}" aria-selected="${id === seccion}">${t}</button>`).join("")}</div>`;
    // Cada sección conserva su texto de ayuda; su título pasa a ser subtítulo
    const cuerpo = pe.secs.map(k => `<section class="bloque-sec" id="sec-${k}">${VISTAS[k]().replace(/^<h1>(.*?)<\/h1>/, '<h2 class="sub-tit">$1</h2>')}</section>`).join("");
    const abiertos = [...principal.querySelectorAll("details[data-detalle][open]")].map(x => x.dataset.detalle);   // no cerrar al redibujar
    principal.innerHTML = `<h1>${cat.titulo}</h1>` + pestanas + sinWa + cuerpo;
    abiertos.forEach(k => principal.querySelector(`details[data-detalle="${k}"]`)?.setAttribute("open", ""));
    window.SomaAvisos.pintar();
  }
  // historial: "push" agrega la sección al historial (el botón atrás vuelve a la anterior), "replace" o "ninguno"
  function irA(k, historial = "push") {
    let ancla = null;
    if (k === "empresas") { window.SomaGestion.subvista("empresas"); k = "pacientes"; }   // «Clientes → Empresas»
    else if (k === "pacientes" && location.hash !== "#pacientes") window.SomaGestion.subvista("pacientes");
    if (CATEGORIAS[k]) k = CATEGORIAS[k].pestanas[0][0];                  // "pagina" -> primera pestaña
    else if (VISTAS[k]) { ancla = k; k = pestanaDe(k); }                   // nombres anteriores (ej. #servicios, «Agregarlo en Contacto»)
    if (!PESTANAS[k] && !GESTION.includes(k)) k = "resumen";
    // Salir de «Mi página» o «Ajustes» con cambios sin guardar: avisar
    if (C && !enGestion() && GESTION.includes(k) && sucio() &&
        !confirm("Tienes cambios sin guardar en «Mi página». ¿Salir de todos modos?\n\nNo se pierden: siguen pendientes hasta que vuelvas y los guardes o descartes.")) return false;
    const cambia = location.hash !== "#" + k;
    seccion = k; renderNav(); render(); marcarCambio();
    if (historial === "push" && cambia) history.pushState(null, "", "#" + k);
    else if (historial !== "ninguno") history.replaceState(null, "", "#" + k);
    principal.focus({ preventScroll: true });
    const destino = ancla && PESTANAS[k].secs.indexOf(ancla) > 0 && document.getElementById("sec-" + ancla);
    if (destino) requestAnimationFrame(() => destino.scrollIntoView()); else scrollTo(0, 0);
  }

  // Botón atrás del celular o del navegador: vuelve a la sección anterior sin salir del panel
  addEventListener("popstate", () => {
    if (!C) return;
    if (irA(location.hash.slice(1) || "resumen", "ninguno") === false) history.pushState(null, "", "#" + seccion);
  });

  /* ---------- Cambios ---------- */
  const sucio = () => JSON.stringify(C) !== guardado;
  // La barra de guardar es de «Mi página» y «Ajustes»: no aparece en las secciones de gestión
  function marcarCambio() { $("#barra-guardar").classList.toggle("visible", !!C && sucio() && !enGestion()); }

  principal.addEventListener("input", e => {
    const el = e.target; if (!el.dataset.p || el.type === "checkbox" || el.type === "file") return;
    if (el.dataset.tipo === "pesos") {
      const d = el.value.replace(/\D/g, "");
      if (el.value !== d) el.value = d;
      escribir(el.dataset.p, d === "" ? (el.dataset.vacio === "nulo" ? null : 0) : Number(d));
    } else escribir(el.dataset.p, el.value);
    if (el.hasAttribute("data-cab")) el.closest(".tarjeta").querySelector("h2").textContent = el.value || "Sin nombre";
    const m = el.dataset.p.match(/^cobertura\.zonas\.(\d+)\.recargo$/);   // vista previa de la etiqueta, sin re-render
    if (m) el.closest(".item").querySelector(".etiqueta").textContent = D.textoRecargo(C.cobertura.zonas[+m[1]]);
    marcarCambio();
  });
  principal.addEventListener("change", async e => {
    const el = e.target;
    if (el.type === "checkbox" && el.dataset.p) { escribir(el.dataset.p, el.checked); if (el.hasAttribute("data-rerender")) render(); marcarCambio(); return; }
    if (el.tagName === "SELECT" && el.dataset.p) { escribir(el.dataset.p, el.value); marcarCambio(); return; }
    // Horario de citas: al terminar de editar una hora, número o fecha, se actualiza la vista previa
    if (el.dataset.p?.startsWith("agenda.") && /^(time|number|date)$/.test(el.type)) {
      const y = scrollY; render(); scrollTo(0, y);
      principal.querySelector(`[data-p="${el.dataset.p}"]`)?.focus({ preventScroll: true }); return;
    }
    if (el.dataset.zonaSin !== undefined) { C.cobertura.zonas[+el.dataset.zonaSin].recargo = el.checked ? 0 : null; render(); marcarCambio(); return; }
    if (el.dataset.foto) return subirFoto(el);
    if (el.hasAttribute("data-copia")) return cargarCopia(el);
  });

  principal.addEventListener("click", async e => {
    const ir = e.target.closest("[data-sec-ir]"); if (ir) return irA(ir.dataset.secIr);
    const b = e.target.closest("[data-acc]"); if (!b) return;
    const acc = b.dataset.acc, p = b.dataset.p, i = +b.dataset.i;
    if (acc === "descargar") return descargarCopia();
    if (acc === "restablecer") return restablecer();
    if (acc === "quitar-foto") { escribir(p, ""); render(); return marcarCambio(); }
    if (acc === "video-original") { C.fotos.videoInicio = window.SOMA_BASE.fotos.videoInicio; render(); return marcarCambio(); }
    const arr = leer(p);
    if (acc === "agregar") {
      arr.push(NUEVOS[b.dataset.nuevo]()); render(); marcarCambio();
      const nuevo = principal.querySelector(`[data-p^="${p}.${arr.length - 1}"]`); nuevo?.focus(); nuevo?.select?.();
      return;
    }
    if (acc === "quitar") {
      const it = arr[i];
      const conContenido = typeof it === "object" ? Object.values(it).some(v => v && (typeof v !== "object" || v.length)) : String(it).trim();
      if (p === "servicios.items" && arr.length === 1) return aviso("Debe quedar al menos un servicio. Puedes ocultarlo con «Visible».");
      if (p.endsWith(".precios") && arr.length === 1) return aviso("Cada servicio necesita al menos un precio.");
      if (conContenido && typeof it === "object" && !confirm("¿Quitar este elemento? Podrás descartar el cambio antes de guardar.")) return;
      arr.splice(i, 1);
    }
    if (acc === "subir" && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
    if (acc === "bajar" && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
    render(); marcarCambio();
  });

  $("#nav").addEventListener("click", e => { const b = e.target.closest("[data-sec]"); if (b) irA(b.dataset.sec); });

  /* ---------- Fotos y copias ---------- */
  async function subirFoto(input) {
    const p = input.dataset.foto, archivo = input.files[0], estado = principal.querySelector(`[data-estado="${p}"]`);
    if (!archivo) return;
    estado.textContent = "Procesando foto…";
    const nombre = p.replace(/^servicios\.items\.(\d+)\.detalle\.(\w+)$/, (_, i, k) => `detalle-${C.servicios.items[+i].id || i}-${k}`).replace(/^servicios\.items\.(\d+)\.beneficios\.(\d+)\.foto$/, (_, i, j) => `beneficio-${C.servicios.items[+i].id || i}-${+j + 1}`).replace(/^fotos\./, "").replace(/^servicios\.items\.(\d+)\.foto$/, (_, i) => "servicio-" + (C.servicios.items[+i].id || i));
    try { escribir(p, await D.subirFoto(archivo, nombre)); render(); marcarCambio(); toast("Foto lista. Recuerda guardar los cambios."); }
    catch (err) { estado.textContent = err.message; }
  }
  function descargarCopia() {
    const blob = new Blob([JSON.stringify(C, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = `soma-contenido-${new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" })}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function cargarCopia(input) {
    try {
      const datos = JSON.parse(await input.files[0].text());
      if (!copiaValida(datos)) throw new Error("El archivo no parece una copia del contenido de SOMA.");
      C = D.fusionar(window.SOMA_BASE, datos); conBeneficios(C); render(); marcarCambio();
      toast("Copia cargada. Revisa y guarda para aplicarla.");
    } catch (err) { aviso(err.message.startsWith("El archivo") ? err.message : "No se pudo leer el archivo de copia."); }
  }
  // Una copia es válida si tiene servicios y zonas, y cada parte tiene la misma forma que el contenido base
  function copiaValida(d) {
    const esObj = v => v && typeof v === "object" && !Array.isArray(v), B = window.SOMA_BASE;
    if (!esObj(d) || !Array.isArray(d.servicios?.items) || !d.servicios.items.length || !Array.isArray(d.cobertura?.zonas)) return false;
    if (!d.servicios.items.every(x => esObj(x) && typeof x.nombre === "string" && Array.isArray(x.precios))) return false;
    if (!d.cobertura.zonas.every(z => esObj(z) && typeof z.nombre === "string")) return false;
    return Object.keys(d).every(k => {
      if (!(k in B)) return true;
      if (Array.isArray(B[k])) return Array.isArray(d[k]);
      if (esObj(B[k])) return esObj(d[k]) && Object.keys(d[k]).every(j => !(j in B[k]) || Array.isArray(B[k][j]) === Array.isArray(d[k][j]));
      return typeof d[k] === typeof B[k];
    });
  }
  function restablecer() {
    if (!confirm("¿Reemplazar todo por el contenido inicial? Se aplicará cuando guardes.")) return;
    C = D.clonar(window.SOMA_BASE); render(); marcarCambio();
  }

  /* ---------- Guardar ---------- */
  function limpiar() {
    const sinVacios = a => a.map(t => typeof t === "string" ? t.trim() : t).filter(Boolean);
    C.inicio.sellos = sinVacios(C.inicio.sellos);
    C.paola.credenciales = sinVacios(C.paola.credenciales);
    C.chat.franjas = sinVacios(C.chat.franjas);
    // Horario de citas: números enteros y bloqueos sin filas vacías
    const ag = C.agenda, ent = (v, d) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };
    ag.duracionMin = ent(ag.duracionMin, 60); ag.desplazamientoMin = ent(ag.desplazamientoMin, 30);
    ag.anticipacionHoras = ent(ag.anticipacionHoras, 12); ag.diasVista = ent(ag.diasVista, 7);
    ag.bloqueos = (ag.bloqueos || []).filter(b => b.desde || b.hasta || String(b.motivo || "").trim()).map(b => ({ ...b, hasta: b.hasta || b.desde }));
    C.servicios.items.forEach(s => { s.incluye = sinVacios(s.incluye); s.nombre = s.nombre.trim();
      s.beneficios = (s.beneficios || []).filter(b => String(b.titulo || "").trim() || String(b.texto || "").trim() || b.foto);
      const d = s.detalle; d.paraQuien = sinVacios(d.paraQuien || []); d.preparar = sinVacios(d.preparar || []);
      d.urgencias = sinVacios(d.urgencias || []); d.noIncluye = sinVacios(d.noIncluye || []);
      d.preguntas = (d.preguntas || []).filter(q => String(q.pregunta || "").trim() || String(q.respuesta || "").trim()); });
    const E = C.empresas; E.pasos = sinVacios(E.pasos || []);
    ["publicos", "paquetes"].forEach(k => E[k] = (E[k] || []).filter(x => String(x.titulo || "").trim() || String(x.texto || "").trim()));
    C.cultura.momentos = (C.cultura.momentos || []).filter(x => String(x.titulo || "").trim() || String(x.texto || "").trim());
    C.nuestrosValores.items = (C.nuestrosValores.items || []).filter(x => String(x.titulo || "").trim() || String(x.texto || "").trim());
    C.faq = C.faq.filter(f => f.pregunta.trim() || f.respuesta.trim());
    C.resenas = C.resenas.filter(r => r.texto.trim() || r.nombre.trim());
    C.contacto.whatsapp = D.normalizarWhatsapp(C.contacto.whatsapp);
    C.contacto.correo = C.contacto.correo.trim();
  }
  function validar() {
    const e = [];
    const its = C.servicios.items;
    if (!its.some(s => s.activo !== false)) e.push("Debe haber al menos un servicio visible.");
    its.forEach((s, i) => {
      const n = s.nombre || `Servicio ${i + 1}`;
      if (!s.nombre) e.push(`El servicio ${i + 1} no tiene nombre.`);
      s.precios.forEach((p, j) => {
        if (!String(p.etiqueta).trim()) e.push(`«${n}»: la opción de precio ${j + 1} no tiene nombre (ej. «Por sesión»).`);
        if (!(p.valor > 0)) e.push(`«${n}»: el valor de «${p.etiqueta || "opción " + (j + 1)}» debe ser mayor que cero.`);
      });
    });
    its.forEach(s => (s.beneficios || []).forEach((b, j) => { if (!String(b.titulo || "").trim()) e.push(`«${s.nombre}»: el beneficio ${j + 1} necesita un título.`); }));
    if (!/^\d{1,3}$/.test(String(C.legal.horasCancelacion || "").trim())) e.push("Datos legales: las horas de aviso para cancelar deben ser un número (ej. 12).");
    if (!/^([1-9]\d?|100)$/.test(String(C.legal.anticipo || "").trim())) e.push("Datos legales: el anticipo debe ser un porcentaje entre 1 y 100 (ej. 50).");
    if (!String(C.legal.mediosPago || "").trim()) e.push("Datos legales: escribe las formas de pago.");
    if (!/^([1-9]|1\d|2[0-4])$/.test(String(C.legal.plazoChats || "").trim())) e.push("Datos legales: los meses de conservación deben ser un número entre 1 y 24 (ej. 6).");
    C.necesidades.items.forEach((n, i) => { if (!String(n.texto || "").trim()) e.push(`«¿Qué necesitas?»: la tarjeta ${i + 1} no tiene texto.`); });
    if (!C.cobertura.zonas.length) e.push("Agrega al menos una zona.");
    C.cobertura.zonas.forEach((z, i) => { if (!String(z.nombre).trim()) e.push(`La zona ${i + 1} no tiene nombre.`); });
    if (C.contacto.whatsapp && !/^573\d{9}$/.test(C.contacto.whatsapp)) e.push("El WhatsApp debe ser un celular colombiano de 10 dígitos (ej. 300 123 4567).");
    if (C.contacto.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(C.contacto.correo)) e.push("El correo no parece válido.");
    if (C.contacto.instagram && !/^https:\/\//.test(C.contacto.instagram)) e.push("El enlace de Instagram debe empezar por https://");
    // La política puede ser una página de este sitio (ej. politica-datos.html) o un enlace https://; nunca http: ni javascript:
    const pol = C.contacto.politicaDatosUrl;
    if (pol && !/^https:\/\//.test(pol) && !/^[\w./-]+(\.html?)?(#[\w-]*)?$/.test(pol)) e.push("El enlace de la Política de datos debe ser una página de este sitio (ej. politica-datos.html) o empezar por https://");
    if (!C.chat.franjas.length) e.push("El chat necesita al menos una opción de horario.");
    const ag = C.agenda, min = D.minutos, DIAS = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
    if (ag.activa) {
      if (ag.duracionMin < 15 || ag.duracionMin > 240) e.push("Horario de citas: la duración de la sesión debe estar entre 15 y 240 minutos.");
      if (ag.desplazamientoMin < 0 || ag.desplazamientoMin > 180) e.push("Horario de citas: el tiempo de desplazamiento debe estar entre 0 y 180 minutos.");
      if (ag.anticipacionHoras < 1 || ag.anticipacionHoras > 168) e.push("Horario de citas: la anticipación debe estar entre 1 y 168 horas (una semana).");
      if (ag.diasVista < 1 || ag.diasVista > 30) e.push("Horario de citas: los días hacia adelante deben estar entre 1 y 30.");
      if (!ag.semana.some(d => d.abre)) e.push("Horario de citas: marca al menos un día de atención o apaga las reservas desde el chat.");
      ag.semana.filter(d => d.abre).forEach(d => {
        const n = DIAS[d.dia], a = min(d.desde), b = min(d.hasta), dd = min(d.descansoDesde), dh = min(d.descansoHasta);
        if (a == null || b == null || a >= b) e.push(`Horario de citas: revisa las horas del ${n} («Desde» debe ser antes de «Hasta»).`);
        else if (b - a < ag.duracionMin) e.push(`Horario de citas: el ${n} no alcanza para una sesión de ${ag.duracionMin} minutos.`);
        if ((d.descansoDesde || d.descansoHasta) && (dd == null || dh == null || dd >= dh || dd < a || dh > b)) e.push(`Horario de citas: el descanso del ${n} debe tener inicio y fin, dentro del horario de ese día.`);
      });
      ag.bloqueos.forEach((x, i) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(x.desde || "")) e.push(`Horario de citas: el bloqueo ${i + 1} necesita la fecha «Desde».`);
        else if (x.hasta < x.desde) e.push(`Horario de citas: en el bloqueo ${i + 1}, «Hasta» no puede ser antes de «Desde».`);
      });
    }
    C.faq.forEach((f, i) => { if (!f.pregunta.trim() || !f.respuesta.trim()) e.push(`La pregunta frecuente ${i + 1} está incompleta.`); });
    C.resenas.forEach((r, i) => { if (!r.texto.trim() || !r.nombre.trim()) e.push(`La reseña ${i + 1} necesita nombre y texto.`); });
    return e;
  }
  // Nombres de las partes del contenido que cambiaron, para el aviso de confirmación
  const PARTES = { servicios: "Servicios y precios", cobertura: "Zonas y recargos", contacto: "Contacto", paola: "Fundadora", fotos: "Fotos",
    inicio: "Textos de la página", valores: "Textos de la página", edades: "Textos de la página", pasos: "Textos de la página", cierre: "Textos de la página",
    chat: "Chat", faq: "Preguntas frecuentes", resenas: "Reseñas", legal: "Datos legales", agenda: "Horario de citas", confianza: "Franja de confianza", necesidades: "Qué necesitas", empresas: "SOMA para empresas", cultura: "Cultura de servicio", nuestrosValores: "Nuestros valores" };
  function partesCambiadas() {
    const antes = JSON.parse(guardado);
    return [...new Set(Object.keys(C).filter(k => JSON.stringify(C[k]) !== JSON.stringify(antes[k])).map(k => PARTES[k] || k))];
  }
  $("#btn-guardar").addEventListener("click", async () => {
    limpiar();
    const errores = validar();
    if (errores.length) { if (enGestion()) irA("pagina"); else render(); return aviso("Antes de guardar, corrige esto:", errores); }
    const partes = partesCambiadas();
    if (!partes.length) return marcarCambio();
    if (!confirm(`¿Guardar los cambios?\n\nSe va a modificar:\n• ${partes.join("\n• ")}\n\n${D.modo === "local" ? "Se guardará en este navegador." : "Se verá en la página de inmediato."}`)) return;
    const btn = $("#btn-guardar"); btn.disabled = true; btn.textContent = "Guardando…";
    try {
      await D.guardar(C);
      guardado = JSON.stringify(C); render(); marcarCambio();
      toast(D.modo === "local" ? "Guardado en este navegador." : "Guardado. Ya se ve en la página.");
    } catch (err) {
      aviso(/row-level security|permission|JWT/i.test(err.message)
        ? "Tu usuario no tiene permiso para editar o la sesión venció. Sal y vuelve a entrar; si sigue igual, revisa que tu correo esté como administradora."
        : "No se pudo guardar: " + err.message);
    } finally { btn.disabled = false; btn.textContent = "Guardar cambios"; }
  });
  $("#descartar").addEventListener("click", () => { if (!confirm("¿Descartar los cambios sin guardar?")) return; C = JSON.parse(guardado); render(); marcarCambio(); });
  addEventListener("beforeunload", e => { if (C && sucio()) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------- Mensajes ---------- */
  function aviso(msg, lista) {
    principal.querySelector(".aviso.error")?.remove();
    principal.insertAdjacentHTML("afterbegin", `<div class="aviso error" role="alert" tabindex="-1"><b>${esc(msg)}</b>${lista ? `<ul>${lista.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : ""}</div>`);
    const el = principal.querySelector(".aviso.error"); scrollTo(0, 0); el.focus();
  }
  let tId;
  function toast(m) { const t = $("#toast"); t.textContent = m; t.classList.add("visible"); clearTimeout(tId); tId = setTimeout(() => t.classList.remove("visible"), 3200); }

  /* ---------- Ingreso y arranque ---------- */
  async function abrirPanel() {
    C = await D.cargar(); conBeneficios(C); guardado = JSON.stringify(C);
    $("#v-ingreso").hidden = true; $("#v-panel").hidden = false;
    $("#salir").hidden = D.modo === "local";
    irA(location.hash.slice(1) || "resumen", "replace");
    window.SomaAvisos.iniciar({
      actualizar: () => window.SomaGestion.actualizar(),   // relee solicitudes y repinta el menú y la sección
      nuevas: () => [...window.SomaGestion.solicitudesNuevas(), ...window.SomaGestion.empresasNuevas()],
      irA: k => irA(k), toast: m => toast(m)
    });
  }
  function mostrarIngreso() { $("#v-ingreso").hidden = false; $("#v-panel").hidden = true; $("#f-ingreso").hidden = false; $("#f-nueva").hidden = true; $("#i-correo").focus(); }
  function errorEn(id, m) { const el = $(id); el.textContent = m; el.hidden = !m; }

  $("#f-ingreso").addEventListener("submit", async e => {
    e.preventDefault(); errorEn("#e-ingreso", "");
    try { await D.iniciarSesion($("#i-correo").value.trim(), $("#i-clave").value); await abrirPanel(); }
    catch (err) { errorEn("#e-ingreso", err.message); }
  });
  $("#olvide").addEventListener("click", async () => {
    const correo = $("#i-correo").value.trim();
    if (!correo) return errorEn("#e-ingreso", "Escribe tu correo y vuelve a pulsar «Olvidé mi contraseña».");
    try { await D.recuperarClave(correo); errorEn("#e-ingreso", ""); toast("Te enviamos un correo para crear una nueva contraseña."); }
    catch (err) { errorEn("#e-ingreso", err.message); }
  });
  $("#f-nueva").addEventListener("submit", async e => {
    e.preventDefault(); const v = $("#i-nueva").value;
    if (v.length < 10) return errorEn("#e-nueva", "Usa al menos 10 caracteres.");
    try { await D.cambiarClave(v); toast("Contraseña actualizada."); await abrirPanel(); }
    catch (err) { errorEn("#e-nueva", err.message); }
  });
  $("#salir").addEventListener("click", async () => {
    if (sucio() && !confirm("Tienes cambios sin guardar. ¿Salir de todos modos?")) return;
    await window.SomaAvisos.alSalir();   // este celular deja de recibir avisos al cerrar la sesión
    await D.cerrarSesion(); guardado = JSON.stringify(C); location.reload();
  });

  $("#modo").hidden = D.modo !== "local";
  function pedirClave(titulo) {
    $("#v-ingreso").hidden = false; $("#v-panel").hidden = true; $("#f-ingreso").hidden = true; $("#f-nueva").hidden = false;
    $("#f-nueva h1").textContent = titulo; $("#i-nueva").focus();
  }
  if (D.modo === "supabase") {
    D.alRecuperarClave(() => pedirClave("Nueva contraseña"));
    try {
      const s = await D.sesionActual();
      // Llegó desde el correo de invitación: primero crea su contraseña
      if (s && D.tipoEnlace === "invite") { history.replaceState(null, "", location.pathname); return pedirClave("Crea tu contraseña"); }
      if (s && D.tipoEnlace === "recovery") { history.replaceState(null, "", location.pathname); return pedirClave("Nueva contraseña"); }
      if (!s) return mostrarIngreso();
    } catch (err) { mostrarIngreso(); return errorEn("#e-ingreso", "No hay conexión con el servidor. Intenta de nuevo."); }
  }
  await abrirPanel();
})();
