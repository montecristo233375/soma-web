/* «SOMA para empresas»: pinta el contenido del panel y envía el formulario de contacto. */
(async () => {
  const D = window.SomaDatos, esc = D.esc;
  const C = await D.cargar(), E = C.empresas || {};
  const $ = s => document.querySelector(s);
  const rotulo = u => /^assets\/fotos\/empresas-/.test(u) ? '<span class="rotulo-ia" title="Imagen creada con inteligencia artificial.">Imagen ilustrativa</span>' : "";
  const foto = (u, alt) => u ? `<figure class="foto-bloque"><img src="${esc(u)}" alt="${esc(alt)}" loading="lazy">${rotulo(u)}</figure>` : "";
  const tarjetas = v => (v || []).filter(x => x.titulo).map(x => `<li${x.foto ? ' class="con-foto"' : ""}>${foto(x.foto, x.titulo)}<h3>${esc(x.titulo)}</h3><p>${esc(x.texto)}</p></li>`).join("");
  $("#emp-titulo").textContent = E.titulo || "SOMA para empresas";
  $("#emp-intro").textContent = E.intro || "";
  $("#emp-foto").innerHTML = foto(E.foto, "SOMA para empresas y negocios en Cúcuta");
  $("#emp-publicos").innerHTML = tarjetas(E.publicos);
  $("#emp-paquetes").innerHTML = tarjetas(E.paquetes);
  $("#emp-pasos").innerHTML = (E.pasos || []).filter(Boolean).map(p => `<li>${esc(p)}</li>`).join("");
  $("#emp-nota").textContent = E.nota || "";

  const f = $("#f-empresa"), ayuda = $(".ayuda-form"), enviar = f.querySelector("[type=submit]");
  f.interes.innerHTML = [...(E.paquetes || []).map(p => p.titulo).filter(Boolean), "No estoy seguro"].map(t => `<option>${esc(t.slice(0, 80))}</option>`).join("");
  const wa = D.normalizarWhatsapp(C.contacto.whatsapp), enlaceWa = $("#emp-wa");
  const ponerWa = () => {
    enlaceWa.hidden = !wa;
    const quien = f.empresa.value.trim() ? ` de ${f.empresa.value.trim()}` : "";
    enlaceWa.href = "https://wa.me/" + wa + "?text=" + encodeURIComponent(`Hola, escribo${quien}. Quiero información sobre SOMA para empresas.`);
  };
  f.empresa.addEventListener("input", ponerWa); ponerWa();

  const falta = () => {
    const d = f.telefono.value.replace(/\D/g, "");
    if (f.empresa.value.trim().length < 2) return [f.empresa, "Escribe el nombre de la empresa o negocio."];
    if (f.contacto.value.trim().length < 2) return [f.contacto, "Escribe tu nombre."];
    if (d.length < 7 || d.length > 15) return [f.telefono, "Escribe un celular válido."];
    if (!f.acepto.checked) return [f.acepto, "Marca la casilla de autorización para enviar."];
    return null;
  };
  f.addEventListener("submit", async ev => {
    ev.preventDefault();
    const x = falta();
    if (x) { ayuda.textContent = x[1]; x[0].focus(); return; }
    enviar.disabled = true; ayuda.textContent = "Enviando…";
    const res = f.sitio.value ? { ok: true }   // robot: no se guarda
      : await D.enviarEmpresa({ empresa: f.empresa.value.trim(), contacto: f.contacto.value.trim(), telefono: f.telefono.value.replace(/\D/g, ""), tipo: f.tipo.value, interes: f.interes.value });
    if (!res.ok) { enviar.disabled = false; ayuda.textContent = res.mensaje; return; }
    enviar.textContent = "Enviado";
    ayuda.textContent = "¡Gracias! Recibimos tus datos y te escribiremos pronto. Si quieres, escríbenos ya por WhatsApp.";
  });
})();
