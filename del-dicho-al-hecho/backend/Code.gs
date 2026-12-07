/* =====================================================================
   DEL DICHO AL HECHO · Servidor de evaluaciones (Google Apps Script)
   Liceo Manuel Bulnes · Lengua y Literatura · Prof. Víctor Castro

   Recibe los resultados de las partidas EVALUADAS, los valida, recalcula
   las notas con el banco de respuestas, genera el informe PDF (A4), lo
   guarda en Google Drive y registra la evaluación en Google Sheets.

   Archivos del proyecto de Apps Script:
     · Code.gs          (este archivo)
     · Plantilla.html   (plantilla institucional del informe)
     · appsscript.json  (manifiesto: zona horaria y permisos)

   Primera vez: completa CONFIG, ejecuta la función «configurar» y luego
   implementa como aplicación web (ver README.md del juego).
   ===================================================================== */

/* ---------------------------- CONFIGURACIÓN ---------------------------- */
var CONFIG = {
  // Dirección pública del juego en GitHub Pages (con / al final).
  // Desde ahí el servidor lee el banco de respuestas y los logos.
  URL_JUEGO: 'https://victorcastro-check.github.io/juegos-LMB/del-dicho-al-hecho/',

  // Identificadores de la carpeta de Drive y de la planilla (opcionales).
  // Si los dejas vacíos, «configurar» los busca por nombre o los crea.
  ID_CARPETA: '',
  ID_PLANILLA: '',

  NOMBRE_CARPETA: 'Del dicho al hecho - Evaluaciones',
  NOMBRE_PLANILLA: 'Del dicho al hecho - Registro de evaluaciones',
  ZONA: 'America/Santiago',
  EXIGENCIA: 60,                 // % para la nota 4,0
  TIEMPO_MINIMO_MIN: 8,          // menos minutos activos → el informe queda «para revisar»
  ENVIOS_POR_MINUTO: 120,        // límite de envíos por minuto (todo el liceo)
  CURSOS: ['1° Medio A', '1° Medio B', '1° Medio C', '1° Medio D', '1° Medio E', '1° Medio F']
};
var VERSION_SERVIDOR = '1.0.0';

/* ------------------------- CONSTANTES DEL JUEGO ------------------------ */
var HABILIDADES = [
  { clave: 'interpretacion', nombre: 'Interpretación del lenguaje figurado', corto: 'Interpretación', peso: 0.30, etapa: 1 },
  { clave: 'contexto', nombre: 'Comprensión contextual', corto: 'Contexto', peso: 0.30, etapa: 2 },
  { clave: 'completacion', nombre: 'Completación de refranes', corto: 'Completación', peso: 0.10, etapa: 3 },
  { clave: 'correccion', nombre: 'Corrección de refranes', corto: 'Corrección', peso: 0.10, etapa: 3 },
  { clave: 'aplicacion', nombre: 'Aplicación de refranes', corto: 'Aplicación', peso: 0.20, etapa: 3 }
];
var MATRIZ = { pares: [3, 3, 2], senuelos: [2, 2, 2], contexto: [3, 3, 2], desafios: [{ A: 2, B: 1, C: 2 }, { A: 1, B: 2, C: 2 }, { A: 1, B: 1, C: 2 }] };
var MECANICAS = ['fragmento', 'arrastrar', 'ordenar', 'opciones'];
var TIPO_HAB = { A: 'completacion', B: 'correccion', C: 'aplicacion' };
var NOMBRE_MEC = { fragmento: 'elegir el final', arrastrar: 'arrastrar palabras', ordenar: 'ordenar el refrán', opciones: 'completar el espacio' };
var SELLOS = { clavo: '¡Diste en el clavo!', entendedor: 'A buen entendedor…', zorro: 'Viejo zorro', lengua: 'Sin pelos en la lengua', querer: 'Querer es poder',
  nohaymal: 'No hay mal que por bien no venga', prevenir: 'Más vale prevenir que curar', poco: 'Poco a poco se anda lejos', sigue: 'El que la sigue, la consigue',
  pajaro: 'Más vale pájaro en mano', maestro: 'Maestro de los refranes', diablo: 'Más sabe el diablo por viejo' };
var ENCABEZADOS = ['Fecha', 'Estudiante', 'Curso', 'N° de intento', 'Nota interpretación', 'Nota comprensión contextual', 'Nota completación',
  'Nota corrección', 'Nota aplicación', '% de logro general', 'Nota final', 'Tiempo empleado', 'ID de partida', 'Estado del informe',
  'Enlace al PDF', 'Recibo', 'Código de sesión', 'Observaciones', 'Nota informada por el juego', 'ID del archivo', 'Clave del estudiante', 'Verificador', 'Inicio de proceso'];
var COL = {}; ENCABEZADOS.forEach(function (h, i) { COL[h] = i + 1; });
var ENC_SESIONES = ['Código', 'Curso (opcional)', 'Activa (SÍ/NO)', 'Desde (opcional)', 'Hasta (opcional)', 'Descripción'];
var ENC_BITACORA = ['Fecha', 'Acción', 'ID de partida', 'Detalle'];

/* ======================================================================
   1. CONFIGURACIÓN INICIAL (ejecutar una vez desde el editor)
   ====================================================================== */
function configurar() {
  var props = PropertiesService.getScriptProperties();
  var carpeta = obtenerCarpeta_(true);
  var ss = obtenerPlanilla_(true, carpeta);
  try { ss.setSpreadsheetTimeZone(CONFIG.ZONA); ss.setSpreadsheetLocale('es_CL'); } catch (e) {}
  prepararHojas_(ss);
  if (!props.getProperty('SECRETO')) props.setProperty('SECRETO', Utilities.getUuid() + Utilities.getUuid());
  var banco = null, avisoBanco = '';
  try { banco = cargarBanco_(true); }
  catch (e) { avisoBanco = '⚠ Aún no se pudo leer el banco desde ' + CONFIG.URL_JUEGO + ' (' + e.message + '). Revisa URL_JUEGO o publica primero el juego en GitHub Pages y vuelve a ejecutar «configurar».'; }
  var resumen = [
    '✓ Carpeta: ' + carpeta.getName() + '  (ID ' + carpeta.getId() + ')',
    '✓ Planilla: ' + ss.getName() + '  (ID ' + ss.getId() + ')',
    '  ' + ss.getUrl(),
    banco ? '✓ Banco de respuestas leído desde ' + CONFIG.URL_JUEGO + ': ' + Object.keys(banco.R).length + ' refranes, ' + Object.keys(banco.S).length + ' historietas, ' +
      Object.keys(banco.A).length + ' completar, ' + Object.keys(banco.B).length + ' corregir, ' + Object.keys(banco.C).length + ' aplicar.' : avisoBanco,
    '✓ Clave secreta de recibos creada (se guarda en las propiedades del script, nunca en GitHub).',
    'Siguiente paso: Implementar → Nueva implementación → Aplicación web.'
  ];
  Logger.log(resumen.join('\n'));
  return resumen.join('\n');
}

