/* Política de datos: completa los campos marcados con data-campo con los datos guardados en el panel.
   Se carga como archivo aparte para que la página funcione con la política de seguridad (CSP) sin scripts en línea. */
(async () => {
  const C = await SomaDatos.cargar();
  const leer = r => r.split(".").reduce((o, k) => o?.[k], C);
  document.querySelectorAll("[data-campo]").forEach(el => {
    const ruta = el.dataset.campo;
    const v = ruta === "@url" ? location.origin + location.pathname.replace(/politica-datos\.html$/, "") : ruta.split(";").map(leer).find(x => x);
    if (v) el.textContent = v; else el.classList.add("vacio");
  });
  if (C.legal && C.legal.borrador === false) document.getElementById("borrador").hidden = true;
})();
