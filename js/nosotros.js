/* «Cultura de servicio» y «Nuestros valores»: pinta el contenido que se edita en el panel. */
(async () => {
  const D = window.SomaDatos, esc = D.esc;
  const C = await D.cargar();
  const cultura = document.body.dataset.pagina === "cultura";
  const N = (cultura ? C.cultura : C.nuestrosValores) || {};
  const $ = s => document.querySelector(s);
  const texto = (s, v) => { const el = $(s); if (el) el.textContent = v || ""; };

  texto("#n-titulo", N.titulo); texto("#n-cierre", N.cierre);
  // La página ya trae el contenido inicial; aquí solo se reemplaza por lo guardado en el panel
  const foto = (sel, url) => {
    const caja = $(sel), img = caja.querySelector("img");
    if (!url) { caja.innerHTML = ""; return; }
    if (img && img.getAttribute("src") === url) return;
    const rotulo = /^assets\/fotos\/nosotros-/.test(url) ? '<span class="rotulo-ia" title="Imagen creada con inteligencia artificial.">Imagen ilustrativa</span>' : "";
    caja.innerHTML = `<figure class="foto-bloque"><img src="${esc(url)}" alt="${esc(N.titulo)}">${rotulo}</figure>`;
  };

  if (cultura) {
    foto("#n-foto", N.foto);
    texto("#n-lema", N.lema); texto("#n-intro", N.intro);
    texto("#n-familia-t", N.familiaTitulo); texto("#n-familia", N.familia);
    $("#n-momentos").innerHTML = (N.momentos || []).filter(m => m.titulo).map(m => `<li><h3>${esc(m.titulo)}</h3><p>${esc(m.texto)}</p></li>`).join("");
  } else {
    foto("#n-mision-foto", N.misionFoto); foto("#n-vision-foto", N.visionFoto);
    texto("#n-mision", N.mision); texto("#n-vision", N.vision);
    $("#n-valores").innerHTML = (N.items || []).filter(v => v.titulo).map(v =>
      `<li>${v.icono ? `<span class="ico"><img src="assets/iconos/valor-${esc(v.icono)}.svg" alt=""></span>` : ""}<h3>${esc(v.titulo)}</h3><p>${esc(v.texto)}</p>${v.ejemplo ? `<p class="ejemplo"><b>En tu casa:</b> ${esc(v.ejemplo)}</p>` : ""}</li>`).join("");
  }

  const wa = D.normalizarWhatsapp(C.contacto.whatsapp), enlace = $("#n-wa");
  if (wa) { enlace.href = "https://wa.me/" + wa + "?text=" + encodeURIComponent("Hola, quiero agendar una sesión con SOMA."); enlace.hidden = false; }
})();