/* Crea un informe de prueba con datos ficticios (para revisar el PDF). */
function generarInformeDePrueba() {
  var banco = cargarBanco_(false);
  var datos = payloadDePrueba_(banco);
  var r = procesarEnvio_(datos, { prueba: true });
  Logger.log(JSON.stringify(r));
  return r;
}

/* ======================================================================
   2. PUNTOS DE ENTRADA DE LA APLICACIÓN WEB
   ====================================================================== */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var r;
  try {
    if (p.accion === 'sesion') r = consultarSesion_(p.codigo, p.curso);
    else if (p.accion === 'verificar') r = verificarEnvio_(p.id, p.token);
    else r = { ok: true, servicio: 'Del dicho al hecho · servidor de evaluaciones', version: VERSION_SERVIDOR, hora: fechaTexto_(new Date(), 'dd/MM/yyyy HH:mm:ss') };
  } catch (err) {
    r = { ok: false, error: 'Error del servidor: ' + err.message };
  }
  return salida_(r, p.callback);
}

function doPost(e) {
  var datos, r;
  try { datos = JSON.parse(e.postData.contents); }
  catch (err) { return salida_({ ok: false, error: 'Los datos enviados no se pudieron leer.', reintentar: false }); }
  try {
    r = procesarEnvio_(datos, {});
  } catch (err) {
    if (err && err.rechazo) r = { ok: false, error: err.message, codigo: err.codigo || 'RECHAZADO', reintentar: !!err.reintentar };
    else { bitacora_('error', datos && datos.idPartida, String(err && err.stack || err)); r = { ok: false, error: 'Error interno del servidor: ' + (err && err.message), reintentar: true }; }
    if (err && err.rechazo && !err.reintentar) bitacora_('rechazo', datos && datos.idPartida, err.message);
  }
  return salida_(r);
}

