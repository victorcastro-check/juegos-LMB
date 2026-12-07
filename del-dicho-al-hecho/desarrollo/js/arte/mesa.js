/* =========================================================
   Del dicho al hecho · arte/mesa.js
   Reversos ilustrados de tarjetas (cultura popular chilena)
   y objetos decorativos para las mesas de madera.
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var T = "#1E140D";
  var E = ' stroke="' + T + '" stroke-width="3" stroke-linejoin="round"';

  function marco(fondo, patron, emblema, nombre) {
    return '<svg class="reverso-svg" viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<rect width="100" height="140" fill="' + fondo + '"/>' + patron +
      '<rect x="6" y="6" width="88" height="128" rx="7" fill="none" stroke="#FFF8E6" stroke-width="2.5" stroke-dasharray="5 3"/>' +
      '<circle cx="50" cy="62" r="31" fill="#FFF8E6" stroke="' + T + '" stroke-width="3"/>' +
      '<g filter="url(#trazo1)">' + emblema + "</g>" +
      '<rect x="14" y="106" width="72" height="17" rx="3" fill="#FFF8E6" stroke="' + T + '" stroke-width="2"/>' +
      '<text x="50" y="118.5" text-anchor="middle" font-family="Rotulo, Impact, sans-serif" font-size="9.5" letter-spacing=".6" fill="' + T + '"' + (nombre.length > 10 ? ' textLength="64" lengthAdjust="spacingAndGlyphs"' : "") + ">" + nombre + "</text></svg>";
  }
  function rayas(color, ang) {
    var s = '<g opacity=".35" transform="rotate(' + (ang || 35) + ' 50 70)">';
    for (var i = -80; i < 180; i += 12) s += '<rect x="' + i + '" y="-60" width="5" height="260" fill="' + color + '"/>';
    return s + "</g>";
  }
  function puntos(color) {
    var s = '<g opacity=".4">';
    for (var y = 6; y < 140; y += 11) for (var x = (y % 22 ? 6 : 11); x < 100; x += 11) s += '<circle cx="' + x + '" cy="' + y + '" r="2.2" fill="' + color + '"/>';
    return s + "</g>";
  }
  function rombos(color) {
    var s = '<g opacity=".35">';
    for (var y = 0; y < 150; y += 18) for (var x = (y % 36 ? 9 : 0); x < 110; x += 18) s += '<path d="M' + x + " " + (y - 7) + " l7 7 l-7 7 l-7 -7z" + '" fill="' + color + '"/>';
    return s + "</g>";
  }

  var EMBLEMAS = {
    volantin: '<path d="M50 36 L70 58 L50 84 L30 58 Z" fill="#C8312B"' + E + '/><path d="M50 36 L50 84 M30 58 L70 58" stroke="' + T + '" stroke-width="2"/><path d="M50 36 L70 58 L50 58Z" fill="#F4C430"/><path d="M30 58 L50 84 L50 58Z" fill="#2F6690"/>' +
      '<path d="M50 84 C46 90 54 92 50 98" stroke="' + T + '" stroke-width="2" fill="none"/><path d="M47 90 l6 -2 M47 95 l6 -2" stroke="#C8312B" stroke-width="3"/>',
    trompo: '<path d="M50 88 L38 60 C38 48 62 48 62 60 Z" fill="#C2552D"' + E + '/><path d="M40 56 C46 60 54 60 60 56 M39 62 C46 66 54 66 61 62" stroke="#F4C430" stroke-width="3" fill="none"/><rect x="47" y="40" width="6" height="10" rx="2" fill="#8C5A34"' + E + '/><path d="M50 88 L50 94" stroke="' + T + '" stroke-width="3"/><path d="M24 70 q6 -4 10 0 M66 70 q6 -4 10 0" stroke="' + T + '" stroke-width="2" fill="none"/>',
    copihue: '<path d="M50 36 C48 40 51 42 50 46" fill="none" stroke="#3E6B2E" stroke-width="3"/><path d="M51 40 C58 36 64 39 66 44 C60 46 55 44 51 40Z" fill="#4F8A3C"' + E + '/><path d="M50 45 C40 46 36 58 35 72 C34 78 40 82 42 79 C44 83 48 84 50 80 C52 84 56 83 58 79 C60 82 66 78 65 72 C64 58 60 46 50 45Z" fill="#C8312B"' + E + '/><path d="M42 54 C40 60 39 66 39 72" stroke="#FFF8E6" stroke-width="2.4" fill="none" opacity=".7"/>',
    emboque: '<path d="M44 54 C44 46 56 46 56 54 L54 64 L46 64 Z" fill="#E9C46A"' + E + '/><rect x="47" y="64" width="6" height="26" rx="2" fill="#8C5A34"' + E + '/><path d="M53 70 C66 72 72 60 66 48" stroke="' + T + '" stroke-width="1.6" fill="none"/><circle cx="66" cy="44" r="6" fill="#C8312B"' + E + "/>",
    chupalla: '<ellipse cx="50" cy="72" rx="28" ry="7" fill="url(#paja)"' + E + '/><path d="M34 72 C34 60 36 50 40 46 C46 44 54 44 60 46 C64 50 66 60 66 72 Z" fill="url(#paja)"' + E + '/><path d="M34 64 C44 68 56 68 66 64 L66 70 C56 74 44 74 34 70Z" fill="#C8312B"/><path d="M34 67 C44 71 56 71 66 67" stroke="#2F6690" stroke-width="1.6" fill="none"/>',
    greda: '<path d="M42 40 H58 L56 48 C66 52 70 62 68 72 C66 82 58 88 50 88 C42 88 34 82 32 72 C30 62 34 52 44 48 Z" fill="#B9472A"' + E + '/><path d="M36 62 C44 66 56 66 64 62" stroke="#F4C430" stroke-width="2.5" fill="none"/><path d="M40 72 l4 4 l4 -4 l4 4 l4 -4 l4 4" stroke="#FFF8E6" stroke-width="2" fill="none"/>',
    empanada: '<path d="M24 70 C26 50 74 50 76 70 Z" fill="#E0A23A"' + E + '/><path d="M26 70 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0" fill="#D98A22"' + E + '/><path d="M36 58 q14 -8 28 0" stroke="#FFF3B0" stroke-width="3" fill="none" opacity=".7"/><path d="M50 40 q4 -4 0 -8 M58 42 q4 -4 0 -8" stroke="#9AA3A8" stroke-width="2" fill="none"/>',
    cueca: '<path d="M34 44 C46 40 60 48 66 44 C70 56 64 70 68 82 C58 86 44 80 34 84 C38 70 30 56 34 44Z" fill="#FFFDF5"' + E + '/><path d="M40 52 C48 50 56 54 60 52 M40 62 C48 60 56 64 60 62 M40 72 C48 70 56 74 60 72" stroke="#C9D1D6" stroke-width="2" fill="none"/><path d="M66 44 l6 -6" stroke="' + T + '" stroke-width="2"/>'
  };
  var REVERSOS = [
    { clave: "volantin", nombre: "VOLANTÍN", fondo: "#2F6690", patron: rayas("#7FB3D5") },
    { clave: "trompo", nombre: "TROMPO", fondo: "#C8312B", patron: puntos("#F4C430") },
    { clave: "copihue", nombre: "COPIHUE", fondo: "#4F8A3C", patron: rombos("#8DBF5A") },
    { clave: "emboque", nombre: "EMBOQUE", fondo: "#D99A2B", patron: rayas("#FFF3B0", -35) },
    { clave: "chupalla", nombre: "CHUPALLA", fondo: "#C2552D", patron: rombos("#E9C46A") },
    { clave: "greda", nombre: "GREDA DE POMAIRE", fondo: "#7A4E9C", patron: puntos("#E98A7A") },
    { clave: "empanada", nombre: "EMPANADA", fondo: "#E9C46A", patron: rayas("#C2552D", 60) },
    { clave: "cueca", nombre: "PAÑUELO CUEQUERO", fondo: "#1F3F66", patron: puntos("#FFF8E6") }
  ];
  REVERSOS.forEach(function (r) { r.svg = marco(r.fondo, r.patron, EMBLEMAS[r.clave], r.nombre); });

  /* ---------- Mesas de madera ---------- */
  var MESAS = [
    { clave: "roble", nombre: "Mesa de roble" },
    { clave: "rauli", nombre: "Mesa de raulí" },
    { clave: "nogal", nombre: "Mesa de nogal" },
    { clave: "pintada", nombre: "Mesa pintada de cocina" },
    { clave: "camino", nombre: "Mesa con camino de chamanto" }
  ];

  /* ---------- Objetos decorativos sobre la mesa ---------- */
  var OBJETOS = {
    taza: '<svg viewBox="0 0 70 60"><g filter="url(#trazo1)"><ellipse cx="34" cy="50" rx="30" ry="8" fill="#FFF8E6"' + E + '/><path d="M14 18 H54 L50 46 C48 50 20 50 18 46 Z" fill="#2F6690"' + E + '/><path d="M54 24 C66 24 66 40 52 40" fill="none"' + E + '/><ellipse cx="34" cy="18" rx="20" ry="5" fill="#8C5A34"' + E + '/><path d="M28 10 q4 -5 0 -10 M38 10 q4 -5 0 -10" stroke="#FFF" stroke-width="2.5" fill="none" opacity=".8"/></g></svg>',
    sopaipillas: '<svg viewBox="0 0 80 50"><g filter="url(#trazo1)"><ellipse cx="40" cy="34" rx="36" ry="12" fill="#FFF8E6"' + E + '/><ellipse cx="30" cy="28" rx="16" ry="8" fill="#E0A23A"' + E + '/><ellipse cx="50" cy="26" rx="16" ry="8" fill="#D99A2B"' + E + '/><circle cx="26" cy="27" r="1.6" fill="' + T + '"/><circle cx="54" cy="25" r="1.6" fill="' + T + '"/></g></svg>',
    trompo: '<svg viewBox="0 0 50 60"><g filter="url(#trazo1)"><path d="M25 56 L12 26 C12 12 38 12 38 26 Z" fill="#C2552D"' + E + '/><path d="M14 22 C20 26 30 26 36 22" stroke="#F4C430" stroke-width="3" fill="none"/><rect x="22" y="4" width="6" height="10" rx="2" fill="#8C5A34"' + E + "/></g></svg>",
    cuaderno: '<svg viewBox="0 0 80 60"><g filter="url(#trazo1)" transform="rotate(-8 40 30)"><rect x="8" y="6" width="60" height="46" rx="3" fill="#FFF8E6"' + E + '/><path d="M16 18 H60 M16 26 H60 M16 34 H52 M16 42 H58" stroke="#7FB3D5" stroke-width="1.6"/><path d="M14 6 V52" stroke="#C8312B" stroke-width="1.6"/><path d="M62 50 L78 22 L82 25 L66 53 Z" fill="#F4C430"' + E + "/></g></svg>",
    canela: '<svg viewBox="0 0 60 60"><g filter="url(#trazo1)"><path d="M10 40 C10 24 50 24 50 40 L46 52 H14 Z" fill="#9AA3A8"' + E + '/><path d="M18 36 C26 32 36 32 44 36" stroke="#FFF" stroke-width="2" fill="none" opacity=".7"/><circle cx="24" cy="30" r="5" fill="#C8312B"' + E + '/><circle cx="36" cy="29" r="5" fill="#4F8A3C"' + E + "/></g></svg>",
    volantin: '<svg viewBox="0 0 60 70"><g filter="url(#trazo1)"><path d="M30 4 L50 28 L30 52 L10 28 Z" fill="#F4C430"' + E + '/><path d="M30 4 V52 M10 28 H50" stroke="' + T + '" stroke-width="2"/><path d="M30 4 L50 28 L30 28Z" fill="#C8312B"/><path d="M30 52 C24 58 36 62 30 68" stroke="' + T + '" stroke-width="2" fill="none"/></g></svg>'
  };

  DDH.Mesa = {
    reversos: REVERSOS,
    mesas: MESAS,
    objetos: OBJETOS,
    claveObjetos: Object.keys(OBJETOS)
  };
})();
