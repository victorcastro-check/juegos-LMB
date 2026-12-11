// Construye y anima todo el contenido anclado a la cara del cubo.
// Unidades: el ancho de la imagen marcador = 1. Origen en el centro, Y hacia arriba, Z hacia el visitante.
import * as THREE from 'three';
import { PANELES } from './contenido.js';

const ANCHO_PX = 1641, ALTO_PX = 1795;          // tamaño del recorte original del marcador
export const ASPECTO = ALTO_PX / ANCHO_PX;      // alto/ancho del marcador
const U = 1 / ANCHO_PX;                          // 1 px de hoja en unidades del mundo
const HOJA_X = 80, HOJA_Y = 960;                 // desplazamiento hoja -> recorte
const mx = sx => (sx + HOJA_X) * U - 0.5;        // coord. hoja -> mundo
const my = sy => (ALTO_PX / 2 - (sy + HOJA_Y)) * U;
const G = 'assets/graficos/';

const cargador = new THREE.TextureLoader();
function textura(url) {
  const t = cargador.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function plano(w, h, mat) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); }
function matImg(url, extra = {}) {
  return new THREE.MeshBasicMaterial({ map: textura(url), transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra });
}

// ---------- texturas generadas por código ----------
function texCanvas(w, h, dibujar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const texPolvo = () => texCanvas(64, 64, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(236,150,110,1)'); r.addColorStop(.4, 'rgba(200,95,60,.6)'); r.addColorStop(1, 'rgba(180,70,40,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
const texChispa = () => texCanvas(64, 64, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(.3, 'rgba(255,220,120,.8)'); r.addColorStop(1, 'rgba(255,180,40,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
const texAnillo = () => texCanvas(256, 256, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, w * .3, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(120,255,230,0)'); r.addColorStop(.55, 'rgba(140,255,235,.95)'); r.addColorStop(.7, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(80,200,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
const texSombra = () => texCanvas(128, 256, (g, w, h) => {
  g.scale(1, 2);
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(40,10,10,.55)'); r.addColorStop(1, 'rgba(40,10,10,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
const texArena = () => {
  const t = texCanvas(512, 128, (g, w, h) => {
    g.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const y = Math.random() * h, x = Math.random() * w, l = 30 + Math.random() * 90;
      g.strokeStyle = `rgba(${170 + Math.random() * 40 | 0},${50 + Math.random() * 40 | 0},40,${.25 + Math.random() * .35})`;
      g.lineWidth = 1.5 + Math.random() * 2.5;
      g.beginPath(); g.moveTo(x, y);
      g.bezierCurveTo(x + l * .3, y - 6, x + l * .6, y + 6, x + l, y); g.stroke();
      // repetir en el borde para que el mosaico sea continuo
      g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w + l * .3, y - 6, x - w + l * .6, y + 6, x - w + l, y); g.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};

function texPanel(p) {
  return texCanvas(640, 360, (g, w, h) => {
    const r = 34;
    const marco = () => { g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, r); };
    // fondo translúcido con degradado retro
    const fondo = g.createLinearGradient(0, 0, 0, h);
    fondo.addColorStop(0, 'rgba(10,60,80,.82)'); fondo.addColorStop(1, 'rgba(30,10,60,.82)');
    marco(); g.fillStyle = fondo; g.fill();
    // líneas de exploración (scanlines)
    g.save(); marco(); g.clip();
    for (let y = 18; y < h; y += 6) { g.fillStyle = 'rgba(120,255,230,.06)'; g.fillRect(0, y, w, 2); }
    // órbita decorativa estilo años 50
    g.strokeStyle = 'rgba(255,190,90,.35)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(w - 90, 80, 120, 34, -.4, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,120,80,.55)'; g.beginPath(); g.arc(w - 90, 80, 22, 0, Math.PI * 2); g.fill();
    g.restore();
    // borde luminoso
    g.shadowColor = '#5ff6ff'; g.shadowBlur = 24; g.strokeStyle = '#7ffcff'; g.lineWidth = 6; marco(); g.stroke();
    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,214,120,.9)'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(30, 30, w - 60, h - 60, r - 12); g.stroke();
    // icono
    g.font = '64px "Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';
    g.textBaseline = 'middle'; g.fillText(p.icono, 52, 112);
    // título
    g.fillStyle = '#fff7d6'; g.shadowColor = '#ff8a3d'; g.shadowBlur = 14;
    g.font = '700 50px "Bungee","Orbitron","Arial Black",sans-serif';
    g.fillText(p.titulo, 130, 112, w - 170);
    g.shadowBlur = 0;
    g.fillStyle = '#9ffcff'; g.font = '600 34px "Space Grotesk","Trebuchet MS",sans-serif';
    g.fillText(p.resumen, 56, 200, w - 110);
    g.fillStyle = '#ffd27a'; g.font = '600 28px "Space Grotesk","Trebuchet MS",sans-serif';
    g.fillText('▶ TOCA PARA ABRIR', 56, 282);
  });
}

// ---------- utilidades de animación ----------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const suave = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const fase = (t, a, b) => suave((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;

export function crearEscena(ancla, { sonido, alSaludar } = {}) {
  const raiz = new THREE.Group();
  ancla.add(raiz);
  const estado = { t: 0, saludoHecho: false, panelesVisibles: false, panelesT: 0, hablando: false, ultimaChispa: 0, ultimoCiclo: -1 };

  // ===== PORTAL Y SOMBRA (sobre el dibujo) =====
  const portal = plano(0.62, 0.62, new THREE.MeshBasicMaterial({ map: texAnillo(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  portal.position.set(mx(400), my(430), 0.004);
  portal.scale.set(0.9, 1.4, 1);
  raiz.add(portal);
  const sombra = plano(0.5, 0.95, new THREE.MeshBasicMaterial({ map: texSombra(), transparent: true, opacity: 0, depthWrite: false }));
  sombra.position.set(mx(410), my(440), 0.003);
  raiz.add(sombra);

  // ===== MARCIANO POR PIEZAS =====
  const marciano = new THREE.Group();
  marciano.position.set(mx(400), my(795), 0.01);
  raiz.add(marciano);
  const materiales = [];
  // pieza(nombre, región [x0,y0,x1,y1] en hoja, pivote del padre, z, orden)
  function pieza(nombre, [x0, y0, x1, y1], pivotePadre, z = 0, orden = 10) {
    const m = matImg(G + nombre + '.svg', { opacity: 0 });
    materiales.push(m);
    const mesh = plano((x1 - x0) * U, (y1 - y0) * U, m);
    mesh.position.set(((x0 + x1) / 2 - pivotePadre[0]) * U, -((y0 + y1) / 2 - pivotePadre[1]) * U, z);
    mesh.renderOrder = orden;
    return mesh;
  }
  function articulacion(padre, pivote, pivotePadre) {
    const g = new THREE.Group();
    g.position.set((pivote[0] - pivotePadre[0]) * U, -(pivote[1] - pivotePadre[1]) * U, 0);
    padre.add(g); return g;
  }
  const P_PIES = [400, 795], P_CADERA = [400, 540], P_CUELLO = [400, 300];
  const cuerpo = articulacion(marciano, P_CADERA, P_PIES);
  const piernaI = articulacion(marciano, [370, 536], P_PIES);
  const piernaD = articulacion(marciano, [430, 536], P_PIES);
  piernaI.add(pieza('pierna_izq', [234, 526, 408, 804], [370, 536], -0.002, 8));
  piernaD.add(pieza('pierna_der', [394, 524, 590, 804], [430, 536], -0.002, 8));
  cuerpo.add(pieza('mochila', [292, 282, 508, 454], P_CADERA, -0.006, 6));
  cuerpo.add(pieza('torso', [318, 294, 482, 546], P_CADERA, 0, 10));
  const brazoI = articulacion(cuerpo, [334, 340], P_CADERA);
  const brazoD = articulacion(cuerpo, [466, 340], P_CADERA);
  brazoI.add(pieza('brazo_izq', [212, 318, 350, 436], [334, 340], 0.002, 11));
  brazoD.add(pieza('brazo_der', [450, 318, 588, 436], [466, 340], 0.002, 11));
  const manoI = articulacion(brazoI, [234, 412], [334, 340]);
  const manoD = articulacion(brazoD, [566, 412], [466, 340]);
  manoI.add(pieza('mano_izq', [120, 374, 258, 462], [234, 412], 0.003, 12));
  manoD.add(pieza('mano_der', [542, 374, 680, 462], [566, 412], 0.003, 12));
  const cabeza = articulacion(cuerpo, P_CUELLO, P_CADERA);
  cabeza.add(pieza('cabeza', [308, 80, 492, 306], P_CUELLO, 0.004, 13));
  const pupilas = pieza('pupilas', [356, 178, 444, 202], P_CUELLO, 0.006, 14);
  const boca = pieza('boca', [384, 256, 416, 276], P_CUELLO, 0.006, 14);
  cabeza.add(pupilas, boca);
  const casco = pieza('casco', [262, 48, 538, 326], P_CUELLO, 0.012, 15);
  cabeza.add(casco);
  pupilas.material.opacity = 0; boca.scale.y = 0.05;
  const pupilaBase = pupilas.position.clone();

  // ===== NAVE =====
  const ESC_NAVE = 1.1;
  const nave = new THREE.Group();
  const naveBase = new THREE.Vector3(mx(1176 - HOJA_X), my(1298 - HOJA_Y), 0.012);
  nave.position.copy(naveBase);
  raiz.add(nave);
  const matNave = matImg(G + 'nave.svg', { opacity: 0 });
  const naveMesh = plano(430 * ESC_NAVE * U, 324 * ESC_NAVE * U, matNave);
  naveMesh.renderOrder = 9;
  nave.add(naveMesh);
  const llamaPivote = new THREE.Group();
  llamaPivote.position.set(170 * ESC_NAVE * U, -70 * ESC_NAVE * U, -0.001);
  llamaPivote.rotation.z = THREE.MathUtils.degToRad(-21.9);
  nave.add(llamaPivote);
  const matLlama = matImg(G + 'llama.svg', { opacity: 0, blending: THREE.AdditiveBlending });
  const llama = plano(0.13, 0.045, matLlama);
  llama.position.x = 0.065; llama.renderOrder = 8;
  llamaPivote.add(llama);
  const brillo = plano(0.1, 0.1, new THREE.MeshBasicMaterial({ map: texChispa(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  llamaPivote.add(brillo);

  // ===== POLVO MARCIANO =====
  const N = 240;
  const posPolvo = new Float32Array(N * 3), velPolvo = new Float32Array(N);
  const zona = { x0: -0.5, x1: 0.5, y0: -0.53, y1: -0.3 };
  for (let i = 0; i < N; i++) {
    posPolvo[i * 3] = lerp(zona.x0, zona.x1, Math.random());
    posPolvo[i * 3 + 1] = lerp(zona.y0, zona.y1, Math.random() ** 1.6);
    posPolvo[i * 3 + 2] = 0.005 + Math.random() * 0.12;
    velPolvo[i] = 0.02 + Math.random() * 0.05;
  }
  const geoPolvo = new THREE.BufferGeometry();
  geoPolvo.setAttribute('position', new THREE.BufferAttribute(posPolvo, 3));
  const matPolvo = new THREE.PointsMaterial({ map: texPolvo(), size: 0.022, transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true });
  const polvo = new THREE.Points(geoPolvo, matPolvo);
  polvo.renderOrder = 5;
  raiz.add(polvo);
  // nube de despegue
  const NB = 90;
  const posNube = new Float32Array(NB * 3), datNube = [];
  for (let i = 0; i < NB; i++) datNube.push({ vx: 0, vy: 0, vida: 0 });
  const geoNube = new THREE.BufferGeometry();
  geoNube.setAttribute('position', new THREE.BufferAttribute(posNube, 3));
  const matNube = new THREE.PointsMaterial({ map: texPolvo(), size: 0.05, transparent: true, opacity: 0.7, depthWrite: false });
  const nube = new THREE.Points(geoNube, matNube);
  raiz.add(nube);
  // vetas de arena que se desplazan
  const vetas = [];
  [[-0.47, 0.18, 0.5], [-0.53, 0.12, -0.35], [-0.41, 0.16, 0.7]].forEach(([y, h, v], i) => {
    const t = texArena(); t.repeat.set(2, 1);
    const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false });
    const mesh = plano(1, h, m); mesh.position.set(0, y, 0.004 + i * 0.001); mesh.renderOrder = 4;
    mesh.userData.v = v * 0.03; raiz.add(mesh); vetas.push(mesh);
  });

  // ===== ESTRELLA =====
  const estrella = new THREE.Group();
  estrella.position.set(mx(140 - HOJA_X), my(250 - HOJA_Y), 0.01);
  raiz.add(estrella);
  const destelloMat = matImg(G + 'destello.svg', { opacity: 0, blending: THREE.AdditiveBlending });
  const destello = plano(0.26, 0.26, destelloMat); destello.renderOrder = 20;
  estrella.add(destello);
  const chispas = [];
  for (let i = 0; i < 6; i++) {
    const m = matImg(G + 'destello.svg', { opacity: 0, blending: THREE.AdditiveBlending });
    const c = plano(0.07, 0.07, m); c.renderOrder = 21;
    c.userData = { fase: Math.random() * 6, vel: 1.4 + Math.random() * 1.6 };
    estrella.add(c); chispas.push(c);
  }
  const reubicarChispa = c => { const a = Math.random() * Math.PI * 2, r = 0.02 + Math.random() * 0.07; c.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.002); };
  chispas.forEach(reubicarChispa);

  // ===== PANELES HOLOGRÁFICOS =====
  const panelesGrupo = new THREE.Group();
  raiz.add(panelesGrupo);
  const centroHalo = new THREE.Vector2(-0.02, -0.06);
  const angulos = [172, 137, 102, 67, 32, -3];
  const paneles = PANELES.map((p, i) => {
    const m = new THREE.MeshBasicMaterial({ map: texPanel(p), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
    const mesh = plano(0.27, 0.152, m);
    const a = THREE.MathUtils.degToRad(angulos[i]);
    mesh.userData = { id: p.id, base: new THREE.Vector3(centroHalo.x + Math.cos(a) * 0.5, centroHalo.y + Math.sin(a) * 0.43, 0.24), i };
    mesh.position.copy(mesh.userData.base);
    mesh.rotation.y = -Math.cos(a) * 0.3;
    mesh.renderOrder = 30; mesh.visible = false;
    panelesGrupo.add(mesh);
    return mesh;
  });
  // haz del proyector holográfico
  const haz = plano(0.9, 0.7, new THREE.MeshBasicMaterial({
    map: texCanvas(64, 256, (g, w, h) => { const r = g.createLinearGradient(0, h, 0, 0); r.addColorStop(0, 'rgba(110,255,240,.5)'); r.addColorStop(1, 'rgba(110,255,240,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }),
    transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  haz.position.set(centroHalo.x, centroHalo.y + 0.05, 0.2); haz.renderOrder = 2;
  panelesGrupo.add(haz);

  // ===== BUCLE DE ANIMACIÓN =====
  const vCam = new THREE.Vector3(), vCab = new THREE.Vector3();

  function actualizar(dt, camara) {
    const t = (estado.t += dt);

    // --- Aparición y salida del dibujo (0–3.4 s) ---
    const aparecer = fase(t, 0.2, 1.3);
    const salir = fase(t, 1.2, 3.4);
    materiales.forEach(m => (m.opacity = aparecer));
    portal.material.opacity = Math.sin(clamp((t - 0.2) / 3.2, 0, 1) * Math.PI) * 0.9;
    portal.scale.set(0.9 + salir * 0.5, 1.4 + salir * 0.6, 1);
    portal.rotation.z = t * 0.6;
    sombra.material.opacity = salir * 0.75;
    marciano.position.z = 0.01 + salir * 0.21;
    marciano.position.y = my(795) + salir * 0.02;
    const esc = 1 + salir * 0.08;
    marciano.scale.set(esc, esc, esc);
    if (!estado.portalSonado && t > 0.3) { estado.portalSonado = true; sonido && sonido.zumbidoPortal(); }

    // pasos al salir (brazos y piernas)
    const pasos = salir > 0 && salir < 1 ? Math.sin(t * 9) : 0;
    const ritmo = Math.sin(t * 1.8);
    piernaI.rotation.z = -0.1 + pasos * 0.25 + (salir >= 1 ? ritmo * 0.03 : 0);
    piernaD.rotation.z = 0.08 - pasos * 0.25 - (salir >= 1 ? ritmo * 0.03 : 0);
    cuerpo.position.y = (P_PIES[1] - P_CADERA[1]) * U + Math.abs(pasos) * 0.006 + Math.sin(t * 2.2) * 0.003;
    cuerpo.rotation.z = Math.sin(t * 1.1) * 0.025;

    // brazos: balanceo, saludo y gestos al hablar
    const saludo = fase(t, 3.4, 3.9) * (1 - fase(t, 6.4, 7.0));
    if (!estado.saludoHecho && t > 3.5) { estado.saludoHecho = true; alSaludar && alSaludar(); }
    brazoI.rotation.z = Math.sin(t * 1.3) * 0.12 + pasos * 0.3 + (estado.hablando ? Math.sin(t * 2.7) * 0.18 : 0);
    brazoD.rotation.z = lerp(-Math.sin(t * 1.3 + 1) * 0.12 - pasos * 0.3, 1.25, saludo)
      + (estado.hablando && saludo < 0.1 ? Math.sin(t * 2.3 + 2) * 0.16 : 0);
    manoD.rotation.z = saludo * (0.9 + Math.sin(t * 10) * 0.45);
    manoI.rotation.z = Math.sin(t * 2.1) * 0.15;

    // cabeza: mira hacia la cámara (el visitante)
    const mirar = fase(t, 2.6, 3.4);
    camara.getWorldPosition(vCam);
    cabeza.getWorldPosition(vCab);
    raiz.worldToLocal(vCam); raiz.worldToLocal(vCab);
    vCam.sub(vCab);
    const yaw = clamp(Math.atan2(vCam.x, Math.max(0.05, vCam.z)), -0.6, 0.6);
    const pitch = clamp(Math.atan2(vCam.y, Math.max(0.05, vCam.z)), -0.4, 0.4);
    cabeza.rotation.y = lerp(cabeza.rotation.y, yaw * 0.7 * mirar, 0.12);
    cabeza.rotation.x = lerp(cabeza.rotation.x, -pitch * 0.5 * mirar, 0.12);
    cabeza.rotation.z = Math.sin(t * 0.9) * 0.05 + (estado.hablando ? Math.sin(t * 3.1) * 0.03 : 0);
    pupilas.material.opacity = mirar;
    pupilas.position.x = pupilaBase.x + clamp(yaw, -0.5, 0.5) * 0.008;
    pupilas.position.y = pupilaBase.y + clamp(pitch, -0.4, 0.4) * 0.006;
    // parpadeo
    const parp = (t % 4.3) < 0.12 ? 0.1 : 1;
    pupilas.scale.y = parp;
    // boca al hablar
    boca.scale.y = estado.hablando ? 0.25 + Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3)) * 0.9 : lerp(boca.scale.y, 0.05, 0.3);
    boca.material.opacity = estado.hablando ? 1 : aparecer * 0.0;

    // --- Nave: ciclo de 16 s desde el segundo 4 ---
    matNave.opacity = aparecer;
    const tc = t - 4;
    if (tc > 0) {
      const ciclo = Math.floor(tc / 16), c = tc % 16;
      if (ciclo !== estado.ultimoCiclo) { estado.ultimoCiclo = ciclo; estado.nubeLanzada = false; estado.nubeAterrizaje = false; }
      const encendido = (c > 0.2 && c < 6.2) || (c > 7.5 && c < 12.2);
      const subir = c < 7 ? fase(c, 1.6, 5.6) : 1 - fase(c, 8, 12);
      const intensidad = encendido ? (c < 1.6 ? c / 1.6 : 1) : 0;
      sonido && sonido.motor(encendido);
      sonido && sonido.motorIntensidad(subir);
      const temblor = encendido && subir < 0.15 ? (Math.random() - 0.5) * 0.004 : 0;
      nave.position.set(naveBase.x + temblor - subir * 0.08, naveBase.y + subir * subir * 0.85, naveBase.z + subir * 0.12);
      nave.rotation.z = THREE.MathUtils.degToRad(-68) * fase(subir, 0, 0.35);
      const visible = c < 6 ? 1 - fase(c, 5.0, 6.0) : fase(c, 7.5, 8.4);
      matNave.opacity = aparecer * visible;
      matLlama.opacity = intensidad * visible * (0.75 + Math.random() * 0.25);
      llama.scale.set(0.6 + intensidad * (0.6 + subir * 0.5) + Math.random() * 0.15, 0.8 + Math.random() * 0.25, 1);
      llama.position.x = 0.065 * llama.scale.x;
      brillo.material.opacity = intensidad * visible * 0.8;
      if (!estado.nubeLanzada && c > 1.2) { estado.nubeLanzada = true; lanzarNube(); }
      if (!estado.nubeAterrizaje && c > 11.5) { estado.nubeAterrizaje = true; lanzarNube(); }
    }

    // --- Polvo y vetas ---
    matPolvo.opacity = 0.65 * aparecer;
    const p = geoPolvo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      p[i * 3] += velPolvo[i] * dt;
      p[i * 3 + 1] += Math.sin(t * 1.7 + i) * 0.004 * dt;
      if (p[i * 3] > zona.x1) p[i * 3] = zona.x0;
    }
    geoPolvo.attributes.position.needsUpdate = true;
    vetas.forEach(v => { v.material.opacity = 0.55 * aparecer; v.material.map.offset.x -= v.userData.v * dt; });
    actualizarNube(dt);

    // --- Estrella ---
    const pulso = 0.55 + 0.45 * Math.sin(t * 2.4) ** 2;
    destelloMat.opacity = aparecer * pulso;
    destello.rotation.z = t * 0.5;
    destello.scale.setScalar(0.8 + pulso * 0.4);
    chispas.forEach(c => {
      const k = Math.sin(t * c.userData.vel + c.userData.fase);
      if (k < -0.98) reubicarChispa(c);
      c.material.opacity = aparecer * Math.max(0, k) ** 3;
      c.rotation.z = t * 2;
    });
    if (aparecer > 0.9 && t - estado.ultimaChispa > 5.5) { estado.ultimaChispa = t; sonido && sonido.destello(); }

    // --- Paneles ---
    if (estado.panelesVisibles) estado.panelesT += dt;
    const tp = estado.panelesT;
    haz.material.opacity = estado.panelesVisibles ? fase(tp, 0, 1) * (0.18 + Math.sin(t * 3) * 0.04) : 0;
    paneles.forEach(m => {
      const k = estado.panelesVisibles ? fase(tp, m.userData.i * 0.35, m.userData.i * 0.35 + 0.7) : 0;
      m.visible = k > 0.01;
      m.material.opacity = k * (0.92 + Math.sin(t * 7 + m.userData.i) * 0.04);
      const b = m.userData.base;
      m.position.set(b.x, b.y + Math.sin(t * 1.4 + m.userData.i) * 0.008, b.z * k);
      m.scale.setScalar(0.4 + 0.6 * k);
    });
  }

  function lanzarNube() {
    const x = naveBase.x, y = naveBase.y - 0.09;
    datNube.forEach((d, i) => {
      d.vida = 1 + Math.random() * 0.8;
      d.vx = (Math.random() - 0.5) * 0.35; d.vy = Math.random() * 0.08;
      posNube[i * 3] = x + (Math.random() - 0.5) * 0.12; posNube[i * 3 + 1] = y + Math.random() * 0.02; posNube[i * 3 + 2] = 0.02 + Math.random() * 0.06;
    });
  }
  function actualizarNube(dt) {
    let vivos = 0;
    datNube.forEach((d, i) => {
      if (d.vida <= 0) { posNube[i * 3 + 2] = -10; return; }
      vivos++; d.vida -= dt; d.vx *= 0.97;
      posNube[i * 3] += d.vx * dt; posNube[i * 3 + 1] += d.vy * dt;
    });
    matNube.opacity = vivos ? 0.6 : 0;
    geoNube.attributes.position.needsUpdate = true;
  }

  return {
    raiz, paneles, estado,
    actualizar,
    mostrarPaneles() { estado.panelesVisibles = true; },
    setHablando(v) { estado.hablando = v; },
    reiniciar() { estado.t = 0; estado.saludoHecho = false; estado.portalSonado = false; estado.panelesVisibles = false; estado.panelesT = 0; estado.ultimoCiclo = -1; }
  };
}
