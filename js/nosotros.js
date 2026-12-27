/* «Cultura de servicio» y «Nuestros valores»: pinta el contenido que se edita en el panel. */
(async () => {
  const D = window.SomaDatos, esc = D.esc;
  const C = await D.cargar();
  const cultura = document.body.dataset.pagina === "cultura";
  const N = (cultura ? C.cultura : C.nuestrosValores) || {};
  const $ = s => document.querySelector(s);
  const texto = (s, v) => { const el = $(s); if (el) el.textContent = v || ""; };

  texto("#n-titulo", N.titulo); texto("#n-cierre", N.cierre);
  if (N.foto) {
    const rotulo = /^assets\/fotos\/nosotros-/.test(N.foto) ? '<span class="rotulo-ia" title="Imagen creada con inteligencia artificial.">Imagen ilustrativa</span>' : "";
    const img = $("#n-foto img");
    if (!img || img.getAttribute("src") !== N.foto) $("#n-foto").innerHTML = `<figure class="foto-bloque"><img src="${esc(N.foto)}" alt="${esc(N.titulo)}">${rotulo}</figure>`;
  } else $("#n-foto").innerHTML = "";

  if (cultura) {
    texto("#n-lema", N.lema); texto("#n-intro", N.intro);
    texto("#n-familia-t", N.familiaTitulo); texto("#n-familia", N.familia);
    $("#n-momentos").innerHTML = (N.momentos || []).filter(m => m.titulo).map(m => `<li><h3>${esc(m.titulo)}</h3><p>${esc(m.texto)}</p></li>`).join("");
  } else {
    texto("#n-proposito", N.proposito); texto("#n-vision", N.vision);
    $("#n-valores").innerHTML = (N.items || []).filter(v => v.titulo).map(v =>
      `<li><h3>${esc(v.titulo)}</h3><p>${esc(v.texto)}</p>${v.ejemplo ? `<p class="ejemplo"><b>En tu casa:</b> ${esc(v.ejemplo)}</p>` : ""}</li>`).join("");
  }

  const wa = D.normalizarWhatsapp(C.contacto.whatsapp), enlace = $("#n-wa");
  if (wa) { enlace.href = "https://wa.me/" + wa + "?text=" + encodeURIComponent("Hola, quiero agendar una sesión con SOMA."); enlace.hidden = false; }
})();
