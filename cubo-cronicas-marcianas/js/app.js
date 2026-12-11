import * as THREE from 'three';
import { crearEscena, ASPECTO } from './escena.js';
import { Sonido } from './sonido.js';
import { Narrador } from './narracion.js';
import { NARRACION, PANELES } from './contenido.js';

const $ = s => document.querySelector(s);
const sonido = new Sonido();
const narrador = new Narrador();
let escena = null, camara = null, renderer = null, modo = null;
let narracionIniciada = false, visible = false;

// ---------- Interfaz común ----------
function mostrarSubtitulo(texto) {
  const s = $('#subtitulos');
  s.textContent = texto; s.classList.add('activo');
}
function ocultarSubtitulo() { $('#subtitulos').classList.remove('activo'); }

function narrar() {
  narracionIniciada = true;
  sonido.atenuarAmbiente(0.35);
  escena.setHablando(true);
  narrador.narrar(NARRACION, {
    alFrase: t => { mostrarSubtitulo(t); escena.setHablando(true); },
    alTerminar: () => {
      escena.setHablando(false);
      sonido.atenuarAmbiente(1);
      setTimeout(ocultarSubtitulo, 1500);
      escena.mostrarPaneles();
      $('#menu-paneles').classList.add('visible');
      $('#btn-repetir').hidden = false;
    }
  });
}

function abrirPanel(id) {
  const p = PANELES.find(x => x.id === id);
  if (!p) return;
  sonido.clic();
  $('#modal-titulo').textContent = `${p.icono} ${p.titulo}`;
  $('#modal-cuerpo').innerHTML = p.html;
  $('#modal').hidden = false;
  $('#modal-cuerpo').scrollTop = 0;
  $('#modal-cuerpo').querySelectorAll('.btn-copiar').forEach(b => b.addEventListener('click', () => {
    const preguntas = [...$('#modal-cuerpo').querySelectorAll('.pregunta')].map((q, i) => {
      const enunciado = q.querySelector('p') ? q.querySelector('p').innerText : p.titulo;
      return `${enunciado}\nRespuesta: ${q.querySelector('textarea').value.trim() || '(sin responder)'}`;
    });
    const texto = `Crónicas marcianas – ${p.titulo}\n\n` + preguntas.join('\n\n');
    (navigator.clipboard ? navigator.clipboard.writeText(texto) : Promise.reject()).then(
      () => { b.textContent = '¡Copiado!'; },
      () => { b.textContent = 'Selecciona y copia el texto manualmente'; });
  }));
}
$('#modal-cerrar').addEventListener('click', () => { $('#modal').hidden = true; sonido.clic(); });

// menú inferior (acceso alternativo a los paneles)
PANELES.forEach(p => {
  const b = document.createElement('button');
  b.type = 'button'; b.innerHTML = `<span>${p.icono}</span>${p.titulo}`;
  b.addEventListener('click', () => abrirPanel(p.id));
  $('#menu-paneles').appendChild(b);
});

$('#btn-sonido').addEventListener('click', () => {
  const m = sonido.alternarSilencio();
  $('#btn-sonido').textContent = m ? '🔇' : '🔊';
  $('#btn-sonido').setAttribute('aria-label', m ? 'Activar sonido' : 'Silenciar');
});
$('#btn-repetir').addEventListener('click', () => { sonido.clic(); narrar(); });
$('#btn-salir').addEventListener('click', () => location.reload());

// toques sobre los paneles 3D
const rayo = new THREE.Raycaster(), puntero = new THREE.Vector2();
function tocar(ev) {
  if (!escena || !camara) return;
  const lienzo = renderer.domElement.getBoundingClientRect();
  puntero.x = ((ev.clientX - lienzo.left) / lienzo.width) * 2 - 1;
  puntero.y = -((ev.clientY - lienzo.top) / lienzo.height) * 2 + 1;
  rayo.setFromCamera(puntero, camara);
  const hits = rayo.intersectObjects(escena.paneles.filter(p => p.visible && p.material.opacity > 0.3));
  if (hits.length) abrirPanel(hits[0].object.userData.id);
}

