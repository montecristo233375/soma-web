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
        detalle: {   // página de detalle del servicio (borradores: los aprueba Paola)
          duracion: "60 minutos aproximadamente",
          paraQuien: ["Personas en recuperación después de una cirugía o una lesión", "Adultos mayores que quieren mantener su movilidad", "Pacientes con secuelas neurológicas, como un evento cerebrovascular", "Quienes perdieron fuerza tras una hospitalización"],
          sesion: "Empezamos con una conversación y una valoración para saber cómo estás y qué quieres lograr. Luego hacemos ejercicio terapéutico guiado y las técnicas que tu caso necesite. Al final te dejamos recomendaciones para los días entre sesiones.",
          preparar: ["Un espacio despejado donde puedas moverte", "Ropa cómoda", "Órdenes médicas, exámenes o informes que tengas", "Un acompañante si necesitas ayuda para levantarte"],
          preguntas: [{ pregunta: "¿Cuántas sesiones necesito?", respuesta: "Depende de tu valoración. Después de la primera visita te proponemos un plan." }, { pregunta: "¿Necesito orden médica?", respuesta: "Si tienes una, tenla a la mano. En la valoración te diremos si conviene que consultes antes con tu médico." }],
          fotoSesion: "assets/fotos/detalle-fisica-sesion.jpg",
          fotoPreparar: "assets/fotos/detalle-fisica-preparar.jpg"
        },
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
        incluye: ["Valoración de la respiración", "Técnicas para movilizar y expulsar secreciones", "Lavado nasal o nebulización formulada por tu médico", "Enseñanza de cuidados a la familia"],
        nota: "Con traqueostomía o ventilador, primero valoramos el caso y te confirmamos si podemos atenderlo y su valor.",
        detalle: {   // página de detalle del servicio (borradores: los aprueba Paola)
          duracion: "60 minutos aproximadamente",
          paraQuien: ["Personas con secreciones que les cuesta expulsar", "Pacientes con traqueostomía o ventilación mecánica en casa, previa valoración", "Niños y adultos con indicación médica de nebulizaciones o lavados nasales", "Personas en recuperación de una enfermedad respiratoria"],
          sesion: "Revisamos cómo está respirando el paciente y las indicaciones médicas. Según el caso, hacemos manejo de secreciones, lavados nasales o apoyo con la nebulización, y explicamos a la familia los cuidados entre visitas.",
          noIncluye: ["Medicamentos", "Insumos como sondas, soluciones o mascarillas", "Equipos de oxígeno o de ventilación"],
          preparar: ["La orden o indicación médica, los medicamentos formulados y los insumos", "Los equipos que ya use el paciente", "Un lugar limpio y ventilado", "Un cuidador presente"],
          preguntas: [{ pregunta: "¿Qué cubre el valor de la sesión?", respuesta: "Una sesión de fisioterapia respiratoria en casa, con lo que tu caso necesite de la lista «Qué incluye». Los medicamentos, insumos y equipos van aparte." }, { pregunta: "¿Atienden emergencias respiratorias?", respuesta: "No. Si hay dificultad grave para respirar, llama de inmediato a la línea 123." }, { pregunta: "¿Hacen nebulizaciones con medicamento sin fórmula?", respuesta: "No. Las nebulizaciones con medicamento requieren indicación médica." }],
          urgencias: ["Le cuesta respirar cada vez más o no puede completar una frase", "Labios, cara o uñas azulados o grisáceos", "Está muy somnoliento, confundido o cuesta despertarlo", "Dolor fuerte en el pecho", "En niños: se le hunden las costillas o aletea la nariz al respirar", "Con traqueostomía o ventilador: cánula obstruida o salida, o una alarma que no se resuelve"],   // señales de alarma: las valida Paola
          fotoSesion: "assets/fotos/detalle-respiratoria-sesion.jpg",
          fotoPreparar: "assets/fotos/detalle-respiratoria-preparar.jpg"
        },
        beneficios: [   // carrusel de la tarjeta
          { titulo: "Cuidado sin salir", texto: "Ideal para quien se fatiga o tiene dificultad para desplazarse.", foto: "" },
          { titulo: "Manejo de secreciones", texto: "Apoyo para despejar las vías respiratorias, en tu hogar.", foto: "" },
          { titulo: "Experiencia en UCI", texto: "Atención de una fisioterapeuta con experiencia en pacientes complejos.", foto: "" }
        ],
        precios: [{ etiqueta: "Por sesión", valor: 60000 }],
        avisoEmergencia: true,
        foto: "assets/fotos/respiratoria.jpg", fotoEncuadre: "center 30%" },
      { id: "descarga", activo: true, nombre: "Descargas musculares",
        descripcion: "Para la tensión del trabajo, el estrés, las malas posturas y el entrenamiento.",
        incluye: ["Alivio de la sobrecarga muscular", "Piernas o cuerpo completo, según lo que necesites", "Sensación de ligereza y descanso"],
        detalle: {   // página de detalle del servicio (borradores: los aprueba Paola)
          duracion: "60 minutos aproximadamente",
          paraQuien: ["Quienes trabajan y acumulan tensión por estrés o malas posturas", "Deportistas, después de entrenar o competir", "Personas que entrenan en el gimnasio", "Quienes pasan muchas horas de pie o sentados"],
          sesion: "Preguntamos cómo te sientes y si hay alguna condición que debamos tener en cuenta. Luego trabajamos la zona elegida, piernas o cuerpo completo, ajustando la presión a tu comodidad.",
          preparar: ["Un espacio despejado para la sesión", "Ropa cómoda", "Contarnos si tienes várices, problemas de coagulación, heridas o embarazo", "Tomar agua antes y después"],
          preguntas: [{ pregunta: "¿Duele?", respuesta: "La presión se ajusta a ti. Avisa si sientes dolor." }, { pregunta: "¿Cuándo no conviene hacerla?", respuesta: "Si hay fiebre, heridas, inflamación sin diagnóstico o problemas de coagulación, consulta antes con tu médico." }],
          fotoSesion: "assets/fotos/detalle-descarga-sesion.jpg",
          fotoPreparar: "assets/fotos/detalle-descarga-preparar.jpg"
        },
        beneficios: [   // carrusel de la tarjeta
          { titulo: "Trabajo y estrés", texto: "Para la tensión de cuello y espalda por estrés o malas posturas.", foto: "assets/fotos/descarga-trabajo.jpg" },
          { titulo: "Deportistas", texto: "Para los músculos cargados después de entrenar o competir.", foto: "assets/fotos/descarga-deporte.jpg" },
          { titulo: "Entrenas en gimnasio", texto: "Para aliviar la tensión entre una rutina y otra.", foto: "assets/fotos/descarga-gimnasio.jpg" },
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
      { titulo: "Pacientes en casa", texto: "Cuidado respiratorio y movilidad, también con traqueostomía, previa valoración." }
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

  // Franja de confianza bajo el inicio (solo datos ciertos); las formas de pago salen de legal.mediosPago
  confianza: [
    { titulo: "12 años", texto: "de experiencia clínica de nuestra fundadora" },
    { titulo: "Tú eliges", texto: "por sesión o con un plan de varias sesiones" },
    { titulo: "En tu casa", texto: "Cúcuta y municipios cercanos" }
  ],

  // «¿Qué necesitas?»: cada tarjeta lleva a la página de un servicio. No pregunta ni guarda datos.
  necesidades: {
    titulo: "¿Qué necesitas?",
    intro: "Elige lo que más se parezca a tu situación y conoce el servicio que puede ayudarte.",
    items: [
      { texto: "Me operaron o me lesioné", servicio: "fisica" },
      { texto: "Quedé débil después de una hospitalización", servicio: "fisica" },
      { texto: "Un familiar tiene secreciones o traqueostomía", servicio: "respiratoria" },
      { texto: "Siento las piernas o el cuerpo cargados", servicio: "descarga" }
    ]
  },

  // Página «SOMA para empresas» (empresas.html). Borrador: lo aprueba Paola. No ofrece programas de SST (requieren licencia).
  empresas: {
    titulo: "SOMA para empresas",
    foto: "assets/fotos/empresas-principal.jpg",
    intro: "Fisioterapia y bienestar para tus residentes, tu equipo o tus socios, en Cúcuta y municipios cercanos.",
    publicos: [
      { titulo: "Hogares geriátricos", texto: "Terapia física y respiratoria para residentes, en su propio espacio.", foto: "assets/fotos/empresas-hogar.jpg" },
      { titulo: "Empresas y comercios", texto: "Un beneficio de salud para colaboradores y sus familias.", foto: "assets/fotos/empresas-oficina.jpg" },
      { titulo: "Gimnasios y clubes", texto: "Descargas musculares para socios y deportistas.", foto: "assets/fotos/empresas-gimnasio.jpg" }
    ],
    paquetes: [
      { titulo: "Plan para hogares geriátricos", texto: "Un número de sesiones al mes para los residentes, en días fijos." },
      { titulo: "Convenio para colaboradores", texto: "Tarifas preferentes para tu equipo y su familia, sin costo para la empresa." },
      { titulo: "Jornada de descargas", texto: "Vamos a tu empresa o gimnasio: sesiones cortas de 15 minutos por persona." }
    ],
    pasos: ["Cuéntanos de tu negocio.", "Te enviamos una propuesta.", "Acordamos los días y empezamos."],
    nota: "Son servicios de bienestar y atención en salud. No reemplazan el programa de seguridad y salud en el trabajo de la empresa."
  },

  // «Nosotros»: cultura.html y valores.html. Cada frase es una promesa: se publica solo lo que se cumpla en todas las visitas.
  cultura: {
    titulo: "Cultura de servicio SOMA",
    lema: "Te cuidamos como a uno de los nuestros.",
    intro: "En SOMA no eres un turno en la agenda. Cuando nos abres la puerta de tu casa, pasas a ser parte de nuestra familia, y a la familia se le atiende con respeto, con tiempo y con calidad.",
    foto: "assets/fotos/nosotros-cultura.jpg",
    momentos: [
      { titulo: "Antes de llegar", texto: "Confirmamos la cita contigo y te decimos qué preparar y cuánto vale. Sin sorpresas." },
      { titulo: "Al llegar", texto: "Te saludamos por tu nombre, nos presentamos y nos lavamos las manos. Entramos a tu casa como invitados." },
      { titulo: "Durante la sesión", texto: "Te explicamos cada cosa antes de hacerla y preguntamos si sientes dolor o incomodidad. Cuidamos tu intimidad y tu atención es solo para ti." },
      { titulo: "Al terminar", texto: "Te contamos cómo te vimos y qué hacer en casa, y dejamos tu espacio como lo encontramos." },
      { titulo: "Después", texto: "Te escribimos para saber cómo sigues." }
    ],
    familiaTitulo: "Tu familia también cuenta",
    familia: "Si alguien te cuida, lo escuchamos y le enseñamos cómo ayudarte.",
    cierre: "¿Quieres que te cuidemos?"
  },
  nuestrosValores: {
    titulo: "Nuestros valores",
    mision: "Cuidamos la salud y el bienestar de las personas, en todas las etapas de la vida, con fisioterapia y rehabilitación en su propia casa. Las recibimos como parte de nuestra familia y les damos una atención digna, segura y basada en la ciencia, para que se muevan, respiren y vivan mejor.",
    misionFoto: "assets/fotos/nosotros-mision.jpg",
    // «Estética» solo se anuncia como meta: hoy SOMA no presta ese servicio.
    vision: "En 2030, SOMA será un referente en Norte de Santander en fisioterapia, bienestar y estética, reconocida por su trato humano, su respaldo científico y su innovación. Habremos llevado nuestro cuidado a más familias, con alianzas y empleo para la región, sin dejar de ser cercanos.",
    visionFoto: "assets/fotos/nosotros-vision.jpg",
    items: [
      { titulo: "Trato humano", icono: "trato", texto: "Eres una persona con nombre e historia, no un turno.", ejemplo: "Te explicamos muy bien qué vamos a hacer y aclaramos cualquier duda." },
      { titulo: "Familia", icono: "familia", texto: "Te tratamos como a alguien de nuestra familia: con paciencia y cariño.", ejemplo: "Te llamamos por tu nombre y enseñamos a quien te cuida cómo ayudarte." },
      { titulo: "Calidad", icono: "calidad", texto: "Cada plan se apoya en el conocimiento científico.", ejemplo: "Llevamos los equipos indicados y seguimos aprendiendo para atenderte mejor." },
      { titulo: "Integridad", icono: "integridad", texto: "Hacemos lo que decimos, con honestidad.", ejemplo: "Llegamos a la hora acordada, con el precio claro y sin prometer curas." },
      { titulo: "Inclusión", icono: "inclusion", texto: "Mereces respeto, sin importar tu edad o tu condición.", ejemplo: "Adaptamos la sesión a tu edad, tu movilidad y tu ritmo." },
      { titulo: "Compromiso social", icono: "comunidad", texto: "Queremos que nuestra comunidad viva mejor.", ejemplo: "Te enseñamos cuidados que puede aplicar toda la familia." }
    ],
    cierre: "Queremos que seas parte de la familia SOMA"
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