/* Respuesta JSON, o JSONP si viene ?callback= (verificación sin CORS) */
function salida_(obj, callback) {
  if (callback && /^[A-Za-z_$][\w$]{0,60}$/.test(callback)) {
    return ContentService.createTextOutput(callback + '(' + JSON.stringify(obj) + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function rechazo_(mensaje, codigo, reintentar) { var e = new Error(mensaje); e.rechazo = true; e.codigo = codigo; e.reintentar = !!reintentar; return e; }

/* ======================================================================
   3. PROCESAMIENTO DE UN ENVÍO
   ====================================================================== */
function procesarEnvio_(d, op) {
  op = op || {};
  validarEstructura_(d);
  if (!op.prueba) limiteFrecuencia_();

  // --- sesión de evaluación ---
  // la ventana Desde/Hasta se compara con la hora de INICIO de la partida: un informe que quedó
  // pendiente por falta de conexión se acepta después, mientras la sesión siga activa (SÍ).
  var sesion = op.prueba ? { valida: true, curso: '' } : consultarSesion_(d.sesion, d.jugador.curso, new Date(d.inicio));
  if (!sesion.valida) throw rechazo_(sesion.mensaje || 'El código de sesión no está activo.', 'SESION');

  // --- banco del servidor, plan y respuestas (no necesita bloqueo) ---
  var banco = cargarBanco_(false);
  var problemas = validarPlan_(d.plan, banco);
  if (problemas.length) throw rechazo_('La partida no corresponde al banco del juego (' + problemas.slice(0, 3).join('; ') + ').', 'PLAN');
  var res = recalcular_(d, banco);

  // --- observaciones verificables ---
  var obs = res.observaciones.slice();
  var minutos = (Number(d.tiempoActivoMs) || 0) / 60000;
  var dur = (new Date(d.fin) - new Date(d.inicio)) / 60000;
  if (minutos < CONFIG.TIEMPO_MINIMO_MIN) obs.push('Tiempo activo muy breve (' + minutos.toFixed(1) + ' min): revisar.');
  if (!(dur > 0) || dur > 24 * 60) obs.push('Fechas de inicio y término inconsistentes.');
  var notaJuego = d.resultadoCliente && Number(d.resultadoCliente.nota);
  if (notaJuego && Math.abs(notaJuego - res.nota) > 0.05) obs.push('Nota recalculada por el servidor (el juego informó ' + formatoNota_(notaJuego) + ').');
  if (res.pendientes) obs.push(res.pendientes + ' desafío(s) sin responder.');

  var hoja = obtenerPlanilla_(false).getSheetByName('Evaluaciones');
  var verificador = verificador_(d.token), clave = claveEstudiante_(d.jugador);

  // --- 1) reserva de la fila, con bloqueo (evita duplicados con envíos simultáneos) ---
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw rechazo_('El servidor está ocupado. Tu informe se reintentará en un momento.', 'OCUPADO', true);
  var fila, intento;
  try {
    fila = buscarFila_(hoja, d.idPartida);
    if (fila) {
      var previo = leerFila_(hoja, fila);
      if (previo['Verificador'] !== verificador) throw rechazo_('Este identificador de partida ya fue usado por otro envío.', 'ID_USADO');
      if (/^Generado|^Prueba/.test(previo['Estado del informe'])) {
        return { ok: true, estado: 'duplicado', idPartida: d.idPartida, recibo: previo['Recibo'], notaOficial: num_(previo['Nota final']), intento: previo['N° de intento'], mensaje: 'Este informe ya estaba registrado; no se duplicó.' };
      }
      if (/^Procesando/.test(previo['Estado del informe']) && Date.now() - new Date(previo['Inicio de proceso']).getTime() < 3 * 60000) {
        throw rechazo_('Tu informe se está generando. Espera un momento.', 'EN_PROCESO', true);
      }
      intento = previo['N° de intento'];   // un intento anterior falló: se reutiliza la misma fila
    } else {
      intento = contarIntentos_(hoja, clave) + 1;
    }
    fila = escribirFila_(hoja, fila, filaDatos_(d, res, { intento: intento, estado: 'Procesando', recibo: '', archivo: null, clave: clave, verificador: verificador, obs: obs }));
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }

  // --- 2) informe PDF (sin bloqueo: varios estudiantes pueden generarse a la vez) ---
  var recibo = recibo_(d.idPartida + '|' + res.nota.toFixed(1) + '|' + d.token);
  var info = armarInforme_(d, res, { intento: intento, recibo: recibo, fecha: new Date(), sesion: d.sesion, observaciones: obs, prueba: !!op.prueba });
  var archivo, estado;
  try {
    archivo = crearPdf_(info, d.jugador.curso);
    estado = (op.prueba ? 'Prueba' : 'Generado') + (obs.length ? ' · revisar' : '');
  } catch (err) {
    escribirFila_(hoja, fila, filaDatos_(d, res, { intento: intento, estado: 'Error al generar PDF: ' + err.message, recibo: '', archivo: null, clave: clave, verificador: verificador, obs: obs }));
    bitacora_('error_pdf', d.idPartida, String(err && err.stack || err));
    return { ok: false, error: 'No se pudo generar el informe PDF. Reintenta en un momento.', reintentar: true };
  }
  // --- 3) registro final en la fila reservada ---
  escribirFila_(hoja, fila, filaDatos_(d, res, { intento: intento, estado: estado, recibo: recibo, archivo: archivo, clave: clave, verificador: verificador, obs: obs }));
  SpreadsheetApp.flush();
  bitacora_(op.prueba ? 'prueba' : 'registro', d.idPartida, 'Nota ' + formatoNota_(res.nota) + ' · ' + estado);
  return { ok: true, estado: 'registrado', idPartida: d.idPartida, recibo: recibo, notaOficial: res.nota, intento: intento, observado: obs.length > 0 };
}

/* Verificación independiente: la fila existe, el PDF existe y el token coincide */
function verificarEnvio_(id, token) {
  if (!/^DDH-\d{8}-\d{4}-[0-9A-Z]{4}$/.test(String(id || ''))) return { ok: false, error: 'Identificador inválido.' };
  if (!/^[0-9a-f]{16,64}$/.test(String(token || ''))) return { ok: false, error: 'Token inválido.' };
  var hoja = obtenerPlanilla_(false).getSheetByName('Evaluaciones');
  var fila = buscarFila_(hoja, id);
  if (!fila) return { ok: true, estado: 'no_encontrado', idPartida: id };
  var r = leerFila_(hoja, fila);
  if (r['Verificador'] !== verificador_(token)) return { ok: false, error: 'El token no corresponde a esta partida.' };
  if (!/^Generado|^Prueba/.test(r['Estado del informe'])) return { ok: true, estado: 'con_error', idPartida: id, detalle: r['Estado del informe'] };
  var existe = false;
  try { var f = DriveApp.getFileById(r['ID del archivo']); existe = !f.isTrashed(); } catch (e) { existe = false; }
  if (!existe) return { ok: true, estado: 'sin_archivo', idPartida: id };
  return { ok: true, estado: 'registrado', idPartida: id, recibo: r['Recibo'], notaOficial: num_(r['Nota final']), intento: r['N° de intento'], observado: /revisar/.test(r['Estado del informe']) };
}

/* ======================================================================
   4. VALIDACIONES
   ====================================================================== */
var NOMBRE_VALIDO = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,60}$/;
function validarEstructura_(d) {
  if (!d || d.tipo !== 'ddh-resultado' || d.version !== 6) throw rechazo_('Formato de datos desconocido.', 'FORMATO');
  if (d.modo !== 'evaluada') throw rechazo_('Las partidas de práctica no generan informes oficiales.', 'PRACTICA');
  if (!/^DDH-\d{8}-\d{4}-[0-9A-Z]{4}$/.test(String(d.idPartida))) throw rechazo_('Identificador de partida inválido.', 'ID');
  if (!/^[0-9a-f]{16,64}$/.test(String(d.token))) throw rechazo_('Token de partida inválido.', 'TOKEN');
  if (!/^[A-Z0-9-]{3,20}$/.test(String(d.sesion || ''))) throw rechazo_('Falta el código de sesión.', 'SESION');
  var j = d.jugador || {};
  if (!NOMBRE_VALIDO.test(j.nombres || '') || !NOMBRE_VALIDO.test(j.apellidos || '')) throw rechazo_('Nombres o apellidos inválidos.', 'JUGADOR');
  if (CONFIG.CURSOS.indexOf(j.curso) === -1) throw rechazo_('Curso inválido.', 'CURSO');
  if (isNaN(new Date(d.inicio)) || isNaN(new Date(d.fin))) throw rechazo_('Fechas inválidas.', 'FECHAS');
  if (new Date(d.fin) > new Date(Date.now() + 10 * 60000)) throw rechazo_('La fecha de término está en el futuro.', 'FECHAS');
  if (!d.plan || !d.respuestas || typeof d.respuestas !== 'object') throw rechazo_('Faltan el plan o las respuestas.', 'PLAN');
  if (JSON.stringify(d).length > 200000) throw rechazo_('Datos demasiado grandes.', 'TAMANO');
}
function limiteFrecuencia_() {
  var c = CacheService.getScriptCache(), k = 'frec_' + Math.floor(Date.now() / 60000);
  var n = Number(c.get(k) || 0) + 1;
  c.put(k, String(n), 120);
  if (n > CONFIG.ENVIOS_POR_MINUTO) throw rechazo_('Demasiados envíos en este minuto. Reintenta en un momento.', 'FRECUENCIA', true);
}

/* Sesiones: hoja «Sesiones» administrada por el profesor */
function consultarSesion_(codigo, curso, referencia) {
  codigo = String(codigo || '').trim().toUpperCase();
  if (!/^[A-Z0-9-]{3,20}$/.test(codigo)) return { ok: true, valida: false, mensaje: 'Código con formato inválido.' };
  var hoja = obtenerPlanilla_(false).getSheetByName('Sesiones');
  var filas = hoja.getLastRow() > 1 ? hoja.getRange(2, 1, hoja.getLastRow() - 1, 5).getValues() : [];
  var ahora = referencia || new Date();
  for (var i = 0; i < filas.length; i++) {
    var f = filas[i];
    if (String(f[0]).trim().toUpperCase() !== codigo) continue;
    var activa = /^(s[ií]|si|true|verdadero|x|✓|1)$/i.test(String(f[2]).trim());
    if (!activa) return { ok: true, valida: false, mensaje: 'Ese código de sesión no está activo.' };
    if (f[3] && new Date(f[3]) > ahora) return { ok: true, valida: false, mensaje: referencia ? 'La partida comenzó antes del inicio de la sesión.' : 'La sesión todavía no comienza.' };
    if (f[4] && new Date(f[4]) < ahora) return { ok: true, valida: false, mensaje: referencia ? 'La partida comenzó después del cierre de la sesión.' : 'La sesión ya terminó.' };
    var cursoSesion = String(f[1] || '').trim();
    if (cursoSesion && curso && cursoSesion !== curso) return { ok: true, valida: false, mensaje: 'Este código es para ' + cursoSesion + '.' };
    return { ok: true, valida: true, curso: cursoSesion };
  }
  return { ok: true, valida: false, mensaje: 'No existe una sesión con ese código.' };
}

/* El plan debe coincidir con la estructura y el banco del juego */
function validarPlan_(p, B) {
  var err = [];
  var usados = {};
  function ref(id) { if (usados[id]) err.push('refrán repetido ' + id); usados[id] = true; }
  try {
    if (!p.pares || p.pares.length !== 3 || !p.contexto || p.contexto.length !== 3 || !p.desafios || p.desafios.length !== 3) return ['estructura incompleta'];
    p.pares.forEach(function (r, i) {
      if (!r.refranes || r.refranes.length !== MATRIZ.pares[i]) err.push('pares ronda ' + (i + 1));
      (r.refranes || []).forEach(function (id) { if (!B.R[id]) err.push('refrán ' + id); else if (B.R[id].d !== i + 1) err.push('dificultad ' + id); ref(id); });
      if (!r.senuelos || r.senuelos.length !== MATRIZ.senuelos[i]) err.push('tarjetas trampa ronda ' + (i + 1));
      (r.senuelos || []).forEach(function (id) { if (!B.R[id]) err.push('trampa ' + id); });
    });
    p.contexto.forEach(function (r, i) {
      if (!r.items || r.items.length !== MATRIZ.contexto[i]) err.push('historietas ronda ' + (i + 1));
      (r.items || []).forEach(function (x) {
        var s = B.S[x.id];
        if (!s) return err.push('historieta ' + x.id);
        if (s.d !== i + 1) err.push('dificultad ' + x.id);
        if (x.refran !== s.r) err.push('respuesta ' + x.id);
        var alts = x.alternativas || [];
        if (alts.length !== 4 || alts.indexOf(s.r) === -1 || alts.some(function (a) { return a !== s.r && s.a.indexOf(a) === -1; })) err.push('alternativas ' + x.id);
        ref(s.r);
      });
    });
    var mecs = [];
    p.desafios.forEach(function (r, i) {
      var cuenta = { A: 0, B: 0, C: 0 };
      r.forEach(function (x) {
        var it = B[x.tipo] && B[x.tipo][x.id];
        if (!it) return err.push('desafío ' + x.id);
        cuenta[x.tipo]++;
        if (it.d !== i + 1) err.push('dificultad ' + x.id);
        if (x.tipo === 'A') { if (MECANICAS.indexOf(x.mec) === -1) err.push('mecánica ' + x.id); mecs.push(x.mec); }
        ref(it.r);
      });
      ['A', 'B', 'C'].forEach(function (t) { if (cuenta[t] !== MATRIZ.desafios[i][t]) err.push('cantidad ' + t + ' ronda ' + (i + 1)); });
    });
    if (mecs.length === 4 && mecs.filter(function (m, k) { return mecs.indexOf(m) === k; }).length !== 4) err.push('mecánicas repetidas');
  } catch (e) { err.push('plan ilegible'); }
  return err;
}

/* ======================================================================
   5. RECÁLCULO DE LA NOTA (con el banco del servidor)
   ====================================================================== */
function nota_(pct) {
  pct = Math.max(0, Math.min(100, pct));
  var x = CONFIG.EXIGENCIA;
  var n = pct <= x ? 1 + 3 * (pct / x) : 4 + 3 * ((pct - x) / (100 - x));
  return Math.max(1, Math.min(7, n));
}
function redondear_(n) { return Math.round(n * 10 + 1e-9) / 10; }
function formatoNota_(n) { return redondear_(Number(n)).toFixed(1).replace('.', ','); }
function pct_(n) { return (Math.round(n * 10) / 10).toFixed(1).replace('.', ',').replace(',0', '') + ' %'; }

/* Primer intento correcto (1 o 2) entre los dos primeros intentos; 0 si no hay */
function primerAcierto_(lista, esCorrecta) {
  for (var i = 0; i < Math.min(2, lista.length); i++) if (esCorrecta(lista[i])) return i + 1;
  return 0;
}
function recalcular_(d, B) {
  var R = d.respuestas || {}, P = d.plan, detalle = [], obs = [];
  var porHab = { interpretacion: [], contexto: [], completacion: [], correccion: [], aplicacion: [] };
  function txt(s, n) { s = String(s == null ? '' : s); return s.length > (n || 90) ? s.slice(0, (n || 90) - 1) + '…' : s; }
  function registrar(h, item) { porHab[h].push(item); detalle.push(item); }
  function evaluar(base, lista, valida, correcta, asistido) {
    var invalidas = lista.slice(0, 2).filter(function (x) { return !valida(x); }).length;
    var a = invalidas ? 0 : primerAcierto_(lista, correcta);
    base.intentos = Math.min(2, lista.length);
    if (invalidas) { base.estado = 'inválido'; base.puntaje = 0; obs.push('Respuesta no válida en ' + base.id + '.'); }
    else if (asistido) { base.estado = 'asistido'; base.puntaje = 0; }
    else if (!lista.length) { base.estado = 'pendiente'; base.puntaje = 0; }
    else { base.estado = a === 1 ? 'primero' : a === 2 ? 'segundo' : 'incorrecto'; base.puntaje = a === 1 ? 1 : a === 2 ? 0.5 : 0; }
    return base;
  }
  // Etapa 1 · pares
  P.pares.forEach(function (ronda, i) {
    var mesa = ronda.refranes.concat(ronda.senuelos);
    ronda.refranes.forEach(function (id) {
      var x = (R.pares || {})[id] || {}, ints = (x.intentos || []).map(function (y) { return y && y.significado; });
      registrar('interpretacion', evaluar({ id: id, habilidad: 'interpretacion', etapa: 1, ronda: i + 1, refran: id,
        desafio: 'Pareja: «' + B.R[id].t + '»',
        respuestas: ints.slice(0, 2).map(function (s) { return B.R[s] ? txt(B.R[s].s) : '(tarjeta desconocida)'; }),
        correcta: txt(B.R[id].s) }, ints, function (s) { return mesa.indexOf(s) !== -1; }, function (s) { return s === id; }, !!x.asistido));
    });
  });
  // Etapa 2 · contexto
  P.contexto.forEach(function (ronda, i) {
    ronda.items.forEach(function (it) {
      var s = B.S[it.id], x = (R.contexto || {})[it.id] || {}, el = x.elecciones || [];
      registrar('contexto', evaluar({ id: it.id, habilidad: 'contexto', etapa: 2, ronda: i + 1, refran: s.r,
        desafio: 'Historieta ' + it.id,
        respuestas: el.slice(0, 2).map(function (r) { return B.R[r] ? '«' + B.R[r].t + '»' : '(desconocida)'; }),
        correcta: '«' + B.R[s.r].t + '»' }, el, function (r) { return it.alternativas.indexOf(r) !== -1; }, function (r) { return r === s.r; }, !!x.asistido));
    });
  });
  // Etapa 3 · completar, corregir y aplicar
  P.desafios.forEach(function (ronda, i) {
    ronda.forEach(function (pl) {
      var it = B[pl.tipo][pl.id], x = (R.desafios || {})[pl.id] || {}, resp = x.respuestas || [];
      var base = { id: pl.id, habilidad: TIPO_HAB[pl.tipo], etapa: 3, ronda: i + 1, refran: it.r }, valida, correcta, ver, cor;
      var texto = B.R[it.r].t;
      if (pl.tipo === 'A') {
        base.desafio = 'Completar (' + NOMBRE_MEC[pl.mec] + '): «' + texto + '»';
        if (pl.mec === 'fragmento') { valida = function (v) { return [it.fin].concat(it.fal).indexOf(v) !== -1; }; correcta = function (v) { return v === it.fin; }; cor = it.fin; }
        else if (pl.mec === 'opciones') { valida = function (v) { return [it.h[0], it.p[0], it.p[1]].indexOf(v) !== -1; }; correcta = function (v) { return v === it.h[0]; }; cor = it.h[0]; }
        else {
          var esperado = pl.mec === 'ordenar' ? it.seg : it.h, permitidas = pl.mec === 'ordenar' ? it.seg : it.h.concat(it.p);
          valida = function (v) { var a = String(v).split(' | '); return a.length === esperado.length && a.every(function (w) { return permitidas.indexOf(w) !== -1; }); };
          correcta = function (v) { return String(v) === esperado.join(' | '); };
          cor = esperado.join(' | ');
        }
        ver = function (v) { return txt(v); };
      } else if (pl.tipo === 'B') {
        base.desafio = 'Corregir: «' + it.fr.join(' ') + '»';
        function norm(v) { if (v && typeof v === 'object') return { f: Number(v.fragmento), r: v.reemplazo }; var m = String(v).split(' → '); return { f: it.fr.indexOf(m[0]), r: m[1] }; }
        valida = function (v) { var n = norm(v); return n.f >= 0 && n.f < it.fr.length && it.op.indexOf(n.r) !== -1; };
        correcta = function (v) { var n = norm(v); return n.f === it.m && it.ac.indexOf(n.r) !== -1; };
        ver = function (v) { var n = norm(v); return '«' + (it.fr[n.f] || '?') + '» → «' + n.r + '»'; };
        cor = '«' + it.fr[it.m] + '» → «' + it.ac[0] + '»';
      } else {
        base.desafio = 'Aplicar: aconsejar en la historieta ' + pl.id;
        var refs = it.op.map(function (o) { return o[0]; });
        valida = function (v) { return refs.indexOf(v) !== -1; };
        correcta = function (v) { return v === it.r; };
        ver = function (v) { return B.R[v] ? '«' + B.R[v].t + '»' : '(desconocida)'; };
        cor = '«' + texto + '»';
      }
      base.respuestas = resp.slice(0, 2).map(ver);
      base.correcta = pl.tipo === 'A' ? cor : cor;
      registrar(TIPO_HAB[pl.tipo], evaluar(base, resp, valida, correcta, !!x.asistido));
    });
  });
  var hab = HABILIDADES.map(function (h) {
    var l = porHab[h.clave], suma = 0, c = { primero: 0, segundo: 0, incorrecto: 0, asistido: 0, pendiente: 0, 'inválido': 0 };
    l.forEach(function (x) { suma += x.puntaje; c[x.estado]++; });
    var pct = l.length ? 100 * suma / l.length : 0;
    return { clave: h.clave, nombre: h.nombre, corto: h.corto, peso: h.peso, items: l.length, primero: c.primero, segundo: c.segundo,
      incorrectas: c.incorrecto + c['inválido'] + c.pendiente, asistidas: c.asistido, porcentaje: pct, nota: redondear_(nota_(pct)) };
  });
  var pctFinal = hab.reduce(function (s, h) { return s + h.peso * h.porcentaje; }, 0);
  return { habilidades: hab, porcentaje: pctFinal, nota: redondear_(nota_(pctFinal)), detalle: detalle, observaciones: obs,
    pendientes: detalle.filter(function (x) { return x.estado === 'pendiente'; }).length,
    primerIntento: detalle.filter(function (x) { return x.estado === 'primero'; }).length,
    segundoIntento: detalle.filter(function (x) { return x.estado === 'segundo'; }).length };
}

/* ======================================================================
   6. ANÁLISIS PEDAGÓGICO (solo a partir de los resultados)
   ====================================================================== */
var RECOMENDACION = {
  interpretacion: 'Trabajar el paso del sentido literal al figurado: leer cada refrán, describir la imagen que propone (el camarón, la astilla, el pan en el horno) y explicar con palabras propias qué enseña sobre las personas.',
  contexto: 'Practicar la lectura de situaciones completas antes de elegir: identificar qué le ocurre al personaje al final de la historia y buscar el refrán que resume ese desenlace, descartando los que solo coinciden en palabras.',
  completacion: 'Reforzar la forma fija de los refranes con lectura en voz alta, juegos de completar y atención a su ritmo y rima.',
  correccion: 'Comparar trozo a trozo versiones correctas e incorrectas de los refranes, y distinguir variantes legítimas de errores que cambian el sentido.',
  aplicacion: 'Ejercitar el uso de refranes para aconsejar: plantear situaciones de la vida cotidiana y justificar por qué un refrán ayuda o no a resolver el problema.'
};
var UMBRAL_FORTALEZA = 85, UMBRAL_REFUERZO = 80;
function analisis_(res, d) {
  var H = res.habilidades;
  var fortalezas = H.filter(function (h) { return h.porcentaje >= UMBRAL_FORTALEZA; }).map(function (h) {
    return h.nombre + ': ' + h.primero + ' de ' + h.items + ' desafíos resueltos al primer intento (' + pct_(h.porcentaje) + ' de logro).';
  });
  if (!fortalezas.length) {
    var logradas = H.filter(function (h) { return h.porcentaje >= CONFIG.EXIGENCIA; });
    if (logradas.length) fortalezas = logradas.map(function (h) { return h.nombre + ': logro adecuado (' + pct_(h.porcentaje) + '), sobre el ' + CONFIG.EXIGENCIA + ' % de exigencia.'; });
    else {
      var mejor = H.slice().sort(function (a, b) { return b.porcentaje - a.porcentaje; })[0];
      fortalezas = ['No se observan habilidades sobre el ' + CONFIG.EXIGENCIA + ' % de exigencia. El mejor resultado fue en ' + mejor.nombre.toLowerCase() + ' (' + pct_(mejor.porcentaje) + ').'];
    }
  }
  var refuerzo = H.filter(function (h) { return h.porcentaje < UMBRAL_REFUERZO; }).map(function (h) {
    return h.nombre + ': ' + pct_(h.porcentaje) + ' de logro' + (h.porcentaje < CONFIG.EXIGENCIA ? ' (bajo la exigencia)' : ' (sobre la exigencia, pero con margen de mejora)') +
      '; ' + h.incorrectas + ' sin acierto' + (h.segundo ? ', ' + h.segundo + ' al segundo intento' : '') + (h.asistidas ? ', ' + h.asistidas + ' con el Refranero' : '') + '.';
  });
  if (!refuerzo.length) refuerzo = ['Ninguna habilidad bajo el ' + UMBRAL_REFUERZO + ' % de logro.'];
  var dificiles = res.detalle.filter(function (x) { return x.puntaje < 1; }).map(function (x) {
    return { refran: x.refranTexto, significado: x.significado, habilidad: nombreHab_(x.habilidad), resultado: x.estado === 'segundo' ? 'Acierto al 2.º intento' : x.estado === 'asistido' ? 'Resuelto con el Refranero' : x.estado === 'pendiente' ? 'Sin responder' : 'Sin acierto' };
  });
  var rec = [];
  H.filter(function (h) { return h.porcentaje < UMBRAL_REFUERZO; }).sort(function (a, b) { return a.porcentaje - b.porcentaje; }).forEach(function (h) {
    var refs = res.detalle.filter(function (x) { return x.habilidad === h.clave && x.puntaje < 1; }).map(function (x) { return '«' + x.refranTexto + '»'; });
    rec.push(RECOMENDACION[h.clave] + (refs.length ? ' Partir por: ' + refs.slice(0, 3).join(', ') + '.' : ''));
  });
  var asist = res.detalle.filter(function (x) { return x.estado === 'asistido'; }).length;
  if (asist) rec.push('Usó el Refranero (respuesta asistida) en ' + asist + ' desafío(s): conviene revisar esos refranes en conjunto, pues no se resolvieron de forma autónoma.');
  if (!rec.length) {
    var pend = res.detalle.filter(function (x) { return x.puntaje < 1; }).map(function (x) { return '«' + x.refranTexto + '»'; });
    if (pend.length) rec.push('Repasar el significado y el uso de los refranes en que hubo errores: ' + pend.slice(0, 4).join(', ') + (pend.length > 4 ? ' y otros ' + (pend.length - 4) : '') + '.');
    rec.push('Logro igual o superior al ' + UMBRAL_REFUERZO + ' % en todas las habilidades: proponer desafíos de profundización, como explicar el origen de los refranes o crear situaciones propias donde aplicarlos.');
  }
  return { fortalezas: fortalezas, refuerzo: refuerzo, dificiles: dificiles, recomendaciones: rec };
}
function nombreHab_(c) { for (var i = 0; i < HABILIDADES.length; i++) if (HABILIDADES[i].clave === c) return HABILIDADES[i].nombre; return c; }

/* ======================================================================
   7. INFORME PDF
   ====================================================================== */
function armarInforme_(d, res, x) {
  var B = cargarBanco_(false);
  res.detalle.forEach(function (it, i) { it.n = i + 1; it.refranTexto = B.R[it.refran] ? B.R[it.refran].t : it.refran; it.significado = B.R[it.refran] ? B.R[it.refran].s : ''; it.nombreHab = nombreHab_(it.habilidad); });
  var dur = (new Date(d.fin) - new Date(d.inicio)), act = Number(d.tiempoActivoMs) || 0;
  var rc = d.recreativo || {}, ay = rc.ayudas || {};
  var sellos = (rc.sellosPartida || []).map(function (s) { return SELLOS[s] || s; });
  return {
    prueba: x.prueba,
    estudiante: d.jugador.nombres + ' ' + d.jugador.apellidos,
    curso: d.jugador.curso,
    fecha: fechaTexto_(new Date(d.fin), "dd/MM/yyyy 'a las' HH:mm"),
    fechaEmision: fechaTexto_(x.fecha, "dd/MM/yyyy HH:mm"),
    idPartida: d.idPartida, intento: x.intento, recibo: x.recibo, sesion: x.sesion,
    duracion: duracion_(dur), tiempoActivo: duracion_(act),
    exigencia: CONFIG.EXIGENCIA,
    nota: formatoNota_(res.nota), notaNum: res.nota, porcentaje: pct_(res.porcentaje), aprobado: res.nota >= 4,
    habilidades: res.habilidades.map(function (h) { return { nombre: h.nombre, peso: Math.round(h.peso * 100) + ' %', items: h.items, primero: h.primero, segundo: h.segundo, incorrectas: h.incorrectas, asistidas: h.asistidas,
      porcentaje: pct_(h.porcentaje), ancho: Math.max(0, Math.min(100, Math.round(h.porcentaje))), nota: formatoNota_(h.nota), aprobado: h.nota >= 4 }; }),
    totales: { items: res.detalle.length, primero: res.primerIntento, segundo: res.segundoIntento,
      incorrectas: res.habilidades.reduce(function (s, h) { return s + h.incorrectas; }, 0), asistidas: res.habilidades.reduce(function (s, h) { return s + h.asistidas; }, 0) },
    analisis: analisis_(res, d),
    recreativo: [
      ['Monedas obtenidas', String(rc.monedasGanadas || 0)], ['Monedas al terminar', String(rc.monedasFinales || 0)],
      ['Vidas (copihues) recuperadas', (rc.recuperaciones || 0) + ' recuperación(es) · ' + (rc.copihuesGanados || 0) + ' copihue(s) ganado(s)'],
      ['Copihues perdidos', String(rc.copihuesPerdidos || 0)],
      ['Comodines usados (Refranero)', String(Math.max(ay.comodin || 0, res.detalle.filter(function (x) { return x.estado === 'asistido'; }).length))],
      ['Ayudas usadas', (ay.pista || 0) + ' pista(s) · ' + (ay.descarte || 0) + ' tijeras · ' + (ay.herradura || 0) + ' herradura(s)'],
      ['Sellos de la colección', (rc.sellosColeccion || 0) + ' de 12 en el dispositivo'],
      ['Logros desbloqueados en esta partida', sellos.length ? sellos.join(' · ') : 'Ninguno'],
      ['Mejor racha al primer intento', String(rc.rachaMax || 0)]
    ],
    anexo: res.detalle.map(function (it) {
      return { n: it.n, etapa: 'E' + it.etapa + ' · R' + it.ronda, habilidad: it.nombreHab, desafio: it.desafio, r1: it.respuestas[0] || '—', r2: it.respuestas[1] || '—',
        correcta: it.correcta, intentos: it.intentos, puntaje: Math.round(it.puntaje * 100) + ' %',
        estado: { primero: 'Acierto 1.er intento', segundo: 'Acierto 2.º intento', incorrecto: 'Sin acierto', asistido: 'Asistido', pendiente: 'Sin responder', 'inválido': 'Respuesta inválida' }[it.estado] };
    }),
    observaciones: x.observaciones,
    logoLmb: logo_('logo-lmb.png'), logoSlep: logo_('logo-slep.png')
  };
}
function crearPdf_(info, curso) {
  var t = HtmlService.createTemplateFromFile('Plantilla');
  t.d = info;
  var html = t.evaluate().getContent();
  var nombre = (info.prueba ? 'PRUEBA - ' : '') + limpiarNombreArchivo_(info.estudiante) + ' - ' + fechaTexto_(new Date(), 'yyyy-MM-dd HHmm') + ' - ' + info.idPartida + '.pdf';
  var pdf = Utilities.newBlob(html, 'text/html', 'informe.html').getAs('application/pdf').setName(nombre);
  var carpeta = carpetaCurso_(curso);
  return carpeta.createFile(pdf);   // siempre un archivo nuevo: nunca sobrescribe
}
function logo_(archivo) {
  var c = CacheService.getScriptCache(), k = 'logo_' + archivo;
  var v = c.get(k);
  if (v) return v;
  try {
    var r = UrlFetchApp.fetch(CONFIG.URL_JUEGO + 'assets/' + archivo, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return '';
    v = 'data:image/png;base64,' + Utilities.base64Encode(r.getBlob().getBytes());
    if (v.length < 95000) c.put(k, v, 21600);
    return v;
  } catch (e) { return ''; }
}
function duracion_(ms) {
  var s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return (h ? h + ' h ' : '') + m + ' min ' + (x < 10 ? '0' : '') + x + ' s';
}
function limpiarNombreArchivo_(s) { return String(s).replace(/[\\\/:*?"<>|#%]/g, '').replace(/\s+/g, ' ').trim(); }

/* ======================================================================
   8. DRIVE Y SHEETS
   ====================================================================== */
function obtenerCarpeta_(crear) {
  var props = PropertiesService.getScriptProperties();
  var id = CONFIG.ID_CARPETA || props.getProperty('ID_CARPETA');
  if (id) { try { var f = DriveApp.getFolderById(id); props.setProperty('ID_CARPETA', id); return f; } catch (e) { if (!crear) throw new Error('No se encontró la carpeta de Drive configurada.'); } }
  if (!crear) throw new Error('Falta configurar la carpeta: ejecuta «configurar».');
  var it = DriveApp.getFoldersByName(CONFIG.NOMBRE_CARPETA);
  var carpeta = it.hasNext() ? it.next() : DriveApp.createFolder(CONFIG.NOMBRE_CARPETA);
  props.setProperty('ID_CARPETA', carpeta.getId());
  return carpeta;
}
function obtenerPlanilla_(crear, carpeta) {
  var props = PropertiesService.getScriptProperties();
  var id = CONFIG.ID_PLANILLA || props.getProperty('ID_PLANILLA');
  if (id) { try { var s = SpreadsheetApp.openById(id); props.setProperty('ID_PLANILLA', id); return s; } catch (e) { if (!crear) throw new Error('No se encontró la planilla configurada.'); } }
  if (!crear) throw new Error('Falta configurar la planilla: ejecuta «configurar».');
  // ¿ya existe una planilla con ese nombre dentro de la carpeta? (por ejemplo, creada a mano)
  var dentro = (carpeta || obtenerCarpeta_(true)).getFilesByName(CONFIG.NOMBRE_PLANILLA);
  while (dentro.hasNext()) {
    var f = dentro.next();
    if (f.getMimeType() === MimeType.GOOGLE_SHEETS && !f.isTrashed()) { props.setProperty('ID_PLANILLA', f.getId()); return SpreadsheetApp.openById(f.getId()); }
  }
  var ss = SpreadsheetApp.create(CONFIG.NOMBRE_PLANILLA);
  try { DriveApp.getFileById(ss.getId()).moveTo(carpeta || obtenerCarpeta_(true)); } catch (e) {}
  props.setProperty('ID_PLANILLA', ss.getId());
  return ss;
}
function carpetaCurso_(curso) {
  var raiz = obtenerCarpeta_(false);
  var it = raiz.getFoldersByName(curso);
  return it.hasNext() ? it.next() : raiz.createFolder(curso);
}
function prepararHojas_(ss) {
  function hoja(nombre, enc, anchos) {
    var h = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
    if (h.getLastRow() === 0) h.appendRow(enc);
    else h.getRange(1, 1, 1, enc.length).setValues([enc]);
    h.setFrozenRows(1);
    h.getRange(1, 1, 1, enc.length).setFontWeight('bold').setBackground('#26266E').setFontColor('#FFFFFF').setWrap(true);
    (anchos || []).forEach(function (a, i) { if (a) h.setColumnWidth(i + 1, a); });
    return h;
  }
  var ev = hoja('Evaluaciones', ENCABEZADOS, [130, 200, 100, 80, 95, 95, 95, 95, 95, 95, 80, 110, 190, 150, 120, 110, 100, 260, 100, 120, 120, 120, 130]);
  ev.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm');
  ev.getRange('E:K').setNumberFormat('0.0');
  ev.getRange('J:J').setNumberFormat('0.0"%"');
  try { ev.hideColumns(COL['ID del archivo'], 4); } catch (e) {}
  var se = hoja('Sesiones', ENC_SESIONES, [130, 130, 110, 140, 140, 300]);
  if (se.getLastRow() === 1) se.appendRow(['PRUEBA-LMB', '', 'SÍ', '', '', 'Sesión de prueba: desactívala (NO) después de probar.']);
  hoja('Bitácora', ENC_BITACORA, [140, 100, 190, 500]);
  var defecto = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1') || ss.getSheetByName('Hoja1');
  if (defecto && ss.getSheets().length > 1 && defecto.getLastRow() === 0) ss.deleteSheet(defecto);
}
function buscarFila_(hoja, id) {
  if (hoja.getLastRow() < 2) return 0;
  var r = hoja.getRange(2, COL['ID de partida'], hoja.getLastRow() - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext();
  return r ? r.getRow() : 0;
}
function leerFila_(hoja, fila) {
  var v = hoja.getRange(fila, 1, 1, ENCABEZADOS.length).getValues()[0], o = {};
  ENCABEZADOS.forEach(function (h, i) { o[h] = v[i]; });
  return o;
}
function contarIntentos_(hoja, clave) {
  if (hoja.getLastRow() < 2) return 0;
  var v = hoja.getRange(2, COL['Clave del estudiante'], hoja.getLastRow() - 1, 1).getValues();
  var est = hoja.getRange(2, COL['Estado del informe'], hoja.getLastRow() - 1, 1).getValues();
  var n = 0;
  for (var i = 0; i < v.length; i++) if (v[i][0] === clave && !/^Prueba/.test(est[i][0])) n++;
  return n;
}
function filaDatos_(d, res, x) {
  var h = {}; res.habilidades.forEach(function (k) { h[k.clave] = k.nota; });
  var fila = {};
  fila['Fecha'] = new Date(d.fin);
  fila['Estudiante'] = d.jugador.apellidos + ', ' + d.jugador.nombres;
  fila['Curso'] = d.jugador.curso;
  fila['N° de intento'] = x.intento;
  fila['Nota interpretación'] = h.interpretacion; fila['Nota comprensión contextual'] = h.contexto; fila['Nota completación'] = h.completacion;
  fila['Nota corrección'] = h.correccion; fila['Nota aplicación'] = h.aplicacion;
  fila['% de logro general'] = Math.round(res.porcentaje * 10) / 10;
  fila['Nota final'] = res.nota;
  fila['Tiempo empleado'] = duracion_(Number(d.tiempoActivoMs) || 0);
  fila['ID de partida'] = d.idPartida;
  fila['Estado del informe'] = x.estado;
  fila['Enlace al PDF'] = x.archivo ? '=HYPERLINK("' + x.archivo.getUrl() + '";"Abrir PDF")' : '';
  fila['Recibo'] = x.recibo;
  fila['Código de sesión'] = d.sesion;
  fila['Observaciones'] = x.obs.join(' ');
  fila['Nota informada por el juego'] = d.resultadoCliente ? Number(d.resultadoCliente.nota) || '' : '';
  fila['ID del archivo'] = x.archivo ? x.archivo.getId() : '';
  fila['Clave del estudiante'] = x.clave;
  fila['Verificador'] = x.verificador;
  fila['Inicio de proceso'] = new Date();
  return ENCABEZADOS.map(function (k) { return fila[k] === undefined ? '' : fila[k]; });
}
function escribirFila_(hoja, fila, valores) {
  if (fila) { hoja.getRange(fila, 1, 1, valores.length).setValues([valores]); return fila; }
  hoja.appendRow(valores);
  return hoja.getLastRow();
}
function bitacora_(accion, id, detalle) {
  try {
    var h = obtenerPlanilla_(false).getSheetByName('Bitácora');
    h.appendRow([new Date(), accion, String(id || ''), String(detalle || '').slice(0, 1000)]);
  } catch (e) {}
}

/* ======================================================================
   9. BANCO DE RESPUESTAS DEL SERVIDOR
   Se lee del juego publicado (GitHub Pages) y se guarda en caché 6 horas.
   ====================================================================== */
function cargarBanco_(forzar) {
  var c = CacheService.getScriptCache();
  if (!forzar) {
    var n = Number(c.get('banco_n') || 0);
    if (n) {
      var partes = c.getAll(Array.apply(null, Array(n)).map(function (_, i) { return 'banco_' + i; }));
      var txt = ''; for (var i = 0; i < n; i++) txt += partes['banco_' + i] || '';
      try { if (txt) return JSON.parse(txt); } catch (e) {}
    }
  }
  function leer(nombre) {
    var r = UrlFetchApp.fetch(CONFIG.URL_JUEGO + nombre + '?v=' + Date.now(), { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) throw new Error('No se pudo leer ' + nombre + ' desde ' + CONFIG.URL_JUEGO + ' (código ' + r.getResponseCode() + ').');
    return JSON.parse(r.getContentText('UTF-8'));
  }
  var ref = leer('banco-refranes.json'), sit = leer('banco-situaciones.json'), des = leer('banco-desafios.json');
  var B = { R: {}, S: {}, A: {}, B: {}, C: {} };
  ref.refranes.forEach(function (r) { B.R[r.id] = { t: r.texto, s: r.significado, d: r.dificultad }; });
  sit.situaciones.forEach(function (s) { B.S[s.id] = { d: s.dificultad, r: s.respuesta, a: s.alternativas }; });
  des.completar.forEach(function (a) { B.A[a.id] = { d: a.dificultad, r: a.refran, fin: a.final, fal: a.alternativas.finales, h: a.huecos, p: a.alternativas.palabras, seg: a.segmentos }; });
  des.corregir.forEach(function (b) { B.B[b.id] = { d: b.dificultad, r: b.refran, fr: b.frase, m: b.mal, op: b.alternativas, ac: b.aceptadas }; });
  des.aplicar.forEach(function (x) { B.C[x.id] = { d: x.dificultad, r: x.respuesta, op: x.alternativas.map(function (o) { return [o.refran, !!o.correcta]; }) }; });
  var json = JSON.stringify(B), trozo = 90000, obj = {}, k = 0;
  for (var p = 0; p < json.length; p += trozo) obj['banco_' + (k++)] = json.slice(p, p + trozo);
  obj.banco_n = String(k);
  try { c.putAll(obj, 21600); } catch (e) {}
  return B;
}

/* ======================================================================
   10. UTILIDADES
   ====================================================================== */
function hash_(s) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8);
  return b.map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
}
function recibo_(texto) {
  var secreto = PropertiesService.getScriptProperties().getProperty('SECRETO');
  if (!secreto) throw new Error('Falta la clave secreta: ejecuta «configurar».');
  var b = Utilities.computeHmacSha256Signature(texto, secreto);
  var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
  for (var i = 0; i < 8; i++) s += A.charAt((b[i] & 255) % A.length);
  return 'R-' + s.slice(0, 4) + '-' + s.slice(4);
}
function claveEstudiante_(j) {
  var n = function (t) { return String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zñ ]/g, '').replace(/\s+/g, ' ').trim(); };
  return 'k' + hash_(n(j.nombres) + '|' + n(j.apellidos) + '|' + j.curso).slice(0, 16);
}
/* prefijos con letra: así Sheets nunca convierte el código en número */
function verificador_(token) { return 'v' + hash_(token); }
function fechaTexto_(f, formato) { return Utilities.formatDate(f, CONFIG.ZONA, formato); }
function num_(v) { var n = Number(String(v).replace(',', '.')); return isNaN(n) ? null : n; }

/* Partida de prueba completa (para «generarInformeDePrueba») */
function payloadDePrueba_(B) {
  var usados = {}, ids = {};
  function tomar(lista, nivel, n, campo) {
    var out = [];
    Object.keys(lista).forEach(function (id) { var x = lista[id]; if (out.length < n && x.d === nivel && !usados[x[campo]]) { usados[x[campo]] = 1; out.push(id); } });
    return out;
  }
  var plan = { pares: [], contexto: [], desafios: [] }, resp = { pares: {}, contexto: {}, desafios: {} }, mecs = MECANICAS.slice(), mi = 0;
  for (var r = 0; r < 3; r++) {
    var fila = [];
    ['A', 'B', 'C'].forEach(function (t) { tomar(B[t], r + 1, MATRIZ.desafios[r][t], 'r').forEach(function (id) { fila.push({ tipo: t, id: id, refran: B[t][id].r, mec: t === 'A' ? mecs[mi++] : undefined }); }); });
    plan.desafios.push(fila);
    plan.contexto.push({ ronda: r + 1, items: tomar(B.S, r + 1, MATRIZ.contexto[r], 'r').map(function (id) { var s = B.S[id]; return { id: id, refran: s.r, alternativas: [s.r].concat(s.a.slice(0, 3)) }; }) });
    var refs = Object.keys(B.R).filter(function (id) { return B.R[id].d === r + 1 && !usados[id]; });
    var p = refs.slice(0, MATRIZ.pares[r]); p.forEach(function (id) { usados[id] = 1; });
    var s = refs.slice(MATRIZ.pares[r], MATRIZ.pares[r] + 2);
    plan.pares.push({ ronda: r + 1, refranes: p, senuelos: s });
  }
  var k = 0;
  plan.pares.forEach(function (x) { x.refranes.forEach(function (id) { resp.pares[id] = { intentos: k++ % 4 === 3 ? [{ significado: x.senuelos[0] }, { significado: id }] : [{ significado: id }], encontrado: true }; }); });
  plan.contexto.forEach(function (x) { x.items.forEach(function (it) { resp.contexto[it.id] = { elecciones: k++ % 3 === 2 ? [it.alternativas[1], it.alternativas[2]] : [it.refran] }; }); });
  plan.desafios.forEach(function (f) { f.forEach(function (x) {
    var it = B[x.tipo][x.id], v;
    if (x.tipo === 'A') v = x.mec === 'fragmento' ? it.fin : x.mec === 'opciones' ? it.h[0] : x.mec === 'ordenar' ? it.seg.join(' | ') : it.h.join(' | ');
    else if (x.tipo === 'B') v = { fragmento: it.m, reemplazo: it.ac[0] };
    else v = it.r;
    resp.desafios[x.id] = { tipo: x.tipo, mecanica: x.mec || null, respuestas: [v] };
  }); });
  var ahora = new Date();
  return { tipo: 'ddh-resultado', version: 6, idPartida: 'DDH-' + Utilities.formatDate(ahora, CONFIG.ZONA, 'yyyyMMdd-HHmm') + '-' + ('000' + Math.floor(Math.random() * 1679616).toString(36).toUpperCase()).slice(-4),
    token: hash_(Utilities.getUuid()).slice(0, 32), modo: 'evaluada', sesion: 'PRUEBA-LMB', jugador: { nombres: 'Estudiante', apellidos: 'De Prueba', curso: CONFIG.CURSOS[0] },
    inicio: new Date(ahora - 40 * 60000).toISOString(), fin: ahora.toISOString(), tiempoActivoMs: 33 * 60000, plan: plan, respuestas: resp,
    recreativo: { monedasGanadas: 380, monedasFinales: 150, copihuesPerdidos: 2, copihuesGanados: 3, recuperaciones: 0, ayudas: { pista: 2, descarte: 1, herradura: 0, comodin: 0 }, sellosPartida: ['poco', 'clavo'], sellosColeccion: 2, rachaMax: 6 } };
}
