const ctx = new (window.AudioContext || window.webkitAudioContext)();
let vozSilenciada = false;
let vozElegida = null;

// Buscar una voz en español disponible en el dispositivo
function cargarVozEspanol() {
  if (!("speechSynthesis" in window)) return;
  const voces = window.speechSynthesis.getVoices();
  vozElegida =
    voces.find((v) => v.lang.includes("es-AR")) ||
    voces.find((v) => v.lang.startsWith("es")) ||
    null;
}

if ("speechSynthesis" in window) {
  cargarVozEspanol();
  window.speechSynthesis.onvoiceschanged = cargarVozEspanol;
}

function tono(freq, tipo, duracion, volumen = 0.15, delay = 0) {
  if (vozSilenciada) return;
  if (ctx.state === "suspended") ctx.resume();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
  gain.gain.setValueAtTime(volumen, ctx.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duracion);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + duracion);
}

export const sonidos = {
  hablar(texto) {
    if (vozSilenciada || !("speechSynthesis" in window) || !texto) return;
    const textoLimpio = texto.replace(/#\d+$/, "").trim();

    window.speechSynthesis.cancel();
    const msg = new SpeechSynthesisUtterance(textoLimpio);
    if (vozElegida) msg.voice = vozElegida;
    msg.lang = "es-AR";
    msg.rate = 1.08;
    window.speechSynthesis.speak(msg);
  },

  alternarSilencio() {
    vozSilenciada = !vozSilenciada;
    if (vozSilenciada && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    return vozSilenciada;
  },

  seleccionar() {
    tono(520, "sine", 0.08, 0.1);
  },
  tirarCarta() {
    tono(180, "triangle", 0.12, 0.25);
    tono(90, "sine", 0.1, 0.2, 0.03);
  },
  tuTurno() {
    tono(660, "sine", 0.12, 0.12);
    tono(880, "sine", 0.18, 0.12, 0.1);
  },
  canto() {
    tono(440, "square", 0.12, 0.08);
    tono(587, "square", 0.2, 0.1, 0.12);
  },
  victoria() {
    [523, 659, 784, 1046].forEach((f, i) => tono(f, "triangle", 0.25, 0.18, i * 0.14));
  }
};