async function cargarFuentes() {
  try {
    await Promise.race([
      Promise.all(['400 40px "Bungee"', '600 30px "Space Grotesk"'].map(f => document.fonts.load(f))),
      new Promise(r => setTimeout(r, 2500))
    ]);
  } catch (e) { /* se usan fuentes del sistema */ }
}

function prepararAudioYVoz() {
  sonido.desbloquear();
  narrador.desbloquear();
}

function entrarExperiencia() {
  $('#portada').hidden = true;
  $('#hud').hidden = false;
}

// ---------- Modo realidad aumentada ----------
async function iniciarAR() {
  prepararAudioYVoz();
  entrarExperiencia();
  modo = 'ar';
  $('#estado').textContent = 'Cargando realidad aumentada…';
  $('#estado').classList.add('activo');
  try {
    const { MindARThree } = await import('mindar-image-three');
    const mindar = new MindARThree({
      container: $('#contenedor-ar'),
      imageTargetSrc: 'assets/targets.mind',
      maxTrack: 1,
      uiLoading: 'no', uiScanning: 'no', uiError: 'no',
      filterMinCF: 0.0001, filterBeta: 0.001,
      warmupTolerance: 3, missTolerance: 8
    });
    await cargarFuentes();
    renderer = mindar.renderer; camara = mindar.camera;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const ancla = mindar.addAnchor(0);
    escena = crearEscena(ancla.group, { sonido, alSaludar: () => { sonido.saludo(); setTimeout(() => !narracionIniciada && narrar(), 900); } });
    ancla.onTargetFound = () => {
      visible = true;
      $('#guia').classList.remove('activo');
      $('#estado').classList.remove('activo');
      sonido.iniciarAmbiente();
    };
    ancla.onTargetLost = () => {
      visible = false;
      sonido.motor(false);
      $('#guia').classList.add('activo');
      $('#guia-texto').textContent = 'Vuelve a enfocar la cara del cubo';
    };
    await mindar.start();
    $('#estado').classList.remove('activo');
    $('#guia').classList.add('activo');
    renderer.domElement.addEventListener('pointerdown', tocar);
    const reloj = new THREE.Clock();
    renderer.setAnimationLoop(() => {
      const dt = Math.min(reloj.getDelta(), 0.05);
      if (visible) escena.actualizar(dt, camara);
      renderer.render(mindar.scene, camara);
    });
  } catch (e) {
    console.error(e);
    $('#estado').classList.remove('activo');
    $('#error').hidden = false;
    $('#error-texto').textContent = (e && e.name === 'NotAllowedError')
      ? 'No se otorgó permiso para usar la cámara. Puedes permitirlo en la configuración del navegador o usar la modalidad sin cámara.'
      : 'No fue posible iniciar la cámara en este dispositivo. Prueba con Chrome (Android) o Safari (iPhone), o usa la modalidad sin cámara.';
  }
}

