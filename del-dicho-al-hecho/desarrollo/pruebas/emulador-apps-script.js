/* =========================================================
   Emulador local de Google Apps Script (solo para pruebas).
   Ejecuta backend/Code.gs en Node con imitaciones en memoria de
   DriveApp, SpreadsheetApp, CacheService, PropertiesService,
   LockService, HtmlService, ContentService, Utilities y UrlFetchApp.

   NO reemplaza la prueba con los servicios reales de Google:
   sirve para comprobar la lógica (validaciones, recálculo de notas,
   duplicados, verificación, registro) antes de publicar.
   ========================================================= */
"use strict";
const vm = require("vm"), fs = require("fs"), path = require("path"), crypto = require("crypto");

function crearEmulador(opciones) {
  opciones = opciones || {};
  const RAIZ = opciones.raiz;                     // carpeta del juego (lee banco-*.json y assets/)
  const BACKEND = opciones.backend || path.join(RAIZ, "backend");
  let contador = 1000;
  const nuevoId = (p) => p + "_" + (contador++).toString(36) + crypto.randomBytes(4).toString("hex");
  const registroLlamadas = { urlFetch: [], pdf: 0 };

  /* ---------- Utilities ---------- */
  const firmado = (buf) => Array.from(buf).map((b) => (b > 127 ? b - 256 : b));
  function formatDate(fecha, zona, formato) {
    const f = new Intl.DateTimeFormat("en-GB", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
    const p = {}; f.formatToParts(new Date(fecha)).forEach((x) => { p[x.type] = x.value; });
    let out = "", i = 0;
    while (i < formato.length) {
      const c = formato[i];
      if (c === "'") { const j = formato.indexOf("'", i + 1); out += formato.slice(i + 1, j); i = j + 1; continue; }
      let k = i; while (k < formato.length && formato[k] === c) k++;
      const n = k - i;
      const mapa = { y: p.year, M: p.month, d: p.day, H: p.hour, m: p.minute, s: p.second };
      out += mapa[c] !== undefined ? (c === "y" && n === 2 ? p.year.slice(2) : mapa[c]) : formato.slice(i, k);
      i = k;
    }
    return out;
  }
  function blob(contenido, tipo, nombre) {
    const b = {
      _datos: Buffer.isBuffer(contenido) ? contenido : Buffer.from(String(contenido), "utf8"), _tipo: tipo || "application/octet-stream", _nombre: nombre || "archivo",
      getBytes() { return firmado(this._datos); }, getDataAsString() { return this._datos.toString("utf8"); },
      getContentType() { return this._tipo; }, getName() { return this._nombre; }, setName(n) { this._nombre = n; return this; },
      getAs(t) {
        if (t !== "application/pdf") throw new Error("Conversión no emulada: " + t);
        registroLlamadas.pdf++;
        if (opciones.fallarPdf) throw new Error("Falla simulada del conversor PDF");
        const x = blob(this._datos, "application/pdf", this._nombre.replace(/\.\w+$/, "") + ".pdf");
        x._html = this._datos.toString("utf8");   // el emulador guarda el HTML; las pruebas lo imprimen con Chrome
        return x;
      }
    };
    return b;
  }
  const Utilities = {
    DigestAlgorithm: { SHA_256: "sha256" }, Charset: { UTF_8: "utf8" },
    computeDigest: (alg, valor) => firmado(crypto.createHash(alg).update(String(valor), "utf8").digest()),
    computeHmacSha256Signature: (valor, clave) => firmado(crypto.createHmac("sha256", String(clave)).update(String(valor), "utf8").digest()),
    base64Encode: (bytes) => Buffer.from(bytes.map((b) => b & 255)).toString("base64"),
    getUuid: () => crypto.randomUUID(),
    formatDate: formatDate,
    newBlob: blob,
    sleep: () => {}
  };

  /* ---------- Propiedades, caché, bloqueo, registro ---------- */
  const props = {};
  const PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => Object.assign({}, props) }) };
  const cache = {};
  const cacheObj = {
    get: (k) => (cache[k] && cache[k].hasta > Date.now() ? cache[k].v : null),
    put: (k, v, s) => { if (String(v).length > 100 * 1024) throw new Error("Argumento demasiado grande: value"); cache[k] = { v: String(v), hasta: Date.now() + (s || 600) * 1000 }; },
    getAll: (ks) => { const o = {}; ks.forEach((k) => { const v = cacheObj.get(k); if (v !== null) o[k] = v; }); return o; },
    putAll: (o, s) => Object.keys(o).forEach((k) => cacheObj.put(k, o[k], s)),
    remove: (k) => { delete cache[k]; }
  };
  const CacheService = { getScriptCache: () => cacheObj };
  const LockService = { getScriptLock: () => ({ tryLock: () => !opciones.bloqueoOcupado, waitLock: () => {}, releaseLock: () => {} }) };
  const bitacoraConsola = [];
  const Logger = { log: (x) => { bitacoraConsola.push(String(x)); } };

  /* ---------- Drive ---------- */
  const archivos = {}, carpetas = {};
  function carpeta(nombre, padre) {
    const id = nuevoId("carpeta");
    const c = {
      _id: id, _nombre: nombre, _padre: padre || null,
      getId: () => id, getName: () => nombre, getUrl: () => "https://drive.google.com/drive/folders/" + id,
      getFoldersByName: (n) => iter(Object.values(carpetas).filter((x) => x._padre === id && x._nombre === n)),
      createFolder: (n) => carpeta(n, id),
      createFile: (b) => archivo(b, id),
      getFiles: () => iter(Object.values(archivos).filter((x) => x._padre === id)),
      getFilesByName: (n) => iter(Object.values(archivos).filter((x) => x._padre === id && x._nombre === n).concat(Object.values(planillas).filter((x) => x._padre === id && x._nombre === n).map((x) => ({ getId: () => x._id, getMimeType: () => "application/vnd.google-apps.spreadsheet", isTrashed: () => false }))))
    };
    carpetas[id] = c;
    return c;
  }
  function archivo(b, padre) {
    const id = nuevoId("archivo");
    const a = {
      _id: id, _nombre: b.getName(), _padre: padre, _tipo: b.getContentType(), _html: b._html || null, _datos: b._datos, _papelera: false, _compartido: "PRIVADO",
      getId: () => id, getName: () => a._nombre, getUrl: () => "https://drive.google.com/file/d/" + id + "/view", isTrashed: () => a._papelera,
      setTrashed: (v) => { a._papelera = !!v; return a; }, moveTo: (c) => { a._padre = c.getId(); return a; }, getMimeType: () => a._tipo,
      getSharingAccess: () => a._compartido
    };
    archivos[id] = a;
    return a;
  }
  function iter(l) { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; }
  const DriveApp = {
    getFolderById: (id) => { if (!carpetas[id]) throw new Error("No se encontró la carpeta " + id); return carpetas[id]; },
    getFoldersByName: (n) => iter(Object.values(carpetas).filter((x) => x._padre === null && x._nombre === n)),
    createFolder: (n) => carpeta(n, null),
    getFileById: (id) => {
      if (archivos[id]) return archivos[id];
      if (planillas[id]) return { getId: () => id, moveTo: (c) => { planillas[id]._padre = c.getId(); }, isTrashed: () => false };
      throw new Error("No se encontró el archivo " + id);
    }
  };

  /* ---------- Sheets ---------- */
  const planillas = {};
  function colNum(letras) { return letras.split("").reduce((s, c) => s * 26 + c.charCodeAt(0) - 64, 0); }
  function hoja(nombre) {
    const filas = [];
    const h = {
      _filas: filas, _nombre: nombre,
      getName: () => nombre, getLastRow: () => filas.length, getLastColumn: () => filas.reduce((m, f) => Math.max(m, f.length), 0),
      appendRow: (v) => { filas.push(v.slice()); return h; },
      setFrozenRows: () => h, setColumnWidth: () => h, hideColumns: () => h,
      getDataRange: () => h.getRange(1, 1, Math.max(1, filas.length), Math.max(1, h.getLastColumn())),
      getRange: function (f, c, nf, nc) {
        if (typeof f === "string") {
          const m = f.match(/^([A-Z]+)(\d*)(?::([A-Z]+)(\d*))?$/);
          return rango(m && m[2] ? +m[2] : 1, colNum(m[1]), 1, 1);
        }
        return rango(f, c, nf || 1, nc || 1);
      }
    };
    function rango(f, c, nf, nc) {
      const r = {
        getRow: () => f, getColumn: () => c,
        getValues: () => { const out = []; for (let i = 0; i < nf; i++) { const fila = filas[f - 1 + i] || []; const v = []; for (let j = 0; j < nc; j++) v.push(fila[c - 1 + j] === undefined ? "" : fila[c - 1 + j]); out.push(v); } return out; },
        getValue: () => r.getValues()[0][0],
        setValues: (vals) => { if (vals.length !== nf || vals[0].length !== nc) throw new Error("Las dimensiones no coinciden"); vals.forEach((v, i) => { while (filas.length < f + i) filas.push([]); v.forEach((x, j) => { filas[f - 1 + i][c - 1 + j] = x; }); }); return r; },
        setValue: (x) => r.setValues([[x]]),
        createTextFinder: (t) => {
          let entera = false;
          const tf = { matchEntireCell: (b) => { entera = b; return tf; }, findNext: () => {
            for (let i = 0; i < nf; i++) for (let j = 0; j < nc; j++) {
              const v = String((filas[f - 1 + i] || [])[c - 1 + j] ?? "");
              if (entera ? v === t : v.indexOf(t) !== -1) return rango(f + i, c + j, 1, 1);
            }
            return null;
          } };
          return tf;
        }
      };
      ["setFontWeight", "setBackground", "setFontColor", "setWrap", "setNumberFormat", "setHorizontalAlignment"].forEach((m) => { r[m] = () => r; });
      return r;
    }
    return h;
  }
  function planilla(nombre) {
    const id = nuevoId("planilla");
    const hojas = [hoja("Hoja 1")];
    const s = {
      _id: id, _nombre: nombre, _padre: null, _hojas: hojas,
      getId: () => id, getName: () => nombre, getUrl: () => "https://docs.google.com/spreadsheets/d/" + id + "/edit",
      getSheetByName: (n) => hojas.find((x) => x._nombre === n) || null,
      insertSheet: (n) => { const h = hoja(n); hojas.push(h); return h; },
      deleteSheet: (h) => { hojas.splice(hojas.indexOf(h), 1); },
      getSheets: () => hojas.slice(), setSpreadsheetTimeZone: () => {}, setSpreadsheetLocale: () => {}
    };
    planillas[id] = s;
    return s;
  }
  const SpreadsheetApp = {
    create: (n) => planilla(n),
    openById: (id) => { if (!planillas[id]) throw new Error("No se encontró la planilla " + id); return planillas[id]; },
    flush: () => {}
  };

  /* ---------- UrlFetchApp: lee los archivos del juego desde el disco ---------- */
  const UrlFetchApp = {
    fetch: (url) => {
      registroLlamadas.urlFetch.push(url);
      const m = new URL(url).pathname.match(/(banco-[a-z]+\.json|assets\/[\w.-]+)$/);
      const rel = m ? m[1] : "";
      const archivoLocal = path.join(RAIZ, rel);
      const existe = !opciones.sinJuego && /^(banco-[a-z]+\.json|assets\/[\w.-]+)$/.test(rel) && fs.existsSync(archivoLocal);
      const datos = existe ? fs.readFileSync(archivoLocal) : Buffer.from("No encontrado");
      return { getResponseCode: () => (existe ? 200 : 404), getContentText: () => datos.toString("utf8"), getBlob: () => blob(datos, "image/png", rel) };
    }
  };

  /* ---------- ContentService y HtmlService ---------- */
  const ContentService = {
    MimeType: { JSON: "application/json", JAVASCRIPT: "application/javascript", TEXT: "text/plain" },
    createTextOutput: (t) => { const o = { _texto: String(t), _tipo: "text/plain", setMimeType: (m) => { o._tipo = m; return o; }, getContent: () => o._texto, getMimeType: () => o._tipo }; return o; }
  };
  /* Plantillas con <? ?>, <?= ?> (escapado) y <?!= ?> (sin escapar), como Apps Script */
  function compilar(fuente) {
    let codigo = "var __s = [];\n", i = 0;
    const esc = "function __e(x){return String(x===undefined||x===null?'':x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;').replace(/'/g,'&#39;');}\n";
    while (i < fuente.length) {
      const a = fuente.indexOf("<?", i);
      if (a === -1) { codigo += "__s.push(" + JSON.stringify(fuente.slice(i)) + ");\n"; break; }
      codigo += "__s.push(" + JSON.stringify(fuente.slice(i, a)) + ");\n";
      const b = fuente.indexOf("?>", a);
      let dentro = fuente.slice(a + 2, b);
      if (dentro.startsWith("!=")) codigo += "__s.push(String(" + dentro.slice(2) + "));\n";
      else if (dentro.startsWith("=")) codigo += "__s.push(__e(" + dentro.slice(1) + "));\n";
      else codigo += dentro + "\n";
      i = b + 2;
    }
    return esc + codigo + "return __s.join('');";
  }
  const HtmlService = {
    createTemplateFromFile: (n) => {
      const fuente = fs.readFileSync(path.join(BACKEND, n + ".html"), "utf8");
      const t = { evaluate: () => {
        const vars = Object.keys(t).filter((k) => k !== "evaluate");
        const fn = new Function(vars.join(","), compilar(fuente));
        const html = fn.apply(null, vars.map((k) => t[k]));
        return { getContent: () => html, setTitle: () => this };
      } };
      return t;
    },
    createHtmlOutput: (h) => ({ getContent: () => h })
  };

  /* ---------- Contexto de ejecución ---------- */
  const MimeType = { GOOGLE_SHEETS: "application/vnd.google-apps.spreadsheet", PDF: "application/pdf" };
  const ctx = vm.createContext({ MimeType, Utilities, PropertiesService, CacheService, LockService, Logger, DriveApp, SpreadsheetApp, UrlFetchApp, ContentService, HtmlService, console, Date, Math, JSON });
  let codigo = fs.readFileSync(path.join(BACKEND, "Code.gs"), "utf8");
  vm.runInContext(codigo, ctx, { filename: "Code.gs" });
  if (opciones.urlJuego) vm.runInContext("CONFIG.URL_JUEGO = " + JSON.stringify(opciones.urlJuego) + ";", ctx);

  return {
    ctx, props, archivos, carpetas, planillas, registroLlamadas, bitacoraConsola, opciones,
    ejecutar: (nombre, ...args) => ctx[nombre](...args),
    /* simula una petición HTTP a la aplicación web */
    get: (parametros) => { const o = ctx.doGet({ parameter: parametros || {} }); return { tipo: o.getMimeType(), texto: o.getContent() }; },
    post: (cuerpo) => { const o = ctx.doPost({ postData: { contents: typeof cuerpo === "string" ? cuerpo : JSON.stringify(cuerpo), type: "text/plain" } }); return { tipo: o.getMimeType(), texto: o.getContent() }; },
    crearPlanillaEn: (nombre, idCarpeta) => { const x = planilla(nombre); x._padre = idCarpeta; return x; },
    planilla: () => planillas[props.ID_PLANILLA],
    hojaEvaluaciones: () => planillas[props.ID_PLANILLA].getSheetByName("Evaluaciones")._filas,
    hojaSesiones: () => planillas[props.ID_PLANILLA].getSheetByName("Sesiones"),
    pdfs: () => Object.values(archivos).filter((a) => a._tipo === "application/pdf"),
    rutaCarpeta: (id) => { const r = []; let c = carpetas[id]; while (c) { r.unshift(c._nombre); c = carpetas[c._padre]; } return r.join("/"); }
  };
}

module.exports = crearEmulador;
