/* Contenido inicial de la página SOMA.
   Es solo el punto de partida: todo esto se edita desde el panel (admin.html).
   Si el panel guardó cambios, esos cambios reemplazan estos valores. */
window.SOMA_BASE = {
  version: 1,

  inicio: {
    rotulo: "Fisioterapia a domicilio · Cúcuta",
    titulo: "Conecta con tu calma, sin salir de casa",
    subtitulo: "Terapia física, fisioterapia respiratoria y descargas musculares para todas las edades. Llegamos a tu hogar con los equipos indicados y una atención hecha a tu medida, sin largas esperas por una cita.",
    sellos: ["Todas las edades", "Equipos propios", "Atención personalizada"]
  },

  valores: {
    titulo: "Un servicio especializado, llevado a tu hogar",
    intro: "Recuperarte no debería depender de desplazamientos, salas de espera ni de agendas llenas por semanas.",
    items: [
      { icono: "casa",    titulo: "En tu casa",          texto: "Sin traslados: la sesión ocurre en tu espacio, con tu familia cerca." },
      { icono: "equipo",  titulo: "Equipos indicados",   texto: "Llevamos los equipos que tu tratamiento necesita." },
      { icono: "reloj",   titulo: "Sin largas esperas",  texto: "Coordinamos tu cita de forma directa, sin semanas de espera." },
      { icono: "persona", titulo: "Personalizada",       texto: "Un plan pensado para ti, con la misma profesional en cada sesión." }
    ]
  },

  servicios: {
    titulo: "Tratamientos a domicilio",
    intro: "Valores por sesión dentro de Cúcuta.",
    items: [
      { id: "fisica", activo: true, nombre: "Terapia física",
        descripcion: "Rehabilitación y recuperación del movimiento, en casa.",
        incluye: ["Valoración y plan personalizado", "Ejercicio terapéutico", "Para todas las edades"],
        beneficios: [   // carrusel de la tarjeta
          { titulo: "En tu casa", texto: "Sin traslados ni salas de espera: la sesión se hace en tu espacio.", foto: "" },
          { titulo: "Un plan a tu medida", texto: "Ejercicios pensados según tu valoración y tus objetivos.", foto: "" },
          { titulo: "Para volver a moverte", texto: "Acompañamiento para recuperar movimiento y fuerza en tu día a día.", foto: "" }
        ],
        precios: [{ etiqueta: "Por sesión", valor: 60000 }],
        foto: "assets/fotos/fisica.jpg", fotoEncuadre: "72% center" },
      // Nombre provisional "Fisioterapia respiratoria" mientras el abogado confirma el alcance frente a la Ley 1240/2008 (docs/legal, R7)
      { id: "respiratoria", activo: true, nombre: "Fisioterapia respiratoria",
        descripcion: "Cuidado respiratorio en casa a cargo de una fisioterapeuta.",
        incluye: ["Manejo de secreciones", "Apoyo a pacientes con traqueostomía", "Apoyo a pacientes con ventilación mecánica", "Lavados nasales y nebulizaciones"],
        beneficios: [   // carrusel de la tarjeta
          { titulo: "Cuidado sin salir", texto: "Ideal para quien se fatiga o tiene dificultad para desplazarse.", foto: "" },
          { titulo: "Manejo de secreciones", texto: "Apoyo para despejar las vías respiratorias, en tu hogar.", foto: "" },
          { titulo: "Experiencia en UCI", texto: "Atención de una fisioterapeuta con experiencia en pacientes complejos.", foto: "" }
        ],
        precios: [{ etiqueta: "Por sesión", valor: 60000 }],
        avisoEmergencia: true,
        foto: "assets/fotos/respiratoria.jpg", fotoEncuadre: "center 30%" },
      { id: "descarga", activo: true, nombre: "Descargas musculares",
        descripcion: "Liberan tensión y cansancio acumulado.",
        incluye: ["Alivio de la sobrecarga muscular", "Sensación de ligereza y descanso"],
        beneficios: [   // carrusel de la tarjeta
          { titulo: "Después del esfuerzo", texto: "Para aliviar la tensión tras el ejercicio o una jornada pesada.", foto: "" },
          { titulo: "Tú eliges", texto: "Solo piernas o cuerpo completo, según lo que necesites.", foto: "" },
          { titulo: "Descansas en casa", texto: "Terminas la sesión y ya estás donde quieres estar.", foto: "" }
        ],
        precios: [{ etiqueta: "Piernas", valor: 80000 }, { etiqueta: "Cuerpo completo", valor: 160000 }],
        foto: "assets/fotos/descarga.jpg", fotoEncuadre: "center 55%" }
    ]
  },

  edades: {
    titulo: "Acompañamos todas las etapas de la vida",
    intro: "Cada edad necesita un trato distinto. Adaptamos técnicas, ritmo y equipos a cada paciente.",
    items: [
      { titulo: "Bebés y niños",     texto: "Fisioterapia respiratoria, lavados nasales y nebulizaciones." },
      { titulo: "Adultos",           texto: "Recuperación de lesiones, dolor muscular y descargas." },
      { titulo: "Adultos mayores",   texto: "Movilidad, fuerza y bienestar en la comodidad del hogar." },
      { titulo: "Pacientes en casa", texto: "Manejo de traqueostomía, ventilación mecánica y secreciones." }
    ]
  },

  pasos: [
    { titulo: "Cuéntanos", texto: "Escríbenos por el chat o por WhatsApp: elige tu zona y tu horario, y déjanos tu nombre y tu celular." },
    { titulo: "Acordamos", texto: "Paola te confirma el día, la hora y el valor final según tu zona." },
    { titulo: "Llegamos",  texto: "Recibes la sesión en casa, con los equipos indicados y sin salir de tu espacio." }
  ],

  paola: {
    nombre: "Paola Pérez",
    cargo: "Fundadora de SOMA · Fisioterapeuta",
    bio: "Fundé SOMA para llevar a tu casa una fisioterapia cercana y con criterio clínico. Soy fisioterapeuta con 12 años de experiencia, gran parte de ellos en cuidados intensivos y en la rehabilitación de pacientes con condiciones complejas. Ese es el estándar con el que atendemos en SOMA: los equipos indicados y un plan pensado para ti.",
    tituloCredenciales: "Áreas de experiencia",
    credenciales: [           // Pendiente agregar: título, universidad y registro profesional (ReTHUS)
      "Cuidados intensivos",
      "Patologías osteomusculares",
      "Pacientes neurológicos: secuelas de enfermedad cerebrovascular (ECV) y trauma craneoencefálico",
      "Parálisis facial",
      "Recuperación posoperatoria",
      "Desacondicionamiento físico después de una hospitalización"
    ]
  },

  // URL o imagen subida desde el panel. inicio/videoInicio/comoFunciona son imágenes generadas con IA (ambiente):
  // no representan a Paola ni a pacientes reales. "paola" es su foto real, retocada (fondo y color del uniforme),
  // aprobada por ella el 26-dic-2026.
  fotos: {
    inicio: "assets/fotos/inicio.jpg",
    videoInicio: "assets/fotos/inicio.mp4",   // se reproduce una vez sobre la foto de inicio; vacío = solo foto
    comoFunciona: "assets/fotos/bodegon.jpg",
    paola: "assets/fotos/paola.jpg"
  },

  cobertura: {
    titulo: "¿Hasta dónde llegamos?",
    intro: "Atendemos en Cúcuta y municipios cercanos. Fuera de la ciudad se suma un recargo por movilidad que te confirmamos antes de la cita.",
    // recargo: 0 = sin recargo · número = recargo en pesos · null = se confirma al agendar
    zonas: [
      { nombre: "Cúcuta",            recargo: 0 },
      { nombre: "Villa del Rosario", recargo: null },
      { nombre: "Los Patios",        recargo: null },
      { nombre: "Otro municipio",    recargo: null }
    ]
  },

  chat: {
    saludo: "Hola, soy el asistente de SOMA. Te ayudo a solicitar tu sesión a domicilio en menos de un minuto.",
    // El chat ya no pregunta servicio ni para quién es: el mensaje a WhatsApp solo lleva zona y horario (sin datos de salud)
    franjas: ["Mañana", "Tarde", "Lo antes posible"]
  },

  // Horarios para reservar desde el chat (mejora 1). La base valida duracionMin y desplazamientoMin al reservar.
  agenda: {
    activa: true,             // si se apaga, el chat vuelve a preguntar solo la franja (Mañana / Tarde…)
    duracionMin: 60,          // duración de cada sesión
    desplazamientoMin: 30,    // tiempo entre visitas para trasladarse
    anticipacionHoras: 12,    // con cuánta anticipación mínima se puede reservar
    diasVista: 7,             // cuántos días hacia adelante se muestran
    semana: [                 // dia: 1 = lunes … 7 = domingo; descanso opcional
      { dia: 1, abre: true,  desde: "06:00", hasta: "18:00", descansoDesde: "", descansoHasta: "" },
      { dia: 2, abre: true,  desde: "06:00", hasta: "18:00", descansoDesde: "", descansoHasta: "" },
      { dia: 3, abre: true,  desde: "06:00", hasta: "18:00", descansoDesde: "", descansoHasta: "" },
      { dia: 4, abre: true,  desde: "06:00", hasta: "18:00", descansoDesde: "", descansoHasta: "" },
      { dia: 5, abre: true,  desde: "06:00", hasta: "18:00", descansoDesde: "", descansoHasta: "" },
      { dia: 6, abre: true,  desde: "06:00", hasta: "18:00", descansoDesde: "", descansoHasta: "" },
      { dia: 7, abre: false, desde: "08:00", hasta: "12:00", descansoDesde: "", descansoHasta: "" }
    ],
    bloqueos: []              // días sin atención: { desde: "AAAA-MM-DD", hasta: "AAAA-MM-DD", motivo }
  },

  resenas: [],   // Solo reseñas reales, con permiso: { nombre, texto, detalle }

  faq: [
    { pregunta: "¿Atienden fuera de Cúcuta?", respuesta: "Sí. Atendemos en Villa del Rosario, Los Patios y otros municipios cercanos con un recargo por movilidad, que te confirmamos antes de agendar." },
    { pregunta: "¿Para qué edades es el servicio?", respuesta: "Para todas: bebés, niños, adultos y adultos mayores. Adaptamos cada sesión a la edad y condición del paciente." },
    { pregunta: "¿Qué incluye la fisioterapia respiratoria?", respuesta: "Manejo de secreciones y apoyo a pacientes con traqueostomía o ventilación mecánica, además de lavados nasales y nebulizaciones. Lo presta una fisioterapeuta en tu casa." },
    { pregunta: "¿Debo tener equipos en casa?", respuesta: "No. Llevamos los equipos indicados para tu tratamiento." },
    { pregunta: "¿Cómo agendo una sesión?", respuesta: "Desde el chat de esta página o por WhatsApp. Te confirmamos día, hora y valor final según tu zona, y te indicamos el anticipo para dejar la cita en firme." },
    { pregunta: "¿Es un servicio de urgencias?", respuesta: "No. SOMA presta terapias programadas a domicilio y no atiende WhatsApp las 24 horas. Si se trata de una emergencia, llama de inmediato a la línea 123 o acude al servicio de urgencias más cercano." }
  ],

  contacto: {
    whatsapp: "573142718326",   // WhatsApp de Paola (57 + celular). Se cambia desde el panel → Contacto
    correo: "fisioterapeuta.pao@icloud.com",
    horario: "lunes a sábado, de 6:00 a. m. a 6:00 p. m.",
    instagram: "",     // URL completa
    politicaDatosUrl: "politica-datos.html"
  },

  // Datos legales (Ley 1581/2012, Decreto 1377/2013). Llenan la política y los avisos. Ver docs/legal/.
  legal: {
    borrador: true,                 // true = la política muestra "Borrador pendiente de revisión por un abogado"
    nombreCompleto: "",             // Nombre completo de la responsable (vacío = se usa paola.nombre en los avisos)
    // Por decisión de Paola (26-dic-2026) la política solo muestra correo y teléfono: sin cédula ni dirección
    fechaVigencia: "26 de diciembre de 2026",              // Ej. "15 de enero de 2027"
    horasCancelacion: "12",          // aviso para cancelar (Términos y Condiciones)
    anticipo: "50",                  // % del valor que se paga para confirmar la cita
    mediosPago: "transferencia interbancaria o pago con tarjeta",
    version: "3",                   // v3: el chat pide nombre y celular y guarda la solicitud en el panel
    plazoChats: "6"                 // Meses que se guardan los datos de quienes no llegan a ser pacientes (la base borra con este número)
    // La historia clínica y los datos de salud van en el aviso impreso de la primera visita (docs/legal/Aviso-privacidad-atencion.md)
  },

  cierre: {
    titulo: "Agenda tu sesión en casa",
    texto: "Cuéntanos qué necesitas y te respondemos con disponibilidad y valor."
  }
};
