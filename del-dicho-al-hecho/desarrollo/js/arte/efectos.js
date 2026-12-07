/* =========================================================
   Del dicho al hecho · arte/efectos.js
   Onomatopeyas, estallidos, rotulación de títulos, íconos de
   interfaz y elementos gráficos de historieta (todo SVG local).
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var T = "#1E140D";

  /* ---------- Estallido (polígono de puntas) ---------- */
  function puntas(cx, cy, rx, ry, n, prof, az) {
    az = az || DDH.azar;
    var p = [];
    for (var i = 0; i < n * 2; i++) {
      var a = (Math.PI * i) / n - Math.PI / 2;
      var ext = i % 2 === 0;
      var k = ext ? 1 + az.entre(-0.08, 0.12) : 1 - prof + az.entre(-0.05, 0.05);
      p.push((cx + Math.cos(a) * rx * k).toFixed(1) + "," + (cy + Math.sin(a) * ry * k).toFixed(1));
    }
    return p.join(" ");
  }
  DDH.puntas = puntas;

  var COMBOS_ONO = [
    { fondo: "#F4C430", letra: "#C8312B" },
    { fondo: "#FFF8E6", letra: "#2F6690" },
    { fondo: "#C8312B", letra: "#F4C430" },
    { fondo: "#8DBF5A", letra: "#FFF8E6" },
    { fondo: "#7FB3D5", letra: "#F4C430" },
    { fondo: "#D99A2B", letra: "#FFF8E6" }
  ];

  /* Onomatopeya ilustrada. opciones: {combo, giro, forma:'estallido'|'nube'} */
  DDH.onomatopeya = function (texto, op) {
    op = op || {};
    var az = op.azar || DDH.azar;
    var c = op.combo || az.uno(COMBOS_ONO);
    var giro = op.giro !== undefined ? op.giro : az.entre(-14, 10);
    var largo = texto.length;
    var tam = largo <= 4 ? 52 : largo <= 6 ? 44 : 36;
    var forma = op.forma === "nube"
      ? '<path d="M38 70 C20 40 60 18 85 34 C100 8 150 10 160 36 C190 22 214 52 196 76 C220 96 190 128 160 114 C146 136 96 136 84 116 C50 132 18 100 38 70 Z" fill="' + c.fondo + '" stroke="' + T + '" stroke-width="5" stroke-linejoin="round"/>'
      : '<polygon points="' + puntas(110, 72, 104, 66, op.n || 14, 0.3, az) + '" fill="' + c.fondo + '" stroke="' + T + '" stroke-width="5" stroke-linejoin="round"/>' +
        '<polygon points="' + puntas(110, 72, 104, 66, op.n || 14, 0.3, az) + '" fill="url(#pt-tinta)" opacity=".12"/>';
    return '<svg class="onomatopeya" viewBox="0 0 220 144" role="img" aria-label="' + DDH.esc(texto) + '">' +
      '<g transform="rotate(' + giro.toFixed(1) + ' 110 72)" filter="url(#trazo1)">' + forma +
      '<text x="114" y="' + (76 + tam * 0.36) + '" text-anchor="middle" font-family="Titular, Arial Black, sans-serif" font-size="' + tam + '" fill="' + T + '" transform="skewX(-8)">' + DDH.esc(texto) + '</text>' +
      '<text x="110" y="' + (72 + tam * 0.36) + '" text-anchor="middle" font-family="Titular, Arial Black, sans-serif" font-size="' + tam + '" fill="' + c.letra + '" stroke="' + T + '" stroke-width="3" paint-order="stroke" transform="skewX(-8)">' + DDH.esc(texto) + '</text>' +
      '</g></svg>';
  };

  /* Lanza una onomatopeya animada sobre un contenedor */
  DDH.lanzarOnomatopeya = function (contenedor, texto, op) {
    op = op || {};
    var d = DDH.el("div", { class: "ono-flotante", html: DDH.onomatopeya(texto, op) });
    d.style.left = (op.x !== undefined ? op.x : 50) + "%";
    d.style.top = (op.y !== undefined ? op.y : 40) + "%";
    if (op.ancho) d.style.width = op.ancho;
    contenedor.appendChild(d);
    setTimeout(function () { d.remove(); }, op.dura || 1300);
    return d;
  };

  /* ---------- Rotulación del título de la revista ---------- */
  DDH.titular = function (lineas, op) {
    op = op || {};
    var relleno = op.relleno || "#F4C430";
    var sombra = op.sombra || "#C8312B";
    var ancho = op.ancho || 600;
    var alto = lineas.length * 92 + 20;
    var s = '<svg class="titular" viewBox="0 0 ' + ancho + " " + alto + '" role="img" aria-label="' + DDH.esc(lineas.join(" ")) + '"><g filter="url(#trazo1)">';
    lineas.forEach(function (l, i) {
      var y = 84 + i * 90;
      var tl = Math.min(ancho - 30, l.length * 46);
      var x = (ancho - tl) / 2;
      var attrs = 'font-family="Titular, Arial Black, sans-serif" font-size="82" textLength="' + tl + '" lengthAdjust="spacingAndGlyphs"';
      s += '<text x="' + (x + 9) + '" y="' + (y + 9) + '" ' + attrs + ' fill="' + T + '" stroke="' + T + '" stroke-width="12" stroke-linejoin="round">' + DDH.esc(l) + "</text>";
      s += '<text x="' + (x + 5) + '" y="' + (y + 5) + '" ' + attrs + ' fill="' + sombra + '" stroke="' + T + '" stroke-width="9" stroke-linejoin="round" paint-order="stroke">' + DDH.esc(l) + "</text>";
      s += '<text x="' + x + '" y="' + y + '" ' + attrs + ' fill="' + relleno + '" stroke="' + T + '" stroke-width="7" stroke-linejoin="round" paint-order="stroke">' + DDH.esc(l) + "</text>";
      s += '<text x="' + x + '" y="' + y + '" ' + attrs + ' fill="url(#pt-blanco)" opacity=".55" style="clip-path: inset(0 0 55% 0)">' + DDH.esc(l) + "</text>";
    });
    return s + "</g></svg>";
  };

  /* ---------- Íconos de interfaz ---------- */
  var ICONOS = {
    copihue:
      '<svg viewBox="0 0 64 64" class="ico ico-copihue"><g filter="url(#trazo1)">' +
      '<path d="M32 4 C30 10 33 13 32 18" fill="none" stroke="#3E6B2E" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M33 9 C42 4 50 8 52 14 C44 16 38 14 33 9Z" fill="#4F8A3C" stroke="' + T + '" stroke-width="2.5"/>' +
      '<path class="copihue-flor" d="M32 17 C20 18 15 30 14 46 C13 52 19 58 22 54 C24 59 29 60 32 55 C35 60 40 59 42 54 C45 58 51 52 50 46 C49 30 44 18 32 17Z" fill="#C8312B" stroke="' + T + '" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M32 20 C29 32 28 44 28 54 M32 20 C36 32 37 44 37 54" fill="none" stroke="' + T + '" stroke-width="1.6" opacity=".55"/>' +
      '<path d="M22 26 C19 34 18 40 18 46" stroke="#FFF8E6" stroke-width="3" stroke-linecap="round" opacity=".7" fill="none"/>' +
      '<path d="M32 17 C20 18 15 30 14 46 C13 52 19 58 22 54 C24 59 29 60 32 55 C35 60 40 59 42 54 C45 58 51 52 50 46 C49 30 44 18 32 17Z" fill="url(#pt-tinta)" opacity=".18" style="clip-path: inset(0 0 0 55%)"/>' +
      "</g></svg>",
    moneda:
      '<svg viewBox="0 0 64 64" class="ico ico-moneda"><g filter="url(#trazo1)">' +
      '<ellipse cx="34" cy="35" rx="25" ry="25" fill="' + T + '"/>' +
      '<circle cx="31" cy="31" r="25" fill="#F4C430" stroke="' + T + '" stroke-width="3.2"/>' +
      '<circle cx="31" cy="31" r="18" fill="#E7AE22" stroke="' + T + '" stroke-width="2"/>' +
      '<text x="31" y="40" text-anchor="middle" font-family="Titular, Arial Black, sans-serif" font-size="22" fill="#FFF3B0" stroke="' + T + '" stroke-width="2.4" paint-order="stroke">$</text>' +
      '<path d="M15 22 C18 15 24 11 30 10" stroke="#FFF8E6" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
      "</g></svg>",
    pista:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)">' +
      '<path d="M32 6 C18 6 11 17 13 28 C14 35 20 39 22 45 L42 45 C44 39 50 35 51 28 C53 17 46 6 32 6Z" fill="#F4C430" stroke="' + T + '" stroke-width="3.2"/>' +
      '<rect x="22" y="45" width="20" height="11" rx="3" fill="#9AA3A8" stroke="' + T + '" stroke-width="3"/>' +
      '<path d="M24 50 H40" stroke="' + T + '" stroke-width="2"/>' +
      '<path d="M26 40 C26 30 30 26 32 22 C34 26 38 30 38 40" fill="none" stroke="#C8312B" stroke-width="2.5"/>' +
      '<path d="M20 16 C22 12 26 10 30 10" stroke="#FFF8E6" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<path d="M4 18 L10 20 M60 18 L54 20 M32 0 V2" stroke="' + T + '" stroke-width="3" stroke-linecap="round"/>' +
      "</g></svg>",
    descarte:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)">' +
      '<path d="M16 8 L44 44 M48 8 L20 44" stroke="' + T + '" stroke-width="9" stroke-linecap="round"/>' +
      '<path d="M16 8 L44 44 M48 8 L20 44" stroke="#C9D1D6" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="18" cy="50" r="9" fill="#C8312B" stroke="' + T + '" stroke-width="3"/><circle cx="18" cy="50" r="3.5" fill="#FFF8E6" stroke="' + T + '" stroke-width="2"/>' +
      '<circle cx="46" cy="50" r="9" fill="#C8312B" stroke="' + T + '" stroke-width="3"/><circle cx="46" cy="50" r="3.5" fill="#FFF8E6" stroke="' + T + '" stroke-width="2"/>' +
      '<circle cx="32" cy="26" r="3" fill="' + T + '"/>' +
      "</g></svg>",
    herradura:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)">' +
      '<path d="M14 54 L12 30 C11 16 21 7 32 7 C43 7 53 16 52 30 L50 54 L40 54 L41 30 C41 23 37 18 32 18 C27 18 23 23 23 30 L24 54 Z" fill="#9AA3A8" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/>' +
      '<circle cx="17" cy="44" r="2.2" fill="' + T + '"/><circle cx="15.5" cy="33" r="2.2" fill="' + T + '"/><circle cx="20" cy="21" r="2.2" fill="' + T + '"/>' +
      '<circle cx="47" cy="44" r="2.2" fill="' + T + '"/><circle cx="48.5" cy="33" r="2.2" fill="' + T + '"/><circle cx="44" cy="21" r="2.2" fill="' + T + '"/>' +
      '<path d="M18 26 C19 18 25 12 31 11" stroke="#FFF8E6" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      "</g></svg>",
    pausa:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><rect x="17" y="13" width="11" height="38" rx="3" fill="#FFF8E6" stroke="' + T + '" stroke-width="3.5"/><rect x="36" y="13" width="11" height="38" rx="3" fill="#FFF8E6" stroke="' + T + '" stroke-width="3.5"/></g></svg>',
    sonido:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M8 24 H20 L34 12 V52 L20 40 H8 Z" fill="#FFF8E6" stroke="' + T + '" stroke-width="3.5" stroke-linejoin="round"/><path class="onda" d="M42 22 C47 27 47 37 42 42 M48 16 C57 25 57 39 48 48" fill="none" stroke="' + T + '" stroke-width="3.5" stroke-linecap="round"/><path class="tachado" d="M42 22 L58 42 M58 22 L42 42" stroke="#C8312B" stroke-width="5" stroke-linecap="round"/></g></svg>',
    libro:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M6 14 C16 10 26 11 32 16 C38 11 48 10 58 14 V52 C48 48 38 49 32 54 C26 49 16 48 6 52Z" fill="#FFF8E6" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/><path d="M32 16 V54" stroke="' + T + '" stroke-width="3"/><path d="M12 22 C17 20 22 20 26 22 M12 30 C17 28 22 28 26 30 M38 22 C43 20 48 20 52 22 M38 30 C43 28 48 28 52 30" stroke="' + T + '" stroke-width="2" fill="none"/></g></svg>',
    estrella:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M32 4 L40 23 L60 24 L44 37 L50 58 L32 46 L14 58 L20 37 L4 24 L24 23 Z" fill="#F4C430" stroke="' + T + '" stroke-width="3.2" stroke-linejoin="round"/></g></svg>',
    cerrar:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M16 16 L48 48 M48 16 L16 48" stroke="' + T + '" stroke-width="9" stroke-linecap="round"/><path d="M16 16 L48 48 M48 16 L16 48" stroke="#FFF8E6" stroke-width="4" stroke-linecap="round"/></g></svg>',
    flecha:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M8 26 H36 V12 L58 32 L36 52 V38 H8 Z" fill="#F4C430" stroke="' + T + '" stroke-width="3.5" stroke-linejoin="round"/></g></svg>',
    corazon:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M32 54 C14 40 6 31 6 21 C6 12 13 7 20 7 C26 7 30 11 32 15 C34 11 38 7 44 7 C51 7 58 12 58 21 C58 31 50 40 32 54 Z" fill="#C8312B" stroke="#1E140D" stroke-width="3.4" stroke-linejoin="round"/><path d="M15 19 C16 15 19 13 22 13" stroke="#FFF8E6" stroke-width="3" fill="none" stroke-linecap="round"/></g></svg>',
    lapiz:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><path d="M12 52 L16 38 L44 10 L54 20 L26 48 Z" fill="#C8312B" stroke="#1E140D" stroke-width="3.4" stroke-linejoin="round"/><path d="M12 52 L16 38 L26 48 Z" fill="#F2D3A0" stroke="#1E140D" stroke-width="3" stroke-linejoin="round"/><path d="M40 14 L50 24" stroke="#1E140D" stroke-width="3"/></g></svg>',
    reloj:
      '<svg viewBox="0 0 64 64" class="ico"><g filter="url(#trazo1)"><circle cx="32" cy="34" r="23" fill="#FFF8E6" stroke="#1E140D" stroke-width="3.6"/><path d="M32 20 V34 L42 40" stroke="#C8312B" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="26" y="4" width="12" height="7" rx="2" fill="#E9C46A" stroke="#1E140D" stroke-width="3"/></g></svg>'
  };
  DDH.icono = function (nombre) { return ICONOS[nombre] || ""; };

  /* ---------- Líneas de movimiento / brillos ---------- */
  DDH.brillos = function (n, az) {
    az = az || DDH.azar;
    var s = "";
    for (var i = 0; i < n; i++) {
      var x = az.entre(5, 95), y = az.entre(5, 90), r = az.entre(6, 13);
      s += '<path d="M' + x + " " + (y - r) + " L" + (x + r * 0.25) + " " + (y - r * 0.25) + " L" + (x + r) + " " + y + " L" + (x + r * 0.25) + " " + (y + r * 0.25) + " L" + x + " " + (y + r) + " L" + (x - r * 0.25) + " " + (y + r * 0.25) + " L" + (x - r) + " " + y + " L" + (x - r * 0.25) + " " + (y - r * 0.25) + 'Z" fill="#FFF3B0" stroke="' + T + '" stroke-width="1.6"/>';
    }
    return s;
  };

  /* Confeti para celebraciones */
  DDH.confeti = function (contenedor, n) {
    var colores = ["#F4C430", "#C8312B", "#2F6690", "#4F8A3C", "#D99A2B", "#FFF8E6"];
    for (var i = 0; i < (n || 26); i++) {
      var p = DDH.el("i", { class: "confeti" });
      p.style.left = Math.random() * 100 + "%";
      p.style.background = colores[i % colores.length];
      p.style.animationDelay = Math.random() * 0.4 + "s";
      p.style.animationDuration = 1.2 + Math.random() * 1.1 + "s";
      p.style.setProperty("--giro", (Math.random() * 720 - 360) + "deg");
      p.style.setProperty("--deriva", (Math.random() * 120 - 60) + "px");
      contenedor.appendChild(p);
      (function (q) { setTimeout(function () { q.remove(); }, 2600); })(p);
    }
  };
})();