// ---------- Modalidad sin cámara ----------
async function iniciarSinCamara() {
  prepararAudioYVoz();
  entrarExperiencia();
  await cargarFuentes();
  modo = 'sin-camara';
  document.body.classList.add('modo-sin-camara');
  const cont = $('#contenedor-ar');
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  cont.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  camara = new THREE.PerspectiveCamera(45, 1, 0.01, 20);
  const cubo = new THREE.Group();
  scene.add(cubo);
  // cara del cubo: la fotografía original de las estudiantes
  const tex = new THREE.TextureLoader().load('assets/marcador-cubo.jpg');
  tex.colorSpace = THREE.SRGBColorSpace;
  const cara = new THREE.Mesh(new THREE.PlaneGeometry(1, ASPECTO), new THREE.MeshBasicMaterial({ map: tex }));
  cubo.add(cara);
  // cuerpo del cubo (volumen de cartón)
  const lado = new THREE.Mesh(new THREE.BoxGeometry(1, ASPECTO, 0.6), new THREE.MeshBasicMaterial({ color: 0x2b2440 }));
  lado.position.z = -0.301; cubo.add(lado);
  const ancla = new THREE.Group(); cubo.add(ancla);
  escena = crearEscena(ancla, { sonido, alSaludar: () => { sonido.saludo(); setTimeout(() => !narracionIniciada && narrar(), 900); } });
  sonido.iniciarAmbiente();

  // órbita simple con dedo / ratón
  let rotY = 0.1, rotX = -0.06, dist = innerWidth < innerHeight ? 2.7 : 2.0, arrastre = null, pinza = null;
  const punteros = new Map();
  const el = renderer.domElement;
  el.addEventListener('pointerdown', e => { punteros.set(e.pointerId, e); arrastre = { x: e.clientX, y: e.clientY, rx: rotY, ry: rotX, mov: 0 }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => {
    if (!punteros.has(e.pointerId)) return;
    punteros.set(e.pointerId, e);
    if (punteros.size === 2) {
      const [a, b] = [...punteros.values()];
      const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (pinza) dist = THREE.MathUtils.clamp(dist * pinza / d, 1.3, 3.6);
      pinza = d; return;
    }
    if (!arrastre) return;
    const dx = e.clientX - arrastre.x, dy = e.clientY - arrastre.y;
    arrastre.mov = Math.max(arrastre.mov, Math.abs(dx) + Math.abs(dy));
    rotY = THREE.MathUtils.clamp(arrastre.rx + dx * 0.005, -0.9, 0.9);
    rotX = THREE.MathUtils.clamp(arrastre.ry + dy * 0.004, -0.5, 0.4);
  });
  const soltar = e => {
    if (arrastre && arrastre.mov < 8 && punteros.size === 1) tocar(e);
    punteros.delete(e.pointerId); if (punteros.size < 2) pinza = null;
    if (!punteros.size) arrastre = null;
  };
  el.addEventListener('pointerup', soltar);
  el.addEventListener('pointercancel', soltar);
  el.addEventListener('wheel', e => { e.preventDefault(); dist = THREE.MathUtils.clamp(dist + e.deltaY * 0.002, 1.3, 3.6); }, { passive: false });

  const ajustar = () => {
    const w = cont.clientWidth, h = cont.clientHeight;
    renderer.setSize(w, h); camara.aspect = w / h;
    camara.fov = w < h ? 58 : 42; camara.updateProjectionMatrix();
  };
  window.addEventListener('resize', ajustar); ajustar();
  const reloj = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(reloj.getDelta(), 0.05);
    camara.position.set(Math.sin(rotY) * Math.cos(rotX) * dist, -Math.sin(rotX) * dist + 0.02, Math.cos(rotY) * Math.cos(rotX) * dist);
    camara.lookAt(0, 0.0, 0.1);
    escena.actualizar(dt, camara);
    renderer.render(scene, camara);
  });
  $('#guia').classList.add('activo');
  $('#guia-texto').textContent = 'Arrastra para girar · pellizca para acercar';
  setTimeout(() => $('#guia').classList.remove('activo'), 5000);
  visible = true;
}

$('#btn-ar').addEventListener('click', iniciarAR);
$('#btn-sin-camara').addEventListener('click', iniciarSinCamara);
$('#btn-error-sin-camara').addEventListener('click', () => location.replace(location.pathname + '?modo=sin-camara'));

// Comprobación de compatibilidad
if (!window.isSecureContext || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
  $('#aviso-compat').hidden = false;
}
// Atajo: ?modo=sin-camara abre directo la portada con esa opción destacada
if (new URLSearchParams(location.search).get('modo') === 'sin-camara') {
  $('#btn-sin-camara').classList.add('destacado');
}
// Para pruebas automatizadas: permite avanzar el reloj sin animación
window.__cubo = { get escena() { return escena; } };
