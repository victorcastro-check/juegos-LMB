/* =========================================================
   Del dicho al hecho · arte/personajes.js
   Generador de personajes secundarios combinables:
   cuerpo, piel, peinado, sombrero, ropa, accesorio, expresión
   y pose de brazos. Incluye un elenco fijo con nombres.

     DDH.Personajes.svg(rasgos)          -> cadena SVG
     DDH.Personajes.elenco               -> presets con nombre
     DDH.Personajes.aleatorio(azar, op)  -> rasgos al azar
     DDH.Personajes.variar(preset, azar) -> preset con variaciones
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var T = "#1E140D";

  var PIELES = ["#F6D2B4", "#F2C29B", "#E3A97F", "#C98B62", "#A86E4A"];
  var PELOS = ["#2B1B12", "#5A3720", "#8C5A2B", "#C98B3B", "#D9D4CB", "#9B9690", "#7A2E1C"];
  var ROPA = ["#C2552D", "#2F6690", "#4F8A3C", "#D99A2B", "#C8312B", "#7A4E9C", "#E07A4F", "#3E7C8C", "#F4C430", "#8C5A34"];
  var PANTALON = ["#2F4F7F", "#4A3A2A", "#5C5C66", "#3E5E3A", "#1F3F66"];

  function tubo(puntos, ancho, color) {
    var d = "M" + puntos.map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join(" L");
    return '<path d="' + d + '" fill="none" stroke="' + T + '" stroke-width="' + (ancho + 6) + '" stroke-linecap="round" stroke-linejoin="round"/>' +
           '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + ancho + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function manito(x, y, piel, abierta) {
    if (abierta) {
      return '<g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ')">' +
        '<path d="M-5 -2 L-8 -12 M-1 -4 L-1 -15 M3 -4 L5 -14 M6 -1 L10 -9" stroke="' + T + '" stroke-width="7" stroke-linecap="round"/>' +
        '<circle r="8.5" fill="' + T + '"/>' +
        '<path d="M-5 -2 L-8 -12 M-1 -4 L-1 -15 M3 -4 L5 -14 M6 -1 L10 -9" stroke="' + piel + '" stroke-width="3.6" stroke-linecap="round"/>' +
        '<circle r="6.5" fill="' + piel + '"/></g>';
    }
    return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="8" fill="' + piel + '" stroke="' + T + '" stroke-width="3"/>' +
      '<path d="M' + (x - 4).toFixed(1) + " " + (y - 2).toFixed(1) + " q4 -3 8 0" + '" stroke="' + T + '" stroke-width="1.6" fill="none"/>';
  }

  /* ---------- Rostro ---------- */
  function cara(r, cx, cy) {
    var e = r.expresion || "feliz";
    var ox = 15, oy = cy - 2;
    var s = "";
    // ojos
    if (e === "picaro") {
      s += '<path d="M' + (cx - ox - 7) + " " + oy + " q7 -6 14 0" + '" stroke="' + T + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
      s += '<ellipse cx="' + (cx + ox) + '" cy="' + oy + '" rx="7" ry="8.5" fill="#FFFDF5" stroke="' + T + '" stroke-width="2.6"/><circle cx="' + (cx + ox + 1.5) + '" cy="' + (oy + 1) + '" r="3.6" fill="' + T + '"/>';
    } else {
      var ry = e === "sorprendido" ? 10 : 8.5, rp = e === "sorprendido" ? 2.8 : 3.8;
      [cx - ox, cx + ox].forEach(function (x) {
        s += '<ellipse cx="' + x + '" cy="' + oy + '" rx="7.5" ry="' + ry + '" fill="#FFFDF5" stroke="' + T + '" stroke-width="2.6"/>' +
             '<circle cx="' + (x + 1.2) + '" cy="' + (oy + 1) + '" r="' + rp + '" fill="' + T + '"/><circle cx="' + (x + 2.4) + '" cy="' + (oy - 1) + '" r="1.2" fill="#FFF"/>';
      });
      s += '<g class="ps-parpados"><ellipse cx="' + (cx - ox) + '" cy="' + oy + '" rx="9" ry="' + (ry + 1.4) + '" fill="' + r.piel + '" stroke="' + T + '" stroke-width="2.6"/>' +
           '<ellipse cx="' + (cx + ox) + '" cy="' + oy + '" rx="9" ry="' + (ry + 1.4) + '" fill="' + r.piel + '" stroke="' + T + '" stroke-width="2.6"/></g>';
    }
    if (r.lentes) {
      s += '<g fill="#DDEFF7" fill-opacity=".3" stroke="' + T + '" stroke-width="2.6"><rect x="' + (cx - ox - 11) + '" y="' + (oy - 10) + '" width="22" height="19" rx="7"/><rect x="' + (cx + ox - 11) + '" y="' + (oy - 10) + '" width="22" height="19" rx="7"/></g>' +
           '<path d="M' + (cx - 4) + " " + (oy - 2) + " h8" + '" stroke="' + T + '" stroke-width="2.6"/>';
    }
    // cejas
    var cj = {
      feliz: [[-22, -16, -8, -18], [8, -18, 22, -16]],
      neutro: [[-22, -15, -8, -15], [8, -15, 22, -15]],
      enojado: [[-22, -20, -7, -13], [7, -13, 22, -20]],
      preocupado: [[-22, -13, -7, -20], [7, -20, 22, -13]],
      sorprendido: [[-22, -22, -8, -25], [8, -25, 22, -22]],
      picaro: [[-22, -14, -8, -14], [8, -22, 22, -18]]
    }[e] || [[-22, -16, -8, -18], [8, -18, 22, -16]];
    var colCeja = r.pelo === "pelado" ? "#9B9690" : r.colorPelo;
    cj.forEach(function (c) {
      s += '<path d="M' + (cx + c[0]) + " " + (oy + c[1]) + " L" + (cx + c[2]) + " " + (oy + c[3]) + '" stroke="' + T + '" stroke-width="6" stroke-linecap="round"/>' +
           '<path d="M' + (cx + c[0]) + " " + (oy + c[1]) + " L" + (cx + c[2]) + " " + (oy + c[3]) + '" stroke="' + colCeja + '" stroke-width="3" stroke-linecap="round"/>';
    });
    // nariz
    var nz = r.nariz || "redonda";
    if (nz === "larga") s += '<path d="M' + cx + " " + (oy + 2) + " C" + (cx + 14) + " " + (oy + 14) + " " + (cx + 10) + " " + (oy + 20) + " " + (cx - 1) + " " + (oy + 18) + '" fill="' + r.piel + '" stroke="' + T + '" stroke-width="2.8" stroke-linejoin="round"/>';
    else if (nz === "papa") s += '<ellipse cx="' + cx + '" cy="' + (oy + 14) + '" rx="9" ry="7.5" fill="#E58B70" stroke="' + T + '" stroke-width="2.8"/>';
    else s += '<ellipse cx="' + cx + '" cy="' + (oy + 13) + '" rx="5.5" ry="5" fill="' + r.piel + '" stroke="' + T + '" stroke-width="2.6"/><circle cx="' + (cx - 1.6) + '" cy="' + (oy + 11.5) + '" r="1.5" fill="#FFF" opacity=".7"/>';
    // mejillas
    s += '<ellipse cx="' + (cx - 22) + '" cy="' + (oy + 15) + '" rx="7" ry="4.5" fill="#E9735F" opacity=".4"/><ellipse cx="' + (cx + 22) + '" cy="' + (oy + 15) + '" rx="7" ry="4.5" fill="#E9735F" opacity=".4"/>';
    // bigote / barba
    if (r.vello === "bigote") {
      s += '<path d="M' + (cx - 16) + " " + (oy + 24) + " C" + (cx - 10) + " " + (oy + 16) + " " + (cx + 10) + " " + (oy + 16) + " " + (cx + 16) + " " + (oy + 24) + " C" + (cx + 8) + " " + (oy + 21) + " " + (cx - 8) + " " + (oy + 21) + " " + (cx - 16) + " " + (oy + 24) + ' Z" fill="' + r.colorPelo + '" stroke="' + T + '" stroke-width="2.6" stroke-linejoin="round"/>';
    }
    // boca
    var by = oy + 27;
    var bocas = {
      feliz: '<path d="M' + (cx - 10) + " " + by + " Q" + cx + " " + (by + 12) + " " + (cx + 10) + " " + by + ' Z" fill="#7A2A22" stroke="' + T + '" stroke-width="2.6" stroke-linejoin="round"/>',
      neutro: '<path d="M' + (cx - 7) + " " + (by + 3) + " H" + (cx + 7) + '" stroke="' + T + '" stroke-width="3" stroke-linecap="round"/>',
      enojado: '<path d="M' + (cx - 9) + " " + (by + 6) + " Q" + cx + " " + (by - 2) + " " + (cx + 9) + " " + (by + 6) + '" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/>',
      preocupado: '<path d="M' + (cx - 9) + " " + (by + 4) + " q4 -4 9 0 t9 0" + '" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/>',
      sorprendido: '<ellipse cx="' + cx + '" cy="' + (by + 4) + '" rx="5.5" ry="7" fill="#7A2A22" stroke="' + T + '" stroke-width="2.6"/>',
      picaro: '<path d="M' + (cx - 8) + " " + (by + 2) + " Q" + (cx + 2) + " " + (by + 8) + " " + (cx + 11) + " " + (by - 2) + '" stroke="' + T + '" stroke-width="3" fill="none" stroke-linecap="round"/>'
    };
    s += bocas[e] || bocas.feliz;
    if (r.vello === "barba") {
      s += '<path d="M' + (cx - 30) + " " + (oy + 8) + " C" + (cx - 30) + " " + (oy + 46) + " " + (cx + 30) + " " + (oy + 46) + " " + (cx + 30) + " " + (oy + 8) +
           " C" + (cx + 22) + " " + (oy + 22) + " " + (cx + 12) + " " + (oy + 22) + " " + cx + " " + (oy + 20) + " C" + (cx - 12) + " " + (oy + 22) + " " + (cx - 22) + " " + (oy + 22) + " " + (cx - 30) + " " + (oy + 8) + 'Z" fill="' + r.colorPelo + '" stroke="' + T + '" stroke-width="2.8" stroke-linejoin="round"/>' +
           '<ellipse cx="' + cx + '" cy="' + (by + 3) + '" rx="7" ry="4" fill="#7A2A22" stroke="' + T + '" stroke-width="2.4"/>';
    }
    return s;
  }

  /* ---------- Pelo y sombreros ---------- */
  function peloAtras(r, cx, cy) {
    var c = r.colorPelo, s = "";
    if (r.pelo === "largo") s = '<path d="M' + (cx - 40) + " " + (cy - 6) + " C" + (cx - 48) + " " + (cy + 30) + " " + (cx - 46) + " " + (cy + 54) + " " + (cx - 34) + " " + (cy + 60) + " L" + (cx + 34) + " " + (cy + 60) + " C" + (cx + 46) + " " + (cy + 54) + " " + (cx + 48) + " " + (cy + 30) + " " + (cx + 40) + " " + (cy - 6) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3"/>';
    if (r.pelo === "trenzas") {
      [-1, 1].forEach(function (k) {
        var x = cx + k * 36;
        s += '<path d="M' + x + " " + (cy + 6) + " C" + (x + k * 10) + " " + (cy + 30) + " " + (x + k * 4) + " " + (cy + 56) + " " + (x + k * 10) + " " + (cy + 70) + '" stroke="' + T + '" stroke-width="15" stroke-linecap="round" fill="none"/>' +
             '<path d="M' + x + " " + (cy + 6) + " C" + (x + k * 10) + " " + (cy + 30) + " " + (x + k * 4) + " " + (cy + 56) + " " + (x + k * 10) + " " + (cy + 70) + '" stroke="' + c + '" stroke-width="9" stroke-linecap="round" fill="none" stroke-dasharray="7 2"/>' +
             '<circle cx="' + (x + k * 10) + '" cy="' + (cy + 72) + '" r="5" fill="#C8312B" stroke="' + T + '" stroke-width="2.4"/>';
      });
    }
    if (r.pelo === "mono") s = '<circle cx="' + cx + '" cy="' + (cy - 42) + '" r="15" fill="' + c + '" stroke="' + T + '" stroke-width="3"/><path d="M' + (cx - 8) + " " + (cy - 46) + " q8 -6 16 0" + '" stroke="' + T + '" stroke-width="1.8" fill="none"/>';
    if (r.pelo === "crespo") {
      for (var i = 0; i < 9; i++) {
        var a = Math.PI * (1.05 + i * 0.11);
        s += '<circle cx="' + (cx + Math.cos(a) * 40).toFixed(1) + '" cy="' + (cy - 6 + Math.sin(a) * 40).toFixed(1) + '" r="14" fill="' + c + '" stroke="' + T + '" stroke-width="3"/>';
      }
    }
    return s;
  }
  function peloFrente(r, cx, cy) {
    var c = r.colorPelo;
    switch (r.pelo) {
      case "corto": return '<path d="M' + (cx - 37) + " " + (cy - 4) + " C" + (cx - 40) + " " + (cy - 44) + " " + (cx + 40) + " " + (cy - 48) + " " + (cx + 37) + " " + (cy - 4) + " C" + (cx + 30) + " " + (cy - 22) + " " + (cx + 10) + " " + (cy - 26) + " " + (cx - 4) + " " + (cy - 18) + " C" + (cx - 16) + " " + (cy - 26) + " " + (cx - 32) + " " + (cy - 18) + " " + (cx - 37) + " " + (cy - 4) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
      case "chasquilla": return '<path d="M' + (cx - 38) + " " + (cy) + " C" + (cx - 42) + " " + (cy - 46) + " " + (cx + 42) + " " + (cy - 46) + " " + (cx + 38) + " " + cy + " L" + (cx + 30) + " " + (cy - 14) + " L" + (cx + 20) + " " + (cy - 6) + " L" + (cx + 10) + " " + (cy - 16) + " L" + cx + " " + (cy - 8) + " L" + (cx - 12) + " " + (cy - 18) + " L" + (cx - 22) + " " + (cy - 8) + " L" + (cx - 30) + " " + (cy - 16) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
      case "pelado": return '<path d="M' + (cx - 37) + " " + (cy + 4) + " C" + (cx - 40) + " " + (cy - 10) + " " + (cx - 34) + " " + (cy - 18) + " " + (cx - 28) + " " + (cy - 18) + " L" + (cx - 30) + " " + (cy + 6) + 'Z M' + (cx + 37) + " " + (cy + 4) + " C" + (cx + 40) + " " + (cy - 10) + " " + (cx + 34) + " " + (cy - 18) + " " + (cx + 28) + " " + (cy - 18) + " L" + (cx + 30) + " " + (cy + 6) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="2.6"/><path d="M' + (cx - 14) + " " + (cy - 30) + " q8 -6 16 -4" + '" stroke="#FFF" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/>';
      case "crespo": return '<path d="M' + (cx - 36) + " " + (cy - 8) + " q6 -10 12 -2 q4 -10 12 -4 q6 -10 12 -2 q6 -10 12 -2 q6 -8 12 2 q6 -6 10 4" + '" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
      default: // largo, trenzas, moño: partidura al medio
        return '<path d="M' + (cx - 38) + " " + (cy + 4) + " C" + (cx - 44) + " " + (cy - 46) + " " + (cx + 44) + " " + (cy - 46) + " " + (cx + 38) + " " + (cy + 4) + " C" + (cx + 32) + " " + (cy - 20) + " " + (cx + 12) + " " + (cy - 28) + " " + cx + " " + (cy - 30) + " C" + (cx - 12) + " " + (cy - 28) + " " + (cx - 32) + " " + (cy - 20) + " " + (cx - 38) + " " + (cy + 4) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
    }
  }
  function sombrero(r, cx, cy) {
    var c = r.colorSombrero || "#C8312B";
    switch (r.sombrero) {
      case "jockey": return '<path d="M' + (cx - 38) + " " + (cy - 14) + " C" + (cx - 38) + " " + (cy - 52) + " " + (cx + 38) + " " + (cy - 52) + " " + (cx + 38) + " " + (cy - 14) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<path d="M' + (cx + 20) + " " + (cy - 18) + " C" + (cx + 44) + " " + (cy - 24) + " " + (cx + 60) + " " + (cy - 18) + " " + (cx + 62) + " " + (cy - 10) + " C" + (cx + 50) + " " + (cy - 8) + " " + (cx + 30) + " " + (cy - 10) + " " + (cx + 14) + " " + (cy - 12) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>' +
        '<circle cx="' + cx + '" cy="' + (cy - 44) + '" r="3.5" fill="' + T + '"/><path d="M' + (cx - 26) + " " + (cy - 34) + " q10 -10 22 -10" + '" stroke="#FFF" stroke-width="3" fill="none" opacity=".5" stroke-linecap="round"/>';
      case "gorro": return '<path d="M' + (cx - 38) + " " + (cy - 10) + " C" + (cx - 40) + " " + (cy - 56) + " " + (cx + 40) + " " + (cy - 56) + " " + (cx + 38) + " " + (cy - 10) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>' +
        '<rect x="' + (cx - 40) + '" y="' + (cy - 20) + '" width="80" height="14" rx="6" fill="#FFF8E6" stroke="' + T + '" stroke-width="3"/>' +
        '<path d="M' + (cx - 34) + " " + (cy - 13) + " h68" + '" stroke="' + c + '" stroke-width="3" stroke-dasharray="4 4"/>' +
        '<circle cx="' + cx + '" cy="' + (cy - 54) + '" r="9" fill="#FFF8E6" stroke="' + T + '" stroke-width="3"/>';
      case "panuelo": return '<path d="M' + (cx - 40) + " " + (cy - 2) + " C" + (cx - 44) + " " + (cy - 54) + " " + (cx + 44) + " " + (cy - 54) + " " + (cx + 40) + " " + (cy - 2) + " C" + (cx + 28) + " " + (cy - 20) + " " + (cx - 28) + " " + (cy - 20) + " " + (cx - 40) + " " + (cy - 2) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        '<g fill="#FFF8E6"><circle cx="' + (cx - 18) + '" cy="' + (cy - 30) + '" r="3"/><circle cx="' + (cx + 4) + '" cy="' + (cy - 38) + '" r="3"/><circle cx="' + (cx + 22) + '" cy="' + (cy - 26) + '" r="3"/><circle cx="' + (cx - 4) + '" cy="' + (cy - 24) + '" r="2.4"/></g>' +
        '<path d="M' + (cx + 38) + " " + (cy - 6) + " l14 6 l-6 10 Z" + '" fill="' + c + '" stroke="' + T + '" stroke-width="2.6" stroke-linejoin="round"/>';
      case "boina": return '<ellipse cx="' + (cx - 2) + '" cy="' + (cy - 30) + '" rx="44" ry="16" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/><path d="M' + (cx - 2) + " " + (cy - 46) + " v-6" + '" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/><path d="M' + (cx - 30) + " " + (cy - 34) + " q14 -8 30 -8" + '" stroke="#FFF" stroke-width="2.5" fill="none" opacity=".35"/>';
      case "casco": return '<path d="M' + (cx - 40) + " " + (cy - 14) + " C" + (cx - 40) + " " + (cy - 58) + " " + (cx + 40) + " " + (cy - 58) + " " + (cx + 40) + " " + (cy - 14) + 'Z" fill="#F4C430" stroke="' + T + '" stroke-width="3.2"/><rect x="' + (cx - 48) + '" y="' + (cy - 18) + '" width="96" height="9" rx="4" fill="#F4C430" stroke="' + T + '" stroke-width="3"/><path d="M' + cx + " " + (cy - 52) + " V" + (cy - 18) + '" stroke="' + T + '" stroke-width="3"/>';
      default: return "";
    }
  }

  /* ---------- Ropa ---------- */
  function torso(r, cx, top, alto, ancho) {
    var l = cx - ancho / 2, d = cx + ancho / 2, b = top + alto;
    var panza = r.cuerpo === "gordo" ? 10 : 2;
    var forma = "M" + (l + 6) + " " + top + " L" + (d - 6) + " " + top + " C" + (d + 4) + " " + (top + 8) + " " + (d + panza) + " " + (top + alto * 0.6) + " " + (d + 2) + " " + b +
      " L" + (l - 2) + " " + b + " C" + (l - panza) + " " + (top + alto * 0.6) + " " + (l - 4) + " " + (top + 8) + " " + (l + 6) + " " + top + "Z";
    var s = "", c = r.colorRopa;
    switch (r.ropa) {
      case "uniforme":
        s += '<path d="' + forma + '" fill="#FFFDF5" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (l - 1) + " " + (top + 6) + " L" + (cx - 9) + " " + (top + 4) + " L" + (cx - 2) + " " + b + " L" + (l - 2) + " " + b + 'Z" fill="#1F3F66" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<path d="M' + (d + 1) + " " + (top + 6) + " L" + (cx + 9) + " " + (top + 4) + " L" + (cx + 2) + " " + b + " L" + (d + 2) + " " + b + 'Z" fill="#1F3F66" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<path d="M' + cx + " " + (top + 2) + " l-5 6 l3 26 l2 4 l2 -4 l3 -26 Z" + '" fill="#C8312B" stroke="' + T + '" stroke-width="2.4" stroke-linejoin="round"/>';
        s += '<circle cx="' + (l + 10) + '" cy="' + (top + 20) + '" r="5" fill="#F4C430" stroke="' + T + '" stroke-width="2"/>';
        break;
      case "delantal":
        s += '<path d="' + forma + '" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (l + 8) + " " + (top + 14) + " L" + (d - 8) + " " + (top + 14) + " L" + (d + 4) + " " + (b + 26) + " L" + (l - 4) + " " + (b + 26) + 'Z" fill="#FFF8E6" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<path d="M' + (l + 8) + " " + (top + 14) + " L" + (l + 14) + " " + top + " M" + (d - 8) + " " + (top + 14) + " L" + (d - 14) + " " + top + '" stroke="' + T + '" stroke-width="3"/>';
        s += '<rect x="' + (cx - 12) + '" y="' + (b + 2) + '" width="24" height="14" rx="2" fill="#7FB3D5" stroke="' + T + '" stroke-width="2.4"/>';
        s += '<path d="M' + (l - 4) + " " + (b + 22) + " L" + (d + 4) + " " + (b + 22) + '" stroke="#C8312B" stroke-width="3" stroke-dasharray="5 4"/>';
        break;
      case "vestido":
        s += '<path d="' + forma + '" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (l - 2) + " " + (b - 4) + " L" + (d + 2) + " " + (b - 4) + " L" + (d + 16) + " " + (b + 34) + " L" + (l - 16) + " " + (b + 34) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>';
        s += '<path d="M' + (l - 16) + " " + (b + 34) + " L" + (d + 16) + " " + (b + 34) + " L" + (d + 2) + " " + (b - 4) + " L" + (l - 2) + " " + (b - 4) + 'Z" fill="url(#pt-blanco)" opacity=".7"/>';
        s += '<path d="M' + (cx - 12) + " " + top + " Q" + cx + " " + (top + 12) + " " + (cx + 12) + " " + top + '" fill="#FFF8E6" stroke="' + T + '" stroke-width="2.6"/>';
        break;
      case "overol":
        s += '<path d="' + forma + '" fill="#E9E2D0" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (cx - 16) + " " + (top + 14) + " L" + (cx + 16) + " " + (top + 14) + " L" + (d + 2) + " " + b + " L" + (l - 2) + " " + b + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
        s += '<path d="M' + (cx - 14) + " " + (top + 14) + " L" + (l + 8) + " " + top + " M" + (cx + 14) + " " + (top + 14) + " L" + (d - 8) + " " + top + '" stroke="' + c + '" stroke-width="6"/><circle cx="' + (cx - 11) + '" cy="' + (top + 18) + '" r="3" fill="#F4C430" stroke="' + T + '" stroke-width="1.6"/><circle cx="' + (cx + 11) + '" cy="' + (top + 18) + '" r="3" fill="#F4C430" stroke="' + T + '" stroke-width="1.6"/>';
        break;
      case "poleron":
        s += '<path d="M' + (cx - 22) + " " + (top - 4) + " C" + (cx - 28) + " " + (top - 18) + " " + (cx + 28) + " " + (top - 18) + " " + (cx + 22) + " " + (top - 4) + 'Z" fill="' + c + '" stroke="' + T + '" stroke-width="3"/>';
        s += '<path d="' + forma + '" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (cx - 16) + " " + (b - 18) + " h32 l4 14 h-40 Z" + '" fill="none" stroke="' + T + '" stroke-width="2.4"/><path d="M' + (cx - 5) + " " + top + " v14 M" + (cx + 5) + " " + top + " v14" + '" stroke="#FFF8E6" stroke-width="2.4"/>';
        break;
      case "chaleco":
        s += '<path d="' + forma + '" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>';
        for (var k = 1; k <= 3; k++) s += '<path d="M' + (l + 2) + " " + (b - k * 5) + " H" + (d - 2) + '" stroke="' + T + '" stroke-width="1.4" opacity=".45"/>';
        s += '<path d="M' + (cx - 12) + " " + top + " L" + cx + " " + (top + 16) + " L" + (cx + 12) + " " + top + '" fill="#FFF8E6" stroke="' + T + '" stroke-width="2.6" stroke-linejoin="round"/>';
        s += '<path d="M' + (l + 6) + " " + (top + 14) + " q8 6 4 22" + '" stroke="' + T + '" stroke-width="1.6" fill="none" opacity=".5"/>';
        break;
      default: // polera / camisa
        s += '<path d="' + forma + '" fill="' + c + '" stroke="' + T + '" stroke-width="3.2"/>';
        s += '<path d="M' + (cx - 11) + " " + top + " Q" + cx + " " + (top + 11) + " " + (cx + 11) + " " + top + '" fill="none" stroke="' + T + '" stroke-width="2.6"/>';
        if (r.estampado) s += '<circle cx="' + cx + '" cy="' + (top + alto * 0.48) + '" r="' + Math.min(10, ancho / 5) + '" fill="#FFF8E6" stroke="' + T + '" stroke-width="2.4"/><path d="M' + (cx - 4) + " " + (top + alto * 0.48) + " l3 3 l6 -7" + '" stroke="' + c + '" stroke-width="2.6" fill="none"/>';
    }
    // sombra de trama en el costado derecho
    s += '<path d="M' + (d - ancho * 0.3) + " " + (top + 2) + " L" + (d - 5) + " " + top + " C" + (d + 4) + " " + (top + 8) + " " + (d + panza) + " " + (top + alto * 0.6) + " " + (d + 2) + " " + b + " L" + (d - ancho * 0.25) + " " + b + 'Z" fill="url(#pt-tinta)" opacity=".16"/>';
    return s;
  }

  /* ---------- Accesorios ---------- */
  function accesorio(r, x, y) {
    switch (r.accesorio) {
      case "bolsa": return '<g transform="translate(' + x + " " + (y + 6) + ')"><path d="M-6 -6 C-6 -16 6 -16 6 -6" stroke="' + T + '" stroke-width="3" fill="none"/>' +
        '<path d="M-16 -4 H16 L13 30 H-13 Z" fill="#E9C46A" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/><path d="M-12 4 L12 26 M12 4 L-12 26 M-14 14 H14" stroke="' + T + '" stroke-width="1.4" opacity=".6"/>' +
        '<circle cx="-6" cy="-6" r="6" fill="#C8312B" stroke="' + T + '" stroke-width="2.4"/><path d="M4 -14 l6 -6 M6 -8 c6 -8 10 -6 8 2" stroke="#4F8A3C" stroke-width="3" fill="none"/><ellipse cx="6" cy="-6" rx="5" ry="7" fill="#7AA23A" stroke="' + T + '" stroke-width="2.4"/></g>';
      case "canasta": return '<g transform="translate(' + x + " " + (y + 4) + ')"><path d="M-16 -2 C-16 -22 16 -22 16 -2" stroke="#8C5A34" stroke-width="5" fill="none"/><path d="M-16 -2 C-16 -22 16 -22 16 -2" stroke="' + T + '" stroke-width="1.6" fill="none"/>' +
        '<ellipse cx="-6" cy="-4" rx="9" ry="6" fill="#E0A23A" stroke="' + T + '" stroke-width="2.4"/><ellipse cx="7" cy="-5" rx="9" ry="6" fill="#D99A2B" stroke="' + T + '" stroke-width="2.4"/>' +
        '<path d="M-20 -2 H20 L15 20 H-15 Z" fill="#C99A3A" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/><path d="M-18 6 H18 M-16 13 H16" stroke="' + T + '" stroke-width="1.6"/><path d="M-10 -2 L-8 20 M0 -2 V20 M10 -2 L8 20" stroke="' + T + '" stroke-width="1.2" opacity=".6"/></g>';
      case "mochila": return "";
      case "diario": return '<g transform="translate(' + x + " " + y + ') rotate(-12)"><rect x="-16" y="-20" width="30" height="38" fill="#FFF8E6" stroke="' + T + '" stroke-width="2.8"/><path d="M-12 -14 H10 M-12 -8 H10 M-12 -2 H2 M-12 4 H10 M-12 10 H6" stroke="' + T + '" stroke-width="1.8"/></g>';
      case "pelota": return '<g transform="translate(' + (x + 2) + " " + (y + 12) + ')"><circle r="13" fill="#FFF8E6" stroke="' + T + '" stroke-width="3"/><path d="M0 -6 L6 -2 L4 5 L-4 5 L-6 -2 Z" fill="' + T + '"/><path d="M0 -6 V-13 M6 -2 L12 -4 M4 5 L8 10 M-4 5 L-8 10 M-6 -2 L-12 -4" stroke="' + T + '" stroke-width="1.6"/></g>';
      case "tetera": return '<g transform="translate(' + x + " " + (y + 8) + ')"><path d="M12 -4 C22 -6 24 -14 26 -18" stroke="' + T + '" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M12 -4 C22 -6 24 -14 26 -18" stroke="#9AA3A8" stroke-width="2" fill="none"/>' +
        '<path d="M-14 -8 C-14 -24 14 -24 14 -8 C16 4 10 12 0 12 C-10 12 -16 4 -14 -8Z" fill="#9AA3A8" stroke="' + T + '" stroke-width="3"/><path d="M-6 -22 C-6 -28 6 -28 6 -22" stroke="' + T + '" stroke-width="3" fill="none"/><path d="M-8 -12 q2 -6 8 -8" stroke="#FFF" stroke-width="2.4" fill="none" opacity=".7"/></g>';
      case "cartera": return '<g transform="translate(' + x + " " + (y + 8) + ')"><path d="M-8 -4 C-8 -14 8 -14 8 -4" stroke="' + T + '" stroke-width="3" fill="none"/><rect x="-14" y="-4" width="28" height="20" rx="5" fill="#7A4E9C" stroke="' + T + '" stroke-width="3"/><circle cx="0" cy="3" r="2.6" fill="#F4C430" stroke="' + T + '" stroke-width="1.4"/></g>';
      default: return "";
    }
  }

  /* ---------- Ensamblaje del personaje ---------- */
  var MEDIDAS = {
    flaco: { ancho: 46, torso: 66, piernas: 66 },
    medio: { ancho: 58, torso: 60, piernas: 56 },
    gordo: { ancho: 80, torso: 64, piernas: 44 },
    nino:  { ancho: 46, torso: 44, piernas: 34 }
  };

  function svg(r, op) {
    op = op || {};
    var m = MEDIDAS[r.cuerpo] || MEDIDAS.medio;
    var cx = 80, piso = 262;
    var piesY = piso - 6;
    var cadera = piesY - m.piernas;
    var top = cadera - m.torso;
    var cy = top - 4 - 36;
    var l = cx - m.ancho / 2, d = cx + m.ancho / 2;
    var piel = r.piel, s = "";
    var falda = r.ropa === "vestido";

    // Brazos según pose
    var hI = [l + 5, top + 8], hD = [d - 5, top + 8];
    var bi, bd, mi, md, abI = false, abD = false;
    var pose = r.brazos || "abajo";
    if (pose === "saludo") { bi = [l - 10, top + 34]; mi = [l - 4, top + 58]; bd = [d + 16, top - 4]; md = [d + 18, top - 30]; abD = true; }
    else if (pose === "jarra") { bi = [l - 18, top + 24]; mi = [l - 2, top + 44]; bd = [d + 18, top + 24]; md = [d + 2, top + 44]; }
    else if (pose === "carga") { bi = [l - 10, top + 34]; mi = [l - 4, top + 58]; bd = [d + 14, top + 30]; md = [d + 22, top + 52]; }
    else if (pose === "alza") { bi = [l - 16, top - 6]; mi = [l - 18, top - 34]; bd = [d + 16, top - 6]; md = [d + 18, top - 34]; abI = abD = true; }
    else if (pose === "explica") { bi = [l - 10, top + 34]; mi = [l - 4, top + 58]; bd = [d + 22, top + 20]; md = [d + 30, top + 2]; abD = true; }
    else { bi = [l - 8, top + 34]; mi = [l - 2, top + 60]; bd = [d + 8, top + 34]; md = [d + 2, top + 60]; }
    var manga = r.ropa === "uniforme" ? "#1F3F66" : r.ropa === "overol" ? "#E9E2D0" : r.ropa === "delantal" ? r.colorRopa : r.colorRopa;

    s += '<ellipse cx="' + cx + '" cy="' + (piso - 2) + '" rx="' + (m.ancho * 0.75 + 8) + '" ry="6" fill="' + T + '" opacity=".22"/>';
    s += '<g class="ps-cuerpo">';
    s += '<g class="ps-pelo-atras">' + peloAtras(r, cx, cy) + "</g>";
    // mochila detrás
    if (r.accesorio === "mochila") s += '<rect x="' + (l - 10) + '" y="' + (top + 4) + '" width="' + (m.ancho + 20) + '" height="' + (m.torso - 4) + '" rx="12" fill="' + (r.colorAcc || "#C8312B") + '" stroke="' + T + '" stroke-width="3"/>';
    // piernas
    var colPierna = falda ? piel : r.colorPantalon;
    var anchoPierna = falda ? 9 : r.cuerpo === "gordo" ? 19 : 15;
    s += tubo([[cx - 11, cadera - 2], [cx - 12, piesY - 4]], anchoPierna, colPierna) + tubo([[cx + 11, cadera - 2], [cx + 12, piesY - 4]], anchoPierna, colPierna);
    if (r.falda && !falda) s += "";
    // zapatos
    var z = r.colorZapato || "#5A341C";
    s += '<path d="M' + (cx - 28) + " " + piso + " C" + (cx - 28) + " " + (piesY - 8) + " " + (cx - 18) + " " + (piesY - 10) + " " + (cx - 6) + " " + (piesY - 8) + " L" + (cx - 4) + " " + piso + 'Z" fill="' + z + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
    s += '<path d="M' + (cx + 28) + " " + piso + " C" + (cx + 28) + " " + (piesY - 8) + " " + (cx + 18) + " " + (piesY - 10) + " " + (cx + 6) + " " + (piesY - 8) + " L" + (cx + 4) + " " + piso + 'Z" fill="' + z + '" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>';
    // brazos detrás del torso (mangas)
    s += tubo([hI, bi, mi], 12, manga) + tubo([hD, bd, md], 12, manga);
    // torso
    s += torso(r, cx, top, m.torso, m.ancho);
    // tirantes de mochila
    if (r.accesorio === "mochila") s += '<path d="M' + (l + 6) + " " + top + " L" + (l + 4) + " " + (top + m.torso - 10) + " M" + (d - 6) + " " + top + " L" + (d - 4) + " " + (top + m.torso - 10) + '" stroke="' + T + '" stroke-width="6"/><path d="M' + (l + 6) + " " + top + " L" + (l + 4) + " " + (top + m.torso - 10) + " M" + (d - 6) + " " + top + " L" + (d - 4) + " " + (top + m.torso - 10) + '" stroke="' + (r.colorAcc || "#C8312B") + '" stroke-width="3"/>';
    // manos
    s += manito(mi[0], mi[1], piel, abI) + manito(md[0], md[1], piel, abD);
    if (pose === "carga" || (pose === "abajo" && r.accesorio && r.accesorio !== "mochila")) s += accesorio(r, md[0], md[1]);
    // cuello
    s += '<rect x="' + (cx - 8) + '" y="' + (top - 8) + '" width="16" height="12" fill="' + piel + '" stroke="' + T + '" stroke-width="2.6"/>';
    // cabeza
    s += '<g class="ps-cabeza">';
    s += '<ellipse cx="' + (cx - 36) + '" cy="' + (cy + 4) + '" rx="7" ry="10" fill="' + piel + '" stroke="' + T + '" stroke-width="2.8"/><ellipse cx="' + (cx + 36) + '" cy="' + (cy + 4) + '" rx="7" ry="10" fill="' + piel + '" stroke="' + T + '" stroke-width="2.8"/>';
    s += '<path d="M' + cx + " " + (cy - 38) + " C" + (cx + 28) + " " + (cy - 38) + " " + (cx + 38) + " " + (cy - 18) + " " + (cx + 37) + " " + (cy + 6) + " C" + (cx + 36) + " " + (cy + 30) + " " + (cx + 20) + " " + (cy + 40) + " " + cx + " " + (cy + 40) + " C" + (cx - 20) + " " + (cy + 40) + " " + (cx - 36) + " " + (cy + 30) + " " + (cx - 37) + " " + (cy + 6) + " C" + (cx - 38) + " " + (cy - 18) + " " + (cx - 28) + " " + (cy - 38) + " " + cx + " " + (cy - 38) + 'Z" fill="' + piel + '" stroke="' + T + '" stroke-width="3.2"/>';
    s += '<path d="M' + (cx + 20) + " " + (cy - 30) + " C" + (cx + 36) + " " + (cy - 14) + " " + (cx + 38) + " " + (cy + 18) + " " + (cx + 18) + " " + (cy + 36) + " C" + (cx + 30) + " " + (cy + 16) + " " + (cx + 30) + " " + (cy - 10) + " " + (cx + 20) + " " + (cy - 30) + 'Z" fill="url(#pt-fino)" opacity=".14"/>';
    s += cara(r, cx, cy);
    s += peloFrente(r, cx, cy);
    s += sombrero(r, cx, cy);
    s += "</g></g>";

    var ritmo = (3 + ((r.semilla || 1) % 7) * 0.25).toFixed(2) + "s";
    var desf = "-" + (((r.semilla || 1) % 11) * 0.37).toFixed(2) + "s";
    var voltear = op.voltear ? ' transform="translate(160 0) scale(-1 1)"' : "";
    return '<svg class="personaje' + (op.clase ? " " + op.clase : "") + '" viewBox="-20 -30 200 300" style="--ritmo:' + ritmo + ";--desfase:" + desf + '" role="img" aria-label="' + DDH.esc(r.nombre || "Personaje") + '">' +
      '<g filter="url(#trazo1)"' + voltear + ">" + s + "</g></svg>";
  }

  /* ---------- Elenco fijo ---------- */
  var ELENCO = [
    { id: "juanita", nombre: "La señora Juanita", rol: "feriante", cuerpo: "gordo", piel: PIELES[2], pelo: "mono", colorPelo: "#2B1B12", sombrero: "panuelo", colorSombrero: "#C8312B", ropa: "delantal", colorRopa: "#4F8A3C", colorPantalon: "#5C5C66", accesorio: "canasta", brazos: "carga", expresion: "feliz", nariz: "redonda" },
    { id: "lucho", nombre: "Don Lucho", rol: "micrero", cuerpo: "gordo", piel: PIELES[1], pelo: "pelado", colorPelo: "#5A3720", sombrero: "jockey", colorSombrero: "#2F6690", ropa: "polera", colorRopa: "#7FB3D5", colorPantalon: "#4A3A2A", vello: "bigote", accesorio: null, brazos: "jarra", expresion: "picaro", nariz: "papa" },
    { id: "cote", nombre: "La Coté", rol: "estudiante", cuerpo: "flaco", piel: PIELES[1], pelo: "trenzas", colorPelo: "#5A3720", sombrero: null, ropa: "uniforme", colorRopa: "#1F3F66", colorPantalon: "#1F3F66", accesorio: "mochila", colorAcc: "#C8312B", brazos: "explica", expresion: "feliz", nariz: "redonda", colorZapato: "#1E140D" },
    { id: "benja", nombre: "El Benja", rol: "niño del barrio", cuerpo: "nino", piel: PIELES[3], pelo: "corto", colorPelo: "#2B1B12", sombrero: "jockey", colorSombrero: "#C8312B", ropa: "polera", colorRopa: "#F4C430", estampado: true, colorPantalon: "#2F4F7F", accesorio: "pelota", brazos: "abajo", expresion: "picaro", nariz: "redonda" },
    { id: "chela", nombre: "La tía Chela", rol: "vecina", cuerpo: "medio", piel: PIELES[0], pelo: "crespo", colorPelo: "#7A2E1C", sombrero: null, ropa: "vestido", colorRopa: "#7A4E9C", lentes: true, accesorio: "cartera", brazos: "carga", expresion: "sorprendido", nariz: "larga" },
    { id: "tito", nombre: "Don Tito", rol: "campesino", cuerpo: "flaco", piel: PIELES[2], pelo: "corto", colorPelo: "#9B9690", sombrero: "boina", colorSombrero: "#1F3F66", ropa: "chaleco", colorRopa: "#8C5A34", colorPantalon: "#3E5E3A", vello: "barba", accesorio: null, brazos: "abajo", expresion: "neutro", nariz: "larga" },
    { id: "rosa", nombre: "La abuela Rosa", rol: "abuelita", cuerpo: "medio", piel: PIELES[1], pelo: "mono", colorPelo: "#D9D4CB", sombrero: null, ropa: "chaleco", colorRopa: "#C2552D", colorPantalon: "#5C5C66", lentes: true, accesorio: "tetera", brazos: "carga", expresion: "feliz", nariz: "redonda" },
    { id: "pato", nombre: "El Pato", rol: "compañero de curso", cuerpo: "flaco", piel: PIELES[4], pelo: "chasquilla", colorPelo: "#2B1B12", sombrero: null, ropa: "poleron", colorRopa: "#4F8A3C", colorPantalon: "#1F3F66", accesorio: null, brazos: "jarra", expresion: "preocupado", nariz: "redonda" },
    { id: "nelson", nombre: "Don Nelson", rol: "maestro chasquilla", cuerpo: "medio", piel: PIELES[3], pelo: "corto", colorPelo: "#2B1B12", sombrero: "casco", ropa: "overol", colorRopa: "#2F6690", colorPantalon: "#2F6690", vello: "bigote", accesorio: null, brazos: "explica", expresion: "enojado", nariz: "papa" },
    { id: "ines", nombre: "La profesora Inés", rol: "profesora", cuerpo: "medio", piel: PIELES[1], pelo: "mono", colorPelo: "#5A3720", sombrero: null, ropa: "chaleco", colorRopa: "#3E7C8C", colorPantalon: "#4A3A2A", lentes: true, accesorio: "diario", brazos: "explica", expresion: "feliz", nariz: "redonda" },
    { id: "hugo", nombre: "El profe Hugo", rol: "entrenador", cuerpo: "medio", piel: PIELES[2], pelo: "corto", colorPelo: "#2B1B12", sombrero: "jockey", colorSombrero: "#C8312B", ropa: "poleron", colorRopa: "#2F6690", colorPantalon: "#1F3F66", vello: "bigote", accesorio: null, brazos: "jarra", expresion: "neutro", nariz: "papa" },
    { id: "mari", nombre: "La Mari", rol: "almacenera", cuerpo: "medio", piel: PIELES[2], pelo: "largo", colorPelo: "#2B1B12", sombrero: null, ropa: "delantal", colorRopa: "#E07A4F", colorPantalon: "#4A3A2A", accesorio: "bolsa", brazos: "carga", expresion: "picaro", nariz: "redonda" }
  ];
  ELENCO.forEach(function (p, i) { p.semilla = i * 7 + 3; });

  var NOMBRES_F = ["La Yoli", "Doña Gladys", "La Javi", "La Ignacia", "Doña Eliana", "La Antonia", "La Cata", "Doña Norma"];
  var NOMBRES_M = ["Don Washington", "El Maikol", "El Feña", "Don Segundo", "El Tomi", "El Cristóbal", "Don Hernán", "El Vicho"];

  function aleatorio(az, op) {
    az = az || DDH.azar; op = op || {};
    var fem = op.genero ? op.genero === "f" : az.num() < 0.5;
    var cuerpo = op.cuerpo || az.uno(["flaco", "medio", "gordo", "nino", "medio"]);
    var pelo = fem ? az.uno(["largo", "trenzas", "mono", "crespo", "chasquilla"]) : az.uno(["corto", "crespo", "chasquilla", "pelado", "corto"]);
    var ropa = cuerpo === "nino" ? az.uno(["polera", "poleron", "uniforme"]) : az.uno(fem ? ["polera", "delantal", "vestido", "chaleco", "poleron", "uniforme"] : ["polera", "delantal", "chaleco", "poleron", "overol", "uniforme"]);
    return {
      id: "azar" + az.entero(0, 99999),
      nombre: op.nombre || az.uno(fem ? NOMBRES_F : NOMBRES_M),
      cuerpo: cuerpo,
      piel: az.uno(PIELES),
      pelo: pelo,
      colorPelo: pelo === "pelado" ? "#9B9690" : az.uno(PELOS),
      sombrero: az.num() < 0.45 ? az.uno(["jockey", "gorro", "panuelo", "boina"]) : null,
      colorSombrero: az.uno(ROPA),
      ropa: ropa,
      colorRopa: az.uno(ROPA),
      colorPantalon: az.uno(PANTALON),
      estampado: az.num() < 0.3,
      vello: !fem && cuerpo !== "nino" && az.num() < 0.35 ? az.uno(["bigote", "barba"]) : null,
      lentes: az.num() < 0.25,
      accesorio: az.num() < 0.55 ? az.uno(["bolsa", "canasta", "mochila", "diario", "pelota", "cartera"]) : null,
      colorAcc: az.uno(ROPA),
      brazos: op.brazos || az.uno(["abajo", "jarra", "carga", "explica", "saludo"]),
      expresion: op.expresion || az.uno(["feliz", "neutro", "sorprendido", "preocupado", "picaro", "enojado"]),
      nariz: az.uno(["redonda", "larga", "papa"]),
      semilla: az.entero(1, 999)
    };
  }

  /* Variación de un integrante del elenco: misma identidad, distinta ropa/pose/ánimo */
  function variar(base, az, op) {
    az = az || DDH.azar; op = op || {};
    var r = JSON.parse(JSON.stringify(base));
    if (az.num() < 0.6) r.colorRopa = az.uno(ROPA);
    r.expresion = op.expresion || az.uno(["feliz", "neutro", "sorprendido", "preocupado", "picaro", "enojado"]);
    r.brazos = op.brazos || (r.accesorio && r.accesorio !== "mochila" && az.num() < 0.5 ? "carga" : az.uno(["abajo", "jarra", "explica", "saludo", "alza"]));
    r.semilla = az.entero(1, 999);
    return r;
  }

  DDH.Personajes = {
    svg: svg,
    elenco: ELENCO,
    aleatorio: aleatorio,
    variar: variar,
    buscar: function (id) { return ELENCO.filter(function (p) { return p.id === id; })[0]; }
  };
})();
