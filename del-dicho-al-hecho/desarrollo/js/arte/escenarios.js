/* =========================================================
   Del dicho al hecho · arte/escenarios.js
   Escenarios chilenos reutilizables (SVG 800x450):
   feria, cerro porteño, campo, paradero, plaza de armas,
   cocina, liceo y caleta. Cada uno admite hora del día.

     DDH.Escenarios.svg(clave, { hora, azar })
     DDH.Escenarios.lista  -> [{clave, nombre}]
   ========================================================= */
(function () {
  "use strict";
  var DDH = window.DDH;
  var T = "#1E140D";
  var EST = ' stroke="' + T + '" stroke-width="3" stroke-linejoin="round"';

  var HORAS = {
    manana:    { cielo: ["#9FD3EC", "#FFF4D6"], sol: "#FFE27A", solY: 90,  luz: 0, tinte: null },
    tarde:     { cielo: ["#6FA8D6", "#DDEFF7"], sol: "#FFF1A8", solY: 60,  luz: 0, tinte: null },
    atardecer: { cielo: ["#E9764A", "#FFD58A"], sol: "#FFB347", solY: 150, luz: 1, tinte: "#E9764A" }
  };

  var nCielo = 0;
  function cielo(h, id) {
    id = id + "-" + (++nCielo);
    return '<defs><linearGradient id="cielo-' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + h.cielo[0] + '"/><stop offset="1" stop-color="' + h.cielo[1] + '"/></linearGradient></defs>' +
      '<rect width="800" height="450" fill="url(#cielo-' + id + ')"/>' +
      '<rect width="800" height="450" fill="url(#pt-blanco)" opacity=".18"/>';
  }
  function sol(x, y, h) {
    return '<circle cx="' + x + '" cy="' + y + '" r="70" fill="url(#brillo-sol)" opacity=".8"/>' +
      '<circle cx="' + x + '" cy="' + y + '" r="34" fill="' + h.sol + '"' + EST + "/>" +
      '<g stroke="' + T + '" stroke-width="3" stroke-linecap="round">' +
      [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) {
        var r = (a * Math.PI) / 180;
        return '<line x1="' + (x + Math.cos(r) * 44).toFixed(1) + '" y1="' + (y + Math.sin(r) * 44).toFixed(1) + '" x2="' + (x + Math.cos(r) * 56).toFixed(1) + '" y2="' + (y + Math.sin(r) * 56).toFixed(1) + '"/>';
      }).join("") + "</g>";
  }
  function nube(x, y, e) {
    e = e || 1;
    return '<g transform="translate(' + x + " " + y + ") scale(" + e + ')"><path d="M0 30 C-6 12 14 0 28 8 C34 -8 64 -8 70 8 C86 0 104 12 96 30 Z" fill="#FFFDF5"' + EST + '/><path d="M10 28 C30 32 70 32 90 28" stroke="#C9D8E0" stroke-width="3" fill="none"/></g>';
  }
  function gaviota(x, y, e) {
    e = e || 1;
    return '<path d="M' + x + " " + y + " q" + 9 * e + " " + -9 * e + " " + 18 * e + " 0 q" + 9 * e + " " + -9 * e + " " + 18 * e + ' 0" fill="none" stroke="' + T + '" stroke-width="3" stroke-linecap="round"/>';
  }
  function alamo(x, base, alto, color) {
    return '<rect x="' + (x - 4) + '" y="' + (base - 22) + '" width="8" height="22" fill="#6B4226"' + EST + "/>" +
      '<path d="M' + x + " " + (base - alto) + " C" + (x + 22) + " " + (base - alto * 0.7) + " " + (x + 20) + " " + (base - 30) + " " + x + " " + (base - 18) + " C" + (x - 20) + " " + (base - 30) + " " + (x - 22) + " " + (base - alto * 0.7) + " " + x + " " + (base - alto) + 'Z" fill="' + (color || "#4F8A3C") + '"' + EST + "/>" +
      '<path d="M' + (x + 4) + " " + (base - alto + 14) + " C" + (x + 16) + " " + (base - alto * 0.6) + " " + (x + 14) + " " + (base - 40) + " " + (x + 2) + " " + (base - 24) + '" fill="url(#pt-tinta)" opacity=".25"/>';
  }
  function arbol(x, base, r, color) {
    return '<path d="M' + (x - 7) + " " + base + " L" + (x - 5) + " " + (base - r) + " L" + (x + 5) + " " + (base - r) + " L" + (x + 7) + " " + base + 'Z" fill="#6B4226"' + EST + "/>" +
      '<path d="M' + (x - r) + " " + (base - r) + " C" + (x - r * 1.3) + " " + (base - r * 2.2) + " " + (x - r * 0.2) + " " + (base - r * 2.8) + " " + x + " " + (base - r * 2.4) + " C" + (x + r * 0.4) + " " + (base - r * 2.9) + " " + (x + r * 1.4) + " " + (base - r * 2.1) + " " + (x + r) + " " + (base - r) + " C" + (x + r * 0.6) + " " + (base - r * 0.7) + " " + (x - r * 0.6) + " " + (base - r * 0.7) + " " + (x - r) + " " + (base - r) + 'Z" fill="' + (color || "#5E9A45") + '"' + EST + "/>" +
      '<ellipse cx="' + (x + r * 0.4) + '" cy="' + (base - r * 1.5) + '" rx="' + r * 0.45 + '" ry="' + r * 0.55 + '" fill="url(#pt-tinta)" opacity=".2"/>';
  }
  function palmera(x, base, alto) {
    var s = '<path d="M' + (x - 9) + " " + base + " C" + (x - 7) + " " + (base - alto * 0.5) + " " + (x - 6) + " " + (base - alto * 0.8) + " " + (x - 4) + " " + (base - alto) + " L" + (x + 4) + " " + (base - alto) + " C" + (x + 6) + " " + (base - alto * 0.8) + " " + (x + 9) + " " + (base - alto * 0.5) + " " + (x + 11) + " " + base + 'Z" fill="#8C6A4A"' + EST + "/>";
    for (var i = 1; i < 8; i++) s += '<path d="M' + (x - 8) + " " + (base - (alto * i) / 8) + " h18" + '" stroke="' + T + '" stroke-width="1.6" opacity=".5"/>';
    var y = base - alto;
    [[-70, 30], [-55, -10], [-20, -34], [20, -34], [55, -10], [70, 30], [-36, 44], [36, 44]].forEach(function (h) {
      s += '<path d="M' + x + " " + y + " Q" + (x + h[0] * 0.6) + " " + (y + h[1] * 0.4 - 26) + " " + (x + h[0]) + " " + (y + h[1]) + " Q" + (x + h[0] * 0.5) + " " + (y + h[1] * 0.5 - 10) + " " + x + " " + y + 'Z" fill="#4F8A3C"' + EST + "/>";
    });
    return s;
  }
  function casa(x, base, an, al, color, techo, ventanas) {
    var s = '<rect x="' + x + '" y="' + (base - al) + '" width="' + an + '" height="' + al + '" fill="' + color + '"' + EST + "/>";
    s += '<path d="M' + (x - 6) + " " + (base - al) + " L" + (x + an / 2) + " " + (base - al - an * 0.32) + " L" + (x + an + 6) + " " + (base - al) + 'Z" fill="' + (techo || "#B9472A") + '"' + EST + "/>";
    var nv = ventanas || 1;
    for (var i = 0; i < nv; i++) {
      var vx = x + (an / (nv + 1)) * (i + 1) - 7;
      s += '<rect x="' + vx + '" y="' + (base - al + al * 0.25) + '" width="14" height="16" fill="#FFF3B0"' + EST + '/><path d="M' + (vx + 7) + " " + (base - al + al * 0.25) + " v16" + '" stroke="' + T + '" stroke-width="2"/>';
    }
    s += '<rect x="' + (x + an * 0.62) + '" y="' + (base - al) + '" width="' + an * 0.38 + '" height="' + al + '" fill="url(#pt-tinta)" opacity=".14"/>';
    return s;
  }
  function suelo(y, color, rayado) {
    return '<rect x="-10" y="' + y + '" width="820" height="' + (460 - y) + '" fill="' + color + '"' + EST + "/>" +
      (rayado ? '<rect x="-10" y="' + y + '" width="820" height="' + (460 - y) + '" fill="url(#pt-fino)" opacity=".12"/>' : "");
  }

  /* ---------- Escenarios ---------- */
  var E = {};

  E.feria = function (h, az) {
    var s = cielo(h, "feria") + sol(680, h.solY, h) + nube(80, 50, 0.9) + nube(420, 30, 0.7);
    // edificios lejanos
    s += '<g opacity=".9">' + [[0, 170, 90], [100, 150, 70], [180, 190, 60], [520, 160, 80], [610, 140, 100], [720, 180, 90]].map(function (b) {
      return '<rect x="' + b[0] + '" y="' + (300 - b[1]) + '" width="' + b[2] + '" height="' + b[1] + '" fill="#B9C7CF"' + EST + "/>" +
        '<rect x="' + b[0] + '" y="' + (300 - b[1]) + '" width="' + b[2] + '" height="' + b[1] + '" fill="url(#pt-fino)" opacity=".15"/>';
    }).join("") + "</g>";
    s += suelo(330, "#9A9A92", true);
    s += '<path d="M0 400 H800" stroke="#FFF8E6" stroke-width="6" stroke-dasharray="40 30"/>';
    // puestos con toldos a rayas
    var colores = az.mezclar([["#C8312B", "#FFF8E6"], ["#2F6690", "#FFF8E6"], ["#4F8A3C", "#F4C430"], ["#D99A2B", "#C8312B"], ["#7A4E9C", "#FFF8E6"]]);
    var frutas = [["#C8312B", "TOMATES"], ["#3E6B2E", "PALTAS"], ["#F4C430", "CHOCLOS"], ["#E07A4F", "DURAZNOS"], ["#7AA23A", "LECHUGAS"], ["#F4C430", "PLÁTANOS"]];
    frutas = az.mezclar(frutas);
    for (var i = 0; i < 4; i++) {
      var x = 10 + i * 200, c = colores[i];
      s += '<rect x="' + (x + 8) + '" y="200" width="8" height="140" fill="#8C6A4A"' + EST + '/><rect x="' + (x + 168) + '" y="200" width="8" height="140" fill="#8C6A4A"' + EST + "/>";
      var toldo = "M" + x + " 210 L" + (x + 20) + " 160 L" + (x + 164) + " 160 L" + (x + 184) + " 210";
      s += '<path d="' + toldo + ' Z" fill="' + c[1] + '"' + EST + "/>";
      for (var k = 0; k < 6; k += 2) {
        var a = x + 20 + k * 24, b = a + 24;
        s += '<path d="M' + (x + (k * 184) / 6) + " 210 L" + a + " 160 L" + b + " 160 L" + (x + ((k + 1) * 184) / 6) + ' 210 Z" fill="' + c[0] + '" stroke="' + T + '" stroke-width="2"/>';
      }
      s += '<path d="M' + x + " 210" + [0, 1, 2, 3, 4, 5].map(function (j) { return " q" + 184 / 12 + " 14 " + 184 / 6 + " 0"; }).join("") + '" fill="' + c[0] + '"' + EST + "/>";
      // mesón y cajones
      s += '<rect x="' + (x + 4) + '" y="276" width="176" height="18" fill="#C99A3A"' + EST + "/>";
      var f = frutas[i];
      for (var j = 0; j < 3; j++) {
        var cx0 = x + 14 + j * 56;
        s += '<rect x="' + cx0 + '" y="250" width="50" height="26" fill="#D9A877"' + EST + '/><path d="M' + cx0 + " 263 h50" + '" stroke="' + T + '" stroke-width="1.6"/>';
        for (var q = 0; q < 4; q++) s += '<circle cx="' + (cx0 + 8 + q * 11) + '" cy="248" r="7" fill="' + (j === 1 ? frutas[(i + 2) % 6][0] : f[0]) + '" stroke="' + T + '" stroke-width="2.2"/>';
      }
      // letrero de precio
      var precio = az.uno(["$990", "$1.000", "$1.500", "$790", "3x$1.000", "$500"]);
      s += '<g transform="translate(' + (x + 110) + " 224) rotate(" + az.entre(-8, 8).toFixed(1) + ')"><rect x="-38" y="-14" width="76" height="30" fill="#FFF8E6"' + EST + '/><text x="0" y="1" text-anchor="middle" font-family="Rotulo, Impact" font-size="11" fill="' + T + '">' + f[1] + '</text><text x="0" y="13" text-anchor="middle" font-family="Titular, Arial Black" font-size="11" fill="#C8312B">' + precio + " KG</text></g>";
    }
    return s;
  };

  E.cerro = function (h, az) {
    var s = cielo(h, "cerro") + sol(110, h.solY, h) + nube(520, 40, 0.8) + gaviota(300, 70) + gaviota(340, 90, 0.7) + gaviota(620, 110, 0.8);
    // mar
    s += '<rect x="-10" y="300" width="820" height="160" fill="#2F6690"' + EST + "/>";
    for (var w = 0; w < 6; w++) s += '<path d="M' + (20 + w * 140) + " " + (330 + (w % 2) * 30) + " q15 -10 30 0 q15 10 30 0" + '" stroke="#FFF8E6" stroke-width="3" fill="none" opacity=".8"/>';
    // cerros
    s += '<path d="M260 460 L260 230 C330 170 420 120 520 110 C640 100 740 140 820 180 L820 460Z" fill="#8DBF5A"' + EST + "/>";
    s += '<path d="M260 460 L260 230 C330 170 420 120 520 110 C640 100 740 140 820 180 L820 460Z" fill="url(#pt-tinta)" opacity=".08"/>';
    var colores = az.mezclar(["#F4C430", "#C8312B", "#2F6690", "#E07A4F", "#7A4E9C", "#4F8A3C", "#7FB3D5", "#FFF8E6", "#D99A2B", "#C2552D", "#E98A7A", "#3E7C8C"]);
    var filas = [[300, 270, 5], [380, 220, 5], [470, 170, 4], [560, 150, 4], [330, 340, 5], [430, 300, 5]];
    var n = 0;
    filas.forEach(function (f) {
      for (var i = 0; i < f[2]; i++) {
        var x = f[0] + i * 70, al = 46 + ((i * 17 + f[1]) % 24);
        if (x > 790) continue;
        s += casa(x, f[1] + 60, 56, al, colores[n % colores.length], n % 3 ? "#B9472A" : "#6B7B8A", 1 + (n % 2));
        n++;
      }
    });
    // ascensor
    s += '<path d="M250 450 L420 200" stroke="' + T + '" stroke-width="10"/><path d="M250 450 L420 200" stroke="#8C6A4A" stroke-width="5"/>';
    s += '<g transform="translate(330 320) rotate(-34)"><rect x="-26" y="-22" width="52" height="40" fill="#C8312B"' + EST + '/><rect x="-20" y="-16" width="16" height="14" fill="#FFF3B0"' + EST + '/><rect x="4" y="-16" width="16" height="14" fill="#FFF3B0"' + EST + "/></g>";
    s += '<rect x="400" y="176" width="60" height="40" fill="#FFF8E6"' + EST + '/><path d="M396 176 h68 l-6 -12 h-56 Z" fill="#6B7B8A"' + EST + "/>";
    // botecito
    s += '<g transform="translate(120 360)"><path d="M-40 0 H40 L28 20 H-28 Z" fill="#F4C430"' + EST + '/><path d="M0 0 V-40 L26 -6 Z" fill="#FFF8E6"' + EST + "/></g>";
    return s;
  };

  E.campo = function (h, az) {
    var s = cielo(h, "campo") + sol(620, h.solY, h) + nube(140, 60, 0.8) + nube(420, 40, 0.6);
    // cordillera nevada
    s += '<path d="M-10 270 L60 170 L120 210 L210 110 L290 200 L360 140 L440 220 L540 120 L640 200 L720 150 L810 230 L810 300 L-10 300Z" fill="#7B8FB0"' + EST + "/>";
    s += '<path d="M190 132 L210 110 L232 136 L220 130 L210 142 L200 130Z M520 140 L540 120 L562 144 L548 138 L538 150 L528 138Z M345 156 L360 140 L376 158 L362 154 L354 162Z M705 165 L720 150 L738 170 L724 166 L716 174Z" fill="#FFFDF5" stroke="' + T + '" stroke-width="2.4" stroke-linejoin="round"/>';
    s += '<path d="M-10 270 L60 170 L120 210 L210 110 L290 200 L360 140 L440 220 L540 120 L640 200 L720 150 L810 230 L810 300 L-10 300Z" fill="url(#pt-blanco)" opacity=".35"/>';
    // lomas
    s += '<path d="M-10 300 C120 250 260 270 400 290 C540 260 680 250 810 280 L810 460 L-10 460Z" fill="#8DBF5A"' + EST + "/>";
    s += '<path d="M-10 340 C150 320 300 330 460 350 C600 330 700 330 810 340 L810 460 L-10 460Z" fill="#C9B458"' + EST + "/>";
    s += '<path d="M-10 340 C150 320 300 330 460 350 C600 330 700 330 810 340 L810 460 L-10 460Z" fill="url(#rayado)" opacity=".12"/>';
    // álamos
    [40, 80, 700, 745, 785].forEach(function (x, i) { s += alamo(x, 300 + (i % 2) * 6, 140 + (i % 3) * 14); });
    // rancho de adobe con corredor
    var rx = az.entero(230, 330);
    s += '<rect x="' + rx + '" y="250" width="220" height="90" fill="url(#adobe)"' + EST + "/>";
    s += '<path d="M' + (rx - 30) + " 260 L" + (rx + 20) + " 212 L" + (rx + 200) + " 212 L" + (rx + 250) + ' 260Z" fill="url(#teja)"' + EST + "/>";
    s += '<rect x="' + (rx - 24) + '" y="258" width="268" height="8" fill="#8C6A4A"' + EST + "/>";
    [0, 1, 2, 3].forEach(function (k) { s += '<rect x="' + (rx - 18 + k * 84) + '" y="264" width="8" height="76" fill="#8C6A4A"' + EST + "/>"; });
    s += '<rect x="' + (rx + 92) + '" y="282" width="36" height="58" fill="#6B4226"' + EST + '/><rect x="' + (rx + 30) + '" y="282" width="34" height="26" fill="#2F6690"' + EST + '/><rect x="' + (rx + 156) + '" y="282" width="34" height="26" fill="#2F6690"' + EST + "/>";
    // cerco
    s += '<path d="M-10 368 H810 M-10 392 H810" stroke="' + T + '" stroke-width="7"/><path d="M-10 368 H810 M-10 392 H810" stroke="#A67C52" stroke-width="3.5"/>';
    for (var x = 10; x < 800; x += 60) s += '<rect x="' + x + '" y="356" width="10" height="52" fill="#8C6A4A"' + EST + "/>";
    return s;
  };

  E.paradero = function (h, az) {
    var s = cielo(h, "paradero") + sol(140, h.solY, h) + nube(500, 50, 0.9);
    var cols = az.mezclar(["#E9C46A", "#E07A4F", "#7FB3D5", "#D9A877", "#B9C7CF", "#C9B458"]);
    [[-10, 200, 150], [140, 160, 130], [270, 230, 110], [380, 180, 150], [530, 220, 120], [650, 170, 160]].forEach(function (b, i) {
      s += '<rect x="' + b[0] + '" y="' + (330 - b[1]) + '" width="' + b[2] + '" height="' + b[1] + '" fill="' + cols[i] + '"' + EST + "/>";
      for (var y = 330 - b[1] + 16; y < 310; y += 34) for (var x = b[0] + 14; x < b[0] + b[2] - 20; x += 32) s += '<rect x="' + x + '" y="' + y + '" width="18" height="20" fill="#DDEFF7"' + EST + "/>";
      s += '<rect x="' + (b[0] + b[2] * 0.66) + '" y="' + (330 - b[1]) + '" width="' + b[2] * 0.34 + '" height="' + b[1] + '" fill="url(#pt-tinta)" opacity=".13"/>';
    });
    s += suelo(330, "#C9C2B0", false) + '<rect x="-10" y="380" width="820" height="80" fill="#6E6E68"' + EST + '/><path d="M0 420 H800" stroke="#F4C430" stroke-width="5" stroke-dasharray="36 24"/>';
    // paradero
    s += '<rect x="80" y="230" width="8" height="104" fill="#5C5C66"' + EST + '/><rect x="250" y="230" width="8" height="104" fill="#5C5C66"' + EST + "/>";
    s += '<path d="M64 238 L272 238 L282 222 L74 222Z" fill="#4F8A3C"' + EST + "/>";
    s += '<rect x="96" y="250" width="146" height="60" fill="#DDEFF7" fill-opacity=".55"' + EST + '/><rect x="110" y="296" width="118" height="10" fill="#8C6A4A"' + EST + "/>";
    s += '<g transform="translate(300 200)"><rect x="-4" y="0" width="8" height="134" fill="#5C5C66"' + EST + '/><rect x="-28" y="-30" width="56" height="34" rx="4" fill="#2F6690"' + EST + '/><text x="0" y="-8" text-anchor="middle" font-family="Rotulo, Impact" font-size="12" fill="#FFF8E6">PARADERO</text></g>';
    // micro
    var num = az.uno(["210", "101", "405", "B07", "D18", "116"]);
    var colMicro = az.uno(["#C8312B", "#F4C430", "#2F6690", "#FFF8E6"]);
    s += '<g transform="translate(' + az.entero(430, 500) + ' 264)"><rect x="0" y="0" width="300" height="118" rx="14" fill="' + colMicro + '"' + EST + "/>" +
      '<rect x="12" y="14" width="56" height="46" rx="6" fill="#DDEFF7"' + EST + "/>" +
      [80, 134, 188, 242].map(function (x) { return '<rect x="' + x + '" y="14" width="46" height="40" rx="4" fill="#DDEFF7"' + EST + "/>"; }).join("") +
      '<rect x="20" y="64" width="40" height="52" fill="#DDEFF7"' + EST + '/><rect x="0" y="82" width="300" height="10" fill="#1E140D" opacity=".75"/>' +
      '<rect x="200" y="-14" width="80" height="18" rx="3" fill="' + T + '"/><text x="240" y="0" text-anchor="middle" font-family="Titular, Arial Black" font-size="14" fill="#F4C430">' + num + "</text>" +
      '<circle cx="62" cy="118" r="20" fill="#3A3A3A"' + EST + '/><circle cx="62" cy="118" r="8" fill="#B9C7CF"' + EST + '/><circle cx="240" cy="118" r="20" fill="#3A3A3A"' + EST + '/><circle cx="240" cy="118" r="8" fill="#B9C7CF"' + EST + "/>" +
      '<rect x="0" y="0" width="300" height="118" rx="14" fill="url(#pt-tinta)" opacity=".08"/></g>';
    s += '<rect x="20" y="170" width="6" height="164" fill="#5C5C66"' + EST + '/><path d="M23 170 C40 150 70 150 80 160" stroke="' + T + '" stroke-width="5" fill="none"/><ellipse cx="80" cy="164" rx="12" ry="6" fill="#FFF3B0"' + EST + "/>";
    return s;
  };

  E.plaza = function (h, az) {
    var s = cielo(h, "plaza") + sol(420, h.solY, h) + nube(600, 40, 0.8) + nube(60, 70, 0.6);
    // catedral al fondo
    s += '<g><rect x="520" y="140" width="220" height="170" fill="#E6CE9E"' + EST + "/>" +
      '<rect x="520" y="70" width="50" height="240" fill="#E6CE9E"' + EST + '/><rect x="690" y="70" width="50" height="240" fill="#E6CE9E"' + EST + "/>" +
      '<path d="M516 70 L545 30 L574 70Z M686 70 L715 30 L744 70Z M580 140 L630 100 L680 140Z" fill="#6B7B8A"' + EST + "/>" +
      '<path d="M610 310 V250 C610 230 650 230 650 250 V310" fill="#6B4226"' + EST + '/><circle cx="630" cy="190" r="18" fill="#7FB3D5"' + EST + "/>" +
      '<rect x="690" y="70" width="50" height="240" fill="url(#pt-tinta)" opacity=".12"/></g>';
    s += suelo(310, "#D9C9A3", false);
    for (var i = 0; i < 10; i++) s += '<path d="M' + (i * 90 - 20) + " 460 L" + (i * 60 + 100) + ' 310" stroke="#B9A57A" stroke-width="3"/>';
    s += '<path d="M-10 360 H810" stroke="#B9A57A" stroke-width="3"/>';
    // kiosco (glorieta)
    var kx = az.entero(200, 280);
    s += '<rect x="' + (kx - 90) + '" y="300" width="180" height="22" fill="#FFF8E6"' + EST + "/>";
    [-80, -40, 0, 40, 80].forEach(function (d) { s += '<rect x="' + (kx + d - 4) + '" y="210" width="8" height="90" fill="#FFF8E6"' + EST + "/>"; });
    s += '<path d="M' + (kx - 100) + " 214 L" + kx + " 150 L" + (kx + 100) + ' 214Z" fill="#4F8A3C"' + EST + '/><path d="M' + kx + " 150 V134" + '" stroke="' + T + '" stroke-width="4"/><circle cx="' + kx + '" cy="130" r="6" fill="#F4C430"' + EST + "/>";
    s += '<path d="M' + (kx - 84) + " 250 H" + (kx + 84) + '" stroke="' + T + '" stroke-width="3"/>' + [-70, -50, -30, -10, 10, 30, 50, 70].map(function (d) { return '<path d="M' + (kx + d) + " 250 V300" + '" stroke="' + T + '" stroke-width="2"/>'; }).join("");
    // palmeras chilenas
    s += palmera(60, 330, 210) + palmera(470, 320, 180);
    // bancas y palomas
    [[540, 360], [700, 380]].forEach(function (b) {
      s += '<rect x="' + b[0] + '" y="' + b[1] + '" width="100" height="10" fill="#4F8A3C"' + EST + '/><rect x="' + b[0] + '" y="' + (b[1] - 22) + '" width="100" height="10" fill="#4F8A3C"' + EST + '/><path d="M' + (b[0] + 10) + " " + (b[1] + 10) + " v20 M" + (b[0] + 90) + " " + (b[1] + 10) + ' v20" stroke="' + T + '" stroke-width="5"/>';
    });
    for (var p = 0; p < 4; p++) {
      var px = az.entero(320, 760), py = az.entero(400, 430);
      s += '<g transform="translate(' + px + " " + py + ')"><ellipse cx="0" cy="0" rx="12" ry="8" fill="#9AA3A8"' + EST + '/><circle cx="10" cy="-8" r="6" fill="#9AA3A8"' + EST + '/><path d="M15 -8 l5 2 l-5 2" fill="#E0A23A" stroke="' + T + '" stroke-width="1.4"/></g>';
    }
    return s;
  };

  E.cocina = function (h, az) {
    var pared = az.uno(["#F4E1A8", "#CFE3D4", "#F2C9A8", "#D8E4EE"]);
    var s = '<rect width="800" height="450" fill="' + pared + '"/>' + '<rect width="800" height="450" fill="url(#pt-blanco)" opacity=".4"/>';
    // ventana con vista a la cordillera
    s += '<g><rect x="470" y="50" width="240" height="170" fill="' + h.cielo[0] + '"' + EST + "/>" +
      '<path d="M470 190 L520 130 L560 160 L610 110 L660 170 L710 140 L710 220 L470 220Z" fill="#7B8FB0" stroke="' + T + '" stroke-width="2.4"/>' +
      '<path d="M600 122 L610 110 L622 124 L612 120Z" fill="#FFF"/>' +
      '<path d="M590 50 V220 M470 135 H710" stroke="' + T + '" stroke-width="7"/><path d="M590 50 V220 M470 135 H710" stroke="#FFF8E6" stroke-width="3"/>' +
      '<path d="M456 40 C500 70 520 140 500 230 L456 230Z M724 40 C680 70 660 140 680 230 L724 230Z" fill="#C8312B"' + EST + '/><path d="M456 40 C500 70 520 140 500 230 L456 230Z M724 40 C680 70 660 140 680 230 L724 230Z" fill="url(#pt-blanco)" opacity=".5"/></g>';
    // repisa con frascos
    s += '<rect x="60" y="120" width="260" height="12" fill="#8C6A4A"' + EST + "/>";
    ["#E0A23A", "#C8312B", "#4F8A3C", "#F4C430", "#7A4E9C"].forEach(function (c, i) {
      s += '<rect x="' + (74 + i * 48) + '" y="80" width="32" height="40" rx="5" fill="' + c + '"' + EST + '/><rect x="' + (72 + i * 48) + '" y="72" width="36" height="10" fill="#FFF8E6"' + EST + "/>";
    });
    // calendario
    s += '<g transform="translate(350 70) rotate(3)"><rect x="0" y="0" width="70" height="90" fill="#FFF8E6"' + EST + '/><rect x="0" y="0" width="70" height="22" fill="#C8312B"' + EST + '/><text x="35" y="16" text-anchor="middle" font-family="Rotulo, Impact" font-size="12" fill="#FFF8E6">' + az.uno(["SEPTIEMBRE", "MARZO", "JULIO", "DICIEMBRE"]) + '</text><text x="35" y="66" text-anchor="middle" font-family="Titular, Arial Black" font-size="30" fill="' + T + '">' + az.entero(1, 28) + "</text></g>";
    // mesa con mantel a cuadros
    s += '<rect x="-10" y="290" width="820" height="170" fill="#8C6A4A"' + EST + "/>";
    s += '<path d="M40 290 L760 290 L790 400 L10 400Z" fill="url(#mantel)"' + EST + "/>";
    // tetera, sopaipillas, pan amasado
    s += '<g transform="translate(180 270)"><path d="M30 0 C48 -6 52 -22 58 -28" stroke="' + T + '" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M30 0 C48 -6 52 -22 58 -28" stroke="#9AA3A8" stroke-width="3" fill="none"/>' +
      '<path d="M-34 -10 C-36 -50 34 -50 34 -10 C36 12 20 22 0 22 C-20 22 -36 12 -34 -10Z" fill="#9AA3A8"' + EST + '/><path d="M-14 -44 C-14 -56 14 -56 14 -44" stroke="' + T + '" stroke-width="3" fill="none"/>' +
      '<path d="M-20 -26 q4 -12 16 -16" stroke="#FFF" stroke-width="4" fill="none" opacity=".7"/><path d="M60 -40 q6 -10 0 -20 q-6 -10 0 -20" stroke="#FFF" stroke-width="3" fill="none" opacity=".8"/></g>';
    s += '<g transform="translate(400 300)"><ellipse cx="0" cy="0" rx="80" ry="20" fill="#FFF8E6"' + EST + "/>" +
      [[-40, -10], [0, -14], [40, -10], [-20, -24], [20, -24]].map(function (p) {
        return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="22" ry="11" fill="#E0A23A"' + EST + '/><circle cx="' + (p[0] - 6) + '" cy="' + (p[1] - 2) + '" r="1.8" fill="' + T + '"/><circle cx="' + (p[0] + 5) + '" cy="' + (p[1] + 1) + '" r="1.8" fill="' + T + '"/>';
      }).join("") + "</g>";
    s += '<g transform="translate(610 300)"><path d="M-60 -4 H60 L48 26 H-48Z" fill="#C99A3A"' + EST + '/>' +
      '<ellipse cx="-24" cy="-10" rx="26" ry="14" fill="#E9C46A"' + EST + '/><ellipse cx="22" cy="-12" rx="26" ry="14" fill="#E9C46A"' + EST + '/><path d="M-34 -14 h18 M12 -16 h18" stroke="' + T + '" stroke-width="2"/></g>';
    s += '<rect x="-10" y="400" width="820" height="60" fill="url(#pt-tinta)" opacity=".15"/>';
    return s;
  };

  E.liceo = function (h, az) {
    var s = cielo(h, "liceo") + sol(700, h.solY, h) + nube(80, 40, 0.8) + nube(360, 30, 0.6);
    // fachada
    s += '<rect x="120" y="110" width="560" height="220" fill="#E9C46A"' + EST + "/>";
    s += '<rect x="120" y="96" width="560" height="22" fill="#3B2A86"' + EST + "/>";
    for (var f = 0; f < 2; f++) for (var c = 0; c < 7; c++) {
      if (f === 1 && (c === 3)) continue;
      s += '<rect x="' + (142 + c * 76) + '" y="' + (136 + f * 96) + '" width="48" height="56" fill="#7FB3D5"' + EST + '/><path d="M' + (166 + c * 76) + " " + (136 + f * 96) + " v56 M" + (142 + c * 76) + " " + (164 + f * 96) + " h48" + '" stroke="' + T + '" stroke-width="2.4"/>';
    }
    s += '<path d="M370 330 V250 C370 226 430 226 430 250 V330" fill="#6B4226"' + EST + "/>";
    s += '<rect x="300" y="56" width="200" height="44" rx="6" fill="#3B2A86"' + EST + '/><text x="400" y="78" text-anchor="middle" font-family="Rotulo, Impact" font-size="15" fill="#F4C430">LICEO</text><text x="400" y="94" text-anchor="middle" font-family="Rotulo, Impact" font-size="13" fill="#FFF8E6" letter-spacing="1">MANUEL BULNES</text>';
    s += '<rect x="580" y="110" width="100" height="220" fill="url(#pt-tinta)" opacity=".12"/>';
    // bandera chilena
    s += '<rect x="58" y="60" width="6" height="280" fill="#9AA3A8"' + EST + "/>";
    s += '<g class="bandera"><path d="M64 66 C90 60 120 74 150 66 L150 126 C120 134 90 120 64 126Z" fill="#C8312B"' + EST + "/>" +
      '<path d="M64 66 C90 60 120 74 150 66 L150 96 C120 104 90 90 64 96Z" fill="#FFFDF5"' + EST + "/>" +
      '<path d="M64 66 C74 64 84 66 94 68 L94 96 C84 94 74 94 64 96Z" fill="#2F6690"' + EST + "/>" +
      '<path d="M79 74 L81.5 80 L88 80 L83 84 L85 90 L79 86 L73 90 L75 84 L70 80 L76.5 80Z" fill="#FFFDF5"/></g>';
    s += suelo(330, "#C9B458", true);
    s += arbol(740, 336, 40, "#5E9A45");
    // rayuela en el patio
    s += '<g stroke="#FFF8E6" stroke-width="3" fill="none" opacity=".9">' + [0, 1, 2, 3].map(function (i) { return '<rect x="' + (190 + i * 42) + '" y="380" width="42" height="36"/>'; }).join("") + "</g>";
    return s;
  };

  E.caleta = function (h, az) {
    var s = cielo(h, "caleta") + sol(600, h.solY, h) + nube(120, 50, 0.8) + gaviota(380, 80) + gaviota(420, 60, 0.7);
    s += '<path d="M-10 240 C100 220 200 230 300 236 L300 250 L-10 250Z" fill="#7B8FB0"' + EST + "/>";
    s += '<rect x="-10" y="244" width="820" height="120" fill="#2F6690"' + EST + "/>";
    for (var w = 0; w < 7; w++) s += '<path d="M' + (w * 120) + " " + (270 + (w % 3) * 22) + " q15 -10 30 0 q15 10 30 0" + '" stroke="#FFF8E6" stroke-width="3" fill="none" opacity=".75"/>';
    s += '<path d="M-10 350 C200 330 600 340 810 350 L810 460 L-10 460Z" fill="#E6CE9E"' + EST + '/><path d="M-10 350 C200 330 600 340 810 350 L810 460 L-10 460Z" fill="url(#pt-fino)" opacity=".18"/>';
    // botes de colores
    var cols = az.mezclar(["#F4C430", "#C8312B", "#4F8A3C", "#FFF8E6", "#7A4E9C"]);
    [[90, 300, 1], [330, 290, 0.8], [600, 372, 1.1]].forEach(function (b, i) {
      s += '<g transform="translate(' + b[0] + " " + b[1] + ") scale(" + b[2] + ')"><path d="M-70 0 H70 L52 30 H-56Z" fill="' + cols[i] + '"' + EST + '/><path d="M-66 8 H66" stroke="#2F6690" stroke-width="5"/><text x="0" y="24" text-anchor="middle" font-family="Rotulo, Impact" font-size="12" fill="' + T + '">' + az.uno(["LA JUANITA", "DON PEIRO", "EL CHOLITO", "MARÍA JOSÉ", "SAN PEDRO"]) + "</text></g>";
    });
    // pelícano sobre poste
    s += '<rect x="700" y="270" width="12" height="100" fill="#8C6A4A"' + EST + "/>";
    s += '<g transform="translate(706 262)"><ellipse cx="0" cy="-6" rx="20" ry="14" fill="#9AA3A8"' + EST + '/><circle cx="10" cy="-26" r="9" fill="#FFF8E6"' + EST + '/><path d="M16 -26 L48 -18 L18 -14 C22 -10 20 -6 14 -12Z" fill="#E0A23A"' + EST + '/><circle cx="12" cy="-28" r="1.8" fill="' + T + '"/></g>';
    // redes y boyas
    s += '<path d="M180 420 C220 400 260 440 300 410" stroke="' + T + '" stroke-width="3" fill="none"/><path d="M190 400 L290 430 M200 430 L280 400" stroke="' + T + '" stroke-width="1.6" opacity=".6"/>';
    s += '<circle cx="320" cy="412" r="10" fill="#E07A4F"' + EST + '/><circle cx="160" cy="420" r="10" fill="#F4C430"' + EST + "/>";
    return s;
  };


  /* ---------- Escenarios agregados en la Fase 3 ---------- */
  function letrero(x, y, w, h, texto, fondo, letra, tam) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="' + (fondo || "#3B2A86") + '"' + EST + "/>" +
      '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + (tam || 16) * 0.36) + '" text-anchor="middle" font-family="Rotulo, Impact" font-size="' + (tam || 16) + '" fill="' + (letra || "#F4C430") + '" letter-spacing="1">' + texto + "</text>";
  }

  E.cancha = function (h, az) {
    var s = cielo(h, "cancha") + sol(690, h.solY, h) + nube(120, 40, 0.7);
    s += '<path d="M-10 230 L90 170 L180 210 L300 150 L420 220 L540 160 L660 210 L810 170 L810 260 L-10 260Z" fill="#7B8FB0"' + EST + "/>";
    // graderías
    s += '<rect x="-10" y="210" width="820" height="60" fill="#B9C7CF"' + EST + "/>";
    for (var y = 222; y < 270; y += 14) s += '<path d="M-10 ' + y + ' H810" stroke="' + T + '" stroke-width="2"/>';
    var cols = ["#C8312B", "#F4C430", "#2F6690", "#FFF8E6", "#4F8A3C"];
    for (var i = 0; i < 40; i++) s += '<circle cx="' + (10 + i * 20 + az.entero(-4, 4)) + '" cy="' + (216 + (i % 3) * 14) + '" r="5" fill="' + az.uno(cols) + '" stroke="' + T + '" stroke-width="1.5"/>';
    s += '<rect x="-10" y="268" width="820" height="200" fill="#6FAF4A"' + EST + "/>";
    for (var k = 0; k < 9; k++) s += '<rect x="' + (k * 100 - 10) + '" y="268" width="50" height="200" fill="#5E9A3E" opacity=".6"/>';
    s += '<g stroke="#FFF8E6" stroke-width="5" fill="none"><path d="M400 268 V460"/><ellipse cx="400" cy="360" rx="80" ry="34"/><path d="M-10 300 H810"/></g>';
    // arco
    s += '<g transform="translate(' + az.uno([40, 610]) + ' 248)"><rect x="0" y="0" width="150" height="70" fill="url(#rayado)" opacity=".45"/><path d="M0 70 V0 H150 V70" fill="none" stroke="#FFF8E6" stroke-width="9"/><path d="M0 70 V0 H150 V70" fill="none" stroke="' + T + '" stroke-width="2.5"/></g>';
    s += '<g transform="translate(290 186)"><rect x="0" y="0" width="220" height="34" rx="4" fill="' + T + '"/><text x="110" y="24" text-anchor="middle" font-family="Titular, Arial Black" font-size="18" fill="#F4C430">LOCAL ' + az.entero(0, 3) + " · " + az.entero(0, 3) + " VISITA</text></g>";
    return s;
  };

  E.almacen = function (h, az) {
    var s = '<rect width="800" height="450" fill="#F2D9A8"/><rect width="800" height="450" fill="url(#pt-blanco)" opacity=".35"/>';
    s += letrero(250, 20, 300, 46, "ALMACÉN LA MARI", "#C2552D", "#FFF8E6", 22);
    // estantes
    for (var f = 0; f < 3; f++) {
      var y = 100 + f * 70;
      s += '<rect x="30" y="' + y + '" width="740" height="10" fill="#8C5A34"' + EST + "/>";
      for (var i = 0; i < 16; i++) {
        var c = az.uno(["#C8312B", "#F4C430", "#2F6690", "#4F8A3C", "#E07A4F", "#7A4E9C", "#FFF8E6"]);
        var al = az.entero(30, 54), an = az.entero(26, 36), x = 40 + i * 46;
        s += '<rect x="' + x + '" y="' + (y - al) + '" width="' + an + '" height="' + al + '" rx="4" fill="' + c + '"' + EST + '/><rect x="' + (x + 4) + '" y="' + (y - al + 10) + '" width="' + (an - 8) + '" height="10" fill="#FFF8E6" opacity=".8"/>';
      }
    }
    // mostrador y balanza
    s += '<rect x="-10" y="300" width="820" height="160" fill="#A6703F"' + EST + '/><rect x="-10" y="300" width="820" height="22" fill="#C99A5B"' + EST + "/>";
    s += '<g transform="translate(600 250)"><rect x="0" y="40" width="90" height="14" fill="#9AA3A8"' + EST + '/><rect x="38" y="10" width="14" height="32" fill="#9AA3A8"' + EST + '/><ellipse cx="45" cy="8" rx="44" ry="9" fill="#C9D1D6"' + EST + "/></g>";
    s += '<g transform="translate(120 262)"><path d="M0 40 L10 0 H60 L70 40Z" fill="#E9C46A"' + EST + '/><ellipse cx="20" cy="2" rx="12" ry="6" fill="#E0A23A"' + EST + '/><ellipse cx="46" cy="2" rx="12" ry="6" fill="#E0A23A"' + EST + "/></g>";
    s += '<rect x="-10" y="322" width="820" height="138" fill="url(#rayado)" opacity=".1"/>';
    return s;
  };

  E.estacion = function (h, az) {
    var s = cielo(h, "estacion") + sol(120, h.solY, h) + nube(520, 40, 0.8);
    // edificio de la estación
    s += '<rect x="420" y="90" width="380" height="210" fill="#E6CE9E"' + EST + '/><path d="M410 90 L610 40 L810 90Z" fill="#8C3A2A"' + EST + "/>";
    for (var i = 0; i < 4; i++) s += '<path d="M' + (450 + i * 86) + ' 300 V200 C' + (450 + i * 86) + " 170 " + (500 + i * 86) + " 170 " + (500 + i * 86) + ' 200 V300" fill="#7FB3D5"' + EST + "/>";
    s += letrero(500, 100, 220, 36, "ESTACIÓN CENTRAL", "#1F3F66", "#FFF8E6", 17);
    s += '<g transform="translate(330 70)"><rect x="-4" y="40" width="8" height="200" fill="#5C5C66"' + EST + '/><circle cx="0" cy="40" r="34" fill="#FFF8E6"' + EST + '/><path d="M0 40 V18 M0 40 L16 48" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/></g>';
    // andén y vías
    s += '<rect x="-10" y="300" width="820" height="40" fill="#B9A57A"' + EST + '/><path d="M-10 312 H810" stroke="#F4C430" stroke-width="5" stroke-dasharray="30 14"/>';
    s += '<rect x="-10" y="340" width="820" height="120" fill="#6E6E68"' + EST + '/><path d="M-10 380 H810 M-10 420 H810" stroke="#9AA3A8" stroke-width="6"/>';
    for (var x = 0; x < 820; x += 40) s += '<rect x="' + x + '" y="372" width="14" height="56" fill="#8C5A34" stroke="' + T + '" stroke-width="2"/>';
    // vagón
    var col = az.uno(["#C8312B", "#2F6690", "#4F8A3C"]);
    s += '<g transform="translate(' + az.entero(-140, -60) + ' 216)"><rect x="0" y="0" width="360" height="150" rx="18" fill="' + col + '"' + EST + "/>" +
      [30, 110, 190, 270].map(function (wx) { return '<rect x="' + wx + '" y="24" width="60" height="50" rx="6" fill="#DDEFF7"' + EST + "/>"; }).join("") +
      '<rect x="0" y="90" width="360" height="10" fill="#F4C430"/><circle cx="70" cy="150" r="20" fill="#3A3A3A"' + EST + '/><circle cx="290" cy="150" r="20" fill="#3A3A3A"' + EST + "/></g>";
    return s;
  };

  E.fonda = function (h, az) {
    var hh = HORAS.atardecer;
    var s = cielo(h, "fonda") + sol(660, h.solY, h);
    s += '<rect x="-10" y="300" width="820" height="160" fill="#C9A66B"' + EST + '/><rect x="-10" y="300" width="820" height="160" fill="url(#pt-fino)" opacity=".15"/>';
    // ramada
    s += '<rect x="40" y="110" width="14" height="200" fill="#8C5A34"' + EST + '/><rect x="746" y="110" width="14" height="200" fill="#8C5A34"' + EST + '/><rect x="390" y="110" width="14" height="200" fill="#8C5A34"' + EST + "/>";
    s += '<path d="M20 120 C200 90 600 90 780 120 L780 140 C600 112 200 112 20 140Z" fill="#7A9A3A"' + EST + "/>";
    for (var i = 0; i < 26; i++) s += '<path d="M' + (30 + i * 29) + " " + (112 - (i % 2) * 8) + " q8 -26 16 0" + '" fill="#5E8A2E" stroke="' + T + '" stroke-width="2"/>';
    // banderines tricolor
    s += '<path d="M54 150 Q230 190 400 150 Q570 190 750 150" fill="none" stroke="' + T + '" stroke-width="2.5"/>';
    for (var b = 0; b < 22; b++) {
      var t = b / 21, x = 54 + t * 696, yy = 150 + Math.sin(t * Math.PI * 2 % Math.PI) * 30;
      yy = 150 + (t < 0.5 ? Math.sin(t * 2 * Math.PI) : Math.sin((t - 0.5) * 2 * Math.PI)) * 34;
      s += '<path d="M' + (x - 10).toFixed(0) + " " + yy.toFixed(0) + " l10 22 l10 -22z" + '" fill="' + ["#C8312B", "#FFF8E6", "#2F6690"][b % 3] + '" stroke="' + T + '" stroke-width="1.8"/>';
    }
    s += letrero(300, 40, 200, 40, "FONDA LA PATRIA", "#C8312B", "#FFF8E6", 18);
    // mesas con empanadas
    s += '<rect x="80" y="280" width="200" height="16" fill="#8C5A34"' + EST + '/><path d="M100 296 V340 M260 296 V340" stroke="' + T + '" stroke-width="6"/>';
    s += '<path d="M110 280 C112 266 150 266 152 280Z M160 280 C162 266 200 266 202 280Z" fill="#E0A23A"' + EST + "/>";
    s += '<g transform="translate(560 230)"><rect x="0" y="0" width="140" height="80" fill="#B9472A"' + EST + '/><text x="70" y="34" text-anchor="middle" font-family="Rotulo, Impact" font-size="16" fill="#FFF8E6">EMPANADAS</text><text x="70" y="60" text-anchor="middle" font-family="Titular, Arial Black" font-size="18" fill="#F4C430">$2.500</text></g>';
    return s;
  };

  E.taller = function (h, az) {
    var s = '<rect width="800" height="450" fill="#C9C2B0"/><rect width="800" height="450" fill="url(#pt-fino)" opacity=".12"/>';
    s += letrero(240, 18, 320, 44, "TALLER MECÁNICO DON NELSON", "#1F3F66", "#F4C430", 17);
    // panel de herramientas
    s += '<rect x="40" y="90" width="300" height="160" fill="#8C5A34"' + EST + "/>";
    for (var i = 0; i < 7; i++) {
      var x = 60 + i * 40;
      s += '<path d="M' + x + " 110 V" + (170 + (i % 3) * 20) + '" stroke="' + T + '" stroke-width="8" stroke-linecap="round"/><path d="M' + x + " 110 V" + (170 + (i % 3) * 20) + '" stroke="#9AA3A8" stroke-width="4" stroke-linecap="round"/>';
      s += '<circle cx="' + x + '" cy="' + (176 + (i % 3) * 20) + '" r="8" fill="none" stroke="' + T + '" stroke-width="4"/>';
    }
    // neumáticos
    [[420, 240], [470, 250], [445, 210]].forEach(function (n) { s += '<circle cx="' + n[0] + '" cy="' + n[1] + '" r="30" fill="#3A3A3A"' + EST + '/><circle cx="' + n[0] + '" cy="' + n[1] + '" r="12" fill="#9AA3A8"' + EST + "/>"; });
    s += '<rect x="-10" y="290" width="820" height="170" fill="#8A8A84"' + EST + '/><path d="M-10 290 H810" stroke="#F4C430" stroke-width="6" stroke-dasharray="40 20"/>';
    s += '<ellipse cx="640" cy="360" rx="70" ry="14" fill="' + T + '" opacity=".35"/>';
    // auto levantado
    var c = az.uno(["#C8312B", "#2F6690", "#F4C430", "#4F8A3C"]);
    s += '<g transform="translate(540 180)"><path d="M0 70 L20 30 C30 10 50 6 80 6 L150 6 C180 6 200 20 210 40 L250 50 C262 52 266 60 266 70 L266 90 L0 90Z" fill="' + c + '"' + EST + '/><path d="M40 34 L56 14 H120 V34Z M130 34 V14 H160 C176 14 188 22 196 34Z" fill="#DDEFF7"' + EST + '/><circle cx="60" cy="92" r="24" fill="#3A3A3A"' + EST + '/><circle cx="210" cy="92" r="24" fill="#3A3A3A"' + EST + '/><rect x="40" y="116" width="10" height="60" fill="#5C5C66"' + EST + '/><rect x="210" y="116" width="10" height="60" fill="#5C5C66"' + EST + "/></g>";
    return s;
  };

  E.mercado = function (h, az) {
    var s = '<rect width="800" height="450" fill="#DDE6E2"/>';
    // estructura metálica
    s += '<path d="M0 130 Q400 -40 800 130" fill="#BFD3CF"' + EST + "/>";
    for (var i = 0; i < 9; i++) s += '<path d="M' + (i * 100) + " 130 Q" + (i * 100 + 50) + " 40 " + (i * 100 + 100) + ' 130" fill="none" stroke="#3E7C8C" stroke-width="5"/>';
    s += '<rect x="-10" y="126" width="820" height="12" fill="#3E7C8C"' + EST + "/>";
    s += letrero(270, 150, 260, 40, "MERCADO CENTRAL", "#3E7C8C", "#FFF8E6", 20);
    // puestos
    var puestos = [["PESCADOS", "#2F6690"], ["MARISCOS", "#C8312B"], ["VERDURAS", "#4F8A3C"]];
    puestos.forEach(function (p, j) {
      var x = 20 + j * 265;
      s += '<rect x="' + x + '" y="210" width="240" height="30" fill="' + p[1] + '"' + EST + '/><text x="' + (x + 120) + '" y="232" text-anchor="middle" font-family="Rotulo, Impact" font-size="17" fill="#FFF8E6">' + p[0] + "</text>";
      s += '<rect x="' + x + '" y="290" width="240" height="40" fill="#FFF8E6"' + EST + "/>";
      for (var k = 0; k < 5; k++) {
        if (j === 0) s += '<path d="M' + (x + 14 + k * 46) + " 290 q16 -14 32 0 q-16 14 -32 0z M" + (x + 46 + k * 46) + " 290 l8 -6 v12z" + '" fill="#9AA3A8" stroke="' + T + '" stroke-width="2"/>';
        else if (j === 1) s += '<ellipse cx="' + (x + 26 + k * 46) + '" cy="286" rx="16" ry="8" fill="#3E2A4A" stroke="' + T + '" stroke-width="2"/>';
        else s += '<circle cx="' + (x + 26 + k * 46) + '" cy="282" r="12" fill="' + az.uno(["#C8312B", "#7AA23A", "#F4C430"]) + '" stroke="' + T + '" stroke-width="2"/>';
      }
    });
    s += '<rect x="-10" y="330" width="820" height="130" fill="#B9C7CF"' + EST + "/>";
    for (var t = 0; t < 12; t++) s += '<path d="M' + (t * 70) + " 330 V460 M-10 " + (360 + (t % 4) * 30) + " H810" + '" stroke="#9AA3A8" stroke-width="2"/>';
    return s;
  };

  E.sala = function (h, az) {
    var s = '<rect width="800" height="450" fill="#E9DFC4"/><rect width="800" height="450" fill="url(#pt-blanco)" opacity=".3"/>';
    s += '<rect x="170" y="50" width="460" height="190" fill="#2E5A44"' + EST + '/><rect x="160" y="238" width="480" height="10" fill="#8C5A34"' + EST + "/>";
    s += '<text x="400" y="110" text-anchor="middle" font-family="Globo, Comic Sans MS" font-weight="700" font-size="26" fill="#FFF8E6">' + az.uno(["Lenguaje: los refranes", "Hoy: prueba de lectura", "Tarea: dichos chilenos", "Refrán del día"]) + "</text>";
    s += '<path d="M220 150 H560 M220 190 H480" stroke="#FFF8E6" stroke-width="3" opacity=".7"/>';
    s += '<g transform="translate(720 70)"><circle r="30" fill="#FFF8E6"' + EST + '/><path d="M0 0 V-18 M0 0 L14 8" stroke="' + T + '" stroke-width="4" stroke-linecap="round"/></g>';
    s += '<rect x="20" y="60" width="110" height="150" fill="#9FD3EC"' + EST + '/><path d="M75 60 V210 M20 135 H130" stroke="' + T + '" stroke-width="4"/>';
    s += '<rect x="-10" y="300" width="820" height="160" fill="#B98552"' + EST + '/><rect x="-10" y="300" width="820" height="160" fill="url(#rayado)" opacity=".1"/>';
    for (var i = 0; i < 4; i++) s += '<rect x="' + (30 + i * 200) + '" y="300" width="140" height="18" fill="#C99A5B"' + EST + '/><path d="M' + (50 + i * 200) + " 318 V360 M" + (150 + i * 200) + ' 318 V360" stroke="' + T + '" stroke-width="5"/>';
    return s;
  };

  var LISTA = [
    { clave: "feria", nombre: "La feria libre" },
    { clave: "cerro", nombre: "Los cerros del puerto" },
    { clave: "campo", nombre: "El campo" },
    { clave: "paradero", nombre: "El paradero" },
    { clave: "plaza", nombre: "La plaza de armas" },
    { clave: "cocina", nombre: "La cocina de la casa" },
    { clave: "liceo", nombre: "El liceo" },
    { clave: "caleta", nombre: "La caleta" },
    { clave: "cancha", nombre: "La cancha de fútbol" },
    { clave: "almacen", nombre: "El almacén del barrio" },
    { clave: "estacion", nombre: "La estación de trenes" },
    { clave: "fonda", nombre: "La fonda" },
    { clave: "taller", nombre: "El taller mecánico" },
    { clave: "mercado", nombre: "El mercado" },
    { clave: "sala", nombre: "La sala de clases" }
  ];

  DDH.Escenarios = {
    lista: LISTA,
    horas: Object.keys(HORAS),
    svg: function (clave, op) {
      op = op || {};
      var az = op.azar || new DDH.Azar(DDH.nuevaSemilla());
      var h = HORAS[op.hora || "manana"] || HORAS.manana;
      var f = E[clave] || E.feria;
      var tinte = h.tinte ? '<rect width="800" height="450" fill="' + h.tinte + '" opacity=".14" style="mix-blend-mode:multiply"/>' : "";
      return '<svg class="escenario" viewBox="0 0 800 450" preserveAspectRatio="' + (op.ajuste || "xMidYMax slice") + '" aria-hidden="true">' +
        '<g filter="url(#trazo-fondo)">' + f(h, az) + "</g>" + tinte + "</svg>";
    }
  };
})();
