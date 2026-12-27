/* Capa de datos de SOMA: la usan la página pública (leer) y el panel (leer, guardar, fotos, sesión).
   Dos modos:
   - "local": demostración, guarda en localStorage de este navegador.
   - "supabase": tabla public.contenido (una fila id='sitio'), Auth para el panel y Storage 'fotos'. */
window.SomaDatos = (() => {
  const CFG = window.SOMA_CONFIG || {};
  const modo = CFG.supabaseUrl && CFG.supabaseAnonKey ? "supabase" : "local";
  const CLAVE_LOCAL = "soma-contenido-v1";
  // Enlaces de los correos de Supabase (invitación o recuperación de contraseña). Se lee antes de
  // que la librería procese y limpie la dirección.
  const tipoEnlace = (location.hash.match(/type=(invite|recovery|signup)/) || [])[1] || "";
  const FILA = "sitio";
  let cliente = null;

  const clonar = o => JSON.parse(JSON.stringify(o));
  const esObjeto = v => v && typeof v === "object" && !Array.isArray(v);

  /* Mezcla lo guardado sobre la base: así un campo nuevo de la base aparece aunque
     el contenido guardado sea de una versión anterior. Las listas se reemplazan completas. */
  function fusionar(base, guardado) {
    if (!esObjeto(base) || !esObjeto(guardado)) return guardado === undefined ? clonar(base) : guardado;
    const r = clonar(base);
    for (const k of Object.keys(guardado)) r[k] = k in base ? fusionar(base[k], guardado[k]) : guardado[k];
    return r;
  }

  /* CN-009: los errores técnicos de Supabase se traducen a mensajes claros; el detalle queda solo en la consola */
  function errorAmigable(error) {
    const m = String(error?.message || error || "");
    console.warn("SOMA (detalle técnico):", m);
    const t =
      /Failed to fetch|NetworkError|network|Load failed/i.test(m) ? "No hay conexión con el servidor. Revisa tu internet e intenta de nuevo." :
      /JWT|expired|not authenticated|row-level security|permission denied|Unauthorized|forbidden/i.test(m) ? "Tu sesión venció o tu usuario no tiene permiso. Sal y vuelve a entrar." :
      /too large|exceeded the maximum|maximum allowed size/i.test(m) ? "La foto es demasiado pesada. Usa una de menos de 5 MB." :
      /mime type|invalid_mime|not supported/i.test(m) ? "Ese tipo de archivo no se permite. Usa una foto JPG, PNG o WebP." :
      /Password should|weak password|password.*(short|length)/i.test(m) ? "La contraseña no cumple los requisitos: usa al menos 10 caracteres, con letras y números." :
      /rate limit|too many requests|security purposes/i.test(m) ? "Demasiados intentos seguidos. Espera unos minutos y vuelve a intentarlo." :
      /check constraint|violates|too long|invalid input/i.test(m) ? "Algún dato no tiene el formato correcto (por ejemplo, un texto demasiado largo)." :
      "No se pudo completar la operación. Intenta de nuevo en un momento.";
    return new Error(t);
  }

  let cargaLibreria = null;
  async function obtenerCliente() {
    if (modo !== "supabase") return null;
    if (cliente) return cliente;
    if (!window.supabase) {
      // Una sola descarga aunque se pida el cliente varias veces a la vez
      cargaLibreria = cargaLibreria || new Promise((ok, mal) => {
        const s = document.createElement("script");
        // Copia local de @supabase/supabase-js 2.120.1 (MIT), verificada contra el hash de npm.
        // Para actualizar: ver docs/Panel-SOMA.md, "Librería de Supabase".
        s.src = "js/vendor/supabase-2.120.1.js";
        s.onload = ok; s.onerror = () => mal(new Error("No se pudo cargar la librería de Supabase."));
        document.head.appendChild(s);
      });
      await cargaLibreria;
    }
    cliente = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
    return cliente;
  }

  async function cargar() {
    const base = window.SOMA_BASE;
    try {
      if (modo === "supabase") {
        // Lectura pública por REST, sin cargar la librería completa (página más rápida).
        const url = `${CFG.supabaseUrl}/rest/v1/contenido?id=eq.${FILA}&select=datos`;
        // Las claves publicables (sb_publishable_…) van solo en "apikey", no como Bearer.
        const r = await fetch(url, { headers: { apikey: CFG.supabaseAnonKey } });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const filas = await r.json();
        return fusionar(base, filas[0] ? filas[0].datos : {});
      }
      const txt = localStorage.getItem(CLAVE_LOCAL);
      return fusionar(base, txt ? JSON.parse(txt) : {});
    } catch (e) {
      console.warn("SOMA: se usa el contenido base por un error al cargar:", e);
      return clonar(base);
    }
  }

  async function guardar(datos) {
    if (modo === "supabase") {
      const sb = await obtenerCliente();
      const { error } = await sb.from("contenido").upsert({ id: FILA, datos, actualizado: new Date().toISOString() });
      if (error) throw errorAmigable(error);
      return;
    }
    try { localStorage.setItem(CLAVE_LOCAL, JSON.stringify(datos)); }
    catch (e) { throw new Error("El navegador no tiene espacio para guardar (las fotos en modo demostración ocupan mucho). Usa fotos más livianas o conecta Supabase."); }
  }

  async function restablecer() {
    if (modo === "local") localStorage.removeItem(CLAVE_LOCAL);
    else await guardar(clonar(window.SOMA_BASE));
  }

  /* ---- Sesión (solo modo supabase; en modo local el panel está abierto) ---- */
  async function sesionActual() {
    if (modo === "local") return { local: true };
    const sb = await obtenerCliente();
    const { data } = await sb.auth.getSession();
    return data.session;
  }
  async function iniciarSesion(correo, clave) {
    const sb = await obtenerCliente();
    const { data, error } = await sb.auth.signInWithPassword({ email: correo, password: clave });
    if (error) throw new Error(error.message === "Invalid login credentials" ? "Correo o contraseña incorrectos." : errorAmigable(error).message);
    return data.session;
  }
  async function cerrarSesion() { if (modo === "supabase") await (await obtenerCliente()).auth.signOut(); }
  async function recuperarClave(correo) {
    const sb = await obtenerCliente();
    const { error } = await sb.auth.resetPasswordForEmail(correo, { redirectTo: location.href.split("#")[0] });
    if (error) throw errorAmigable(error);
  }

  async function alRecuperarClave(cb) {
    if (modo === "local") return;
    const sb = await obtenerCliente();
    sb.auth.onAuthStateChange(ev => { if (ev === "PASSWORD_RECOVERY") cb(); });
  }
  async function cambiarClave(nueva) {
    const sb = await obtenerCliente();
    const { error } = await sb.auth.updateUser({ password: nueva });
    if (error) throw errorAmigable(error);
  }

  /* ---- Fotos: se reducen en el navegador antes de guardarlas ---- */
  function reducirImagen(archivo, max = 1600, calidad = 0.82) {
    return new Promise((ok, mal) => {
      if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) return mal(new Error("Usa una foto JPG, PNG o WEBP."));
      if (archivo.size > 15 * 1024 * 1024) return mal(new Error("La foto pesa más de 15 MB."));
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(b => b ? ok(b) : mal(new Error("No se pudo procesar la foto.")), "image/jpeg", calidad);
        URL.revokeObjectURL(img.src);
      };
      img.onerror = () => mal(new Error("No se pudo leer la foto."));
      img.src = URL.createObjectURL(archivo);
    });
  }
  async function subirFoto(archivo, nombre) {
    const blob = await reducirImagen(archivo, modo === "local" ? 1000 : 1600, modo === "local" ? 0.72 : 0.82);
    if (modo === "local") {
      return await new Promise(ok => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.readAsDataURL(blob); });
    }
    const sb = await obtenerCliente();
    const ruta = `${nombre}-${Date.now()}.jpg`;
    const { error } = await sb.storage.from("fotos").upload(ruta, blob, { contentType: "image/jpeg", upsert: false });
    if (error) throw errorAmigable(error);
    return sb.storage.from("fotos").getPublicUrl(ruta).data.publicUrl;
  }

  /* ---- Gestión: solicitudes, pacientes y citas (supabase/gestion.sql) ----
     En modo demostración se guardan en este navegador. */
  const TABLAS = ["solicitudes", "pacientes", "citas", "registro_borrados", "empresas"];
  const ORDEN = { solicitudes: ["creado", false], pacientes: ["nombre", true], citas: ["inicio", true], registro_borrados: ["creado", false], empresas: ["creado", false] };
  const claveCrm = t => "soma-crm-" + t;
  const leerLocal = t => JSON.parse(localStorage.getItem(claveCrm(t)) || "[]");
  const escribirLocal = (t, arr) => localStorage.setItem(claveCrm(t), JSON.stringify(arr));
  function limpiarFila(f) {
    const r = {};
    for (const [k, v] of Object.entries(f)) if (!k.startsWith("_")) r[k] = v === "" ? null : v;
    delete r.creado; delete r.actualizado;
    return r;
  }
  async function crmListar(tabla) {
    if (!TABLAS.includes(tabla)) throw new Error("Tabla desconocida");
    if (modo === "local") return leerLocal(tabla);
    const sb = await obtenerCliente(), [col, asc] = ORDEN[tabla];
    const { data, error } = await sb.from(tabla).select("*").order(col, { ascending: asc });
    if (error) throw errorAmigable(error);
    return data || [];
  }
  async function crmGuardar(tabla, fila) {
    const f = limpiarFila(fila);
    if (modo === "local") {
      const arr = leerLocal(tabla), ahora = new Date().toISOString();
      if (f.id) { const i = arr.findIndex(x => x.id === f.id); arr[i] = { ...arr[i], ...f, actualizado: ahora }; escribirLocal(tabla, arr); return arr[i]; }
      const nueva = { id: crypto.randomUUID(), creado: ahora, actualizado: ahora, ...f };
      arr.push(nueva); escribirLocal(tabla, arr); return nueva;
    }
    const sb = await obtenerCliente();
    const q = f.id ? sb.from(tabla).update(f).eq("id", f.id) : sb.from(tabla).insert(f);
    const { data, error } = await q.select().single();
    if (error) throw errorAmigable(error);
    return data;
  }
  async function crmBorrar(tabla, id) {
    if (modo === "local") {
      escribirLocal(tabla, leerLocal(tabla).filter(x => x.id !== id));
      if (tabla === "pacientes") escribirLocal("citas", leerLocal("citas").filter(c => c.paciente_id !== id));   // igual que "on delete cascade" en Supabase
      return;
    }
    const sb = await obtenerCliente();
    const { error } = await sb.from(tabla).delete().eq("id", id);
    if (error) throw errorAmigable(error);
  }
  /* Desde el chat público: solo puede CREAR la solicitud (no leer nada). keepalive permite que el envío
     termine aunque la persona salga a WhatsApp enseguida. */
  function enviarSolicitud(sol) {
    const fila = { nombre: sol.nombre, telefono: sol.telefono, zona: sol.zona, franja: sol.franja };
    if (modo === "local") {
      const arr = leerLocal("solicitudes");
      arr.unshift({ id: crypto.randomUUID(), creado: new Date().toISOString(), estado: "nueva", ...fila });
      escribirLocal("solicitudes", arr); return Promise.resolve();
    }
    return fetch(`${CFG.supabaseUrl}/rest/v1/solicitudes`, {
      method: "POST", keepalive: true,
      headers: { apikey: CFG.supabaseAnonKey, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(fila)
    }).then(r => { if (!r.ok) throw new Error("HTTP " + r.status); }).catch(e => console.warn("SOMA: no se guardó la solicitud en el panel", e));
  }

  /* ---- Horarios para reservar desde el chat (mejora 1) ----
     Mismo cálculo en el chat y en la vista previa del panel; la base vuelve a validar al reservar. */
  const TZ_CO = "America/Bogota";
  const diaCO = d => new Date(d).toLocaleDateString("en-CA", { timeZone: TZ_CO });                    // AAAA-MM-DD
  const aISO = (dia, hhmm) => new Date(`${dia}T${hhmm}:00-05:00`).toISOString();                     // Colombia no cambia de hora
  const minutos = hhmm => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || "")); return m ? +m[1] * 60 + +m[2] : null; };
  const hhmm = min => String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");
  const sumarDia = (dia, n) => { const d = new Date(dia + "T12:00:00-05:00"); d.setUTCDate(d.getUTCDate() + n); return diaCO(d); };
  const diaSemana = dia => ((new Date(dia + "T12:00:00-05:00").getUTCDay() + 6) % 7) + 1;           // 1 = lunes … 7 = domingo
  const etiquetaHora = iso => new Date(iso).toLocaleTimeString("es-CO", { timeZone: TZ_CO, hour: "numeric", minute: "2-digit" });
  const etiquetaDia = dia => new Date(dia + "T12:00:00-05:00").toLocaleDateString("es-CO", { timeZone: TZ_CO, weekday: "short", day: "numeric", month: "short" });
  const etiquetaDiaLarga = dia => new Date(dia + "T12:00:00-05:00").toLocaleDateString("es-CO", { timeZone: TZ_CO, weekday: "long", day: "numeric", month: "long" });

  function horariosLibres(ag, ocupados = [], ahora = Date.now()) {
    const dur = Math.max(15, +ag.duracionMin || 60), desp = Math.max(0, +ag.desplazamientoMin || 0), paso = dur + desp;
    const minimo = ahora + Math.max(1, +ag.anticipacionHoras || 0) * 3600e3;
    const ocup = ocupados.map(o => [new Date(o.inicio).getTime(), new Date(o.fin).getTime()]);
    const bloqueado = dia => (ag.bloqueos || []).some(b => b.desde && dia >= b.desde && dia <= (b.hasta || b.desde));
    const hoy = diaCO(ahora), dias = [];
    for (let i = 0; i < Math.min(30, Math.max(1, +ag.diasVista || 7)); i++) {
      const dia = sumarDia(hoy, i), cfg = (ag.semana || []).find(x => +x.dia === diaSemana(dia));
      if (!cfg || !cfg.abre || bloqueado(dia)) continue;
      const ini = minutos(cfg.desde), fin = minutos(cfg.hasta), dd = minutos(cfg.descansoDesde), dh = minutos(cfg.descansoHasta);
      if (ini == null || fin == null || ini >= fin) continue;
      const horas = [];
      for (let t = ini; t + dur <= fin; ) {
        if (dd != null && dh != null && dd < dh && t < dh && t + dur > dd) { t = dh; continue; }   // salta el descanso
        const iso = aISO(dia, hhmm(t)), s = new Date(iso).getTime(), e = s + dur * 60000;
        const choca = ocup.some(([oi, of]) => s < of + desp * 60000 && oi < e + desp * 60000);
        if (s >= minimo && !choca) horas.push({ iso, etiqueta: etiquetaHora(iso) });
        t += paso;
      }
      if (horas.length) dias.push({ dia, etiqueta: etiquetaDia(dia), etiquetaLarga: etiquetaDiaLarga(dia), horas });
    }
    return dias;
  }
  // Rangos ocupados (sin datos personales): función horarios_ocupados en Supabase, o los datos de prueba del navegador
  async function horariosOcupados(desde, hasta, ag) {
    if (modo === "local") {
      const dur = +ag?.duracionMin || 60, en = (a, b) => a < hasta && b > desde;
      const citas = leerLocal("citas").filter(c => c.estado === "programada" || c.estado === "confirmada")
        .map(c => ({ inicio: c.inicio, fin: new Date(new Date(c.inicio).getTime() + (c.duracion_min || 60) * 60000).toISOString() }));
      const sols = leerLocal("solicitudes").filter(x => x.inicio && (x.estado === "nueva" || x.estado === "contactada"))
        .map(x => ({ inicio: x.inicio, fin: new Date(new Date(x.inicio).getTime() + dur * 60000).toISOString() }));
      return [...citas, ...sols].filter(o => en(o.inicio, o.fin));
    }
    const r = await fetch(`${CFG.supabaseUrl}/rest/v1/rpc/horarios_ocupados`, {
      method: "POST", headers: { apikey: CFG.supabaseAnonKey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_desde: desde, p_hasta: hasta })
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  }
  // Reserva en firme: espera la respuesta de la base (que revisa que el horario siga libre) antes de confirmar al paciente
  async function reservarHorario(sol) {
    const fila = { nombre: sol.nombre, telefono: sol.telefono, zona: sol.zona, franja: sol.franja, inicio: sol.inicio };
    if (modo === "local") {
      const ag = sol.agenda || {}, ocup = await horariosOcupados(new Date(Date.now() - 864e5).toISOString(), new Date(Date.now() + 62 * 864e5).toISOString(), ag);
      const dur = (+ag.duracionMin || 60) * 60000, desp = (+ag.desplazamientoMin || 0) * 60000, s = new Date(fila.inicio).getTime();
      if (ocup.some(o => s < new Date(o.fin).getTime() + desp && new Date(o.inicio).getTime() < s + dur + desp))
        return { ok: false, mensaje: "Ese horario se acaba de ocupar. Elige otro, por favor." };
      const arr = leerLocal("solicitudes");
      arr.unshift({ id: crypto.randomUUID(), creado: new Date().toISOString(), estado: "nueva", ...fila });
      escribirLocal("solicitudes", arr); return { ok: true };
    }
    try {
      const r = await fetch(`${CFG.supabaseUrl}/rest/v1/solicitudes`, {
        method: "POST", headers: { apikey: CFG.supabaseAnonKey, "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(fila)
      });
      if (r.ok) return { ok: true };
      const j = await r.json().catch(() => ({}));
      return { ok: false, mensaje: j.code === "P0001" && j.message ? j.message : "No pudimos guardar tu reserva. Escríbenos por WhatsApp y te agendamos." };
    } catch { return { ok: false, mensaje: "No hay conexión. Revisa tu internet o escríbenos por WhatsApp." }; }
  }

  /* ---- Avisos de solicitudes nuevas (js/avisos.js, supabase/avisos.sql) ---- */
  async function escucharSolicitudes(alLlegar) {
    if (modo === "local") {   // demostración: avisa cuando otra pestaña guarda una solicitud
      addEventListener("storage", e => { if (e.key === claveCrm("solicitudes") || e.key === claveCrm("empresas")) alLlegar(); });
      return;
    }
    const sb = await obtenerCliente();
    const { data } = await sb.auth.getSession();
    if (data.session) await sb.realtime.setAuth(data.session.access_token);   // las reglas de acceso aplican al canal
    sb.channel("solicitudes-nuevas")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "solicitudes" }, () => alLlegar())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "empresas" }, () => alLlegar())
      .subscribe(estado => { if (estado === "CHANNEL_ERROR" || estado === "TIMED_OUT") console.warn("SOMA: avisos en vivo", estado); });
  }
  async function rpcAdmin(nombre) {
    const sb = await obtenerCliente();
    const { data, error } = await sb.rpc(nombre);
    if (error) throw errorAmigable(error);
    return data;
  }
  const pushClave = () => rpcAdmin("push_clave_publica");
  const pushProbar = () => rpcAdmin("push_probar");
  async function pushGuardar(fila) {
    const sb = await obtenerCliente();
    const { error } = await sb.from("push_suscripciones").upsert(fila, { onConflict: "endpoint" });
    if (error) throw errorAmigable(error);
  }
  async function pushBorrar(endpoint) {
    const sb = await obtenerCliente();
    const { error } = await sb.from("push_suscripciones").delete().eq("endpoint", endpoint);
    if (error) throw errorAmigable(error);
  }

  /* Formulario de «SOMA para empresas»: solo puede crear; espera la respuesta para confirmar al visitante */
  async function enviarEmpresa(e) {
    const fila = { empresa: e.empresa, contacto: e.contacto, telefono: e.telefono, tipo: e.tipo, interes: e.interes };
    if (modo === "local") {
      const arr = leerLocal("empresas");
      arr.unshift({ id: crypto.randomUUID(), creado: new Date().toISOString(), estado: "nueva", origen: "pagina", ...fila });
      escribirLocal("empresas", arr); return { ok: true };
    }
    try {
      const r = await fetch(`${CFG.supabaseUrl}/rest/v1/empresas`, {
        method: "POST", headers: { apikey: CFG.supabaseAnonKey, "Content-Type": "application/json", Prefer: "return=minimal" }, body: JSON.stringify(fila)
      });
      if (r.ok) return { ok: true };
      const j = await r.json().catch(() => ({}));
      return { ok: false, mensaje: j.code === "P0001" && j.message ? j.message : "No pudimos enviar tus datos. Escríbenos por WhatsApp." };
    } catch { return { ok: false, mensaje: "No hay conexión. Revisa tu internet o escríbenos por WhatsApp." }; }
  }

  /* ---- Utilidades compartidas ---- */
  const formatoPesos = v => "$" + Number(v || 0).toLocaleString("es-CO");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const textoRecargo = z => z.recargo === 0 ? "Sin recargo" : (z.recargo == null || z.recargo === "") ? "Recargo a confirmar" : "Recargo " + formatoPesos(z.recargo);
  const normalizarWhatsapp = t => { let d = String(t || "").replace(/\D/g, ""); if (d.length === 10 && d.startsWith("3")) d = "57" + d; return d; };

  return { modo, tipoEnlace, cargar, guardar, restablecer, sesionActual, iniciarSesion, cerrarSesion, recuperarClave, alRecuperarClave, cambiarClave, subirFoto,
           escucharSolicitudes, pushClave, pushProbar, pushGuardar, pushBorrar,
           enviarEmpresa, crmListar, crmGuardar, crmBorrar, enviarSolicitud, horariosLibres, horariosOcupados, reservarHorario, minutos, etiquetaDiaLarga,
           formatoPesos, esc, textoRecargo, normalizarWhatsapp, fusionar, clonar };
})();
