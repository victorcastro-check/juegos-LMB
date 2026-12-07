/* =========================================================
   Del dicho al hecho · main.js
   Arranque del juego.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;

  function iniciar() {
    DDH.aplicarTamanoTexto();
    DDH.aplicarFluidez();
    document.documentElement.classList.toggle("con-sonido", !!DDH.prefs.sonido);
    // Desbloquear audio en el primer toque (requisito de los navegadores móviles)
    document.addEventListener("pointerdown", function primer() {
      if (DDH.prefs.sonido) DDH.sonar("clic");
      document.removeEventListener("pointerdown", primer);
    });
    DDH.Banco.cargar().then(function () {
      DDH.ir("portada", {}, { sinAnimacion: true });
    }, function (err) {
      console.error(err);
      var c = document.getElementById("cargando");
      if (c) c.innerHTML = "<p>No se pudo cargar el banco de refranes. Revisa que los archivos <b>banco-*.json</b> estén junto a index.html y vuelve a cargar la página.</p>";
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
