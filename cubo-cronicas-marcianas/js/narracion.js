// Narración con la síntesis de voz del propio celular (Web Speech API): gratuita y sin conexión a servicios externos.
const PREFERIDAS = ['es-419', 'es-MX', 'es-US', 'es-CL', 'es-AR', 'es-CO', 'es-PE', 'es-VE'];

export class Narrador {
  constructor() {
    this.ok = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    this.hablando = false;
    this.voz = null;
    if (this.ok) {
      this._elegir();
      speechSynthesis.onvoiceschanged = () => this._elegir();
    }
  }

  _elegir() {
    const voces = speechSynthesis.getVoices();
    const norm = v => (v.lang || '').replace('_', '-');
    for (const l of PREFERIDAS) {
      const v = voces.find(v => norm(v).toLowerCase() === l.toLowerCase());
      if (v) { this.voz = v; return; }
    }
    // cualquier voz en español que no sea de España; si no hay, cualquiera en español
    this.voz = voces.find(v => norm(v).startsWith('es') && !norm(v).startsWith('es-ES'))
      || voces.find(v => norm(v).startsWith('es')) || null;
  }

  // Llamar dentro de un toque del usuario (requisito de iOS).
  desbloquear() {
    if (!this.ok) return;
    try {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0; speechSynthesis.speak(u);
    } catch (e) { /* sin voz */ }
  }

  detener() {
    this._cancelado = true;
    if (this.ok) speechSynthesis.cancel();
    this.hablando = false;
  }

  // Lee las frases una por una (así se pueden mostrar subtítulos sincronizados).
  narrar(frases, { alFrase, alTerminar } = {}) {
    this.detener();
    this._cancelado = false;
    let i = 0;
    const siguiente = () => {
      if (this._cancelado) return;
      if (i >= frases.length) { this.hablando = false; alTerminar && alTerminar(); return; }
      const texto = frases[i];
      alFrase && alFrase(texto, i);
      if (!this.ok) { // sin voz: solo subtítulos con tiempo estimado
        this.hablando = true;
        setTimeout(() => { i++; siguiente(); }, 900 + texto.length * 62);
        return;
      }
      const u = new SpeechSynthesisUtterance(texto);
      if (this.voz) { u.voice = this.voz; u.lang = this.voz.lang; } else u.lang = 'es-MX';
      u.rate = 0.93; u.pitch = 0.8;
      let fin = false;
      const avanzar = () => { if (fin) return; fin = true; clearTimeout(guardia); i++; setTimeout(siguiente, 250); };
      u.onend = avanzar; u.onerror = avanzar;
      // guardia por si el navegador no dispara onend
      const guardia = setTimeout(avanzar, 2500 + texto.length * 110);
      this.hablando = true;
      speechSynthesis.speak(u);
    };
    siguiente();
  }
}
