/* Avisos de solicitudes nuevas.
   1) Con el panel abierto: aviso en pantalla, sonido y número en la pestaña (tiempo real de Supabase).
   2) Con el panel cerrado: notificación en el celular (Web Push, sw.js + función avisar-solicitud). */
window.SomaAvisos = (() => {
  const D = window.SomaDatos, esc = D.esc;
  let ctx = null, estado = "desconocido", audio = null, iniciado = false;
  const vistas = new Set();

  const soportaPush = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const esIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const instalado = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const conSonido = () => localStorage.getItem("soma-sonido") !== "no";

  /* ---------- En vivo ---------- */
  function pitar() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      audio.resume();
      const t = audio.currentTime;
      [[880, 0], [1175, .18]].forEach(([f, d]) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.frequency.value = f;
        g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.18, t + d + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + .16);
        o.connect(g).connect(audio.destination); o.start(t + d); o.stop(t + d + .17);
      });
    } catch { /* sin audio en este navegador */ }
  }
  const cuando = iso => new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota", weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  function banner(nuevas) {
    let b = document.getElementById("av-banner");
    if (!b) { b = document.createElement("div"); b.id = "av-banner"; b.className = "av-banner"; b.setAttribute("role", "alert"); document.body.appendChild(b); }
    const s = nuevas[0];
    const texto = nuevas.length > 1 ? `<b>${nuevas.length} solicitudes nuevas</b>`
      : s.empresa ? `<b>Empresa interesada</b> <span>${esc(s.empresa)}</span>`
      : s.franja === "Duda" ? `<b>Nueva duda</b> <span>${esc(s.nombre)}</span>`
      : `<b>${s.inicio ? "Nueva reserva" : "Nueva solicitud"}</b> <span>${esc(s.inicio ? cuando(s.inicio) : s.franja)} · ${esc(s.nombre)}</span>`;
    b.innerHTML = `<div class="av-texto">${texto}</div><button type="button" class="btn btn-mini av-ver" data-av="ver">Ver</button><button type="button" class="av-cerrar" data-av="cerrar" aria-label="Cerrar aviso">×</button>`;
    b.dataset.ir = s.empresa ? "empresas" : "solicitudes";
    b.hidden = false;
  }

  // Vuelve a leer las solicitudes y anuncia las que no se habían visto
  async function comprobar() {
    if (!ctx) return;
    await ctx.actualizar();
    const nuevas = ctx.nuevas().filter(s => !vistas.has(s.id));
    if (!nuevas.length) return;
    nuevas.forEach(s => vistas.add(s.id));
    banner(nuevas);
    if (conSonido()) pitar();
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(120);
  }

  /* ---------- Notificaciones en el celular ---------- */
  const aBytes = b64 => {
    const s = atob((b64 + "=".repeat((4 - b64.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(s, c => c.charCodeAt(0));
  };
  const suscripcion = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  function guardar(sub) {
    const j = sub.toJSON();
    const dispositivo = esIOS ? "iPhone / iPad" : /Android/.test(navigator.userAgent) ? "Android" : "Computador";
    return D.pushGuardar({ endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, dispositivo });
  }
  async function revisarEstado() {
    try {
      if (D.modo === "local") estado = "demo";
      else if (!soportaPush) estado = esIOS && !instalado ? "ios" : "no";
      else if (Notification.permission === "denied") estado = "bloqueado";
      else {
        const sub = await suscripcion();
        estado = sub && Notification.permission === "granted" ? "activo" : "inactivo";
        if (estado === "activo") await guardar(sub).catch(() => {});
      }
    } catch { estado = "no"; }
    pintar();
  }
  async function activar() {
    const permiso = await Notification.requestPermission();   // debe ser lo primero tras el toque
    if (permiso !== "granted") { estado = permiso === "denied" ? "bloqueado" : "inactivo"; return pintar(); }
    await navigator.serviceWorker.register("sw.js");
    const reg = await navigator.serviceWorker.ready;
    const clave = await D.pushClave();
    if (!clave) throw new Error("El servicio de avisos todavía no está listo.");
    const opciones = { userVisibleOnly: true, applicationServerKey: aBytes(clave) };
    let sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe(opciones);
    try { await guardar(sub); }
    catch {   // el celular estaba registrado con otra cuenta: se crea una suscripción nueva
      await sub.unsubscribe(); sub = await reg.pushManager.subscribe(opciones); await guardar(sub);
    }
    estado = "activo"; pintar(); ctx.toast("Listo: este celular recibirá los avisos.");
  }
  async function desactivar() {
    const sub = soportaPush && await suscripcion();
    if (sub) { await D.pushBorrar(sub.endpoint).catch(() => {}); await sub.unsubscribe(); }
    estado = "inactivo"; pintar();
  }

  /* ---------- Pantalla «Ajustes → Avisos» ---------- */
  const boton = (acc, texto, clase = "btn-suave") => `<button type="button" class="btn ${clase} btn-mini" data-av="${acc}">${texto}</button>`;
  function pintar() {
    const el = document.getElementById("av-estado"); if (!el) return;
    el.innerHTML = {
      desconocido: "<p>Revisando…</p>",
      demo: "<p>En modo demostración no hay notificaciones. Funcionan en el panel conectado.</p>",
      activo: `<p><b>Activadas en este celular.</b> Te avisará aunque el panel esté cerrado.</p><div class="g-acciones">${boton("probar", "Enviar notificación de prueba", "btn-oscuro")}${boton("desactivar", "Desactivar en este celular")}</div>`,
      inactivo: `<p>Este celular todavía no recibe avisos.</p><div class="g-acciones">${boton("activar", "Activar avisos en este celular", "btn-oscuro")}</div>`,
      ios: "<p><b>En iPhone:</b> abre el panel en Safari, toca <b>Compartir</b> → <b>Agregar a pantalla de inicio</b>, abre el panel desde ese ícono y vuelve aquí.</p>",
      bloqueado: "<p>Las notificaciones están <b>bloqueadas</b> para esta página. Permítelas en los ajustes del navegador (ícono junto a la dirección) y recarga.</p>",
      no: "<p>Este navegador no permite notificaciones. Usa Chrome en Android, o en iPhone agrega el panel a la pantalla de inicio.</p>"
    }[estado];
    const chk = document.querySelector("[data-av-sonido]"); if (chk) chk.checked = conSonido();
  }
  const vista = () => `<div id="av-estado" aria-live="polite"></div>`;
  const invitacion = () => estado === "inactivo" || estado === "ios"
    ? `<div class="g-vacio av-invita">Recibe un aviso en este celular cuando pidan una cita.<button type="button" class="btn btn-suave btn-mini" data-g-acc="ir" data-v="a-avisos">Activar avisos</button></div>` : "";

  /* ---------- Arranque ---------- */
  function eventos() {
    document.addEventListener("click", async e => {
      const b = e.target.closest("[data-av]"); if (!b) return;
      const acc = b.dataset.av;
      try {
        if (acc === "cerrar" || acc === "ver") document.getElementById("av-banner").hidden = true;
        if (acc === "ver") ctx.irA(document.getElementById("av-banner").dataset.ir || "solicitudes");
        if (acc === "activar") { b.disabled = true; await activar(); }
        if (acc === "desactivar") await desactivar();
        if (acc === "probar") { await D.pushProbar(); ctx.toast("Enviada. Debe llegar en unos segundos."); }
      } catch (err) { b.disabled = false; ctx.toast(err.message); }
    });
    document.addEventListener("change", e => {
      if (!e.target.matches("[data-av-sonido]")) return;
      localStorage.setItem("soma-sonido", e.target.checked ? "si" : "no");
      if (e.target.checked) pitar();
    });
    // El navegador solo deja sonar después de que la persona toca la página
    document.addEventListener("pointerdown", () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} }, { once: true });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) comprobar(); });
    setInterval(() => { if (!document.hidden) comprobar(); }, 60000);   // respaldo si se cae la conexión en vivo
    navigator.serviceWorker?.addEventListener("message", e => { if (e.data?.tipo === "abrir-solicitudes") { ctx.irA(e.data.seccion || "solicitudes"); comprobar(); } });
  }
  async function iniciar(contexto) {
    ctx = contexto;
    if (iniciado) return;
    iniciado = true;
    await ctx.actualizar();
    ctx.nuevas().forEach(s => vistas.add(s.id));   // lo que ya estaba no se anuncia
    eventos();
    D.escucharSolicitudes(comprobar).catch(e => console.warn("SOMA: sin avisos en vivo", e));
    await revisarEstado();
    ctx.actualizar();
  }
  const alSalir = () => desactivar().catch(() => {});

  return { iniciar, vista, pintar, invitacion, alSalir };
})();
